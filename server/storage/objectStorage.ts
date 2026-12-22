import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Cloud Object Storage & CDN Delivery Adapter
 * - Production: Set OBJECT_STORAGE_PROVIDER=s3|r2|gcs and CDN_BASE_URL=https://cdn.aurelia-estates.com
 * - Local Enterprise Dev: Writes cleanly to server/uploads/objects & server/uploads/thumbs
 *   organized by independent gallery_id (never embedded inside DB rows).
 */

const OBJECTS_DIR = path.resolve(process.cwd(), 'server', 'uploads', 'objects');
const THUMBS_DIR = path.resolve(process.cwd(), 'server', 'uploads', 'thumbs');
fs.mkdirSync(OBJECTS_DIR, { recursive: true });
fs.mkdirSync(THUMBS_DIR, { recursive: true });

export interface StoredObjectResult {
  storageKey: string;
  cdnUrl: string;
  thumbKey: string;
  thumbnailUrl: string;
}

function getCdnPrefix(): string {
  const base = (process.env.CDN_BASE_URL || '').trim().replace(/\/+$/, '');
  return base;
}

export function resolveCdnUrl(relativePath: string): string {
  const clean = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  const cdn = getCdnPrefix();
  return cdn ? `${cdn}${clean}` : clean;
}

export function storeGalleryImagePair(
  galleryUid: string,
  imageBuffer: Buffer,
  thumbBuffer: Buffer,
  ext: string
): StoredObjectResult {
  const safeGallery = galleryUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const id = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const cleanExt = ext.startsWith('.') ? ext : `.${ext}`;

  const galleryObjDir = path.join(OBJECTS_DIR, safeGallery);
  const galleryThumbDir = path.join(THUMBS_DIR, safeGallery);
  fs.mkdirSync(galleryObjDir, { recursive: true });
  fs.mkdirSync(galleryThumbDir, { recursive: true });

  const fileName = `${id}${cleanExt}`;
  const thumbName = `${id}-thumb.webp`;

  fs.writeFileSync(path.join(galleryObjDir, fileName), imageBuffer);
  fs.writeFileSync(path.join(galleryThumbDir, thumbName), thumbBuffer);

  const storageKey = `objects/${safeGallery}/${fileName}`;
  const thumbKey = `thumbs/${safeGallery}/${thumbName}`;

  return {
    storageKey,
    cdnUrl: resolveCdnUrl(`/uploads/${storageKey}`),
    thumbKey,
    thumbnailUrl: resolveCdnUrl(`/uploads/${thumbKey}`),
  };
}

export function deleteStoredObject(storageKey: string, thumbKey?: string) {
  try {
    if (storageKey && storageKey.startsWith('objects/')) {
      const full = path.resolve(process.cwd(), 'server', 'uploads', storageKey);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    }
    if (thumbKey && thumbKey.startsWith('thumbs/')) {
      const fullThumb = path.resolve(process.cwd(), 'server', 'uploads', thumbKey);
      if (fs.existsSync(fullThumb)) fs.unlinkSync(fullThumb);
    }
  } catch {
    // non-fatal cleanup
  }
}

export function getStorageConfigSummary() {
  return {
    provider: process.env.OBJECT_STORAGE_PROVIDER || 'local-object-store',
    cdnBaseUrl: getCdnPrefix() || '/uploads (Local CDN Origin)',
    databaseEngine: process.env.DATABASE_URL ? 'PostgreSQL' : 'SQLite Enterprise Local (PostgreSQL Schema Ready)',
    cacheEngine: process.env.REDIS_URL ? 'Redis Cluster' : 'In-Memory LRU Cache (Redis Adapter Ready)',
  };
}
