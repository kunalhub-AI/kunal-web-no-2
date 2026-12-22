import crypto from 'node:crypto';
import sharp from 'sharp';
import { storeGalleryImagePair } from '../storage/objectStorage.ts';

export const MANDATORY_IMAGE_CATEGORIES = [
  'Front Exterior View',
  'Rear Exterior View',
  'Main Entrance',
  'Living Room',
  'Master Bedroom',
  'Second Bedroom',
  'Kitchen',
  'Bathroom',
  'Balcony / Terrace',
  'Garden / Swimming Pool / Additional Interior',
] as const;

export type MandatoryImageCategory = (typeof MANDATORY_IMAGE_CATEGORIES)[number];

export const MIN_REQUIRED_UNIQUE_IMAGES = 10;
export const PERCEPTUAL_SIMILARITY_MAX_HAMMING = 12; // <= 12 bits out of 64 (>= 81.25% visual similarity; catches resizes, re-encoding & mild crops)

export interface ComputedImageFingerprint {
  sha256: string;
  perceptualHash: string; // 16-char hex = 64-bit dHash
  width: number;
  height: number;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  ext: '.jpg' | '.png' | '.webp';
  fileSizeBytes: number;
  thumbBuffer: Buffer;
}

/**
 * Computes:
 * 1. Exact SHA-256 cryptographic digest of original bytes
 * 2. True 64-bit Perceptual Difference Hash (dHash) using Sharp 9x8 grayscale luminance gradients
 * 3. Image metadata (dimensions, validated format)
 * 4. Auto-generated optimized 480x320 WebP thumbnail
 */
export async function computeImageFingerprints(buffer: Buffer): Promise<ComputedImageFingerprint> {
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  const meta = await sharp(buffer).metadata();
  const fmt = meta.format;
  if (!fmt || !['jpeg', 'png', 'webp'].includes(fmt)) {
    throw new Error('Only JPG, PNG, and WebP photographs are supported.');
  }

  const mimeType: ComputedImageFingerprint['mimeType'] =
    fmt === 'png' ? 'image/png' : fmt === 'webp' ? 'image/webp' : 'image/jpeg';
  const ext: ComputedImageFingerprint['ext'] =
    fmt === 'png' ? '.png' : fmt === 'webp' ? '.webp' : '.jpg';

  // Compute 64-bit dHash (9 wide x 8 tall -> compare each pixel to right neighbor = 64 bits)
  const grayPixels = await sharp(buffer)
    .grayscale()
    .resize(9, 8, { fit: 'fill' })
    .raw()
    .toBuffer();

  let bits = 0n;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const left = grayPixels[row * 9 + col];
      const right = grayPixels[row * 9 + col + 1];
      bits = (bits << 1n) | (left > right ? 1n : 0n);
    }
  }
  const perceptualHash = bits.toString(16).padStart(16, '0');

  // Generate crisp WebP thumbnail automatically
  const thumbBuffer = await sharp(buffer)
    .rotate()
    .resize(480, 320, { fit: 'cover', position: 'centre' })
    .webp({ quality: 82 })
    .toBuffer();

  return {
    sha256,
    perceptualHash,
    width: meta.width || 0,
    height: meta.height || 0,
    mimeType,
    ext,
    fileSizeBytes: buffer.length,
    thumbBuffer,
  };
}

/** Exact bit-level Hamming distance between two 64-bit hex perceptual hashes (0..64) */
export function hammingDistanceHex64(hexA: string, hexB: string): number {
  if (!hexA || !hexB || hexA.length !== 16 || hexB.length !== 16) return 64;
  let xor = BigInt(`0x${hexA}`) ^ BigInt(`0x${hexB}`);
  let dist = 0;
  while (xor > 0n) {
    dist += Number(xor & 1n);
    xor >>= 1n;
  }
  return dist;
}

export interface DuplicateCheckMatch {
  isDuplicate: boolean;
  method?: 'SHA-256 Exact' | 'Perceptual Hash Similar';
  hammingDistance?: number;
  similarityPct?: number;
  matchedPropertyId?: number;
  matchedPropertyCode?: string;
  matchedGalleryUid?: string;
  matchedImageUrl?: string;
}

export interface ExistingImageHashRow {
  property_id: number;
  property_code?: string;
  gallery_uid: string;
  cdn_url: string;
  sha256_hash: string;
  perceptual_hash: string;
}

export function detectDuplicateImage(
  candidate: { sha256: string; perceptualHash: string },
  existingImages: ExistingImageHashRow[]
): DuplicateCheckMatch {
  // Pass 1: Exact SHA-256 match across entire database (same property OR any other property)
  for (const row of existingImages) {
    if (row.sha256_hash === candidate.sha256) {
      return {
        isDuplicate: true,
        method: 'SHA-256 Exact',
        hammingDistance: 0,
        similarityPct: 100,
        matchedPropertyId: row.property_id,
        matchedPropertyCode: row.property_code,
        matchedGalleryUid: row.gallery_uid,
        matchedImageUrl: row.cdn_url,
      };
    }
  }

  // Pass 2: Perceptual Hash visual similarity detection (catches resized/recompressed/cropped duplicates)
  let bestDist = 65;
  let bestRow: ExistingImageHashRow | null = null;
  for (const row of existingImages) {
    const dist = hammingDistanceHex64(candidate.perceptualHash, row.perceptual_hash);
    if (dist <= PERCEPTUAL_SIMILARITY_MAX_HAMMING && dist < bestDist) {
      bestDist = dist;
      bestRow = row;
    }
  }

  if (bestRow) {
    const similarityPct = Number((((64 - bestDist) / 64) * 100).toFixed(2));
    return {
      isDuplicate: true,
      method: 'Perceptual Hash Similar',
      hammingDistance: bestDist,
      similarityPct,
      matchedPropertyId: bestRow.property_id,
      matchedPropertyCode: bestRow.property_code,
      matchedGalleryUid: bestRow.gallery_uid,
      matchedImageUrl: bestRow.cdn_url,
    };
  }

  return { isDuplicate: false };
}

export async function processAndStoreUniqueImage(
  galleryUid: string,
  buffer: Buffer,
  existingImages: ExistingImageHashRow[]
) {
  const fp = await computeImageFingerprints(buffer);
  const dup = detectDuplicateImage(fp, existingImages);
  if (dup.isDuplicate) {
    return { rejected: true as const, duplicate: dup, fingerprint: fp };
  }
  const stored = storeGalleryImagePair(galleryUid, buffer, fp.thumbBuffer, fp.ext);
  return { rejected: false as const, stored, fingerprint: fp };
}
