import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import {
  MANDATORY_IMAGE_CATEGORIES,
  MIN_REQUIRED_UNIQUE_IMAGES,
  computeImageFingerprints,
  type ExistingImageHashRow,
} from './services/imageUniqueness.ts';
import {
  generatePropertyUid,
  generateGalleryUid,
  generateOwnerAgentUid,
  generateImageUid,
  buildPropertySlug,
  computePropertyDedupFingerprint,
  computeListingSimilarity,
} from './services/propertyIdentity.ts';
import { storeGalleryImagePair } from './storage/objectStorage.ts';

const dataDir = path.resolve(process.cwd(), 'server', 'data');
const uploadsDir = path.resolve(process.cwd(), 'server', 'uploads');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadsDir, { recursive: true });

const dbPath = process.env.DB_PATH
  ? path.resolve(process.cwd(), process.env.DB_PATH)
  : path.join(dataDir, 'aurelia.db');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA synchronous = NORMAL;');
db.exec('PRAGMA cache_size = -32000;'); // 32MB page cache tuned for 200K+ listing queries

function ensureColumn(table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export async function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_agent_uid TEXT DEFAULT '',
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      title TEXT DEFAULT 'Private Member',
      phone TEXT DEFAULT '',
      whatsapp TEXT DEFAULT '',
      address TEXT DEFAULT '',
      city TEXT DEFAULT '',
      state TEXT DEFAULT '',
      pin_code TEXT DEFAULT '',
      avatar TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_uid TEXT UNIQUE DEFAULT '',
      code TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE DEFAULT '',
      gallery_uid TEXT UNIQUE DEFAULT '',
      owner_agent_uid TEXT DEFAULT '',
      external_source TEXT DEFAULT 'direct',
      external_source_id TEXT DEFAULT '',
      dedup_fingerprint TEXT DEFAULT '',
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      rent_price REAL DEFAULT 0,
      deposit_amount REAL DEFAULT 0,
      lease_term TEXT DEFAULT '12 Months',
      maintenance_charges REAL DEFAULT 0,
      location TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'Beverly Hills',
      locality TEXT NOT NULL DEFAULT 'Trousdale Estates',
      state TEXT DEFAULT 'California',
      pin_code TEXT DEFAULT '90210',
      category TEXT NOT NULL,
      super_category TEXT NOT NULL DEFAULT 'Residential',
      listing_type TEXT NOT NULL DEFAULT 'For Sale',
      bedrooms INTEGER NOT NULL DEFAULT 0,
      bathrooms INTEGER NOT NULL DEFAULT 0,
      balconies INTEGER NOT NULL DEFAULT 2,
      floors INTEGER NOT NULL DEFAULT 2,
      floor_number TEXT DEFAULT 'Ground + 1',
      parking_spaces INTEGER NOT NULL DEFAULT 2,
      sqft INTEGER NOT NULL DEFAULT 0,
      carpet_area INTEGER NOT NULL DEFAULT 0,
      lot_area TEXT DEFAULT '',
      property_age TEXT DEFAULT 'New Construction',
      facing TEXT DEFAULT 'East',
      furnishing TEXT DEFAULT 'Furnished',
      construction_status TEXT DEFAULT 'Ready to Move',
      possession_date TEXT DEFAULT 'Immediate',
      ownership_type TEXT DEFAULT 'Freehold',
      rera_id TEXT DEFAULT '',
      rera_registered INTEGER NOT NULL DEFAULT 1,
      owner_listed INTEGER NOT NULL DEFAULT 0,
      verified INTEGER NOT NULL DEFAULT 1,
      premium INTEGER NOT NULL DEFAULT 1,
      approval_status TEXT NOT NULL DEFAULT 'Pending Images',
      status TEXT NOT NULL DEFAULT 'Available',
      featured INTEGER NOT NULL DEFAULT 0,
      views_count INTEGER NOT NULL DEFAULT 120,
      images_json TEXT NOT NULL DEFAULT '[]',
      video_url TEXT DEFAULT '',
      floor_plan_url TEXT DEFAULT '',
      model_3d_url TEXT DEFAULT '',
      model_3d_preset TEXT DEFAULT 'villa',
      virtual_tour_json TEXT NOT NULL DEFAULT '[]',
      amenities_json TEXT NOT NULL DEFAULT '[]',
      neighborhood_json TEXT NOT NULL DEFAULT '{}',
      architect TEXT DEFAULT 'Aurelia Studio',
      builder_name TEXT DEFAULT 'Aurelia Developments',
      year_built INTEGER DEFAULT 2026,
      broker_name TEXT DEFAULT 'Elena Vance',
      broker_email TEXT DEFAULT 'elena@aurelia-atelier.com',
      broker_phone TEXT DEFAULT '+1 (310) 555-0194',
      owner_name TEXT DEFAULT 'Private Estate Trust',
      owner_email TEXT DEFAULT 'owner-desk@aurelia-atelier.com',
      owner_phone TEXT DEFAULT '+1 (310) 555-0188',
      owner_contact_permission TEXT DEFAULT 'authenticated',
      created_by INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Independent 1-to-1 Property Galleries
    CREATE TABLE IF NOT EXISTS property_galleries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gallery_uid TEXT UNIQUE NOT NULL,
      property_id INTEGER UNIQUE NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      approved_image_count INTEGER NOT NULL DEFAULT 0,
      has_all_mandatory INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Normalized Property Images (NEVER stored inside property rows; globally UNIQUE sha256_hash)
    CREATE TABLE IF NOT EXISTS property_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image_uid TEXT UNIQUE NOT NULL,
      gallery_uid TEXT NOT NULL REFERENCES property_galleries(gallery_uid) ON DELETE CASCADE,
      property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      category_slot TEXT NOT NULL,
      storage_key TEXT NOT NULL,
      cdn_url TEXT NOT NULL,
      thumb_key TEXT DEFAULT '',
      thumbnail_url TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size_bytes INTEGER NOT NULL DEFAULT 0,
      width INTEGER NOT NULL DEFAULT 0,
      height INTEGER NOT NULL DEFAULT 0,
      sha256_hash TEXT UNIQUE NOT NULL,
      perceptual_hash TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      approval_status TEXT NOT NULL DEFAULT 'Approved',
      license_source TEXT DEFAULT 'Original / Licensed',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Duplicate Image Detection Reports
    CREATE TABLE IF NOT EXISTS duplicate_image_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attempted_property_id INTEGER,
      attempted_gallery_uid TEXT DEFAULT '',
      matched_property_id INTEGER,
      matched_property_code TEXT DEFAULT '',
      matched_gallery_uid TEXT DEFAULT '',
      matched_image_url TEXT DEFAULT '',
      attempted_filename TEXT DEFAULT '',
      detection_method TEXT NOT NULL,
      hamming_distance INTEGER NOT NULL DEFAULT 0,
      similarity_pct REAL NOT NULL DEFAULT 100,
      sha256_hash TEXT DEFAULT '',
      perceptual_hash TEXT DEFAULT '',
      actor_email TEXT DEFAULT '',
      resolution_status TEXT NOT NULL DEFAULT 'Rejected',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Bulk Data Import Jobs & Failed Record Logs
    CREATE TABLE IF NOT EXISTS import_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_uid TEXT UNIQUE NOT NULL,
      source_type TEXT NOT NULL,
      source_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Queued',
      total_rows INTEGER NOT NULL DEFAULT 0,
      successful_rows INTEGER NOT NULL DEFAULT 0,
      failed_rows INTEGER NOT NULL DEFAULT 0,
      duplicate_rows INTEGER NOT NULL DEFAULT 0,
      missing_photos_rows INTEGER NOT NULL DEFAULT 0,
      invalid_price_rows INTEGER NOT NULL DEFAULT 0,
      missing_desc_rows INTEGER NOT NULL DEFAULT 0,
      pending_approval_rows INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS import_job_errors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER NOT NULL REFERENCES import_jobs(id) ON DELETE CASCADE,
      row_number INTEGER NOT NULL,
      error_code TEXT NOT NULL,
      error_message TEXT NOT NULL,
      raw_row_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      client_name TEXT NOT NULL,
      budget REAL NOT NULL DEFAULT 0,
      area_sqft INTEGER NOT NULL DEFAULT 0,
      year INTEGER NOT NULL DEFAULT 2025,
      status TEXT NOT NULL DEFAULT 'Completed',
      completion_pct INTEGER NOT NULL DEFAULT 100,
      summary TEXT NOT NULL,
      challenge TEXT DEFAULT '',
      solution TEXT DEFAULT '',
      images_json TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS property_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT UNIQUE NOT NULL,
      property_id INTEGER NOT NULL,
      property_code TEXT NOT NULL,
      property_title TEXT NOT NULL,
      property_type TEXT NOT NULL,
      property_location TEXT NOT NULL,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      email TEXT NOT NULL,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      total_price REAL NOT NULL,
      booking_percentage REAL NOT NULL DEFAULT 10,
      booking_amount REAL NOT NULL,
      remaining_amount REAL NOT NULL,
      consent_accepted INTEGER NOT NULL DEFAULT 1,
      payment_status TEXT NOT NULL DEFAULT 'Pending Payment',
      payment_method TEXT DEFAULT '',
      payment_reference TEXT DEFAULT '',
      payment_verified_at TEXT DEFAULT '',
      booking_status TEXT NOT NULL DEFAULT 'Pending Approval',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS property_visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visit_code TEXT UNIQUE NOT NULL,
      property_id INTEGER NOT NULL,
      property_code TEXT NOT NULL,
      property_title TEXT NOT NULL,
      user_id INTEGER,
      visitor_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      whatsapp TEXT DEFAULT '',
      visit_date TEXT NOT NULL,
      visit_time TEXT NOT NULL,
      visit_mode TEXT NOT NULL DEFAULT 'In-Person Private Tour',
      status TEXT NOT NULL DEFAULT 'Scheduled',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS property_enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_id INTEGER NOT NULL,
      property_code TEXT NOT NULL,
      property_title TEXT NOT NULL,
      user_id INTEGER,
      enquiry_type TEXT NOT NULL DEFAULT 'Buy',
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      proposed_amount REAL DEFAULT 0,
      lease_duration TEXT DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS consultations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      consultation_code TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      current_address TEXT DEFAULT '',
      consultation_type TEXT NOT NULL,
      preferred_date TEXT NOT NULL,
      preferred_time TEXT NOT NULL,
      estimated_investment TEXT DEFAULT '$5M – $10M',
      project_description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Confirmed',
      assigned_partner TEXT DEFAULT 'Elena Vance',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS saved_properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      property_id INTEGER NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, property_id)
    );

    CREATE TABLE IF NOT EXISTS property_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      author_role TEXT DEFAULT 'Verified Visitor',
      rating INTEGER NOT NULL DEFAULT 5,
      comment TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      source TEXT NOT NULL DEFAULT 'Website Consultation',
      interest_type TEXT NOT NULL DEFAULT 'Residential Interior Design',
      property_code TEXT DEFAULT '',
      budget_range TEXT DEFAULT '$2M – $5M',
      message TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'New',
      assigned_to TEXT DEFAULT 'Elena Vance',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      property_id INTEGER,
      property_code TEXT NOT NULL,
      property_title TEXT NOT NULL,
      buyer_name TEXT NOT NULL,
      buyer_email TEXT NOT NULL,
      offer_amount REAL NOT NULL,
      asking_price REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      expires_at TEXT NOT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS agreements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      party_name TEXT NOT NULL,
      property_code TEXT DEFAULT '',
      value REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Draft',
      signed_date TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS calendar_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      event_type TEXT NOT NULL,
      date_str TEXT NOT NULL,
      time_str TEXT NOT NULL,
      location TEXT NOT NULL,
      client_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Scheduled',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      entity_ref TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      organization TEXT DEFAULT '',
      role_type TEXT NOT NULL DEFAULT 'Client',
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      location TEXT DEFAULT '',
      deals_count INTEGER DEFAULT 0,
      portfolio_value REAL DEFAULT 0,
      status TEXT DEFAULT 'Active',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      channel TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active',
      audience_size INTEGER DEFAULT 0,
      leads_generated INTEGER DEFAULT 0,
      conversion_rate REAL DEFAULT 0,
      budget REAL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      file_type TEXT NOT NULL DEFAULT 'PDF',
      file_size TEXT NOT NULL DEFAULT '2.4 MB',
      linked_ref TEXT DEFAULT '',
      uploaded_by TEXT NOT NULL DEFAULT 'Elena Vance',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipient_name TEXT NOT NULL,
      recipient_email TEXT NOT NULL,
      property_code TEXT DEFAULT '',
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      direction TEXT NOT NULL DEFAULT 'outbound',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      detail TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      user_id INTEGER DEFAULT 0,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS saved_searches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      query_json TEXT NOT NULL,
      alert_enabled INTEGER NOT NULL DEFAULT 1,
      user_id INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS email_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      to_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'system',
      status TEXT NOT NULL DEFAULT 'Sent',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Safe schema migrations for existing local DBs
  ensureColumn('users', 'owner_agent_uid', "TEXT DEFAULT ''");
  ensureColumn('properties', 'property_uid', "TEXT DEFAULT ''");
  ensureColumn('properties', 'slug', "TEXT DEFAULT ''");
  ensureColumn('properties', 'gallery_uid', "TEXT DEFAULT ''");
  ensureColumn('properties', 'owner_agent_uid', "TEXT DEFAULT ''");
  ensureColumn('properties', 'external_source', "TEXT DEFAULT 'direct'");
  ensureColumn('properties', 'external_source_id', "TEXT DEFAULT ''");
  ensureColumn('properties', 'dedup_fingerprint', "TEXT DEFAULT ''");

  // High-scale B-Tree composite indexes engineered for 200,000+ active & archived listings
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_props_marketplace ON properties (approval_status, status, super_category, category, city, price DESC);
    CREATE INDEX IF NOT EXISTS idx_props_city_locality ON properties (city, locality, bedrooms, bathrooms, sqft);
    CREATE INDEX IF NOT EXISTS idx_props_slug ON properties (slug);
    CREATE INDEX IF NOT EXISTS idx_props_property_uid ON properties (property_uid);
    CREATE INDEX IF NOT EXISTS idx_props_gallery_uid ON properties (gallery_uid);
    CREATE INDEX IF NOT EXISTS idx_props_dedup ON properties (dedup_fingerprint);
    CREATE INDEX IF NOT EXISTS idx_props_external ON properties (external_source, external_source_id);
    CREATE INDEX IF NOT EXISTS idx_props_filters ON properties (listing_type, furnishing, construction_status, verified, rera_registered);
    CREATE INDEX IF NOT EXISTS idx_images_gallery_sort ON property_images (gallery_uid, sort_order ASC);
    CREATE INDEX IF NOT EXISTS idx_images_property ON property_images (property_id, approval_status);
    CREATE INDEX IF NOT EXISTS idx_images_phash ON property_images (perceptual_hash);
    CREATE INDEX IF NOT EXISTS idx_dup_reports_created ON duplicate_image_reports (created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_import_jobs_created ON import_jobs (created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_import_errors_job ON import_job_errors (job_id, row_number);
  `);

  await seedInitialData();
}

export function getSetting(key: string, fallback: string): string {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row ? row.value : fallback;
}

export function setSetting(key: string, value: string) {
  db.prepare(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`
  ).run(key, value);
}

export function queueEmailNotification(toEmail: string, subject: string, body: string, category = 'system') {
  db.prepare(`INSERT INTO email_logs (to_email, subject, body, category, status) VALUES (?, ?, ?, ?, 'Sent')`).run(
    toEmail,
    subject,
    body,
    category
  );
}

export function getAllImageHashes(excludeImageId?: number): ExistingImageHashRow[] {
  const sql = excludeImageId
    ? `SELECT pi.property_id, p.code as property_code, pi.gallery_uid, pi.cdn_url, pi.sha256_hash, pi.perceptual_hash
       FROM property_images pi LEFT JOIN properties p ON p.id = pi.property_id WHERE pi.id != ?`
    : `SELECT pi.property_id, p.code as property_code, pi.gallery_uid, pi.cdn_url, pi.sha256_hash, pi.perceptual_hash
       FROM property_images pi LEFT JOIN properties p ON p.id = pi.property_id`;
  return (excludeImageId ? db.prepare(sql).all(excludeImageId) : db.prepare(sql).all()) as unknown as ExistingImageHashRow[];
}

export function getPropertyGalleryDetails(propertyId: number) {
  const gallery = db.prepare('SELECT * FROM property_galleries WHERE property_id = ?').get(propertyId) as
    | { gallery_uid: string; approved_image_count: number; has_all_mandatory: number }
    | undefined;

  const images = db
    .prepare(
      `SELECT id, image_uid, gallery_uid, property_id, category_slot, storage_key, cdn_url, thumbnail_url,
              original_filename, mime_type, file_size_bytes, width, height, sha256_hash, perceptual_hash,
              sort_order, approval_status, license_source, created_at
       FROM property_images WHERE property_id = ? ORDER BY sort_order ASC, id ASC`
    )
    .all(propertyId) as Record<string, unknown>[];

  const approved = images.filter((img) => img.approval_status === 'Approved');
  const coveredSlots = new Set(approved.map((img) => String(img.category_slot)));
  const missingCategories = MANDATORY_IMAGE_CATEGORIES.filter((cat) => !coveredSlots.has(cat));
  const approvedCount = approved.length;
  const canPublish = approvedCount >= MIN_REQUIRED_UNIQUE_IMAGES && missingCategories.length === 0;

  return {
    galleryUid: gallery?.gallery_uid || '',
    images,
    approvedCount,
    totalRequired: MIN_REQUIRED_UNIQUE_IMAGES,
    missingCategories,
    canPublish,
  };
}

export function recalculateGalleryStats(propertyId: number) {
  const details = getPropertyGalleryDetails(propertyId);
  const hasAll = details.missingCategories.length === 0 && details.approvedCount >= MIN_REQUIRED_UNIQUE_IMAGES ? 1 : 0;

  db.prepare(
    `UPDATE property_galleries SET approved_image_count = ?, has_all_mandatory = ?, updated_at = CURRENT_TIMESTAMP WHERE property_id = ?`
  ).run(details.approvedCount, hasAll, propertyId);

  // Never allow a Published property to remain Published if images drop below 10 unique photos
  if (!details.canPublish) {
    db.prepare(
      `UPDATE properties SET approval_status = 'Pending Images', updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND approval_status = 'Published'`
    ).run(propertyId);
  }
  return details;
}

export function findDuplicateProperty(candidate: {
  code?: string;
  externalSource?: string;
  externalSourceId?: string;
  address: string;
  city: string;
  locality: string;
  title: string;
  excludeId?: number;
}) {
  if (candidate.code) {
    const byCode = db
      .prepare('SELECT id, code, title, slug FROM properties WHERE LOWER(code) = LOWER(?) AND id != ?')
      .get(candidate.code, candidate.excludeId || -1) as { id: number; code: string; title: string; slug: string } | undefined;
    if (byCode) return { reason: `Duplicate Property ID (${byCode.code})`, match: byCode };
  }

  if (candidate.externalSource && candidate.externalSourceId) {
    const bySrc = db
      .prepare('SELECT id, code, title, slug FROM properties WHERE external_source = ? AND external_source_id = ? AND id != ?')
      .get(candidate.externalSource, candidate.externalSourceId, candidate.excludeId || -1) as
      | { id: number; code: string; title: string; slug: string }
      | undefined;
    if (bySrc) return { reason: `Duplicate Source ID (${candidate.externalSource}:${candidate.externalSourceId})`, match: bySrc };
  }

  const fp = computePropertyDedupFingerprint(candidate.address, candidate.city, candidate.locality);
  const byFp = db
    .prepare('SELECT id, code, title, slug FROM properties WHERE dedup_fingerprint = ? AND id != ?')
    .get(fp, candidate.excludeId || -1) as { id: number; code: string; title: string; slug: string } | undefined;
  if (byFp) return { reason: `Identical Property Address already exists (${byFp.code})`, match: byFp };

  // Fuzzy similarity check within same city
  const cityRows = db
    .prepare('SELECT id, code, title, location, slug FROM properties WHERE LOWER(city) = LOWER(?) AND id != ? LIMIT 250')
    .all(candidate.city, candidate.excludeId || -1) as { id: number; code: string; title: string; location: string; slug: string }[];

  const candidateComposite = `${candidate.title} ${candidate.address}`;
  for (const row of cityRows) {
    const sim = computeListingSimilarity(candidateComposite, `${row.title} ${row.location}`);
    if (sim >= 0.85) {
      return { reason: `High similarity (${Math.round(sim * 100)}%) with existing listing ${row.code}`, match: row };
    }
  }
  return null;
}

function defaultNeighborhood(city: string, locality: string) {
  return JSON.stringify({
    description: `${locality} in ${city} is a premier architectural enclave known for private tree-lined avenues, cultural landmarks, international schools, and direct aviation & transit access.`,
    landmarks: [`${locality} Promenade (0.8 km)`, `${city} Private Country Club (2.1 km)`],
    schools: [`International Baccalaureate Academy (${locality}, 1.4 km)`, `St. Aurelius Preparatory (2.3 km)`],
    hospitals: [`Sovereign Medical Center (2.6 km)`, `Harborview Wellness Clinic (1.9 km)`],
    transportation: [`Express Metro Boulevard (1.1 km)`, `Private Aviation Terminal (18 mins)`, `International Airport (26 mins)`],
    distances: [
      { label: 'International Airport', distance: '18.5 km (26 min)' },
      { label: 'Central Business District', distance: '6.2 km (12 min)' },
      { label: 'Nearest Hospital', distance: '1.9 km (5 min)' },
      { label: 'International School', distance: '1.4 km (4 min)' },
      { label: 'Luxury Retail Avenue', distance: '1.2 km (4 min)' },
      { label: 'Transit Station', distance: '1.1 km (3 min)' },
    ],
  });
}

async function ingestLocalUniquePhoto(
  propertyId: number,
  galleryUid: string,
  localFilename: string,
  categorySlot: string,
  sortOrder: number
) {
  const fullPath = path.resolve(process.cwd(), 'public', 'images', localFilename);
  if (!fs.existsSync(fullPath)) return false;

  const buffer = fs.readFileSync(fullPath);
  const fp = await computeImageFingerprints(buffer);

  // Strict uniqueness check before inserting even seed gallery images
  const dup = db.prepare('SELECT id FROM property_images WHERE sha256_hash = ?').get(fp.sha256);
  if (dup) return false;

  const stored = storeGalleryImagePair(galleryUid, buffer, fp.thumbBuffer, fp.ext);
  db.prepare(`
    INSERT INTO property_images (
      image_uid, gallery_uid, property_id, category_slot, storage_key, cdn_url, thumb_key, thumbnail_url,
      original_filename, mime_type, file_size_bytes, width, height, sha256_hash, perceptual_hash,
      sort_order, approval_status, license_source
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Approved', 'AURELIA Studio Original')
  `).run(
    generateImageUid(),
    galleryUid,
    propertyId,
    categorySlot,
    stored.storageKey,
    stored.cdnUrl,
    stored.thumbKey,
    stored.thumbnailUrl,
    localFilename,
    fp.mimeType,
    fp.fileSizeBytes,
    fp.width,
    fp.height,
    fp.sha256,
    fp.perceptualHash,
    sortOrder
  );
  return true;
}

async function seedInitialData() {
  if (!db.prepare('SELECT key FROM settings WHERE key = ?').get('booking_percentage')) {
    setSetting('booking_percentage', '10');
  }
  if (!db.prepare('SELECT key FROM settings WHERE key = ?').get('currency_symbol')) {
    setSetting('currency_symbol', '$');
  }

  const userCount = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  if (userCount === 0) {
    const hash = bcrypt.hashSync('Aurelia@2026', 10);
    const ins = db.prepare(
      `INSERT INTO users (owner_agent_uid, name, email, password_hash, role, title, phone, whatsapp, address, city, state, pin_code, avatar)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    ins.run('AGT-10001', 'Elena Vance', 'elena@aurelia-atelier.com', hash, 'admin', 'Managing Partner & Principal Architect', '+1 (310) 555-0194', '+13105550194', '9450 Wilshire Blvd, Penthouse Suite', 'Beverly Hills', 'California', '90212', 'EV');
    ins.run('AGT-10002', 'Marcus Sterling', 'marcus@aurelia-atelier.com', hash, 'agent', 'Director of Private Estates', '+1 (310) 555-0148', '+13105550148', '420 N Rodeo Drive, Suite 800', 'Beverly Hills', 'California', '90210', 'MS');
    ins.run('AGT-10003', 'Soraia Al-Mansoor', 'soraia@aurelia-atelier.com', hash, 'agent', 'Head of Bespoke Interiors', '+44 20 7946 0821', '+442079460821', '24 Mount Street, Mayfair', 'London', 'Greater London', 'W1K 2TH', 'SA');
    ins.run('OWN-20001', 'Aarav Mehta', 'customer@aurelia-atelier.com', hash, 'customer', 'Private Collector & Buyer', '+1 (415) 555-0192', '+14155550192', '1280 Pacific Avenue, Apt 14A', 'San Francisco', 'California', '94109', 'AM');
  }

  // Ensure every existing property has unique Property UID, Gallery UID, Owner/Agent UID, Slug, and Dedup Fingerprint
  const propCount = (db.prepare('SELECT COUNT(*) as c FROM properties').get() as { c: number }).c;
  if (propCount === 0) {
    /**
     * STRICT ZERO-REUSE ARCHITECTURE:
     * - #5001 (Villa Solis Cantilever) owns 10 distinct local studio photographs across all 10 mandatory slots -> Published.
     * - #5002, #5003, #5004 each own 1 remaining distinct local photograph (0 overlap!) -> Pending Images (waiting for 9 more unique photos in Admin!).
     * - Zero images are repeated anywhere in the database!
     */
    const flagshipSeeds = [
      {
        code: '#5001',
        title: 'Villa Solis Cantilever',
        subtitle: 'Verified 10-Photo Luxury Villa for Sale',
        description:
          'Sculptural cantilevered limestone and blackened bronze cliffside estate featuring a 72-foot infinity reflecting pool, travertine gallery living wing, Calacatta culinary atelier, private wine vault, and curated spa suites.',
        price: 8365000,
        rent_price: 42000,
        deposit_amount: 126000,
        maintenance_charges: 3200,
        location: '3605 Parker Ridge Rd, Trousdale Estates, Beverly Hills, CA 90210',
        city: 'Beverly Hills',
        locality: 'Trousdale Estates',
        state: 'California',
        pin_code: '90210',
        category: 'Luxury Villas',
        super_category: 'Residential',
        listing_type: 'For Sale',
        bedrooms: 5,
        bathrooms: 6,
        balconies: 3,
        floors: 2,
        floor_number: 'Ground + 1 + Rooftop Deck',
        parking_spaces: 4,
        sqft: 6840,
        carpet_area: 5920,
        lot_area: '0.92 Acres',
        facing: 'South-West Ocean View',
        furnishing: 'Furnished',
        construction_status: 'Ready to Move',
        rera_id: 'AUR-RERA-CA-2026-5001',
        approval_status: 'Published',
        featured: 1,
        model_3d_preset: 'villa',
        owner_agent_uid: 'AGT-10001',
        broker_name: 'Elena Vance',
        amenities: ['Infinity Pool', 'Private Wine Vault', 'Smart Lighting', 'Home Spa', '4-Car Gallery', '24/7 Security', 'Private Garden'],
        uniqueFiles: [
          ['property-villa-1.jpg', 'Front Exterior View'],
          ['hero-villa.jpg', 'Rear Exterior View'],
          ['property-atrium-6.jpg', 'Main Entrance'],
          ['interior-living.jpg', 'Living Room'],
          ['interior-bedroom.jpg', 'Master Bedroom'],
          ['property-manor-4.jpg', 'Second Bedroom'],
          ['interior-kitchen.jpg', 'Kitchen'],
          ['studio-atelier.jpg', 'Bathroom'],
          ['property-penthouse-5.jpg', 'Balcony / Terrace'],
          ['commercial-tower.jpg', 'Garden / Swimming Pool / Additional Interior'],
        ] as [string, string][],
      },
      {
        code: '#5002',
        title: 'Maison Lumière Courtyard Mansion',
        subtitle: 'Architectural Mansion (Pending Full 10-Photo Gallery)',
        description:
          'Minimalist white Roman travertine courtyard mansion centered around a geometric reflection basin. Currently in Pending Images status awaiting 9 additional unique interior photographs before publication.',
        price: 11250000,
        rent_price: 55000,
        deposit_amount: 165000,
        maintenance_charges: 4100,
        location: '8558 Green Meadow Blvd, Bel Air Crest, Los Angeles, CA 90077',
        city: 'Los Angeles',
        locality: 'Bel Air Crest',
        state: 'California',
        pin_code: '90077',
        category: 'Mansions',
        super_category: 'Residential',
        listing_type: 'For Sale',
        bedrooms: 6,
        bathrooms: 7,
        balconies: 4,
        floors: 3,
        floor_number: '3-Level Estate',
        parking_spaces: 6,
        sqft: 9420,
        carpet_area: 8100,
        lot_area: '1.25 Acres',
        facing: 'East',
        furnishing: 'Furnished',
        construction_status: 'Ready to Move',
        rera_id: 'AUR-RERA-CA-2025-5002',
        approval_status: 'Pending Images',
        featured: 0,
        model_3d_preset: 'mansion',
        owner_agent_uid: 'AGT-10002',
        broker_name: 'Marcus Sterling',
        amenities: ['Courtyard Pool', 'Guest Pavilion', 'Chef Kitchen', 'Private Elevator', 'Solar Roof'],
        uniqueFiles: [['property-estate-2.jpg', 'Front Exterior View']] as [string, string][],
      },
      {
        code: '#5003',
        title: 'Obsidian Ridge Triplex Residence',
        subtitle: 'Triplex Residence (Pending Full 10-Photo Gallery)',
        description:
          'Dark charred cedar, honed basalt, and warm walnut triplex floating above twilight canyon views. Awaiting remaining 9 unique architectural photographs in the Admin Gallery Manager.',
        price: 9880000,
        rent_price: 46000,
        deposit_amount: 138000,
        maintenance_charges: 3500,
        location: '775 Rolling Green Dr, Bird Streets, Hollywood Hills, CA 90069',
        city: 'Los Angeles',
        locality: 'Bird Streets',
        state: 'California',
        pin_code: '90069',
        category: 'Triplex',
        super_category: 'Residential',
        listing_type: 'For Sale',
        bedrooms: 6,
        bathrooms: 7,
        balconies: 3,
        floors: 3,
        floor_number: 'Triplex (3 Levels)',
        parking_spaces: 4,
        sqft: 7920,
        carpet_area: 6850,
        lot_area: '1.15 Acres',
        facing: 'South',
        furnishing: 'Furnished',
        construction_status: 'Ready to Move',
        rera_id: 'AUR-RERA-CA-2026-5003',
        approval_status: 'Pending Images',
        featured: 0,
        model_3d_preset: 'villa',
        owner_agent_uid: 'AGT-10001',
        broker_name: 'Elena Vance',
        amenities: ['Canyon Views', 'Private Cinema', 'Geothermal Heating', 'Wellness Hammam'],
        uniqueFiles: [['property-residence-3.jpg', 'Front Exterior View']] as [string, string][],
      },
      {
        code: '#5004',
        title: 'Aurelia Corporate Tower — Level 22',
        subtitle: 'Grade-A Corporate Office (Pending Full 10-Photo Gallery)',
        description:
          'Full-floor Grade-A corporate headquarters featuring honed travertine reception, smoked-glass executive boardrooms, and champagne-brass lighting. Awaiting 9 more unique photographs to unlock publishing.',
        price: 14800000,
        rent_price: 68000,
        deposit_amount: 204000,
        maintenance_charges: 6200,
        location: 'Bahnhofstrasse 42, Financial Quarter, Zurich 8001',
        city: 'Zurich',
        locality: 'Bahnhofstrasse',
        state: 'Zurich',
        pin_code: '8001',
        category: 'Offices',
        super_category: 'Commercial',
        listing_type: 'For Lease',
        bedrooms: 0,
        bathrooms: 6,
        balconies: 2,
        floors: 1,
        floor_number: '22nd Floor (Full Plate)',
        parking_spaces: 24,
        sqft: 14500,
        carpet_area: 12400,
        lot_area: 'Terraced Sky Deck',
        facing: 'North-East Lake View',
        furnishing: 'Furnished',
        construction_status: 'Ready to Move',
        rera_id: 'AUR-ZRH-COM-2026-5004',
        approval_status: 'Pending Images',
        featured: 0,
        model_3d_preset: 'commercial',
        owner_agent_uid: 'AGT-10002',
        broker_name: 'Marcus Sterling',
        amenities: ['LEED Platinum', 'Sky Garden', 'Executive Boardrooms', 'High-Speed Fiber', 'Concierge Lobby'],
        uniqueFiles: [['commercial-office.jpg', 'Front Exterior View']] as [string, string][],
      },
    ];

    const insertProp = db.prepare(`
      INSERT INTO properties (
        property_uid, code, slug, gallery_uid, owner_agent_uid, external_source, dedup_fingerprint,
        title, subtitle, description, price, rent_price, deposit_amount, maintenance_charges,
        location, city, locality, state, pin_code, category, super_category, listing_type,
        bedrooms, bathrooms, balconies, floors, floor_number, parking_spaces, sqft, carpet_area, lot_area,
        facing, furnishing, construction_status, rera_id, rera_registered, verified, premium,
        approval_status, status, featured, model_3d_preset, amenities_json, neighborhood_json,
        broker_name, created_by
      ) VALUES (
        ?, ?, ?, ?, ?, 'aurelia_studio', ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, 1, 1, 1,
        ?, 'Available', ?, ?, ?, ?,
        ?, 1
      )
    `);

    for (const p of flagshipSeeds) {
      const pUid = generatePropertyUid();
      const gUid = generateGalleryUid();
      const slug = buildPropertySlug(p.title, p.city, p.code);
      const dedupFp = computePropertyDedupFingerprint(p.location, p.city, p.locality);

      const r = insertProp.run(
        pUid,
        p.code,
        slug,
        gUid,
        p.owner_agent_uid,
        dedupFp,
        p.title,
        p.subtitle,
        p.description,
        p.price,
        p.rent_price,
        p.deposit_amount,
        p.maintenance_charges,
        p.location,
        p.city,
        p.locality,
        p.state,
        p.pin_code,
        p.category,
        p.super_category,
        p.listing_type,
        p.bedrooms,
        p.bathrooms,
        p.balconies,
        p.floors,
        p.floor_number,
        p.parking_spaces,
        p.sqft,
        p.carpet_area,
        p.lot_area,
        p.facing,
        p.furnishing,
        p.construction_status,
        p.rera_id,
        p.approval_status,
        p.featured,
        p.model_3d_preset,
        JSON.stringify(p.amenities),
        defaultNeighborhood(p.city, p.locality),
        p.broker_name
      );

      const propId = Number(r.lastInsertRowid);
      db.prepare(`INSERT INTO property_galleries (gallery_uid, property_id, approved_image_count, has_all_mandatory) VALUES (?, ?, 0, 0)`).run(
        gUid,
        propId
      );

      for (let i = 0; i < p.uniqueFiles.length; i++) {
        const [fname, slot] = p.uniqueFiles[i];
        await ingestLocalUniquePhoto(propId, gUid, fname, slot, i);
      }

      const stats = recalculateGalleryStats(propId);
      if (stats.canPublish && p.approval_status === 'Published') {
        db.prepare(`UPDATE properties SET approval_status = 'Published' WHERE id = ?`).run(propId);
      } else {
        db.prepare(`UPDATE properties SET approval_status = 'Pending Images' WHERE id = ?`).run(propId);
      }
    }
  } else {
    // Backfill identity & separate gallery records for any migrated properties
    const existingProps = db.prepare('SELECT id, code, title, city, locality, location, property_uid, gallery_uid, slug, owner_agent_uid, dedup_fingerprint FROM properties').all() as Record<string, unknown>[];
    for (const row of existingProps) {
      const id = Number(row.id);
      const pUid = String(row.property_uid || '') || generatePropertyUid();
      const gUid = String(row.gallery_uid || '') || generateGalleryUid();
      const slug = String(row.slug || '') || buildPropertySlug(String(row.title), String(row.city), String(row.code));
      const oaUid = String(row.owner_agent_uid || '') || generateOwnerAgentUid('AGT');
      const fp = String(row.dedup_fingerprint || '') || computePropertyDedupFingerprint(String(row.location), String(row.city), String(row.locality));
      db.prepare(`UPDATE properties SET property_uid = ?, gallery_uid = ?, slug = ?, owner_agent_uid = ?, dedup_fingerprint = ? WHERE id = ?`).run(
        pUid, gUid, slug, oaUid, fp, id
      );
      const hasGal = db.prepare('SELECT id FROM property_galleries WHERE property_id = ?').get(id);
      if (!hasGal) {
        db.prepare(`INSERT OR IGNORE INTO property_galleries (gallery_uid, property_id, approved_image_count, has_all_mandatory) VALUES (?, ?, 0, 0)`).run(gUid, id);
      }
      recalculateGalleryStats(id);
    }
  }

  // Seed reviews on #5001
  if ((db.prepare('SELECT COUNT(*) as c FROM property_reviews').get() as { c: number }).c === 0) {
    const p1 = db.prepare('SELECT id FROM properties WHERE code = ?').get('#5001') as { id: number } | undefined;
    if (p1) {
      db.prepare(`INSERT INTO property_reviews (property_id, author_name, author_role, rating, comment) VALUES (?, ?, ?, 5, ?)`).run(
        p1.id, 'Henrik Lindqvist', 'Verified Private Tour Guest', 'Every room in this 10-photo verified gallery matches the on-site architectural craftsmanship. Extraordinary travertine and coastal twilight light.'
      );
    }
  }

  // Seed Architectural Studio Projects (separate portfolio showcase table)
  if ((db.prepare('SELECT COUNT(*) as c FROM projects').get() as { c: number }).c === 0) {
    const ins = db.prepare(`
      INSERT INTO projects (code, title, category, location, client_name, budget, area_sqft, year, status, completion_pct, summary, challenge, solution, images_json, featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    ins.run('PRJ-101', 'Villa Solis Cliffside Sanctuary', 'Luxury Villas', 'Malibu, California', 'Vandenberg Family Trust', 11400000, 8200, 2026, 'Completed', 100, 'Cantilevered travertine and blackened-bronze monolith above the Pacific.', 'Balancing coastal wind loads with pillarless glass spans.', 'Post-tensioned structural cantilevers clad in Roman travertine.', JSON.stringify(['/images/hero-villa.jpg']), 1);
    ins.run('PRJ-102', 'The Alabaster Salon Residence', 'Premium Living Rooms', 'Mayfair, London', 'Private Collector', 3200000, 4100, 2026, 'Completed', 100, 'Warm beige travertine living salon marrying quiet gallery restraint with tactile warmth.', 'Restoring light inside a heritage townhouse.', 'Hand-troweled lime plaster, boucle seating, and 2700K linear brass lighting.', JSON.stringify(['/images/interior-living.jpg']), 1);
    ins.run('PRJ-103', 'Calacatta Monolith Culinary Atelier', 'Modern Kitchens', 'Tribeca, New York', 'Kensington Holdings', 1850000, 2400, 2025, 'Completed', 100, 'Sculptural 16-foot Calacatta Viola marble island anchored by fluted smoked oak.', 'Concealing culinary engineering inside a gallery entertaining space.', 'Pocketed smoked-oak portals and invisible stonework induction.', JSON.stringify(['/images/interior-kitchen.jpg']), 1);
    ins.run('PRJ-104', 'Nocturne Skyline Master Suite', 'Luxury Bedrooms', 'Dubai Marina, UAE', 'Al-Khoury Estates', 2650000, 3600, 2026, 'Completed', 100, 'Dark charcoal travertine and Belgian linen master suite 68 stories above the skyline.', 'Acoustic serenity inside an all-glass high-rise.', 'Triple-glazed acoustic walls with circadian cove lighting.', JSON.stringify(['/images/interior-bedroom.jpg']), 1);
    ins.run('PRJ-105', 'Aurelia Tower & Terraced Gardens', 'Commercial Buildings', 'Zurich, Switzerland', 'Helvetia Capital Partners', 64000000, 142000, 2026, 'In Progress', 84, '28-story champagne-bronze glass commercial landmark with terraced sky gardens.', 'Net-zero operational carbon in a luxury tower.', 'Double-skin passive thermal facade with geothermal energy loops.', JSON.stringify(['/images/commercial-tower.jpg']), 1);
  }

  if ((db.prepare('SELECT COUNT(*) as c FROM leads').get() as { c: number }).c === 0) {
    db.prepare(`INSERT INTO leads (name, email, phone, source, interest_type, property_code, budget_range, message, status, assigned_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      'Alexander Rothschild', 'a.rothschild@private-office.ch', '+41 44 580 12 90', 'Private Referral', 'Luxury Architecture', '#5001', '$8M – $12M', 'Scheduling private twilight tour of Villa Solis Cantilever.', 'Site Visit', 'Elena Vance'
    );
  }

  if ((db.prepare('SELECT COUNT(*) as c FROM activities').get() as { c: number }).c === 0) {
    db.prepare(`INSERT INTO activities (type, title, detail, actor_name, entity_ref) VALUES (?, ?, ?, ?, ?)`).run(
      'system', 'Enterprise 200K+ Image Uniqueness Engine Active', 'SHA-256 + 64-bit Perceptual Hash guard enforcing 10 unique photographs per published property.', 'System', 'ENGINE'
    );
  }

  if ((db.prepare('SELECT COUNT(*) as c FROM notifications').get() as { c: number }).c === 0) {
    db.prepare(`INSERT INTO notifications (title, detail, type, is_read) VALUES (?, ?, 'property', 0)`).run(
      '3 Listings Awaiting Complete 10-Photo Galleries',
      '#5002, #5003, and #5004 are in Pending Images status until 10 unique photos are uploaded.'
    );
  }
}

export function logActivity(type: string, title: string, detail: string, actorName: string, entityRef = '') {
  db.prepare(`INSERT INTO activities (type, title, detail, actor_name, entity_ref) VALUES (?, ?, ?, ?, ?)`).run(
    type,
    title,
    detail,
    actorName,
    entityRef
  );
}
