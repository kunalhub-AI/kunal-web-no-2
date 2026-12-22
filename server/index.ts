import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { z } from 'zod';
import {
  db,
  initDatabase,
  logActivity,
  getSetting,
  setSetting,
  queueEmailNotification,
  getAllImageHashes,
  getPropertyGalleryDetails,
  recalculateGalleryStats,
  findDuplicateProperty,
} from './db.ts';
import { optionalAuth, requireAuth, requireStaff, requireAdmin, signToken, type AuthedRequest } from './auth.ts';
import { cacheService } from './cache/cacheService.ts';
import { deleteStoredObject, getStorageConfigSummary } from './storage/objectStorage.ts';
import {
  MANDATORY_IMAGE_CATEGORIES,
  MIN_REQUIRED_UNIQUE_IMAGES,
  processAndStoreUniqueImage,
} from './services/imageUniqueness.ts';
import {
  generatePropertyUid,
  generateGalleryUid,
  generateOwnerAgentUid,
  generateImageUid,
  buildPropertySlug,
  computePropertyDedupFingerprint,
} from './services/propertyIdentity.ts';
import { parseImportFileBuffer, startBackgroundImportJob } from './workers/importWorker.ts';

await initDatabase();

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '15mb' }));

// Static object storage + CDN origin
const uploadsDir = path.resolve(process.cwd(), 'server', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
app.use(
  '/uploads',
  express.static(uploadsDir, {
    maxAge: '7d',
    etag: true,
  })
);

// Memory uploaders for strict SHA-256 + Perceptual Hash checking BEFORE writing to object storage
const uploadGalleryMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, and WebP photographs are supported.'));
  },
});

const uploadImportMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.bin';
    const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.mp4', '.webm', '.pdf', '.svg', '.glb', '.gltf'];
    cb(null, `aurelia-${Date.now()}-${Math.round(Math.random() * 1e6)}${allowed.includes(ext) ? ext : '.bin'}`);
  },
});

const uploadMedia = multer({
  storage: diskStorage,
  limits: { fileSize: 50 * 1024 * 1024 },
});

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Hydrates a property row with its independent relational gallery from property_images.
 * Images are NEVER duplicated in property rows; thumbnails + CDN URLs + room slots come directly
 * from the normalized property_images table.
 */
function hydratePropertyRow(row: Record<string, unknown>, includeOwnerContact = false) {
  const id = Number(row.id);
  const permission = String(row.owner_contact_permission || 'authenticated');
  const canRevealOwner = permission === 'public' || (permission === 'authenticated' && includeOwnerContact);
  const gallery = getPropertyGalleryDetails(id);

  const imageUrls = gallery.images.map((img) => String(img.cdn_url));
  const thumbUrls = gallery.images.map((img) => String(img.thumbnail_url || img.cdn_url));

  const virtualTour = gallery.images.slice(0, 6).map((img, i) => ({
    id: `stop-${img.id}`,
    label: String(img.category_slot || `View ${i + 1}`),
    image: String(img.cdn_url),
    hotspotX: 42 + (i % 3) * 14,
    hotspotY: 52,
    nextId: `stop-${gallery.images[(i + 1) % Math.max(1, gallery.images.length)]?.id || 0}`,
  }));

  return {
    ...row,
    property_uid: row.property_uid || '',
    gallery_uid: row.gallery_uid || gallery.galleryUid,
    owner_agent_uid: row.owner_agent_uid || '',
    slug: row.slug || String(id),
    canonical_url: `/property/${row.slug || id}`,
    featured: Boolean(row.featured),
    rera_registered: Boolean(row.rera_registered),
    owner_listed: Boolean(row.owner_listed),
    verified: Boolean(row.verified),
    premium: Boolean(row.premium),
    images: imageUrls,
    thumbnails: thumbUrls,
    gallery_images: gallery.images,
    gallery_stats: {
      galleryUid: gallery.galleryUid,
      approvedCount: gallery.approvedCount,
      totalRequired: MIN_REQUIRED_UNIQUE_IMAGES,
      missingCategories: gallery.missingCategories,
      canPublish: gallery.canPublish,
    },
    amenities: safeJsonParse(row.amenities_json as string, []),
    virtual_tour: virtualTour,
    neighborhood: safeJsonParse(row.neighborhood_json as string, {}),
    owner_email: canRevealOwner ? row.owner_email : null,
    owner_phone: canRevealOwner ? row.owner_phone : null,
    owner_contact_revealed: canRevealOwner,
  };
}

function parseProjectRow(row: Record<string, unknown>) {
  return {
    ...row,
    featured: Boolean(row.featured),
    images: safeJsonParse(row.images_json as string, []),
  };
}

function invalidateMarketplaceCaches() {
  cacheService.invalidatePrefix('props:');
  cacheService.invalidatePrefix('analytics:');
  cacheService.invalidatePrefix('suggestions:');
}

// ---------------- HEALTH & SYSTEM ARCHITECTURE TELEMETRY ----------------
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'AURELIA 200K+ Enterprise Luxury Real Estate OS',
    mandatoryImagesPerProperty: MIN_REQUIRED_UNIQUE_IMAGES,
    mandatoryCategories: MANDATORY_IMAGE_CATEGORIES,
    infrastructure: getStorageConfigSummary(),
    cache: cacheService.stats(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/settings/public', (_req, res) => {
  res.json({
    booking_percentage: Number(getSetting('booking_percentage', '10')),
    currency_symbol: getSetting('currency_symbol', '$'),
    mandatory_image_categories: MANDATORY_IMAGE_CATEGORIES,
    min_unique_images: MIN_REQUIRED_UNIQUE_IMAGES,
  });
});

app.patch('/api/admin/settings', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
  const pct = Number(req.body.booking_percentage);
  if (!Number.isFinite(pct) || pct < 1 || pct > 50) {
    res.status(400).json({ error: 'Booking percentage must be between 1% and 50%.' });
    return;
  }
  setSetting('booking_percentage', String(pct));
  logActivity('settings', `Booking deposit default updated to ${pct}%`, 'Updated by administrator.', req.user!.name, 'CONFIG');
  res.json({ booking_percentage: pct });
});

// ---------------- AUTH & PROFILE ----------------
const registerSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  accountType: z.enum(['customer', 'agent']).optional().default('customer'),
  title: z.string().optional(),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pin_code: z.string().optional(),
});

app.post('/api/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    return;
  }
  const d = parsed.data;
  if (db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(d.email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const passwordHash = bcrypt.hashSync(d.password, 10);
  const avatar = d.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
  const role = d.accountType === 'agent' ? 'agent' : 'customer';
  const oaUid = generateOwnerAgentUid(role === 'agent' ? 'AGT' : 'OWN');

  const result = db
    .prepare(
      `INSERT INTO users (owner_agent_uid, name, email, password_hash, role, title, phone, whatsapp, address, city, state, pin_code, avatar)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(oaUid, d.name, d.email.toLowerCase(), passwordHash, role, d.title || (role === 'agent' ? 'Estate Advisor' : 'Private Client'), d.phone || '', d.whatsapp || d.phone || '', d.address || '', d.city || '', d.state || '', d.pin_code || '', avatar);

  const userPayload = { id: Number(result.lastInsertRowid), email: d.email.toLowerCase(), name: d.name, role, title: d.title || 'Private Client', avatar };
  const token = signToken(userPayload);
  const fullUser = db.prepare('SELECT id, owner_agent_uid, name, email, role, title, phone, whatsapp, address, city, state, pin_code, avatar, created_at FROM users WHERE id = ?').get(userPayload.id);
  res.status(201).json({ token, user: fullUser });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body.email || '').trim();
  const password = String(req.body.password || '');
  const user = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(email) as Record<string, unknown> | undefined;
  if (!user || !bcrypt.compareSync(password, String(user.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signToken({
    id: Number(user.id),
    email: String(user.email),
    name: String(user.name),
    role: String(user.role),
    title: String(user.title || ''),
    avatar: String(user.avatar || 'AU'),
  });
  const { password_hash: _ignored, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const user = db.prepare('SELECT id, owner_agent_uid, name, email, role, title, phone, whatsapp, address, city, state, pin_code, avatar, created_at FROM users WHERE id = ?').get(req.user!.id);
  res.json({ user });
});

app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
  const { name, phone, whatsapp, address, city, state, pin_code, title } = req.body;
  db.prepare(
    `UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), whatsapp = COALESCE(?, whatsapp),
     address = COALESCE(?, address), city = COALESCE(?, city), state = COALESCE(?, state),
     pin_code = COALESCE(?, pin_code), title = COALESCE(?, title) WHERE id = ?`
  ).run(name ?? null, phone ?? null, whatsapp ?? null, address ?? null, city ?? null, state ?? null, pin_code ?? null, title ?? null, req.user!.id);
  res.json({ user: db.prepare('SELECT id, owner_agent_uid, name, email, role, title, phone, whatsapp, address, city, state, pin_code, avatar, created_at FROM users WHERE id = ?').get(req.user!.id) });
});

// ---------------- INDEPENDENT PROPERTY GALLERY & DUPLICATE IMAGE DETECTION API ----------------
app.get('/api/properties/:id/gallery', optionalAuth, (req, res) => {
  const propId = Number(req.params.id);
  const prop = db.prepare('SELECT id, code, title, gallery_uid, approval_status FROM properties WHERE id = ?').get(propId) as Record<string, unknown> | undefined;
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const gallery = getPropertyGalleryDetails(propId);
  res.json({
    property: prop,
    mandatoryCategories: MANDATORY_IMAGE_CATEGORIES,
    ...gallery,
  });
});

app.post('/api/properties/:id/gallery/upload', requireAuth, uploadGalleryMemory.array('photos', 20), async (req: AuthedRequest, res) => {
  const propId = Number(req.params.id);
  const prop = db.prepare('SELECT id, code, title, gallery_uid, created_by FROM properties WHERE id = ?').get(propId) as
    | { id: number; code: string; title: string; gallery_uid: string; created_by: number }
    | undefined;
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const isStaff = ['admin', 'agent'].includes(req.user!.role);
  if (!isStaff && prop.created_by !== req.user!.id) {
    res.status(403).json({ error: 'You do not have permission to upload photographs to this property gallery.' });
    return;
  }

  const files = (req.files as Express.Multer.File[]) || [];
  if (files.length === 0) {
    res.status(400).json({ error: 'Select one or more JPG, PNG, or WebP photographs to upload.' });
    return;
  }

  let requestedSlots: string[] = [];
  if (req.body.category_slots) {
    requestedSlots = safeJsonParse<string[]>(String(req.body.category_slots), []);
  } else if (req.body.category_slot) {
    requestedSlots = [String(req.body.category_slot)];
  }
  const licenseSource = String(req.body.license_source || 'Original / Licensed Photograph');

  const currentGallery = getPropertyGalleryDetails(propId);
  const missingQueue = [...currentGallery.missingCategories];
  let nextSortOrder = currentGallery.images.length;

  const uploaded: Record<string, unknown>[] = [];
  const rejectedDuplicates: Record<string, unknown>[] = [];
  const errors: { filename: string; error: string }[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const existingHashes = getAllImageHashes();

    try {
      const outcome = await processAndStoreUniqueImage(prop.gallery_uid, file.buffer, existingHashes);

      if (outcome.rejected) {
        const dup = outcome.duplicate;
        const rep = db
          .prepare(`
            INSERT INTO duplicate_image_reports (
              attempted_property_id, attempted_gallery_uid, matched_property_id, matched_property_code,
              matched_gallery_uid, matched_image_url, attempted_filename, detection_method,
              hamming_distance, similarity_pct, sha256_hash, perceptual_hash, actor_email, resolution_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Rejected')
          `)
          .run(
            prop.id,
            prop.gallery_uid,
            dup.matchedPropertyId || null,
            dup.matchedPropertyCode || '',
            dup.matchedGalleryUid || '',
            dup.matchedImageUrl || '',
            file.originalname,
            dup.method || 'SHA-256 Exact',
            dup.hammingDistance ?? 0,
            dup.similarityPct ?? 100,
            outcome.fingerprint.sha256,
            outcome.fingerprint.perceptualHash,
            req.user!.email
          );

        db.prepare(`INSERT INTO notifications (title, detail, type, is_read) VALUES (?, ?, 'duplicate', 0)`).run(
          `Duplicate Photo Rejected (${prop.code})`,
          `${file.originalname} matched ${dup.matchedPropertyCode || 'existing gallery'} (${dup.similarityPct}% ${dup.method}). Please upload an original replacement photo.`
        );

        logActivity(
          'duplicate_image',
          `Duplicate image rejected on ${prop.code}`,
          `${file.originalname} blocked (${dup.method}, ${dup.similarityPct}% similar to ${dup.matchedPropertyCode || dup.matchedGalleryUid}).`,
          req.user!.name,
          prop.code
        );

        rejectedDuplicates.push({
          reportId: Number(rep.lastInsertRowid),
          filename: file.originalname,
          method: dup.method,
          similarityPct: dup.similarityPct,
          hammingDistance: dup.hammingDistance,
          matchedPropertyCode: dup.matchedPropertyCode,
          matchedGalleryUid: dup.matchedGalleryUid,
          matchedImageUrl: dup.matchedImageUrl,
          message: `Duplicate rejected (${dup.method}, ${dup.similarityPct}% match with ${dup.matchedPropertyCode || 'existing property'}). Please upload a unique replacement photograph.`,
        });
        continue;
      }

      const assignedSlot =
        requestedSlots[i] ||
        missingQueue.shift() ||
        MANDATORY_IMAGE_CATEGORIES[nextSortOrder % MANDATORY_IMAGE_CATEGORIES.length];

      const imgUid = generateImageUid();
      const ins = db
        .prepare(`
          INSERT INTO property_images (
            image_uid, gallery_uid, property_id, category_slot, storage_key, cdn_url, thumb_key, thumbnail_url,
            original_filename, mime_type, file_size_bytes, width, height, sha256_hash, perceptual_hash,
            sort_order, approval_status, license_source
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Approved', ?)
        `)
        .run(
          imgUid,
          prop.gallery_uid,
          prop.id,
          assignedSlot,
          outcome.stored.storageKey,
          outcome.stored.cdnUrl,
          outcome.stored.thumbKey,
          outcome.stored.thumbnailUrl,
          file.originalname,
          outcome.fingerprint.mimeType,
          outcome.fingerprint.fileSizeBytes,
          outcome.fingerprint.width,
          outcome.fingerprint.height,
          outcome.fingerprint.sha256,
          outcome.fingerprint.perceptualHash,
          nextSortOrder++,
          licenseSource
        );

      uploaded.push(db.prepare('SELECT * FROM property_images WHERE id = ?').get(Number(ins.lastInsertRowid)) as Record<string, unknown>);
    } catch (err) {
      errors.push({ filename: file.originalname, error: (err as Error).message });
    }
  }

  const updatedGallery = recalculateGalleryStats(propId);

  // Move from Pending Images -> Pending Review automatically once 10 unique categories are complete
  if (updatedGallery.canPublish) {
    db.prepare(
      `UPDATE properties SET approval_status = CASE WHEN approval_status = 'Pending Images' THEN 'Pending Review' ELSE approval_status END, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
    ).run(propId);
  }

  invalidateMarketplaceCaches();

  const statusCode = uploaded.length > 0 ? 201 : rejectedDuplicates.length > 0 ? 409 : 400;
  res.status(statusCode).json({
    uploaded,
    rejectedDuplicates,
    errors,
    gallery: updatedGallery,
    message:
      rejectedDuplicates.length > 0 && uploaded.length === 0
        ? `${rejectedDuplicates.length} duplicate photograph(s) detected and rejected. Please upload unique replacement photographs.`
        : `Uploaded ${uploaded.length} unique photograph(s)${rejectedDuplicates.length > 0 ? ` (${rejectedDuplicates.length} duplicate(s) rejected)` : ''}. Gallery now has ${updatedGallery.approvedCount}/${MIN_REQUIRED_UNIQUE_IMAGES} unique photos.`,
  });
});

app.patch('/api/properties/:id/gallery/reorder', requireAuth, (req: AuthedRequest, res) => {
  const propId = Number(req.params.id);
  const items = req.body.items as { id: number; sort_order: number; category_slot?: string }[] | undefined;
  if (!Array.isArray(items)) {
    res.status(400).json({ error: 'Provide an items array with id and sort_order.' });
    return;
  }
  const stmt = db.prepare('UPDATE property_images SET sort_order = ?, category_slot = COALESCE(?, category_slot) WHERE id = ? AND property_id = ?');
  for (const item of items) {
    stmt.run(Number(item.sort_order), item.category_slot ?? null, Number(item.id), propId);
  }
  const gallery = recalculateGalleryStats(propId);
  invalidateMarketplaceCaches();
  res.json({ gallery });
});

app.delete('/api/properties/:id/gallery/:imageId', requireAuth, (req: AuthedRequest, res) => {
  const propId = Number(req.params.id);
  const imageId = Number(req.params.imageId);
  const img = db
    .prepare('SELECT id, storage_key, thumb_key, property_id FROM property_images WHERE id = ? AND property_id = ?')
    .get(imageId, propId) as { id: number; storage_key: string; thumb_key: string; property_id: number } | undefined;
  if (!img) {
    res.status(404).json({ error: 'Image not found in this property gallery.' });
    return;
  }
  db.prepare('DELETE FROM property_images WHERE id = ?').run(imageId);
  deleteStoredObject(img.storage_key, img.thumb_key);
  const gallery = recalculateGalleryStats(propId);
  invalidateMarketplaceCaches();
  res.json({ ok: true, gallery });
});

// Media upload for optional Video, Floor Plan, 3D Model (.glb/.gltf)
app.post('/api/uploads/media', requireAuth, uploadMedia.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No media file provided.' });
    return;
  }
  res.status(201).json({ url: `/uploads/${req.file.filename}`, filename: req.file.filename, mimetype: req.file.mimetype });
});

// ---------------- DUPLICATE IMAGE REPORTS & BULK DATA IMPORT SYSTEM ----------------
app.get('/api/admin/duplicate-reports', requireAuth, requireStaff, (_req, res) => {
  const reports = db
    .prepare(
      `SELECT d.*, p.code as attempted_property_code, p.title as attempted_property_title
       FROM duplicate_image_reports d
       LEFT JOIN properties p ON p.id = d.attempted_property_id
       ORDER BY d.id DESC LIMIT 100`
    )
    .all();
  res.json({ reports });
});

app.patch('/api/admin/duplicate-reports/:id', requireAuth, requireStaff, (req, res) => {
  const status = String(req.body.resolution_status || 'Reviewed');
  db.prepare('UPDATE duplicate_image_reports SET resolution_status = ? WHERE id = ?').run(status, Number(req.params.id));
  res.json({ ok: true });
});

app.get('/api/admin/imports/template.csv', (_req, res) => {
  const csv = [
    'property_code,external_source_id,title,super_category,category,listing_type,price,rent_price,address,city,locality,state,pin_code,bedrooms,bathrooms,sqft,lot_area,furnishing,construction_status,rera_id,description,amenities,broker_name',
    '#6101,PARTNER-101,Villa Aurelia Palm Vista,Residential,Luxury Villas,For Sale,6850000,32000,"1420 Palm Crest Road, Beverly Hills, CA 90210",Beverly Hills,Trousdale Estates,California,90210,5,6,6100,0.82 Acres,Furnished,Ready to Move,AUR-RERA-2026-6101,"Architectural limestone villa with cantilevered pool terrace, travertine salon, and smart home automation.","Infinity Pool|Smart Lighting|Private Garden",Elena Vance',
  ].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="aurelia-property-import-template.csv"');
  res.send(csv);
});

app.post('/api/admin/imports/file', requireAuth, requireStaff, uploadImportMemory.single('file'), (req: AuthedRequest, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Please upload a CSV, Excel (.xlsx/.xls), or JSON property file.' });
    return;
  }
  try {
    const parsed = parseImportFileBuffer(req.file.buffer, req.file.originalname);
    if (parsed.rows.length === 0) {
      res.status(400).json({ error: 'The uploaded file contains 0 property rows.' });
      return;
    }
    const job = startBackgroundImportJob({
      sourceType: parsed.sourceType,
      sourceName: req.file.originalname,
      rows: parsed.rows,
      createdBy: req.user!.email,
      userId: req.user!.id,
      externalSource: `upload_${parsed.sourceType.toLowerCase()}`,
    });
    res.status(202).json({ job, message: `Background import started for ${parsed.rows.length} rows.` });
  } catch (err) {
    res.status(400).json({ error: `Failed to parse import file: ${(err as Error).message}` });
  }
});

app.post('/api/admin/imports/api-feed', requireAuth, requireStaff, (req: AuthedRequest, res) => {
  const { partner_name, authorization_confirmed, properties } = req.body;
  if (!authorization_confirmed) {
    res.status(400).json({ error: 'Explicit licensing/partner authorization confirmation is required before ingesting external API feeds.' });
    return;
  }
  if (String(partner_name || '').toLowerCase().includes('99acres')) {
    res.status(403).json({ error: 'Unauthorized 99acres content ingestion is strictly prohibited.' });
    return;
  }
  if (!Array.isArray(properties) || properties.length === 0) {
    res.status(400).json({ error: 'Provide a non-empty properties array from your authorized partner feed.' });
    return;
  }
  const job = startBackgroundImportJob({
    sourceType: 'Authorized API',
    sourceName: String(partner_name || 'Authorized Partner Feed'),
    rows: properties,
    createdBy: req.user!.email,
    userId: req.user!.id,
    externalSource: String(partner_name || 'partner_api').toLowerCase().replace(/[^a-z0-9]+/g, '_'),
  });
  res.status(202).json({ job, message: `Authorized API feed ingestion queued for ${properties.length} records.` });
});

app.get('/api/admin/imports', requireAuth, requireStaff, (_req, res) => {
  res.json({ jobs: db.prepare('SELECT * FROM import_jobs ORDER BY id DESC LIMIT 50').all() });
});

app.get('/api/admin/imports/:jobId', requireAuth, requireStaff, (req, res) => {
  const jobId = Number(req.params.jobId);
  const job = db.prepare('SELECT * FROM import_jobs WHERE id = ?').get(jobId);
  if (!job) {
    res.status(404).json({ error: 'Import job not found.' });
    return;
  }
  const errors = db.prepare('SELECT * FROM import_job_errors WHERE job_id = ? ORDER BY row_number ASC LIMIT 200').all(jobId);
  res.json({ job, errors });
});

app.get('/api/admin/imports/:jobId/errors.csv', requireAuth, requireStaff, (req, res) => {
  const jobId = Number(req.params.jobId);
  const rows = db.prepare('SELECT row_number, error_code, error_message, raw_row_json FROM import_job_errors WHERE job_id = ? ORDER BY row_number ASC').all(jobId) as {
    row_number: number;
    error_code: string;
    error_message: string;
    raw_row_json: string;
  }[];
  const header = 'row_number,error_code,error_message,raw_row_json';
  const body = rows.map(
    (r) => `${r.row_number},"${r.error_code}","${r.error_message.replace(/"/g, '""')}","${r.raw_row_json.replace(/"/g, '""')}"`
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="aurelia-import-errors-job-${jobId}.csv"`);
  res.send([header, ...body].join('\n'));
});

// ---------------- PROPERTIES MARKETPLACE (200K+ PAGINATION, CACHING, AI SEARCH, CRUD) ----------------
const propertySchema = z.object({
  code: z.string().optional(),
  title: z.string().min(2, 'Property name is required'),
  subtitle: z.string().min(2).optional().default('Luxury Property'),
  description: z.string().min(15, 'Description must be at least 15 characters'),
  price: z.coerce.number().positive('Price must be a valid positive number'),
  rent_price: z.coerce.number().min(0).optional().default(0),
  deposit_amount: z.coerce.number().min(0).optional().default(0),
  lease_term: z.string().optional().default('12 Months'),
  maintenance_charges: z.coerce.number().min(0).optional().default(0),
  location: z.string().min(4, 'Complete address is required'),
  city: z.string().min(2, 'City is required'),
  locality: z.string().min(2, 'Locality is required'),
  state: z.string().optional().default(''),
  pin_code: z.string().optional().default(''),
  category: z.string().min(2),
  super_category: z.string().optional().default('Residential'),
  listing_type: z.string().default('For Sale'),
  bedrooms: z.coerce.number().int().min(0).default(0),
  bathrooms: z.coerce.number().int().min(0).default(0),
  balconies: z.coerce.number().int().min(0).optional().default(2),
  floors: z.coerce.number().int().min(0).optional().default(2),
  floor_number: z.string().optional().default('Ground + 1'),
  parking_spaces: z.coerce.number().int().min(0).optional().default(2),
  sqft: z.coerce.number().int().min(0).default(0),
  carpet_area: z.coerce.number().int().min(0).optional().default(0),
  lot_area: z.string().optional().default(''),
  property_age: z.string().optional().default('New Construction'),
  facing: z.string().optional().default('East'),
  furnishing: z.string().optional().default('Furnished'),
  construction_status: z.string().optional().default('Ready to Move'),
  possession_date: z.string().optional().default('Immediate'),
  ownership_type: z.string().optional().default('Freehold'),
  rera_id: z.string().optional().default(''),
  rera_registered: z.boolean().optional().default(true),
  owner_listed: z.boolean().optional().default(false),
  verified: z.boolean().optional().default(false),
  premium: z.boolean().optional().default(true),
  approval_status: z.enum(['Draft', 'Pending Images', 'Pending Review', 'Approved', 'Published', 'Archived']).optional(),
  status: z.enum(['Available', 'Under Offer', 'Sold', 'Reserved', 'Rented', 'Archived']).default('Available'),
  featured: z.boolean().optional().default(false),
  video_url: z.string().optional().default(''),
  floor_plan_url: z.string().optional().default(''),
  model_3d_url: z.string().optional().default(''),
  model_3d_preset: z.string().optional().default('villa'),
  amenities: z.array(z.string()).optional().default([]),
  architect: z.string().optional().default('Aurelia Studio'),
  builder_name: z.string().optional().default('Aurelia Developments'),
  year_built: z.coerce.number().int().optional().default(2026),
  broker_name: z.string().optional().default('Elena Vance'),
  owner_contact_permission: z.enum(['public', 'authenticated', 'private']).optional().default('authenticated'),
});

app.get('/api/properties/suggestions', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const cacheKey = `suggestions:${q}`;
  const cached = cacheService.get<Record<string, unknown>>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  const like = `%${q}%`;
  const rows = db
    .prepare(
      `SELECT id, slug, code, title, city, locality, category, super_category FROM properties
       WHERE approval_status = 'Published' AND (LOWER(title) LIKE ? OR LOWER(city) LIKE ? OR LOWER(locality) LIKE ? OR LOWER(category) LIKE ? OR LOWER(code) LIKE ?)
       ORDER BY views_count DESC LIMIT 12`
    )
    .all(like, like, like, like, like) as Record<string, string>[];

  const payload = {
    cities: Array.from(new Set(rows.map((r) => r.city))).slice(0, 5),
    localities: Array.from(new Set(rows.map((r) => `${r.locality}, ${r.city}`))).slice(0, 5),
    properties: rows.slice(0, 6),
  };
  cacheService.set(cacheKey, payload, 20_000);
  res.json(payload);
});

app.post('/api/properties/ai-search', optionalAuth, (req: AuthedRequest, res) => {
  const prompt = String(req.body.query || '').trim();
  const lower = prompt.toLowerCase();
  const extracted: Record<string, string | number | boolean> = {};
  const conditions: string[] = ["approval_status = 'Published'"];
  const params: (string | number)[] = [];

  const bedMatch = lower.match(/(\d+)\s*(?:bhk|bed|bedroom|br)/);
  if (bedMatch) {
    extracted.minBeds = Number(bedMatch[1]);
    conditions.push('bedrooms >= ?');
    params.push(Number(bedMatch[1]));
  }
  const maxM = lower.match(/(?:under|below|max|less than)\s*\$?\s*(\d+(?:\.\d+)?)\s*m/);
  if (maxM) {
    const val = Math.round(parseFloat(maxM[1]) * 1_000_000);
    extracted.maxPrice = val;
    conditions.push('price <= ?');
    params.push(val);
  }
  if (/\b(rent|rental|lease|co-living|pg)\b/.test(lower)) {
    extracted.intent = 'rent';
    conditions.push("(listing_type IN ('For Rent', 'For Lease') OR super_category = 'Rental' OR rent_price > 0)");
  } else if (/\b(commercial|office|showroom|shop|retail|warehouse)\b/.test(lower)) {
    extracted.super_category = 'Commercial';
    conditions.push("super_category = 'Commercial'");
  }
  for (const [rx, label] of [
    [/villa/, 'Villa'],
    [/penthouse/, 'Penthouse'],
    [/mansion/, 'Mansion'],
    [/bungalow/, 'Bungalow'],
    [/apartment|flat/, 'Apartment'],
    [/duplex/, 'Duplex'],
    [/triplex/, 'Triplex'],
    [/office/, 'Office'],
  ] as [RegExp, string][]) {
    if (rx.test(lower)) {
      extracted.propertyType = label;
      conditions.push('(LOWER(category) LIKE ? OR LOWER(title) LIKE ?)');
      params.push(`%${label.toLowerCase()}%`, `%${label.toLowerCase()}%`);
      break;
    }
  }
  for (const c of ['beverly hills', 'los angeles', 'malibu', 'new york', 'london', 'zurich', 'dubai']) {
    if (lower.includes(c)) {
      extracted.city = c;
      conditions.push('(LOWER(city) LIKE ? OR LOWER(location) LIKE ?)');
      params.push(`%${c}%`, `%${c}%`);
      break;
    }
  }
  if (lower.includes('verified')) {
    extracted.verified = true;
    conditions.push('verified = 1');
  }
  if (lower.includes('pool')) {
    extracted.amenity = 'Pool';
    conditions.push("LOWER(amenities_json) LIKE '%pool%'");
  }
  if (Object.keys(extracted).length === 0 && lower.length > 0) {
    const q = `%${lower}%`;
    conditions.push('(LOWER(title) LIKE ? OR LOWER(location) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category) LIKE ?)');
    params.push(q, q, q, q);
  }

  const rows = db
    .prepare(`SELECT * FROM properties WHERE ${conditions.join(' AND ')} ORDER BY featured DESC, views_count DESC LIMIT 24`)
    .all(...params) as Record<string, unknown>[];

  res.json({
    query: prompt,
    extractedFilters: extracted,
    properties: rows.map((r) => hydratePropertyRow(r, Boolean(req.user))),
    total: rows.length,
  });
});

app.get('/api/properties', optionalAuth, (req: AuthedRequest, res) => {
  const {
    search, intent, super_category, category, city, locality, project_name, status, listing_type,
    minPrice, maxPrice, minBeds, minBaths, minArea, maxArea, furnishing, construction_status,
    property_age, parking, amenity, ready_to_move, rera_registered, owner_listed, verified, premium,
    featured, approval_status, include_unapproved, missing_images_only, sort, page, limit,
  } = req.query;

  const isStaff = Boolean(req.user && ['admin', 'agent'].includes(req.user.role));
  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 24));
  const offset = (pageNum - 1) * pageSize;

  // Serve public marketplace queries from cache when possible
  const cacheKey = !isStaff ? `props:${JSON.stringify(req.query)}` : '';
  if (cacheKey) {
    const cached = cacheService.get<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.json({ ...cached, cached: true });
      return;
    }
  }

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (!(include_unapproved === 'true' && isStaff)) {
    if (approval_status && isStaff) {
      conditions.push('approval_status = ?');
      params.push(String(approval_status));
    } else {
      conditions.push("approval_status = 'Published'");
    }
  } else if (approval_status && approval_status !== 'All') {
    conditions.push('approval_status = ?');
    params.push(String(approval_status));
  }

  if (missing_images_only === 'true' && isStaff) {
    conditions.push(`id IN (SELECT property_id FROM property_galleries WHERE approved_image_count < ${MIN_REQUIRED_UNIQUE_IMAGES} OR has_all_mandatory = 0)`);
  }

  if (search && String(search).trim()) {
    const q = `%${String(search).trim()}%`;
    conditions.push('(title LIKE ? OR code LIKE ? OR property_uid LIKE ? OR location LIKE ? OR city LIKE ? OR locality LIKE ? OR category LIKE ?)');
    params.push(q, q, q, q, q, q, q);
  }
  if (intent === 'buy') conditions.push("(listing_type = 'For Sale' OR super_category IN ('Residential', 'Commercial', 'New Projects'))");
  else if (intent === 'rent') conditions.push("(listing_type IN ('For Rent', 'For Lease') OR super_category = 'Rental' OR rent_price > 0)");
  else if (intent === 'commercial') conditions.push("super_category = 'Commercial'");
  else if (intent === 'residential') conditions.push("super_category = 'Residential'");
  else if (intent === 'new_projects') conditions.push("(super_category = 'New Projects' OR construction_status IN ('Upcoming', 'Under Construction', 'Newly Launched', 'New Launch'))");

  if (super_category && super_category !== 'All') { conditions.push('super_category = ?'); params.push(String(super_category)); }
  if (category && category !== 'All') { conditions.push('LOWER(category) = LOWER(?)'); params.push(String(category)); }
  if (city && city !== 'All' && String(city).trim()) { conditions.push('LOWER(city) LIKE LOWER(?)'); params.push(`%${String(city).trim()}%`); }
  if (locality && String(locality).trim()) { conditions.push('(LOWER(locality) LIKE LOWER(?) OR LOWER(location) LIKE LOWER(?))'); params.push(`%${String(locality).trim()}%`, `%${String(locality).trim()}%`); }
  if (project_name && String(project_name).trim()) { conditions.push('(LOWER(title) LIKE LOWER(?) OR LOWER(builder_name) LIKE LOWER(?))'); params.push(`%${String(project_name).trim()}%`, `%${String(project_name).trim()}%`); }
  if (status && status !== 'All') { conditions.push('status = ?'); params.push(String(status)); }
  if (listing_type && listing_type !== 'All') { conditions.push('listing_type = ?'); params.push(String(listing_type)); }
  if (minPrice && Number(minPrice) > 0) { conditions.push('price >= ?'); params.push(Number(minPrice)); }
  if (maxPrice && Number(maxPrice) > 0) { conditions.push('price <= ?'); params.push(Number(maxPrice)); }
  if (minBeds && Number(minBeds) > 0) { conditions.push('bedrooms >= ?'); params.push(Number(minBeds)); }
  if (minBaths && Number(minBaths) > 0) { conditions.push('bathrooms >= ?'); params.push(Number(minBaths)); }
  if (minArea && Number(minArea) > 0) { conditions.push('sqft >= ?'); params.push(Number(minArea)); }
  if (maxArea && Number(maxArea) > 0) { conditions.push('sqft <= ?'); params.push(Number(maxArea)); }
  if (furnishing && furnishing !== 'All') { conditions.push('furnishing = ?'); params.push(String(furnishing)); }
  if (construction_status && construction_status !== 'All') { conditions.push('construction_status = ?'); params.push(String(construction_status)); }
  if (property_age && property_age !== 'All') { conditions.push('property_age = ?'); params.push(String(property_age)); }
  if (parking && Number(parking) > 0) { conditions.push('parking_spaces >= ?'); params.push(Number(parking)); }
  if (amenity && String(amenity).trim()) { conditions.push('LOWER(amenities_json) LIKE LOWER(?)'); params.push(`%${String(amenity).trim()}%`); }
  if (ready_to_move === 'true') conditions.push("construction_status = 'Ready to Move'");
  if (rera_registered === 'true') conditions.push('rera_registered = 1');
  if (owner_listed === 'true') conditions.push('owner_listed = 1');
  if (verified === 'true') conditions.push('verified = 1');
  if (premium === 'true') conditions.push('premium = 1');
  if (featured === 'true') conditions.push('featured = 1');

  let orderBy = 'id DESC';
  if (sort === 'oldest') orderBy = 'id ASC';
  else if (sort === 'price_desc') orderBy = 'price DESC';
  else if (sort === 'price_asc') orderBy = 'price ASC';
  else if (sort === 'popular') orderBy = 'views_count DESC';
  else if (sort === 'sqft_desc') orderBy = 'sqft DESC';

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const total = (db.prepare(`SELECT COUNT(*) as c FROM properties ${whereClause}`).get(...params) as { c: number }).c;
  const rows = db
    .prepare(`SELECT * FROM properties ${whereClause} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .all(...params, pageSize, offset) as Record<string, unknown>[];

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const payload = {
    properties: rows.map((r) => hydratePropertyRow(r, Boolean(req.user))),
    total,
    page: pageNum,
    limit: pageSize,
    totalPages,
    hasNextPage: pageNum < totalPages,
    hasPrevPage: pageNum > 1,
    cached: false,
  };
  if (cacheKey) cacheService.set(cacheKey, payload, 25_000);
  res.json(payload);
});

app.get('/api/properties/:idOrSlug', optionalAuth, (req: AuthedRequest, res) => {
  const key = String(req.params.idOrSlug);
  const row = (
    /^\d+$/.test(key)
      ? db.prepare('SELECT * FROM properties WHERE id = ?').get(Number(key))
      : db.prepare('SELECT * FROM properties WHERE LOWER(slug) = LOWER(?) OR LOWER(code) = LOWER(?) OR LOWER(property_uid) = LOWER(?)').get(key, key, key)
  ) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }

  db.prepare('UPDATE properties SET views_count = views_count + 1 WHERE id = ?').run(Number(row.id));
  const reviews = db.prepare('SELECT * FROM property_reviews WHERE property_id = ? ORDER BY id DESC').all(Number(row.id));
  const similarRows = db
    .prepare(`SELECT * FROM properties WHERE id != ? AND approval_status = 'Published' AND (super_category = ? OR city = ?) ORDER BY featured DESC LIMIT 4`)
    .all(Number(row.id), String(row.super_category), String(row.city)) as Record<string, unknown>[];

  res.json({
    property: hydratePropertyRow({ ...row, views_count: Number(row.views_count || 0) + 1 }, Boolean(req.user)),
    reviews,
    similar: similarRows.map((r) => hydratePropertyRow(r, Boolean(req.user))),
    booking_percentage: Number(getSetting('booking_percentage', '10')),
  });
});

app.post('/api/properties', requireAuth, (req: AuthedRequest, res) => {
  const parsed = propertySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid property payload.' });
    return;
  }
  const d = parsed.data;

  // Duplicate property check BEFORE creating record
  const duplicate = findDuplicateProperty({
    code: d.code,
    address: d.location,
    city: d.city,
    locality: d.locality,
    title: d.title,
  });
  if (duplicate) {
    res.status(409).json({ error: `Duplicate property blocked: ${duplicate.reason}.`, existing: duplicate.match });
    return;
  }

  const maxIdRow = db.prepare('SELECT MAX(id) as maxId FROM properties').get() as { maxId: number | null };
  const generatedCode = d.code && d.code.trim() ? d.code.trim() : `#${5001 + (maxIdRow.maxId || 0)}`;
  const pUid = generatePropertyUid();
  const gUid = generateGalleryUid();
  const oaUid = generateOwnerAgentUid(['admin', 'agent'].includes(req.user!.role) ? 'AGT' : 'OWN');
  const slug = `${buildPropertySlug(d.title, d.city, generatedCode)}-${crypto.randomBytes(2).toString('hex')}`;
  const dedupFp = computePropertyDedupFingerprint(d.location, d.city, d.locality);

  // New property starts with 0 gallery photos -> MUST start in Draft or Pending Images (NEVER Published with < 10 unique images!)
  const initialStatus = d.approval_status === 'Draft' ? 'Draft' : 'Pending Images';

  const neighborhoodJson = JSON.stringify({
    description: `${d.locality} in ${d.city} offers refined architectural living with strong connectivity to landmarks, schools, and medical centers.`,
    landmarks: [`${d.locality} Promenade (0.9 km)`],
    schools: [`${d.city} International School (1.6 km)`],
    hospitals: [`${d.city} Sovereign Medical Center (2.2 km)`],
    transportation: [`Central Metro & Express Corridor (1.2 km)`, `International Airport (25 mins)`],
    distances: [
      { label: 'Airport', distance: '19 km (25 min)' },
      { label: 'Hospital', distance: '2.2 km (6 min)' },
      { label: 'School', distance: '1.6 km (5 min)' },
      { label: 'Transit Hub', distance: '1.2 km (4 min)' },
    ],
  });

  const result = db
    .prepare(`
      INSERT INTO properties (
        property_uid, code, slug, gallery_uid, owner_agent_uid, external_source, dedup_fingerprint,
        title, subtitle, description, price, rent_price, deposit_amount, lease_term, maintenance_charges,
        location, city, locality, state, pin_code, category, super_category, listing_type,
        bedrooms, bathrooms, balconies, floors, floor_number, parking_spaces, sqft, carpet_area, lot_area,
        property_age, facing, furnishing, construction_status, possession_date, ownership_type,
        rera_id, rera_registered, owner_listed, verified, premium, approval_status, status, featured,
        video_url, floor_plan_url, model_3d_url, model_3d_preset, amenities_json, neighborhood_json,
        architect, builder_name, year_built, broker_name, owner_name, owner_email, owner_contact_permission, created_by
      ) VALUES (
        ?, ?, ?, ?, ?, 'direct', ?,
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?
      )
    `)
    .run(
      pUid, generatedCode, slug, gUid, oaUid, dedupFp,
      d.title, d.subtitle || `${d.category} ${d.listing_type}`, d.description, d.price, d.rent_price, d.deposit_amount, d.lease_term, d.maintenance_charges,
      d.location, d.city, d.locality, d.state, d.pin_code, d.category, d.super_category, d.listing_type,
      d.bedrooms, d.bathrooms, d.balconies, d.floors, d.floor_number, d.parking_spaces, d.sqft, d.carpet_area || Math.round(d.sqft * 0.86), d.lot_area,
      d.property_age, d.facing, d.furnishing, d.construction_status, d.possession_date, d.ownership_type,
      d.rera_id || `AUR-RERA-2026-${generatedCode.replace('#', '')}`, d.rera_registered ? 1 : 0, ['admin', 'agent'].includes(req.user!.role) ? (d.owner_listed ? 1 : 0) : 1,
      0, d.premium ? 1 : 0, initialStatus, d.status, 0,
      d.video_url, d.floor_plan_url, d.model_3d_url, d.model_3d_preset, JSON.stringify(d.amenities), neighborhoodJson,
      d.architect, d.builder_name, d.year_built, d.broker_name, req.user!.name, req.user!.email, d.owner_contact_permission, req.user!.id
    );

  const propId = Number(result.lastInsertRowid);
  db.prepare(`INSERT INTO property_galleries (gallery_uid, property_id, approved_image_count, has_all_mandatory) VALUES (?, ?, 0, 0)`).run(gUid, propId);

  invalidateMarketplaceCaches();
  logActivity('property', `Created ${generatedCode} (${initialStatus})`, `${d.title} — Gallery ${gUid} created; requires 10 unique photographs before publishing.`, req.user!.name, generatedCode);

  const created = db.prepare('SELECT * FROM properties WHERE id = ?').get(propId) as Record<string, unknown>;
  res.status(201).json({ property: hydratePropertyRow(created, true) });
});

app.put('/api/properties/:id', requireAuth, requireStaff, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM properties WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const parsed = propertySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid property payload.' });
    return;
  }
  const d = parsed.data;

  // Enforce 10-unique-image gate if attempting to publish
  const gallery = getPropertyGalleryDetails(id);
  if (d.approval_status === 'Published' && !gallery.canPublish) {
    res.status(422).json({
      error: `Cannot publish ${existing.code}: requires at least ${MIN_REQUIRED_UNIQUE_IMAGES} unique photographs covering all 10 mandatory categories. Currently ${gallery.approvedCount}/10 (Missing: ${gallery.missingCategories.slice(0, 4).join(', ')}).`,
      gallery,
    });
    return;
  }

  const nextApproval = d.approval_status || String(existing.approval_status);
  db.prepare(`
    UPDATE properties SET
      title = ?, subtitle = ?, description = ?, price = ?, rent_price = ?, deposit_amount = ?,
      location = ?, city = ?, locality = ?, category = ?, super_category = ?, listing_type = ?,
      bedrooms = ?, bathrooms = ?, sqft = ?, lot_area = ?, furnishing = ?, construction_status = ?,
      status = ?, featured = ?, verified = ?, approval_status = ?,
      video_url = ?, floor_plan_url = ?, model_3d_url = ?, amenities_json = ?,
      architect = ?, year_built = ?, broker_name = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    d.title, d.subtitle, d.description, d.price, d.rent_price, d.deposit_amount,
    d.location, d.city, d.locality, d.category, d.super_category, d.listing_type,
    d.bedrooms, d.bathrooms, d.sqft, d.lot_area, d.furnishing, d.construction_status,
    d.status, d.featured ? 1 : 0, d.verified ? 1 : 0, nextApproval,
    d.video_url, d.floor_plan_url, d.model_3d_url, JSON.stringify(d.amenities),
    d.architect, d.year_built, d.broker_name, id
  );

  invalidateMarketplaceCaches();
  const updated = db.prepare('SELECT * FROM properties WHERE id = ?').get(id) as Record<string, unknown>;
  res.json({ property: hydratePropertyRow(updated, true) });
});

app.patch('/api/properties/:id/admin-flags', requireAuth, requireStaff, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM properties WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const { approval_status, verified, featured, status, price, broker_name } = req.body;

  if (approval_status === 'Published') {
    const gallery = getPropertyGalleryDetails(id);
    if (!gallery.canPublish) {
      res.status(422).json({
        error: `Publish blocked for ${existing.code}: property has ${gallery.approvedCount}/${MIN_REQUIRED_UNIQUE_IMAGES} unique photographs. Missing categories: ${gallery.missingCategories.join(', ')}.`,
        gallery,
      });
      return;
    }
  }

  db.prepare(`
    UPDATE properties SET
      approval_status = COALESCE(?, approval_status),
      verified = COALESCE(?, verified),
      featured = COALESCE(?, featured),
      status = COALESCE(?, status),
      price = COALESCE(?, price),
      broker_name = COALESCE(?, broker_name),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    approval_status ?? null,
    verified !== undefined ? (verified ? 1 : 0) : null,
    featured !== undefined ? (featured ? 1 : 0) : null,
    status ?? null,
    price !== undefined ? Number(price) : null,
    broker_name ?? null,
    id
  );
  invalidateMarketplaceCaches();
  const updated = db.prepare('SELECT * FROM properties WHERE id = ?').get(id) as Record<string, unknown>;
  logActivity('property', `Admin updated ${existing.code}`, `Approval: ${updated.approval_status} • Status: ${updated.status}`, req.user!.name, String(existing.code));
  res.json({ property: hydratePropertyRow(updated, true) });
});

app.delete('/api/properties/:id', requireAuth, requireStaff, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT code, title FROM properties WHERE id = ?').get(id) as { code: string; title: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const imgs = db.prepare('SELECT storage_key, thumb_key FROM property_images WHERE property_id = ?').all(id) as { storage_key: string; thumb_key: string }[];
  for (const im of imgs) deleteStoredObject(im.storage_key, im.thumb_key);
  db.prepare('DELETE FROM properties WHERE id = ?').run(id);
  invalidateMarketplaceCaches();
  logActivity('property', `Removed property ${existing.code}`, `${existing.title} and its independent gallery deleted.`, req.user!.name, existing.code);
  res.json({ ok: true });
});

app.post('/api/properties/bulk', requireAuth, requireStaff, (req: AuthedRequest, res) => {
  const { ids, action, status, priceAdjustmentPct, broker_name, category } = req.body as {
    ids?: number[];
    action?: string;
    status?: string;
    priceAdjustmentPct?: number;
    broker_name?: string;
    category?: string;
  };
  if (!Array.isArray(ids) || ids.length === 0) {
    res.status(400).json({ error: 'Select at least one property for bulk action.' });
    return;
  }
  const cleanIds = ids.map(Number).filter((n) => Number.isFinite(n));
  const placeholders = cleanIds.map(() => '?').join(',');

  if (action === 'delete') {
    const imgs = db.prepare(`SELECT storage_key, thumb_key FROM property_images WHERE property_id IN (${placeholders})`).all(...cleanIds) as { storage_key: string; thumb_key: string }[];
    for (const im of imgs) deleteStoredObject(im.storage_key, im.thumb_key);
    db.prepare(`DELETE FROM properties WHERE id IN (${placeholders})`).run(...cleanIds);
    invalidateMarketplaceCaches();
    res.json({ ok: true, affected: cleanIds.length });
    return;
  }

  if (action === 'publish') {
    let published = 0;
    const blocked: { id: number; reason: string }[] = [];
    for (const id of cleanIds) {
      const g = getPropertyGalleryDetails(id);
      if (g.canPublish) {
        db.prepare(`UPDATE properties SET approval_status = 'Published', verified = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(id);
        published++;
      } else {
        blocked.push({ id, reason: `${g.approvedCount}/10 unique photos` });
      }
    }
    invalidateMarketplaceCaches();
    res.json({ ok: true, published, blocked });
    return;
  }

  if (action === 'approve') {
    db.prepare(`UPDATE properties SET approval_status = 'Approved', verified = 1, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`).run(...cleanIds);
    invalidateMarketplaceCaches();
    res.json({ ok: true, affected: cleanIds.length });
    return;
  }

  if (action === 'status' && status && ['Available', 'Under Offer', 'Sold', 'Reserved', 'Rented', 'Archived'].includes(status)) {
    db.prepare(`UPDATE properties SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`).run(status, ...cleanIds);
    invalidateMarketplaceCaches();
    res.json({ ok: true, affected: cleanIds.length });
    return;
  }

  if (action === 'bulk_edit') {
    if (priceAdjustmentPct && Number.isFinite(priceAdjustmentPct)) {
      const factor = 1 + priceAdjustmentPct / 100;
      db.prepare(`UPDATE properties SET price = ROUND(price * ?), updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`).run(factor, ...cleanIds);
    }
    if (broker_name) {
      db.prepare(`UPDATE properties SET broker_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`).run(broker_name, ...cleanIds);
    }
    if (category) {
      db.prepare(`UPDATE properties SET category = ?, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`).run(category, ...cleanIds);
    }
    invalidateMarketplaceCaches();
    res.json({ ok: true, affected: cleanIds.length });
    return;
  }

  res.status(400).json({ error: 'Unsupported bulk action.' });
});

app.post('/api/properties/:id/reviews', optionalAuth, (req: AuthedRequest, res) => {
  const propertyId = Number(req.params.id);
  const authorName = String(req.body.author_name || req.user?.name || '').trim();
  const rating = Math.max(1, Math.min(5, Number(req.body.rating || 5)));
  const comment = String(req.body.comment || '').trim();
  if (!authorName || comment.length < 5) {
    res.status(400).json({ error: 'Name and a brief review comment are required.' });
    return;
  }
  const r = db
    .prepare(`INSERT INTO property_reviews (property_id, author_name, author_role, rating, comment) VALUES (?, ?, ?, ?, ?)`)
    .run(propertyId, authorName, req.user ? 'Verified Member' : 'Property Visitor', rating, comment);
  res.status(201).json({ review: db.prepare('SELECT * FROM property_reviews WHERE id = ?').get(Number(r.lastInsertRowid)) });
});

// ---------------- SEPARATE PROPERTY BOOKING SYSTEM (SERVER-VERIFIED PAYMENT) ----------------
const createBookingSchema = z.object({
  property_id: z.coerce.number().int().positive(),
  customer_name: z.string().min(2),
  phone: z.string().min(7),
  whatsapp: z.string().min(7),
  email: z.string().email(),
  address: z.string().min(5),
  city: z.string().min(2),
  state: z.string().min(2),
  pin_code: z.string().min(3),
  consent_accepted: z.literal(true),
  notes: z.string().optional().default(''),
});

app.post('/api/bookings', optionalAuth, (req: AuthedRequest, res) => {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid booking details.' });
    return;
  }
  const d = parsed.data;
  const prop = db.prepare('SELECT * FROM properties WHERE id = ?').get(d.property_id) as Record<string, unknown> | undefined;
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const totalPrice = Number(prop.price);
  const bookingPct = Number(getSetting('booking_percentage', '10'));
  const bookingAmount = Math.round((totalPrice * bookingPct) / 100);
  const remainingAmount = totalPrice - bookingAmount;
  const bookingCode = `AUR-BK-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;

  const result = db
    .prepare(`
      INSERT INTO property_bookings (
        booking_code, property_id, property_code, property_title, property_type, property_location,
        user_id, customer_name, phone, whatsapp, email, address, city, state, pin_code,
        total_price, booking_percentage, booking_amount, remaining_amount,
        consent_accepted, payment_status, booking_status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'Pending Payment', 'Pending Payment', ?)
    `)
    .run(bookingCode, Number(prop.id), String(prop.code), String(prop.title), String(prop.category), String(prop.location), req.user?.id || null, d.customer_name, d.phone, d.whatsapp, d.email.toLowerCase(), d.address, d.city, d.state, d.pin_code, totalPrice, bookingPct, bookingAmount, remainingAmount, d.notes);

  res.status(201).json({ booking: db.prepare('SELECT * FROM property_bookings WHERE id = ?').get(Number(result.lastInsertRowid)) });
});

app.post('/api/bookings/:id/confirm-payment', optionalAuth, (req: AuthedRequest, res) => {
  const bookingId = Number(req.params.id);
  const booking = db.prepare('SELECT * FROM property_bookings WHERE id = ?').get(bookingId) as Record<string, unknown> | undefined;
  if (!booking) { res.status(404).json({ error: 'Booking record not found.' }); return; }
  if (booking.payment_status === 'Paid') { res.json({ booking }); return; }
  const expectedAmount = Number(booking.booking_amount);
  if (Number(req.body.confirmed_amount) !== expectedAmount) {
    res.status(400).json({ error: `Server payment verification failed: expected exact deposit of $${expectedAmount.toLocaleString()}.` });
    return;
  }
  const paymentRef = `PAY-AUR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const methodLabel = `${req.body.payment_method || 'Escrow Card'}${req.body.card_last4 ? ` •••• ${String(req.body.card_last4).slice(-4)}` : ''}`;
  db.prepare(`UPDATE property_bookings SET payment_status = 'Paid', payment_method = ?, payment_reference = ?, payment_verified_at = CURRENT_TIMESTAMP, booking_status = 'Pending Approval', updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(methodLabel, paymentRef, bookingId);
  queueEmailNotification(String(booking.email), `Booking Payment Confirmed — ${booking.booking_code}`, `Verified deposit $${expectedAmount.toLocaleString()} (${paymentRef}).`, 'booking');
  invalidateMarketplaceCaches();
  res.json({ booking: db.prepare('SELECT * FROM property_bookings WHERE id = ?').get(bookingId) });
});

app.get('/api/bookings', requireAuth, (req: AuthedRequest, res) => {
  const isStaff = ['admin', 'agent'].includes(req.user!.role);
  const bookings = isStaff
    ? db.prepare('SELECT * FROM property_bookings ORDER BY id DESC').all()
    : db.prepare('SELECT * FROM property_bookings WHERE user_id = ? OR LOWER(email) = LOWER(?) ORDER BY id DESC').all(req.user!.id, req.user!.email);
  res.json({ bookings });
});

app.patch('/api/bookings/:id/status', requireAuth, requireStaff, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const nextStatus = String(req.body.booking_status || '');
  const existing = db.prepare('SELECT * FROM property_bookings WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) { res.status(404).json({ error: 'Booking not found.' }); return; }
  const payStatus = nextStatus === 'Cancelled' && existing.payment_status === 'Paid' ? 'Refund Initiated' : String(existing.payment_status);
  db.prepare(`UPDATE property_bookings SET booking_status = ?, payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(nextStatus, payStatus, id);
  if (nextStatus === 'Approved') db.prepare(`UPDATE properties SET status = 'Reserved' WHERE id = ?`).run(Number(existing.property_id));
  if (nextStatus === 'Cancelled' || nextStatus === 'Rejected') db.prepare(`UPDATE properties SET status = 'Available' WHERE id = ?`).run(Number(existing.property_id));
  invalidateMarketplaceCaches();
  res.json({ booking: db.prepare('SELECT * FROM property_bookings WHERE id = ?').get(id) });
});

// ---------------- VISITS, ENQUIRIES, CONSULTATIONS, CUSTOMER PORTAL ----------------
app.post('/api/visits', optionalAuth, (req: AuthedRequest, res) => {
  const { property_id, visitor_name, email, phone, whatsapp, visit_date, visit_time, visit_mode, notes } = req.body;
  if (!property_id || !visitor_name || !email || !phone || !visit_date || !visit_time) {
    res.status(400).json({ error: 'All visit scheduling fields are required.' });
    return;
  }
  const prop = db.prepare('SELECT id, code, title, location FROM properties WHERE id = ?').get(Number(property_id)) as { id: number; code: string; title: string; location: string } | undefined;
  if (!prop) { res.status(404).json({ error: 'Property not found.' }); return; }
  const visitCode = `VST-${crypto.randomInt(1000, 9999)}`;
  const r = db
    .prepare(`INSERT INTO property_visits (visit_code, property_id, property_code, property_title, user_id, visitor_name, email, phone, whatsapp, visit_date, visit_time, visit_mode, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(visitCode, prop.id, prop.code, prop.title, req.user?.id || null, visitor_name, String(email).toLowerCase(), phone, whatsapp || phone, visit_date, visit_time, visit_mode || 'In-Person Private Tour', notes || '');
  res.status(201).json({ visit: db.prepare('SELECT * FROM property_visits WHERE id = ?').get(Number(r.lastInsertRowid)) });
});

app.get('/api/visits', requireAuth, (req: AuthedRequest, res) => {
  const isStaff = ['admin', 'agent'].includes(req.user!.role);
  const visits = isStaff
    ? db.prepare('SELECT * FROM property_visits ORDER BY id DESC').all()
    : db.prepare('SELECT * FROM property_visits WHERE user_id = ? OR LOWER(email) = LOWER(?) ORDER BY id DESC').all(req.user!.id, req.user!.email);
  res.json({ visits });
});

app.patch('/api/visits/:id', requireAuth, requireStaff, (req, res) => {
  db.prepare('UPDATE property_visits SET status = ? WHERE id = ?').run(String(req.body.status || 'Completed'), Number(req.params.id));
  res.json({ visit: db.prepare('SELECT * FROM property_visits WHERE id = ?').get(Number(req.params.id)) });
});

app.post('/api/enquiries', optionalAuth, (req: AuthedRequest, res) => {
  const { property_id, enquiry_type, customer_name, email, phone, proposed_amount, lease_duration, message } = req.body;
  if (!property_id || !customer_name || !email || !message) { res.status(400).json({ error: 'Name, email, and message required.' }); return; }
  const prop = db.prepare('SELECT id, code, title, price FROM properties WHERE id = ?').get(Number(property_id)) as { id: number; code: string; title: string; price: number } | undefined;
  if (!prop) { res.status(404).json({ error: 'Property not found.' }); return; }
  const r = db
    .prepare(`INSERT INTO property_enquiries (property_id, property_code, property_title, user_id, enquiry_type, customer_name, email, phone, proposed_amount, lease_duration, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(prop.id, prop.code, prop.title, req.user?.id || null, enquiry_type || 'Buy', customer_name, String(email).toLowerCase(), phone || '', Number(proposed_amount || 0), lease_duration || '', message);
  db.prepare(`INSERT INTO leads (name, email, phone, source, interest_type, property_code, budget_range, message, status, assigned_to) VALUES (?, ?, ?, 'Property Marketplace', ?, ?, ?, ?, 'New', 'Elena Vance')`).run(
    customer_name, String(email).toLowerCase(), phone || '', `${enquiry_type || 'Buy'} — ${prop.title}`, prop.code, `$${prop.price.toLocaleString()}`, message
  );
  res.status(201).json({ enquiry: db.prepare('SELECT * FROM property_enquiries WHERE id = ?').get(Number(r.lastInsertRowid)) });
});

app.post('/api/consultations', (req, res) => {
  const { full_name, email, phone, current_address, consultation_type, preferred_date, preferred_time, estimated_investment, project_description } = req.body;
  if (!full_name || !email || !phone || !preferred_date || !preferred_time || !project_description) {
    res.status(400).json({ error: 'Complete consultation appointment details are required.' });
    return;
  }
  const code = `CNS-${new Date().getFullYear()}-${crypto.randomInt(100, 999)}`;
  const r = db
    .prepare(`INSERT INTO consultations (consultation_code, full_name, email, phone, current_address, consultation_type, preferred_date, preferred_time, estimated_investment, project_description, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled')`)
    .run(code, full_name, String(email).toLowerCase(), phone, current_address || '', consultation_type || 'Residential Interior Design', preferred_date, preferred_time, estimated_investment || '$5M – $10M', project_description);
  res.status(201).json({
    consultation: db.prepare('SELECT * FROM consultations WHERE id = ?').get(Number(r.lastInsertRowid)),
    message: `Consultation ${code} scheduled for ${preferred_date} at ${preferred_time}.`,
  });
});

app.get('/api/consultations', requireAuth, requireStaff, (_req, res) => {
  res.json({ consultations: db.prepare('SELECT * FROM consultations ORDER BY id DESC').all() });
});

app.patch('/api/consultations/:id', requireAuth, requireStaff, (req, res) => {
  db.prepare('UPDATE consultations SET status = COALESCE(?, status) WHERE id = ?').run(req.body.status ?? null, Number(req.params.id));
  res.json({ consultation: db.prepare('SELECT * FROM consultations WHERE id = ?').get(Number(req.params.id)) });
});

app.get('/api/customer/overview', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.id;
  const email = req.user!.email;
  const savedRows = db.prepare(`SELECT p.* FROM properties p INNER JOIN saved_properties s ON s.property_id = p.id WHERE s.user_id = ? ORDER BY s.id DESC`).all(uid) as Record<string, unknown>[];
  const myListings = db.prepare('SELECT * FROM properties WHERE created_by = ? ORDER BY id DESC').all(uid) as Record<string, unknown>[];
  res.json({
    savedProperties: savedRows.map((r) => hydratePropertyRow(r, true)),
    bookings: db.prepare('SELECT * FROM property_bookings WHERE user_id = ? OR LOWER(email) = LOWER(?) ORDER BY id DESC').all(uid, email),
    visits: db.prepare('SELECT * FROM property_visits WHERE user_id = ? OR LOWER(email) = LOWER(?) ORDER BY id DESC').all(uid, email),
    enquiries: db.prepare('SELECT * FROM property_enquiries WHERE user_id = ? OR LOWER(email) = LOWER(?) ORDER BY id DESC').all(uid, email),
    savedSearches: (db.prepare('SELECT * FROM saved_searches WHERE user_id = ? ORDER BY id DESC').all(uid) as Record<string, unknown>[]).map((r) => ({ ...r, query: safeJsonParse(r.query_json as string, {}) })),
    notifications: db.prepare('SELECT * FROM notifications WHERE user_id = ? OR user_id = 0 ORDER BY id DESC LIMIT 15').all(uid),
    myListings: myListings.map((r) => hydratePropertyRow(r, true)),
  });
});

app.post('/api/customer/saved/:propertyId', requireAuth, (req: AuthedRequest, res) => {
  const propertyId = Number(req.params.propertyId);
  const existing = db.prepare('SELECT id FROM saved_properties WHERE user_id = ? AND property_id = ?').get(req.user!.id, propertyId) as { id: number } | undefined;
  if (existing) { db.prepare('DELETE FROM saved_properties WHERE id = ?').run(existing.id); res.json({ saved: false }); }
  else { db.prepare('INSERT INTO saved_properties (user_id, property_id) VALUES (?, ?)').run(req.user!.id, propertyId); res.json({ saved: true }); }
});

// ---------------- ADMIN USERS, CUSTOMERS, AGENTS, PROJECTS, CRM & BACKUP ----------------
app.get('/api/users', requireAuth, requireStaff, (_req, res) => {
  res.json({ users: db.prepare('SELECT id, owner_agent_uid, name, email, role, title, phone, whatsapp, address, city, state, pin_code, avatar, created_at FROM users ORDER BY id ASC').all() });
});

app.post('/api/admin/agents', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
  const { name, email, password, title, phone } = req.body;
  if (!name || !email || !password || String(password).length < 8) { res.status(400).json({ error: 'Name, email, and 8+ char password required.' }); return; }
  const hash = bcrypt.hashSync(String(password), 10);
  const avatar = String(name).split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
  const r = db.prepare(`INSERT INTO users (owner_agent_uid, name, email, password_hash, role, title, phone, avatar) VALUES (?, ?, ?, ?, 'agent', ?, ?, ?)`).run(generateOwnerAgentUid('AGT'), name, String(email).toLowerCase(), hash, title || 'Luxury Property Advisor', phone || '', avatar);
  res.status(201).json({ agent: db.prepare('SELECT id, owner_agent_uid, name, email, role, title, phone, avatar FROM users WHERE id = ?').get(Number(r.lastInsertRowid)) });
});

app.get('/api/admin/customers', requireAuth, requireStaff, (_req, res) => {
  const customers = db
    .prepare(
      `SELECT u.id, u.owner_agent_uid, u.name, u.email, u.phone, u.whatsapp, u.address, u.city, u.state, u.pin_code, u.created_at,
        (SELECT COUNT(*) FROM property_bookings b WHERE LOWER(b.email) = LOWER(u.email) OR b.user_id = u.id) as bookings_count,
        (SELECT COUNT(*) FROM property_visits v WHERE LOWER(v.email) = LOWER(u.email) OR v.user_id = u.id) as visits_count,
        (SELECT COUNT(*) FROM property_enquiries e WHERE LOWER(e.email) = LOWER(u.email) OR e.user_id = u.id) as enquiries_count
       FROM users u WHERE u.role IN ('customer', 'client') ORDER BY u.id DESC`
    )
    .all();
  res.json({ customers });
});

app.patch('/api/users/:id/role', requireAuth, requireAdmin, (req, res) => {
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(String(req.body.role), Number(req.params.id));
  res.json({ ok: true });
});

app.delete('/api/users/:id', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
  if (Number(req.params.id) === req.user!.id) { res.status(400).json({ error: 'Cannot delete own admin account.' }); return; }
  db.prepare('DELETE FROM users WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

app.get('/api/projects', (req, res) => {
  const { category } = req.query;
  const rows = category && category !== 'All'
    ? (db.prepare('SELECT * FROM projects WHERE category = ? ORDER BY id DESC').all(String(category)) as Record<string, unknown>[])
    : (db.prepare('SELECT * FROM projects ORDER BY id DESC').all() as Record<string, unknown>[]);
  res.json({ projects: rows.map(parseProjectRow) });
});

app.post('/api/projects', requireAuth, requireStaff, (req, res) => {
  const d = req.body;
  const code = `PRJ-${crypto.randomInt(200, 999)}`;
  const r = db.prepare(`INSERT INTO projects (code, title, category, location, client_name, budget, area_sqft, year, status, completion_pct, summary, images_json, featured) VALUES (?, ?, ?, ?, ?, ?, ?, 2026, 'In Progress', 60, ?, ?, 1)`).run(code, d.title, d.category, d.location, d.client_name, Number(d.budget || 0), Number(d.area_sqft || 0), d.summary, JSON.stringify(d.images || ['/images/interior-living.jpg']));
  res.status(201).json({ project: parseProjectRow(db.prepare('SELECT * FROM projects WHERE id = ?').get(Number(r.lastInsertRowid)) as Record<string, unknown>) });
});

app.delete('/api/projects/:id', requireAuth, requireStaff, (req, res) => { db.prepare('DELETE FROM projects WHERE id = ?').run(Number(req.params.id)); res.json({ ok: true }); });
app.get('/api/leads', requireAuth, requireStaff, (_req, res) => { res.json({ leads: db.prepare('SELECT * FROM leads ORDER BY id DESC').all() }); });
app.post('/api/leads', requireAuth, requireStaff, (req: AuthedRequest, res) => {
  const d = req.body;
  const r = db.prepare(`INSERT INTO leads (name, email, phone, source, interest_type, budget_range, message, status, assigned_to) VALUES (?, ?, ?, 'Manual', ?, ?, ?, 'New', ?)`).run(d.name, d.email, d.phone || '', d.interest_type || 'Consultation', d.budget_range || '$5M+', d.message || '', req.user!.name);
  res.status(201).json({ lead: db.prepare('SELECT * FROM leads WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.patch('/api/leads/:id', requireAuth, requireStaff, (req, res) => { db.prepare('UPDATE leads SET status = ? WHERE id = ?').run(String(req.body.status), Number(req.params.id)); res.json({ ok: true }); });
app.delete('/api/leads/:id', requireAuth, requireStaff, (req, res) => { db.prepare('DELETE FROM leads WHERE id = ?').run(Number(req.params.id)); res.json({ ok: true }); });

app.get('/api/offers', requireAuth, requireStaff, (_req, res) => { res.json({ offers: db.prepare('SELECT * FROM offers ORDER BY id DESC').all() }); });
app.post('/api/offers', requireAuth, requireStaff, (req, res) => {
  const d = req.body;
  const r = db.prepare(`INSERT INTO offers (code, property_code, property_title, buyer_name, buyer_email, offer_amount, asking_price, status, expires_at, notes) VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', '2027-01-15', ?)`).run(`OFR-${crypto.randomInt(800, 999)}`, d.property_code || '#5001', d.property_title, d.buyer_name, d.buyer_email || '', Number(d.offer_amount), Number(d.asking_price || d.offer_amount), d.notes || '');
  res.status(201).json({ offer: db.prepare('SELECT * FROM offers WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.patch('/api/offers/:id', requireAuth, requireStaff, (req, res) => { db.prepare('UPDATE offers SET status = ? WHERE id = ?').run(String(req.body.status), Number(req.params.id)); res.json({ ok: true }); });

app.get('/api/agreements', requireAuth, requireStaff, (_req, res) => { res.json({ agreements: db.prepare('SELECT * FROM agreements ORDER BY id DESC').all() }); });
app.post('/api/agreements', requireAuth, requireStaff, (req, res) => {
  const d = req.body;
  const r = db.prepare(`INSERT INTO agreements (code, title, type, party_name, property_code, value, status) VALUES (?, ?, ?, ?, ?, ?, 'Draft')`).run(`AGR-${crypto.randomInt(400, 999)}`, d.title, d.type || 'Purchase Agreement', d.party_name, d.property_code || '', Number(d.value || 0));
  res.status(201).json({ agreement: db.prepare('SELECT * FROM agreements WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.patch('/api/agreements/:id', requireAuth, requireStaff, (req, res) => { db.prepare('UPDATE agreements SET status = ? WHERE id = ?').run(String(req.body.status), Number(req.params.id)); res.json({ ok: true }); });

app.get('/api/calendar', requireAuth, requireStaff, (_req, res) => { res.json({ events: db.prepare('SELECT * FROM calendar_events ORDER BY date_str ASC').all() }); });
app.post('/api/calendar', requireAuth, requireStaff, (req, res) => {
  const d = req.body;
  const r = db.prepare(`INSERT INTO calendar_events (title, event_type, date_str, time_str, location, client_name, status) VALUES (?, ?, ?, ?, ?, ?, 'Scheduled')`).run(d.title, d.event_type || 'Viewing', d.date_str, d.time_str || '14:00', d.location || 'Studio', d.client_name || 'Client');
  res.status(201).json({ event: db.prepare('SELECT * FROM calendar_events WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.patch('/api/calendar/:id', requireAuth, requireStaff, (req, res) => { db.prepare('UPDATE calendar_events SET status = ? WHERE id = ?').run(String(req.body.status), Number(req.params.id)); res.json({ ok: true }); });

app.get('/api/contacts', requireAuth, requireStaff, (req, res) => {
  const { group } = req.query;
  const rows = group === 'brokers'
    ? db.prepare(`SELECT * FROM contacts WHERE role_type IN ('Broker', 'External Agent') ORDER BY id DESC`).all()
    : group === 'clients'
    ? db.prepare(`SELECT * FROM contacts WHERE role_type IN ('Client', 'Organization') ORDER BY id DESC`).all()
    : db.prepare('SELECT * FROM contacts ORDER BY id DESC').all();
  res.json({ contacts: rows });
});
app.post('/api/contacts', requireAuth, requireStaff, (req, res) => {
  const d = req.body;
  const r = db.prepare(`INSERT INTO contacts (name, organization, role_type, email, phone, location, portfolio_value) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(d.name, d.organization || '', d.role_type || 'Client', d.email, d.phone || '', d.location || '', Number(d.portfolio_value || 0));
  res.status(201).json({ contact: db.prepare('SELECT * FROM contacts WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.delete('/api/contacts/:id', requireAuth, requireStaff, (req, res) => { db.prepare('DELETE FROM contacts WHERE id = ?').run(Number(req.params.id)); res.json({ ok: true }); });

app.get('/api/campaigns', requireAuth, requireStaff, (_req, res) => { res.json({ campaigns: db.prepare('SELECT * FROM campaigns ORDER BY id DESC').all() }); });
app.post('/api/campaigns', requireAuth, requireStaff, (req, res) => {
  const d = req.body;
  const r = db.prepare(`INSERT INTO campaigns (name, channel, status, audience_size, budget) VALUES (?, ?, 'Scheduled', ?, ?)`).run(d.name, d.channel || 'Editorial', Number(d.audience_size || 1000), Number(d.budget || 15000));
  res.status(201).json({ campaign: db.prepare('SELECT * FROM campaigns WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.patch('/api/campaigns/:id', requireAuth, requireStaff, (req, res) => { db.prepare('UPDATE campaigns SET status = ? WHERE id = ?').run(String(req.body.status), Number(req.params.id)); res.json({ ok: true }); });

app.get('/api/documents', requireAuth, requireStaff, (_req, res) => { res.json({ documents: db.prepare('SELECT * FROM documents ORDER BY id DESC').all() }); });
app.post('/api/documents', requireAuth, requireStaff, (req: AuthedRequest, res) => {
  const d = req.body;
  const r = db.prepare(`INSERT INTO documents (title, category, file_type, file_size, linked_ref, uploaded_by) VALUES (?, ?, 'PDF', '4.2 MB', ?, ?)`).run(d.title, d.category || 'Architecture', d.linked_ref || '', req.user!.name);
  res.status(201).json({ document: db.prepare('SELECT * FROM documents WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.delete('/api/documents/:id', requireAuth, requireStaff, (req, res) => { db.prepare('DELETE FROM documents WHERE id = ?').run(Number(req.params.id)); res.json({ ok: true }); });

app.get('/api/activities', requireAuth, requireStaff, (_req, res) => {
  res.json({ activities: db.prepare('SELECT * FROM activities ORDER BY id DESC LIMIT 60').all() });
});
app.get('/api/messages', requireAuth, requireStaff, (_req, res) => { res.json({ messages: db.prepare('SELECT * FROM messages ORDER BY id DESC LIMIT 30').all() }); });
app.post('/api/messages', requireAuth, requireStaff, (req: AuthedRequest, res) => {
  const { recipient_name, recipient_email, property_code, subject, body } = req.body;
  const r = db.prepare(`INSERT INTO messages (recipient_name, recipient_email, property_code, subject, body, direction, is_read) VALUES (?, ?, ?, ?, ?, 'outbound', 1)`).run(recipient_name || recipient_email, recipient_email, property_code || '', subject, body);
  queueEmailNotification(recipient_email, subject, body, 'dossier');
  res.status(201).json({ message: db.prepare('SELECT * FROM messages WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
  const isStaff = ['admin', 'agent'].includes(req.user!.role);
  const rows = isStaff ? db.prepare('SELECT * FROM notifications ORDER BY id DESC LIMIT 20').all() : db.prepare('SELECT * FROM notifications WHERE user_id = ? OR user_id = 0 ORDER BY id DESC LIMIT 20').all(req.user!.id);
  res.json({ notifications: rows });
});
app.patch('/api/notifications/read-all', requireAuth, (_req, res) => { db.prepare('UPDATE notifications SET is_read = 1').run(); res.json({ ok: true }); });
app.get('/api/saved-searches', requireAuth, (req: AuthedRequest, res) => {
  const isStaff = ['admin', 'agent'].includes(req.user!.role);
  const rows = (isStaff ? db.prepare('SELECT * FROM saved_searches ORDER BY id DESC').all() : db.prepare('SELECT * FROM saved_searches WHERE user_id = ? ORDER BY id DESC').all(req.user!.id)) as Record<string, unknown>[];
  res.json({ savedSearches: rows.map((r) => ({ ...r, query: safeJsonParse(r.query_json as string, {}) })) });
});
app.post('/api/saved-searches', requireAuth, (req: AuthedRequest, res) => {
  const r = db.prepare('INSERT INTO saved_searches (name, query_json, alert_enabled, user_id) VALUES (?, ?, 1, ?)').run(String(req.body.name), JSON.stringify(req.body.query || {}), req.user!.id);
  res.status(201).json({ id: Number(r.lastInsertRowid) });
});
app.delete('/api/saved-searches/:id', requireAuth, (req, res) => { db.prepare('DELETE FROM saved_searches WHERE id = ?').run(Number(req.params.id)); res.json({ ok: true }); });

app.get('/api/search', requireAuth, requireStaff, (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) { res.json({ properties: [], projects: [], leads: [], contacts: [] }); return; }
  const like = `%${q}%`;
  res.json({
    properties: db.prepare('SELECT id, slug, code, title, price, location, status FROM properties WHERE title LIKE ? OR code LIKE ? OR property_uid LIKE ? OR location LIKE ? LIMIT 5').all(like, like, like, like),
    projects: db.prepare('SELECT id, code, title, category, location, status FROM projects WHERE title LIKE ? OR code LIKE ? LIMIT 5').all(like, like),
    leads: db.prepare('SELECT id, name, email, status FROM leads WHERE name LIKE ? OR email LIKE ? LIMIT 5').all(like, like),
    contacts: db.prepare('SELECT id, name, organization, role_type, email FROM contacts WHERE name LIKE ? LIMIT 5').all(like),
  });
});

// ---------------- ENTERPRISE ADMIN ANALYTICS & BACKUP ----------------
app.get('/api/analytics', requireAuth, requireStaff, (_req, res) => {
  const cached = cacheService.get<Record<string, unknown>>('analytics:admin');
  if (cached) { res.json(cached); return; }

  const count = (sql: string) => (db.prepare(sql).get() as { c: number }).c;
  const sum = (sql: string) => (db.prepare(sql).get() as { s: number }).s;

  const totalProperties = count('SELECT COUNT(*) as c FROM properties');
  const publishedProperties = count("SELECT COUNT(*) as c FROM properties WHERE approval_status = 'Published'");
  const pendingProperties = count("SELECT COUNT(*) as c FROM properties WHERE approval_status IN ('Draft', 'Pending Images', 'Pending Review', 'Approved')");
  const availableProperties = count("SELECT COUNT(*) as c FROM properties WHERE status = 'Available'");
  const soldProperties = count("SELECT COUNT(*) as c FROM properties WHERE status = 'Sold'");
  const rentedProperties = count("SELECT COUNT(*) as c FROM properties WHERE status = 'Rented'");
  const underOfferProperties = count("SELECT COUNT(*) as c FROM properties WHERE status IN ('Under Offer', 'Reserved')");
  const verifiedListings = count('SELECT COUNT(*) as c FROM properties WHERE verified = 1');
  const totalVillas = count("SELECT COUNT(*) as c FROM properties WHERE LOWER(category) LIKE '%villa%'");
  const totalApartments = count("SELECT COUNT(*) as c FROM properties WHERE LOWER(category) LIKE '%apartment%' OR LOWER(category) LIKE '%flat%'");
  const totalPenthouses = count("SELECT COUNT(*) as c FROM properties WHERE LOWER(category) LIKE '%penthouse%'");
  const totalImages = count('SELECT COUNT(*) as c FROM property_images');
  const missingImageGalleries = count(`SELECT COUNT(*) as c FROM property_galleries WHERE approved_image_count < ${MIN_REQUIRED_UNIQUE_IMAGES} OR has_all_mandatory = 0`);
  const duplicateImageReports = count('SELECT COUNT(*) as c FROM duplicate_image_reports');
  const importJobsCount = count('SELECT COUNT(*) as c FROM import_jobs');
  const totalBookings = count('SELECT COUNT(*) as c FROM property_bookings');
  const paidBookingsVolume = sum("SELECT COALESCE(SUM(booking_amount), 0) as s FROM property_bookings WHERE payment_status = 'Paid'");
  const portfolioValue = sum('SELECT COALESCE(SUM(price), 0) as s FROM properties');
  const soldVolume = sum("SELECT COALESCE(SUM(price), 0) as s FROM properties WHERE status = 'Sold'");
  const activeProjects = count('SELECT COUNT(*) as c FROM projects');
  const totalLeads = count('SELECT COUNT(*) as c FROM leads');
  const wonLeads = count("SELECT COUNT(*) as c FROM leads WHERE status = 'Closed Won'");
  const activeOffers = count("SELECT COUNT(*) as c FROM offers WHERE status IN ('Pending', 'Countered')");

  const byCategory = db.prepare('SELECT category as name, COUNT(*) as count, COALESCE(SUM(price), 0) as value FROM properties GROUP BY category ORDER BY value DESC LIMIT 8').all();
  const leadsByStage = db.prepare('SELECT status as stage, COUNT(*) as count FROM leads GROUP BY status').all();
  const recentActivities = db.prepare('SELECT * FROM activities ORDER BY id DESC LIMIT 10').all();

  const payload = {
    kpis: {
      totalProperties,
      publishedProperties,
      pendingProperties,
      availableProperties,
      soldProperties,
      rentedProperties,
      underOfferProperties,
      verifiedListings,
      totalVillas,
      totalApartments,
      totalPenthouses,
      totalImages,
      missingImageGalleries,
      duplicateImageReports,
      importJobsCount,
      totalBookings,
      paidBookingsVolume,
      pendingApprovals: pendingProperties,
      portfolioValue,
      ytdRevenue: 118400000 + soldVolume + paidBookingsVolume,
      activeProjects,
      totalLeads,
      wonLeads,
      activeOffers,
      bookingPercentage: Number(getSetting('booking_percentage', '10')),
      targetScaleCapacity: '200,000+ Listings',
    },
    infrastructure: getStorageConfigSummary(),
    cacheStats: cacheService.stats(),
    byCategory,
    leadsByStage,
    monthlyPerformance: [
      { month: 'Jul', sales: 14.2, interiors: 3.4, leads: 28 },
      { month: 'Aug', sales: 18.6, interiors: 4.1, leads: 34 },
      { month: 'Sep', sales: 16.9, interiors: 5.2, leads: 31 },
      { month: 'Oct', sales: 22.4, interiors: 6.1, leads: 45 },
      { month: 'Nov', sales: 26.8, interiors: 7.4, leads: 52 },
      { month: 'Dec', sales: 31.5, interiors: 8.9, leads: 54 + totalLeads },
    ],
    recentActivities,
  };

  cacheService.set('analytics:admin', payload, 15_000);
  res.json(payload);
});

app.get('/api/admin/backup', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
  const snapshot = {
    exportedAt: new Date().toISOString(),
    exportedBy: req.user!.email,
    settings: db.prepare('SELECT * FROM settings').all(),
    properties: db.prepare('SELECT * FROM properties').all(),
    galleries: db.prepare('SELECT * FROM property_galleries').all(),
    images: db.prepare('SELECT * FROM property_images').all(),
    duplicateImageReports: db.prepare('SELECT * FROM duplicate_image_reports').all(),
    importJobs: db.prepare('SELECT * FROM import_jobs').all(),
    bookings: db.prepare('SELECT * FROM property_bookings').all(),
  };
  res.setHeader('Content-Disposition', `attachment; filename="aurelia-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(snapshot);
});

// Serve built production frontend
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) { next(); return; }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(400).json({ error: err.message || 'An unexpected server error occurred.' });
});

app.listen(PORT, () => {
  console.log(`[AURELIA 200K+ OS API] Listening on http://localhost:${PORT}`);
});
