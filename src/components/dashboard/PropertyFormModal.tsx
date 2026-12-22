import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Loader2, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { CATEGORY_GROUPS } from '../../data/marketplaceCatalog';
import type { Property } from '../../types';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';

interface PropertyFormModalProps {
  property?: Property | null;
  onClose: () => void;
  onSaved: (prop: Property) => void;
}

const ALL_TYPES = Array.from(new Set(CATEGORY_GROUPS.flatMap((g) => g.items.map((it) => it.name))));

/**
 * Enterprise Property Metadata Modal:
 * - Zero image reuse across properties (no shared stock image picker!).
 * - Saving a new property generates its unique Property ID, Gallery ID, Owner/Agent ID & SEO Slug
 *   in `Pending Images` status and immediately opens the 10-Unique-Photo Gallery Manager.
 */
export const PropertyFormModal: React.FC<PropertyFormModalProps> = ({ property, onClose, onSaved }) => {
  const { notify } = useToast();
  const { playInteraction } = useSound();

  const [form, setForm] = useState({
    code: property?.code || '',
    title: property?.title || '',
    subtitle: property?.subtitle || 'Luxury Villa for Sale',
    description: property?.description || '',
    price: property?.price ?? 5500000,
    rent_price: property?.rent_price ?? 25000,
    location: property?.location || '',
    city: property?.city || 'Beverly Hills',
    locality: property?.locality || 'Trousdale Estates',
    category: property?.category || 'Luxury Villas',
    super_category: property?.super_category || 'Residential',
    listing_type: property?.listing_type || 'For Sale',
    bedrooms: property?.bedrooms ?? 4,
    bathrooms: property?.bathrooms ?? 4,
    sqft: property?.sqft ?? 4800,
    lot_area: property?.lot_area || '0.65 Acres',
    furnishing: property?.furnishing || 'Furnished',
    construction_status: property?.construction_status || 'Ready to Move',
    status: property?.status || ('Available' as Property['status']),
    architect: property?.architect || 'Elena Vance, AIA',
    year_built: property?.year_built ?? 2026,
    broker_name: property?.broker_name || 'Elena Vance',
    amenitiesText: (property?.amenities || ['Infinity Pool', 'Smart Lighting', 'Wine Vault']).join(', '),
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const payload = {
      code: form.code || undefined,
      title: form.title,
      subtitle: form.subtitle,
      description: form.description,
      price: Number(form.price),
      rent_price: Number(form.rent_price),
      location: form.location,
      city: form.city,
      locality: form.locality,
      category: form.category,
      super_category: form.super_category,
      listing_type: form.listing_type,
      bedrooms: Number(form.bedrooms),
      bathrooms: Number(form.bathrooms),
      sqft: Number(form.sqft),
      lot_area: form.lot_area,
      furnishing: form.furnishing,
      construction_status: form.construction_status,
      status: form.status,
      architect: form.architect,
      year_built: Number(form.year_built),
      broker_name: form.broker_name,
      amenities: form.amenitiesText.split(',').map((s) => s.trim()).filter(Boolean),
    };

    try {
      const res = property
        ? await apiRequest<{ property: Property }>(`/api/properties/${property.id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await apiRequest<{ property: Property }>('/api/properties', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      playInteraction();
      notify(
        property ? 'Property Updated' : 'Independent Gallery Created',
        property
          ? `${res.property.title} (${res.property.code}) saved.`
          : `${res.property.code} initialized with Gallery ${res.property.gallery_uid}. Upload 10 unique room photos to publish.`,
        'success'
      );
      onSaved(res.property);
    } catch (err) {
      setError((err as Error).message || 'Failed to save property.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-3xl bg-[#130D1B] border border-purple-500/30 shadow-2xl overflow-hidden my-auto"
      >
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-display font-semibold text-white">
              {property ? `Edit Property ${property.code}` : 'Create New Property & Independent Gallery'}
            </h2>
            <p className="text-xs text-white/50">
              Anti-duplicate validation &amp; strict 10-unique-photo publishing policy active
            </p>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-white/75">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {!property && (
            <div className="rounded-2xl p-3.5 bg-[#C9A96E]/10 border border-[#C9A96E]/30 flex items-start gap-2.5 text-xs text-[#FAF6F0]/85">
              <ShieldCheck className="w-4 h-4 text-[#E2C792] shrink-0 mt-0.5" />
              <span>
                Creating this listing allocates a unique <strong>Property UID</strong>, <strong>Gallery ID</strong>, and <strong>SEO Slug</strong> in <strong>Pending Images</strong> status, then immediately opens the 10-Unique-Photo Uploader with SHA-256 &amp; Perceptual Hash duplicate detection.
              </span>
            </div>
          )}

          {error && <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs text-rose-200">{error}</div>}

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Property Name *</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Villa Aurelia Horizon" className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Property ID</label>
              <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="Auto (#5005)" disabled={Boolean(property)} className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm font-mono-tech text-[#E2C792] disabled:opacity-50" />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Asking Price (USD) *</label>
              <input type="number" required min={1} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm font-mono-tech text-white" />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Super Category</label>
              <select value={form.super_category} onChange={(e) => setForm({ ...form, super_category: e.target.value })} className="w-full rounded-xl bg-[#191124] border border-white/12 px-3.5 py-2.5 text-sm text-white">
                {CATEGORY_GROUPS.map((g) => <option key={g.superCategory}>{g.superCategory}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Property Type</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl bg-[#191124] border border-white/12 px-3.5 py-2.5 text-sm text-white">
                {ALL_TYPES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-3">
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Complete Street Address *</label>
              <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="3605 Parker Ridge Rd, Beverly Hills, CA 90210" className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
            </div>
            <input required placeholder="City *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
            <input required placeholder="Locality *" value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Property['status'] })} className="rounded-xl bg-[#191124] border border-white/12 px-3.5 py-2.5 text-sm text-white">
              <option value="Available">Available</option>
              <option value="Under Offer">Under Offer</option>
              <option value="Reserved">Reserved</option>
              <option value="Sold">Sold</option>
              <option value="Rented">Rented</option>
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <input type="number" min={0} placeholder="Beds" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: Number(e.target.value) })} className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-sm text-white" />
            <input type="number" min={0} placeholder="Baths" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: Number(e.target.value) })} className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-sm text-white" />
            <input type="number" min={0} placeholder="Sqft" value={form.sqft} onChange={(e) => setForm({ ...form, sqft: Number(e.target.value) })} className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-sm text-white" />
            <input placeholder="Lot Area" value={form.lot_area} onChange={(e) => setForm({ ...form, lot_area: e.target.value })} className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-sm text-white" />
          </div>

          <textarea required minLength={15} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Architectural description (15+ characters)..." className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white resize-none" />
          <input value={form.amenitiesText} onChange={(e) => setForm({ ...form, amenitiesText: e.target.value })} placeholder="Amenities (comma-separated)" className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-sm text-white" />

          <div className="pt-3 border-t border-white/10 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-xs text-white/70 border border-white/10">Cancel</button>
            <button type="submit" disabled={saving} className="btn-amethyst rounded-xl px-6 py-2.5 text-xs font-semibold inline-flex items-center gap-2">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{property ? 'Save Changes' : 'Create & Open 10-Photo Gallery →'}</span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
