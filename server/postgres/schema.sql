-- ============================================================================
-- AURELIA — ENTERPRISE 200,000+ LUXURY PROPERTY MARKETPLACE POSTGRESQL SCHEMA
-- Production relational architecture engineered for 200K–1M+ active & archived
-- listings, strict 10-unique-image galleries, SHA-256 + perceptual hash dedup,
-- cloud object storage / CDN delivery, and background bulk import workers.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS btree_gin;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Normalized Owners & Agents Directory
CREATE TABLE IF NOT EXISTS owners_agents (
  id                BIGSERIAL PRIMARY KEY,
  owner_agent_uid   VARCHAR(32) UNIQUE NOT NULL, -- e.g. AGT-1001 / OWN-2041
  user_id           BIGINT,
  account_type      VARCHAR(24) NOT NULL CHECK (account_type IN ('owner', 'agent', 'builder', 'partner')),
  full_name         VARCHAR(180) NOT NULL,
  organization      VARCHAR(180) DEFAULT '',
  email             VARCHAR(180) NOT NULL,
  phone             VARCHAR(40) DEFAULT '',
  rera_license      VARCHAR(80) DEFAULT '',
  verified          BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Independent Property Galleries (1-to-1 with Property, never shared)
CREATE TABLE IF NOT EXISTS property_galleries (
  id                    BIGSERIAL PRIMARY KEY,
  gallery_uid           VARCHAR(40) UNIQUE NOT NULL, -- e.g. GAL-2026-908121
  property_id           BIGINT UNIQUE,
  approved_image_count  INTEGER NOT NULL DEFAULT 0,
  has_all_mandatory     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Core Properties Table (Engineered for 200,000+ active & archived records)
CREATE TABLE IF NOT EXISTS properties (
  id                       BIGSERIAL PRIMARY KEY,
  property_uid             VARCHAR(40) UNIQUE NOT NULL, -- AUR-P-2026-000001
  code                     VARCHAR(32) UNIQUE NOT NULL, -- #5001
  slug                     VARCHAR(220) UNIQUE NOT NULL,
  gallery_uid              VARCHAR(40) UNIQUE NOT NULL REFERENCES property_galleries(gallery_uid),
  owner_agent_uid          VARCHAR(32) NOT NULL,
  external_source          VARCHAR(80) DEFAULT 'direct',
  external_source_id       VARCHAR(120) DEFAULT '',
  dedup_fingerprint        CHAR(64) NOT NULL,           -- SHA-256(normalized address + city + locality)
  title                    VARCHAR(240) NOT NULL,
  subtitle                 VARCHAR(240) NOT NULL,
  description              TEXT NOT NULL,
  price                    NUMERIC(15,2) NOT NULL CHECK (price >= 0),
  rent_price               NUMERIC(12,2) NOT NULL DEFAULT 0,
  deposit_amount           NUMERIC(12,2) NOT NULL DEFAULT 0,
  maintenance_charges      NUMERIC(10,2) NOT NULL DEFAULT 0,
  address_full             TEXT NOT NULL,
  city                     VARCHAR(100) NOT NULL,
  locality                 VARCHAR(140) NOT NULL,
  state                    VARCHAR(100) DEFAULT '',
  pin_code                 VARCHAR(24) DEFAULT '',
  super_category           VARCHAR(32) NOT NULL CHECK (super_category IN ('Residential', 'Commercial', 'Rental', 'New Projects')),
  category                 VARCHAR(64) NOT NULL,
  listing_type             VARCHAR(24) NOT NULL DEFAULT 'For Sale',
  bedrooms                 SMALLINT NOT NULL DEFAULT 0,
  bathrooms                SMALLINT NOT NULL DEFAULT 0,
  balconies                SMALLINT NOT NULL DEFAULT 0,
  floors                   SMALLINT NOT NULL DEFAULT 1,
  parking_spaces           SMALLINT NOT NULL DEFAULT 0,
  sqft                     INTEGER NOT NULL DEFAULT 0,
  carpet_area              INTEGER NOT NULL DEFAULT 0,
  lot_area                 VARCHAR(80) DEFAULT '',
  furnishing               VARCHAR(32) DEFAULT 'Furnished',
  construction_status      VARCHAR(40) DEFAULT 'Ready to Move',
  possession_date          VARCHAR(40) DEFAULT 'Immediate',
  rera_id                  VARCHAR(80) DEFAULT '',
  rera_registered          BOOLEAN NOT NULL DEFAULT FALSE,
  owner_listed             BOOLEAN NOT NULL DEFAULT FALSE,
  verified                 BOOLEAN NOT NULL DEFAULT FALSE,
  featured                 BOOLEAN NOT NULL DEFAULT FALSE,
  approval_status          VARCHAR(24) NOT NULL DEFAULT 'Pending Images'
                           CHECK (approval_status IN ('Draft', 'Pending Images', 'Pending Review', 'Approved', 'Published', 'Archived')),
  status                   VARCHAR(24) NOT NULL DEFAULT 'Available'
                           CHECK (status IN ('Available', 'Under Offer', 'Reserved', 'Sold', 'Rented', 'Archived')),
  amenities_json           JSONB NOT NULL DEFAULT '[]'::jsonb,
  neighborhood_json        JSONB NOT NULL DEFAULT '{}'::jsonb,
  video_cdn_url            TEXT DEFAULT '',
  floor_plan_cdn_url       TEXT DEFAULT '',
  model_3d_cdn_url         TEXT DEFAULT '',
  views_count              INTEGER NOT NULL DEFAULT 0,
  created_by               BIGINT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Separate Property Images Table (NEVER embedded as blobs in properties!)
--    Global UNIQUE constraint on sha256_hash prevents exact reuse across all 200K+ properties.
CREATE TABLE IF NOT EXISTS property_images (
  id                 BIGSERIAL PRIMARY KEY,
  image_uid          VARCHAR(40) UNIQUE NOT NULL,
  gallery_uid        VARCHAR(40) NOT NULL REFERENCES property_galleries(gallery_uid) ON DELETE CASCADE,
  property_id        BIGINT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  category_slot      VARCHAR(64) NOT NULL,              -- One of 10 mandatory architectural room slots
  storage_key        TEXT NOT NULL,                     -- S3 / R2 / GCS object key
  cdn_url            TEXT NOT NULL,                     -- CDN optimized delivery URL
  thumbnail_url      TEXT NOT NULL,                     -- Auto-generated WebP thumbnail URL
  original_filename  VARCHAR(255) NOT NULL,
  mime_type          VARCHAR(40) NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  file_size_bytes    INTEGER NOT NULL,
  width              INTEGER NOT NULL,
  height             INTEGER NOT NULL,
  sha256_hash        CHAR(64) UNIQUE NOT NULL,          -- Global exact-duplicate prevention
  perceptual_hash    CHAR(16) NOT NULL,                 -- 64-bit dHash for visual similarity checks
  sort_order         SMALLINT NOT NULL DEFAULT 0,
  approval_status    VARCHAR(24) NOT NULL DEFAULT 'Approved'
                     CHECK (approval_status IN ('Approved', 'Pending', 'Rejected')),
  license_source     VARCHAR(120) DEFAULT 'Original / Licensed',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Duplicate Image Detection Audit Log
CREATE TABLE IF NOT EXISTS duplicate_image_reports (
  id                       BIGSERIAL PRIMARY KEY,
  attempted_property_id    BIGINT,
  attempted_gallery_uid    VARCHAR(40),
  matched_property_id      BIGINT,
  matched_gallery_uid      VARCHAR(40),
  matched_image_url        TEXT,
  attempted_filename       VARCHAR(255),
  detection_method         VARCHAR(32) NOT NULL CHECK (detection_method IN ('SHA-256 Exact', 'Perceptual Hash Similar')),
  hamming_distance         SMALLINT NOT NULL DEFAULT 0,
  similarity_pct           NUMERIC(5,2) NOT NULL,
  sha256_hash              CHAR(64),
  perceptual_hash          CHAR(16),
  actor_email              VARCHAR(180),
  resolution_status        VARCHAR(24) NOT NULL DEFAULT 'Rejected',
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Background Bulk Import Jobs & Per-Row Error Reports
CREATE TABLE IF NOT EXISTS import_jobs (
  id                    BIGSERIAL PRIMARY KEY,
  job_uid               VARCHAR(40) UNIQUE NOT NULL,
  source_type           VARCHAR(24) NOT NULL CHECK (source_type IN ('CSV', 'Excel', 'JSON', 'Authorized API')),
  source_name           VARCHAR(240) NOT NULL,
  status                VARCHAR(24) NOT NULL DEFAULT 'Queued'
                        CHECK (status IN ('Queued', 'Validating', 'Processing', 'Completed', 'Completed with Errors', 'Failed')),
  total_rows            INTEGER NOT NULL DEFAULT 0,
  successful_rows       INTEGER NOT NULL DEFAULT 0,
  failed_rows           INTEGER NOT NULL DEFAULT 0,
  duplicate_rows        INTEGER NOT NULL DEFAULT 0,
  missing_photos_rows   INTEGER NOT NULL DEFAULT 0,
  invalid_price_rows    INTEGER NOT NULL DEFAULT 0,
  missing_desc_rows     INTEGER NOT NULL DEFAULT 0,
  pending_approval_rows INTEGER NOT NULL DEFAULT 0,
  created_by            VARCHAR(180) NOT NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at          TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS import_job_errors (
  id              BIGSERIAL PRIMARY KEY,
  job_id          BIGINT NOT NULL REFERENCES import_jobs(id) ON DELETE CASCADE,
  row_number      INTEGER NOT NULL,
  error_code      VARCHAR(40) NOT NULL,
  error_message   TEXT NOT NULL,
  raw_row_json    JSONB NOT NULL
);

-- ============================================================================
-- HIGH-SCALE INDEXES FOR 200,000+ LISTING SUB-50ms SEARCH & FILTERING
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_props_published_marketplace
  ON properties (super_category, category, city, price DESC, created_at DESC)
  WHERE approval_status = 'Published' AND status != 'Archived';

CREATE INDEX IF NOT EXISTS idx_props_city_locality_beds
  ON properties (city, locality, bedrooms, bathrooms, sqft);

CREATE INDEX IF NOT EXISTS idx_props_listing_filters
  ON properties (listing_type, furnishing, construction_status, verified, rera_registered);

CREATE INDEX IF NOT EXISTS idx_props_dedup_fingerprint
  ON properties (dedup_fingerprint);

CREATE INDEX IF NOT EXISTS idx_props_external_source
  ON properties (external_source, external_source_id)
  WHERE external_source_id <> '';

CREATE INDEX IF NOT EXISTS idx_props_amenities_gin
  ON properties USING GIN (amenities_json);

CREATE INDEX IF NOT EXISTS idx_props_title_trgm
  ON properties USING GIN (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_props_locality_trgm
  ON properties USING GIN (locality gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_images_gallery_order
  ON property_images (gallery_uid, sort_order ASC);

CREATE INDEX IF NOT EXISTS idx_images_perceptual
  ON property_images (perceptual_hash);

-- ============================================================================
-- DATABASE-LEVEL GUARD: BLOCK PUBLISHING WITH FEWER THAN 10 UNIQUE IMAGES
-- ============================================================================
CREATE OR REPLACE FUNCTION enforce_min_ten_unique_images()
RETURNS TRIGGER AS $$
DECLARE
  img_count INTEGER;
BEGIN
  IF NEW.approval_status = 'Published' THEN
    SELECT COUNT(*) INTO img_count
    FROM property_images
    WHERE property_id = NEW.id AND approval_status = 'Approved';
    IF img_count < 10 THEN
      RAISE EXCEPTION 'Cannot publish property %: requires at least 10 unique approved photographs (currently has %).', NEW.code, img_count;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_min_ten_unique_images ON properties;
CREATE TRIGGER trg_enforce_min_ten_unique_images
BEFORE INSERT OR UPDATE ON properties
FOR EACH ROW EXECUTE FUNCTION enforce_min_ten_unique_images();
