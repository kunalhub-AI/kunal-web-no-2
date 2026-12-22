import crypto from 'node:crypto';
import * as XLSX from 'xlsx';
import { db, findDuplicateProperty, logActivity } from '../db.ts';
import { cacheService } from '../cache/cacheService.ts';
import {
  generatePropertyUid,
  generateGalleryUid,
  generateOwnerAgentUid,
  buildPropertySlug,
  computePropertyDedupFingerprint,
} from '../services/propertyIdentity.ts';

/**
 * Background Property Data Import Worker (Section 4)
 * Supports: CSV, Excel (.xlsx/.xls), JSON, and Authorized Partner API feeds.
 * Pipeline: Upload -> Validate -> Check Duplicates -> Validate Images -> Review -> Approve -> Publish
 * - Explicitly blocks unauthorized third-party scraping sources (e.g. 99acres URLs/feeds)
 * - Enforces >= 10 unique images gate (rows without 10 verified unique photos are imported into
 *   Pending Images status and counted in missing_photos_rows so they cannot be published prematurely)
 * - Runs in non-blocking micro-batches suitable for large multi-thousand-row partner feeds
 * - Logs every rejected/failed row in import_job_errors so Admins can download and fix failed records
 */

export interface ImportRowInput {
  property_code?: string;
  external_source_id?: string;
  title?: string;
  category?: string;
  super_category?: string;
  listing_type?: string;
  price?: number | string;
  rent_price?: number | string;
  address?: string;
  location?: string;
  city?: string;
  locality?: string;
  state?: string;
  pin_code?: string;
  bedrooms?: number | string;
  bathrooms?: number | string;
  sqft?: number | string;
  lot_area?: string;
  furnishing?: string;
  construction_status?: string;
  description?: string;
  amenities?: string | string[];
  rera_id?: string;
  broker_name?: string;
  image_count?: number | string;
  source_url?: string;
}

const VALID_SUPER_CATEGORIES = new Set(['Residential', 'Commercial', 'Rental', 'New Projects']);

export function parseImportFileBuffer(buffer: Buffer, filename: string): {
  sourceType: 'CSV' | 'Excel' | 'JSON';
  rows: ImportRowInput[];
} {
  const ext = filename.toLowerCase().split('.').pop() || '';
  if (ext === 'json') {
    const raw = JSON.parse(buffer.toString('utf8'));
    const rows = Array.isArray(raw) ? raw : Array.isArray(raw.properties) ? raw.properties : [];
    return { sourceType: 'JSON', rows };
  }

  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) return { sourceType: ext === 'csv' ? 'CSV' : 'Excel', rows: [] };
  const rows = XLSX.utils.sheet_to_json<ImportRowInput>(workbook.Sheets[firstSheet], { defval: '' });
  return { sourceType: ext === 'csv' ? 'CSV' : 'Excel', rows };
}

export function startBackgroundImportJob(params: {
  sourceType: 'CSV' | 'Excel' | 'JSON' | 'Authorized API';
  sourceName: string;
  rows: ImportRowInput[];
  createdBy: string;
  userId: number;
  externalSource?: string;
}) {
  const jobUid = `IMP-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const r = db
    .prepare(`
      INSERT INTO import_jobs (job_uid, source_type, source_name, status, total_rows, created_by)
      VALUES (?, ?, ?, 'Validating', ?, ?)
    `)
    .run(jobUid, params.sourceType, params.sourceName, params.rows.length, params.createdBy);

  const jobId = Number(r.lastInsertRowid);

  // Process asynchronously in non-blocking chunks of 200 rows
  setImmediate(() => {
    processImportJobChunks(jobId, jobUid, params);
  });

  return db.prepare('SELECT * FROM import_jobs WHERE id = ?').get(jobId);
}

function processImportJobChunks(
  jobId: number,
  jobUid: string,
  params: {
    sourceType: 'CSV' | 'Excel' | 'JSON' | 'Authorized API';
    sourceName: string;
    rows: ImportRowInput[];
    createdBy: string;
    userId: number;
    externalSource?: string;
  }
) {
  db.prepare(`UPDATE import_jobs SET status = 'Processing' WHERE id = ?`).run(jobId);

  const stats = {
    successful: 0,
    failed: 0,
    duplicates: 0,
    missingPhotos: 0,
    invalidPrices: 0,
    missingDescs: 0,
    pendingApprovals: 0,
  };

  const insertError = db.prepare(
    `INSERT INTO import_job_errors (job_id, row_number, error_code, error_message, raw_row_json) VALUES (?, ?, ?, ?, ?)`
  );

  const insertProp = db.prepare(`
    INSERT INTO properties (
      property_uid, code, slug, gallery_uid, owner_agent_uid, external_source, external_source_id, dedup_fingerprint,
      title, subtitle, description, price, rent_price, location, city, locality, state, pin_code,
      category, super_category, listing_type, bedrooms, bathrooms, sqft, carpet_area, lot_area,
      furnishing, construction_status, rera_id, rera_registered, verified, premium,
      approval_status, status, featured, amenities_json, neighborhood_json, broker_name, created_by
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, 0, 1,
      'Pending Images', 'Available', 0, ?, ?, ?, ?
    )
  `);

  const insertGallery = db.prepare(
    `INSERT INTO property_galleries (gallery_uid, property_id, approved_image_count, has_all_mandatory) VALUES (?, ?, 0, 0)`
  );

  const CHUNK_SIZE = 200;
  let index = 0;

  const nextChunk = () => {
    const end = Math.min(index + CHUNK_SIZE, params.rows.length);
    const maxIdRow = db.prepare('SELECT MAX(id) as maxId FROM properties').get() as { maxId: number | null };
    let seq = 5001 + (maxIdRow.maxId || 0);

    for (; index < end; index++) {
      const rowNum = index + 2; // 1-based + header row
      const raw = params.rows[index] || {};
      const serialized = JSON.stringify(raw);

      // Compliance Guard: Reject unauthorized scraped feeds (e.g. 99acres)
      const joinedText = `${raw.source_url || ''} ${raw.description || ''} ${raw.title || ''}`.toLowerCase();
      if (joinedText.includes('99acres')) {
        stats.failed++;
        insertError.run(jobId, rowNum, 'UNAUTHORIZED_SOURCE', 'Blocked: Unauthorized 99acres listing content is prohibited. Use licensed partner feeds only.', serialized);
        continue;
      }

      const title = String(raw.title || '').trim();
      const address = String(raw.address || raw.location || '').trim();
      const city = String(raw.city || '').trim();
      const locality = String(raw.locality || city).trim();
      const category = String(raw.category || 'Luxury Villas').trim();
      const superCatRaw = String(raw.super_category || 'Residential').trim();
      const superCategory = VALID_SUPER_CATEGORIES.has(superCatRaw) ? superCatRaw : 'Residential';
      const price = Number(String(raw.price ?? '').replace(/[^0-9.-]/g, ''));
      const description = String(raw.description || '').trim();

      if (!title || !address || !city) {
        stats.failed++;
        insertError.run(jobId, rowNum, 'MISSING_REQUIRED_FIELDS', 'Title, complete address, and city are mandatory.', serialized);
        continue;
      }

      if (!Number.isFinite(price) || price <= 0) {
        stats.failed++;
        stats.invalidPrices++;
        insertError.run(jobId, rowNum, 'INVALID_PRICE', `Invalid price value "${raw.price}". Must be a positive number.`, serialized);
        continue;
      }

      if (description.length < 15) {
        stats.failed++;
        stats.missingDescs++;
        insertError.run(jobId, rowNum, 'MISSING_DESCRIPTION', 'Property description must be at least 15 characters.', serialized);
        continue;
      }

      const externalSource = params.externalSource || params.sourceType.toLowerCase();
      const externalSourceId = String(raw.external_source_id || '').trim();
      const explicitCode = String(raw.property_code || '').trim();

      const dup = findDuplicateProperty({
        code: explicitCode || undefined,
        externalSource,
        externalSourceId: externalSourceId || undefined,
        address,
        city,
        locality,
        title,
      });

      if (dup) {
        stats.failed++;
        stats.duplicates++;
        insertError.run(jobId, rowNum, 'DUPLICATE_PROPERTY', dup.reason, serialized);
        continue;
      }

      const code = explicitCode || `#${seq++}`;
      const pUid = generatePropertyUid();
      const gUid = generateGalleryUid();
      const oaUid = generateOwnerAgentUid('AGT');
      const slug = `${buildPropertySlug(title, city, code)}-${crypto.randomBytes(2).toString('hex')}`;
      const dedupFp = computePropertyDedupFingerprint(address, city, locality);
      const sqft = Math.max(0, Number(raw.sqft) || 0);
      const amenities = Array.isArray(raw.amenities)
        ? raw.amenities
        : String(raw.amenities || '')
            .split(/[,|]/)
            .map((s) => s.trim())
            .filter(Boolean);

      const neighborhood = JSON.stringify({
        description: `${locality} in ${city} — imported via authorized ${params.sourceType} feed.`,
        landmarks: [`${locality} Center (1.0 km)`],
        schools: [`${city} International Academy (2.0 km)`],
        hospitals: [`${city} Medical Center (2.5 km)`],
        transportation: [`${city} Transit Corridor (1.5 km)`],
        distances: [
          { label: 'City Center', distance: '5.5 km' },
          { label: 'Nearest Hospital', distance: '2.5 km' },
        ],
      });

      try {
        const res = insertProp.run(
          pUid,
          code,
          slug,
          gUid,
          oaUid,
          externalSource,
          externalSourceId,
          dedupFp,
          title,
          `${category} ${String(raw.listing_type || 'For Sale')}`,
          description,
          price,
          Math.max(0, Number(raw.rent_price) || 0),
          address,
          city,
          locality,
          String(raw.state || ''),
          String(raw.pin_code || ''),
          category,
          superCategory,
          String(raw.listing_type || 'For Sale'),
          Math.max(0, Math.round(Number(raw.bedrooms) || 0)),
          Math.max(0, Math.round(Number(raw.bathrooms) || 0)),
          sqft,
          Math.round(sqft * 0.86),
          String(raw.lot_area || ''),
          String(raw.furnishing || 'Furnished'),
          String(raw.construction_status || 'Ready to Move'),
          String(raw.rera_id || ''),
          raw.rera_id ? 1 : 0,
          JSON.stringify(amenities),
          neighborhood,
          String(raw.broker_name || 'Elena Vance'),
          params.userId
        );

        insertGallery.run(gUid, Number(res.lastInsertRowid));
        stats.successful++;
        // Every imported record begins in Pending Images until >=10 unique verified photos are uploaded to its independent gallery
        stats.missingPhotos++;
        stats.pendingApprovals++;
      } catch (err) {
        stats.failed++;
        insertError.run(jobId, rowNum, 'DB_INSERT_ERROR', (err as Error).message, serialized);
      }
    }

    if (index < params.rows.length) {
      setImmediate(nextChunk);
    } else {
      const finalStatus = stats.failed > 0 ? 'Completed with Errors' : 'Completed';
      db.prepare(`
        UPDATE import_jobs SET
          status = ?,
          successful_rows = ?,
          failed_rows = ?,
          duplicate_rows = ?,
          missing_photos_rows = ?,
          invalid_price_rows = ?,
          missing_desc_rows = ?,
          pending_approval_rows = ?,
          completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(
        finalStatus,
        stats.successful,
        stats.failed,
        stats.duplicates,
        stats.missingPhotos,
        stats.invalidPrices,
        stats.missingDescs,
        stats.pendingApprovals,
        jobId
      );

      cacheService.invalidatePrefix('props:');
      cacheService.invalidatePrefix('analytics:');
      logActivity(
        'import',
        `Import Job ${jobUid} (${params.sourceType}) ${finalStatus}`,
        `${stats.successful} imported (Pending Images), ${stats.failed} failed (${stats.duplicates} duplicates).`,
        params.createdBy,
        jobUid
      );
    }
  };

  nextChunk();
}
