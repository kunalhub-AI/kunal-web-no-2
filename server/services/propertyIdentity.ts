import crypto from 'node:crypto';

export function generatePropertyUid(): string {
  return `AUR-P-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export function generateGalleryUid(): string {
  return `GAL-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export function generateOwnerAgentUid(prefix: 'AGT' | 'OWN' | 'BLD' = 'AGT'): string {
  return `${prefix}-${crypto.randomInt(10000, 99999)}`;
}

export function generateImageUid(): string {
  return `IMG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export function buildPropertySlug(title: string, city: string, code: string): string {
  const base = `${title}-${city}-${code.replace('#', '')}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
  return base || `aurelia-property-${Date.now()}`;
}

export function computePropertyDedupFingerprint(address: string, city: string, locality: string): string {
  const normalized = `${address}|${locality}|${city}`
    .toLowerCase()
    .replace(/[^a-z0-9|]/g, '')
    .trim();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

/** Jaccard token similarity (0..1) for fuzzy duplicate listing detection */
export function computeListingSimilarity(a: string, b: string): number {
  const tokensA = new Set(a.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((t) => t.length > 2));
  const tokensB = new Set(b.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((t) => t.length > 2));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let inter = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) inter++;
  }
  return inter / (tokensA.size + tokensB.size - inter);
}
