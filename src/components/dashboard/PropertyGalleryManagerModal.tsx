import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Upload,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Sparkles,
  Fingerprint,
} from 'lucide-react';
import { apiRequest, getStoredToken } from '../../lib/api';
import type { Property, GalleryImageItem } from '../../types';
import { useToast } from '../../context/ToastContext';

const MANDATORY_SLOTS = [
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
];

interface PropertyGalleryManagerModalProps {
  property: Property;
  onClose: () => void;
  onUpdated: () => void;
}

interface DuplicateAlert {
  filename: string;
  method: string;
  similarityPct: number;
  matchedPropertyCode?: string;
  matchedGalleryUid?: string;
  matchedImageUrl?: string;
  message: string;
}

export const PropertyGalleryManagerModal: React.FC<PropertyGalleryManagerModalProps> = ({
  property,
  onClose,
  onUpdated,
}) => {
  const { notify } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [galleryUid, setGalleryUid] = useState(property.gallery_uid || '');
  const [images, setImages] = useState<GalleryImageItem[]>(property.gallery_images || []);
  const [missingCategories, setMissingCategories] = useState<string[]>(property.gallery_stats?.missingCategories || MANDATORY_SLOTS);
  const [canPublish, setCanPublish] = useState(Boolean(property.gallery_stats?.canPublish));
  const [selectedSlot, setSelectedSlot] = useState<string>(
    property.gallery_stats?.missingCategories?.[0] || MANDATORY_SLOTS[0]
  );
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [duplicateAlerts, setDuplicateAlerts] = useState<DuplicateAlert[]>([]);
  const [publishing, setPublishing] = useState(false);

  const loadGallery = useCallback(async () => {
    try {
      const res = await apiRequest<{
        galleryUid: string;
        images: GalleryImageItem[];
        missingCategories: string[];
        canPublish: boolean;
      }>(`/api/properties/${property.id}/gallery`);
      setGalleryUid(res.galleryUid);
      setImages(res.images);
      setMissingCategories(res.missingCategories);
      setCanPublish(res.canPublish);
      if (res.missingCategories.length > 0) setSelectedSlot(res.missingCategories[0]);
    } catch (err) {
      notify('Gallery Error', (err as Error).message, 'error');
    }
  }, [property.id, notify]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setUploadPct(15);
    setDuplicateAlerts([]);

    const form = new FormData();
    const files = Array.from(fileList);
    const assignedSlots: string[] = [];
    const missingQueue = [...missingCategories];

    files.forEach((f, idx) => {
      form.append('photos', f);
      if (idx === 0 && selectedSlot) {
        assignedSlots.push(selectedSlot);
        const pos = missingQueue.indexOf(selectedSlot);
        if (pos >= 0) missingQueue.splice(pos, 1);
      } else {
        assignedSlots.push(missingQueue.shift() || MANDATORY_SLOTS[(images.length + idx) % MANDATORY_SLOTS.length]);
      }
    });
    form.append('category_slots', JSON.stringify(assignedSlots));

    try {
      const token = getStoredToken();
      const xhr = new XMLHttpRequest();
      const responseData = await new Promise<{ status: number; body: Record<string, unknown> }>((resolve, reject) => {
        xhr.open('POST', `/api/properties/${property.id}/gallery/upload`);
        if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) setUploadPct(Math.round((ev.loaded / ev.total) * 90));
        };
        xhr.onload = () => {
          try {
            resolve({ status: xhr.status, body: JSON.parse(xhr.responseText) });
          } catch {
            reject(new Error('Invalid server response'));
          }
        };
        xhr.onerror = () => reject(new Error('Upload network failure'));
        xhr.send(form);
      });

      setUploadPct(100);
      const rejected = (responseData.body.rejectedDuplicates as DuplicateAlert[]) || [];
      if (rejected.length > 0) {
        setDuplicateAlerts(rejected);
        notify(
          'Duplicate Photograph Rejected',
          `${rejected.length} duplicate/similar photo(s) blocked by SHA-256 & Perceptual Hash guard. Please upload replacement photos.`,
          'error'
        );
      }
      if ((responseData.body.uploaded as unknown[])?.length > 0) {
        notify('Unique Photos Added', String(responseData.body.message || 'Uploaded successfully.'), 'success');
      }
      await loadGallery();
      onUpdated();
    } catch (err) {
      notify('Upload Failed', (err as Error).message, 'error');
    } finally {
      setUploading(false);
      setTimeout(() => setUploadPct(0), 600);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReorder = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= images.length) return;
    const copy = [...images];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setImages(copy);
    await apiRequest(`/api/properties/${property.id}/gallery/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ items: copy.map((im, i) => ({ id: im.id, sort_order: i, category_slot: im.category_slot })) }),
    });
    onUpdated();
  };

  const handleChangeSlot = async (imgId: number, slot: string) => {
    const updated = images.map((im) => (im.id === imgId ? { ...im, category_slot: slot } : im));
    setImages(updated);
    await apiRequest(`/api/properties/${property.id}/gallery/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ items: updated.map((im, i) => ({ id: im.id, sort_order: i, category_slot: im.category_slot })) }),
    });
    await loadGallery();
    onUpdated();
  };

  const handleDelete = async (imgId: number) => {
    await apiRequest(`/api/properties/${property.id}/gallery/${imgId}`, { method: 'DELETE' });
    notify('Photo Deleted', 'Removed from independent gallery & object storage.', 'info');
    await loadGallery();
    onUpdated();
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      await apiRequest(`/api/properties/${property.id}/admin-flags`, {
        method: 'PATCH',
        body: JSON.stringify({ approval_status: 'Published', verified: true }),
      });
      notify('Property Published!', `${property.code} passed the 10-unique-photo gate and is live.`, 'success');
      onUpdated();
      onClose();
    } catch (err) {
      notify('Publish Blocked', (err as Error).message, 'error');
    } finally {
      setPublishing(false);
    }
  };

  const pctDone = Math.min(100, Math.round((images.length / 10) * 100));

  return (
    <div onClick={onClose} className="fixed inset-0 z-[97] bg-black/82 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-3xl bg-[#110D1B] border border-[#C9A96E]/35 shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tech">
              <span className="text-[#E2C792]">{property.code}</span>
              <span className="text-white/40">•</span>
              <span className="text-purple-300">Gallery ID: {galleryUid}</span>
              <span className="text-white/40">•</span>
              <span className={canPublish ? 'text-emerald-300' : 'text-amber-300'}>
                {images.length}/10 Unique Verified Photos
              </span>
            </div>
            <h2 className="font-serif-editorial text-2xl text-white mt-0.5">
              Independent 10-Photo Gallery — {property.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!canPublish || publishing}
              onClick={handlePublish}
              className="btn-gold rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              {publishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              <span>{canPublish ? 'Approve & Publish Listing' : 'Requires 10 Unique Photos'}</span>
            </button>
            <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg bg-white/[0.07] flex items-center justify-center text-white/75">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Progress Bar + 10 Mandatory Category Checklist */}
          <div className="rounded-2xl p-4 bg-black/35 border border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">Mandatory 10-Category Photo Completeness</span>
              <span className="font-mono-tech text-[#E2C792]">{pctDone}% ({images.length}/10)</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-purple-500 via-[#C9A96E] to-emerald-400 transition-all" style={{ width: `${pctDone}%` }} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {MANDATORY_SLOTS.map((slot, i) => {
                const filled = !missingCategories.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`text-left px-2.5 py-1.5 rounded-xl text-[10px] border transition-all flex items-center gap-1.5 ${
                      filled
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                        : selectedSlot === slot
                        ? 'bg-purple-600/25 border-purple-400 text-white'
                        : 'bg-white/[0.03] border-white/10 text-white/55 hover:text-white'
                    }`}
                  >
                    {filled ? <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-300" /> : <span className="font-mono-tech">{i + 1}.</span>}
                    <span className="truncate">{slot}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Real-Time SHA-256 / Perceptual Hash Duplicate Rejection Alert */}
          {duplicateAlerts.length > 0 && (
            <div className="rounded-2xl p-4 bg-rose-500/15 border border-rose-400/45 space-y-3">
              <div className="flex items-center gap-2 text-rose-200 text-xs font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Duplicate / Visually Similar Photograph Rejected — Upload Original Replacement Photos</span>
              </div>
              {duplicateAlerts.map((d, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-black/45 border border-rose-400/25 flex items-center gap-3 text-xs">
                  {d.matchedImageUrl && (
                    <img src={d.matchedImageUrl} alt="Matched existing" className="w-16 h-12 rounded-lg object-cover shrink-0 border border-rose-400/40" />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{d.filename}</p>
                    <p className="text-rose-200/90 mt-0.5">{d.message}</p>
                    <p className="font-mono-tech text-[10px] text-white/50 mt-0.5">
                      Method: {d.method} • Similarity: {d.similarityPct}% • Matched Gallery: {d.matchedGalleryUid}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Upload Zone */}
          <div className="rounded-2xl p-5 border-2 border-dashed border-[#C9A96E]/35 bg-black/25 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <p className="text-xs font-semibold text-white flex items-center justify-center sm:justify-start gap-2">
                <Fingerprint className="w-4 h-4 text-[#E2C792]" />
                SHA-256 + 64-Bit Perceptual Hash Uniqueness Verified on Upload
              </p>
              <p className="text-[11px] text-white/55">
                Supports JPG, PNG, WebP • Auto-generates WebP thumbnails • Target slot:{' '}
                <strong className="text-[#E2C792]">{selectedSlot}</strong>
              </p>
              {uploadPct > 0 && (
                <div className="w-64 h-1.5 rounded-full bg-white/10 overflow-hidden mt-2">
                  <div className="h-full bg-[#C9A96E]" style={{ width: `${uploadPct}%` }} />
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleUploadFiles(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="btn-amethyst rounded-xl px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <span>{uploading ? `Verifying ${uploadPct}%...` : 'Upload Unique Photos'}</span>
              </button>
            </div>
          </div>

          {/* Uploaded Gallery Grid with Thumbnails, Hash Telemetry, Ordering & Slot Selector */}
          {images.length === 0 ? (
            <div className="rounded-2xl p-10 bg-black/25 border border-white/10 text-center space-y-2">
              <Sparkles className="w-6 h-6 text-[#C9A96E] mx-auto" />
              <p className="text-sm text-white/80">This property gallery is empty (0/10 unique photographs).</p>
              <p className="text-xs text-white/45">
                Upload 10 original photographs covering all 10 mandatory architectural room categories to publish.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {images.map((img, idx) => (
                <div key={img.id} className="rounded-2xl overflow-hidden bg-black/45 border border-white/12 flex flex-col">
                  <div className="relative h-40 bg-black">
                    <img src={img.thumbnail_url || img.cdn_url} alt={img.category_slot} className="w-full h-full object-cover" />
                    <span className="absolute top-2 left-2 text-[10px] font-mono-tech px-2 py-0.5 rounded bg-black/75 text-[#E2C792]">
                      #{idx + 1} • {img.width}×{img.height}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(img.id)}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/75 text-rose-300 hover:bg-rose-600 hover:text-white"
                      title="Delete photograph"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-3 space-y-2 text-xs">
                    <select
                      value={img.category_slot}
                      onChange={(e) => handleChangeSlot(img.id, e.target.value)}
                      className="w-full rounded-lg bg-[#191228] border border-white/15 px-2.5 py-1.5 text-[11px] text-white"
                    >
                      {MANDATORY_SLOTS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <div className="flex items-center justify-between text-[10px] font-mono-tech text-white/45">
                      <span title={`SHA-256: ${img.sha256_hash}`}>pHash: {img.perceptual_hash}</span>
                      <div className="flex items-center gap-1">
                        <button type="button" disabled={idx === 0} onClick={() => handleReorder(idx, -1)} className="p-1 rounded bg-white/10 text-white disabled:opacity-30">
                          <ArrowLeft className="w-3 h-3" />
                        </button>
                        <button type="button" disabled={idx === images.length - 1} onClick={() => handleReorder(idx, 1)} className="p-1 rounded bg-white/10 text-white disabled:opacity-30">
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
