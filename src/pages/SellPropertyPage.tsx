import React, { useState, useRef, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Upload,
  Trash2,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Film,
  Box,
  FileSpreadsheet,
  Save,
  Send,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Camera,
} from 'lucide-react';
import { Navbar } from '../components/home/Navbar';
import { CATEGORY_GROUPS } from '../data/marketplaceCatalog';
import { apiRequest, uploadMediaFile, getStoredToken } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSound } from '../context/SoundContext';
import type { Property } from '../types';

const MANDATORY_PHOTO_CATEGORIES = [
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

interface PendingPhotoFile {
  id: string;
  file: File;
  previewUrl: string;
  categorySlot: string;
}

interface RejectedDuplicate {
  filename: string;
  method: string;
  similarityPct: number;
  matchedPropertyCode: string;
  message: string;
}

export const SellPropertyPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notify } = useToast();
  const { playInteraction } = useSound();

  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const planInputRef = useRef<HTMLInputElement>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: '',
    category: searchParams.get('category') || 'Luxury Villas',
    super_category: searchParams.get('super') || 'Residential',
    listing_type: 'For Sale',
    price: 4500000,
    rent_price: 22000,
    deposit_amount: 66000,
    location: '',
    city: 'Beverly Hills',
    locality: '',
    state: 'California',
    pin_code: '90210',
    description: '',
    bedrooms: 4,
    bathrooms: 4,
    sqft: 4600,
    lot_area: '0.55 Acres',
    construction_status: 'Ready to Move',
    furnishing: 'Furnished',
    rera_id: '',
    amenitiesText: 'Infinity Pool, Smart Lighting, Private Garden, 24/7 Security',
    owner_contact_permission: 'authenticated' as 'public' | 'authenticated' | 'private',
    license_source: 'Original Owner / Authorized Agent Photography',
  });

  // Strict zero-reuse: NEVER pre-fill with shared stock photos
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhotoFile[]>([]);
  const [rejectedDuplicates, setRejectedDuplicates] = useState<RejectedDuplicate[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [floorPlanUrl, setFloorPlanUrl] = useState('');
  const [model3dUrl, setModel3dUrl] = useState('');
  const [uploadPct, setUploadPct] = useState<number>(0);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submittedProp, setSubmittedProp] = useState<Property | null>(null);
  const [uploadedCount, setUploadedCount] = useState(0);

  useEffect(() => {
    return () => {
      pendingPhotos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

  const handlePhotoFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files).filter((f) => /\.(jpe?g|png|webp)$/i.test(f.name) || f.type.startsWith('image/'));
    if (list.length === 0) {
      notify('Unsupported File', 'Only JPG, PNG, and WebP photographs are supported.', 'error');
      return;
    }

    setPendingPhotos((prev) => {
      const usedSlots = new Set(prev.map((p) => p.categorySlot));
      const missingSlots = MANDATORY_PHOTO_CATEGORIES.filter((c) => !usedSlots.has(c));
      const additions: PendingPhotoFile[] = list.map((file, i) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${i}`,
        file,
        previewUrl: URL.createObjectURL(file),
        categorySlot:
          missingSlots[i] || MANDATORY_PHOTO_CATEGORIES[(prev.length + i) % MANDATORY_PHOTO_CATEGORIES.length],
      }));
      return [...prev, ...additions];
    });
  };

  const handleSpecialMedia = async (file: File | undefined, kind: 'video' | 'plan' | 'model') => {
    if (!file) return;
    if (!user) {
      notify('Sign In Required', 'Please sign in to upload media files.', 'info');
      navigate('/account');
      return;
    }
    setUploadPct(45);
    try {
      const res = await uploadMediaFile(file);
      if (kind === 'video') setVideoUrl(res.url);
      if (kind === 'plan') setFloorPlanUrl(res.url);
      if (kind === 'model') setModel3dUrl(res.url);
      setUploadPct(100);
      notify('Media Uploaded', `${file.name} attached to listing.`, 'success');
    } catch (err) {
      notify('Media Upload Failed', (err as Error).message, 'error');
    } finally {
      setTimeout(() => setUploadPct(0), 700);
    }
  };

  const movePhoto = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= pendingPhotos.length) return;
    const copy = [...pendingPhotos];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setPendingPhotos(copy);
  };

  const removePhoto = (idx: number) => {
    setPendingPhotos((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const updatePhotoSlot = (idx: number, slot: string) => {
    setPendingPhotos((prev) => prev.map((p, i) => (i === idx ? { ...p, categorySlot: slot } : p)));
  };

  const uploadGalleryBatchWithProgress = (propertyId: number, items: PendingPhotoFile[]) => {
    return new Promise<{
      uploaded: unknown[];
      rejectedDuplicates: RejectedDuplicate[];
      gallery: { approvedCount: number; canPublish: boolean };
    }>((resolve, reject) => {
      const fd = new FormData();
      items.forEach((it) => fd.append('photos', it.file));
      fd.append('category_slots', JSON.stringify(items.map((it) => it.categorySlot)));
      fd.append('license_source', form.license_source);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `/api/properties/${propertyId}/gallery/upload`);
      const token = getStoredToken();
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) setUploadPct(Math.round((ev.loaded / ev.total) * 100));
      };
      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(data);
          } else if (xhr.status === 409) {
            resolve({
              uploaded: data.uploaded || [],
              rejectedDuplicates: data.rejectedDuplicates || [],
              gallery: data.gallery || { approvedCount: 0, canPublish: false },
            });
          } else {
            reject(new Error(data.error || 'Gallery upload failed.'));
          }
        } catch {
          reject(new Error('Invalid upload response from server.'));
        }
      };
      xhr.onerror = () => reject(new Error('Network error while uploading unique photographs.'));
      xhr.send(fd);
    });
  };

  const coveredSlots = new Set(pendingPhotos.map((p) => p.categorySlot));
  const missingSlots = MANDATORY_PHOTO_CATEGORIES.filter((c) => !coveredSlots.has(c));

  const submitListing = async (targetStatus: 'Draft' | 'Pending Review') => {
    if (!user) {
      notify('Sign In Required', 'Please sign in to save or submit a property listing.', 'info');
      navigate('/account');
      return;
    }
    if (!form.title.trim() || !form.location.trim() || form.description.trim().length < 15) {
      notify('Incomplete Fields', 'Please provide Property Name, Complete Address, and Description (15+ chars).', 'error');
      return;
    }

    setSaving(true);
    setRejectedDuplicates([]);
    try {
      // Step 1: Create property record & independent Gallery ID (always Draft or Pending Images initially)
      const createRes = await apiRequest<{ property: Property }>('/api/properties', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          subtitle: `${form.category} ${form.listing_type}`,
          approval_status: targetStatus === 'Draft' ? 'Draft' : 'Pending Images',
          video_url: videoUrl,
          floor_plan_url: floorPlanUrl,
          model_3d_url: model3dUrl,
          amenities: form.amenitiesText.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });

      let finalProp = createRes.property;
      let accepted = 0;

      // Step 2: Upload all unique photographs into this property's dedicated gallery with SHA-256 + pHash checks
      if (pendingPhotos.length > 0) {
        const upRes = await uploadGalleryBatchWithProgress(finalProp.id, pendingPhotos);
        accepted = upRes.uploaded?.length || 0;
        setUploadedCount(accepted);
        if (upRes.rejectedDuplicates?.length > 0) {
          setRejectedDuplicates(upRes.rejectedDuplicates);
          notify(
            'Duplicate Photograph(s) Rejected',
            `${upRes.rejectedDuplicates.length} photo(s) matched existing listings and were blocked.`,
            'error'
          );
        }

        // Re-fetch hydrated property state
        const latest = await apiRequest<{ property: Property }>(`/api/properties/${finalProp.id}`);
        finalProp = latest.property;
      }

      setSubmittedProp(finalProp);
      playInteraction();
      notify(
        'Listing Created with Independent Gallery',
        `${finalProp.title} (${finalProp.property_uid || finalProp.code}) • ${accepted}/10 unique photos verified • Status: ${finalProp.approval_status}.`,
        'success'
      );
    } catch (err) {
      notify('Submission Error', (err as Error).message, 'error');
    } finally {
      setSaving(false);
      setTimeout(() => setUploadPct(0), 600);
    }
  };

  return (
    <div className="min-h-screen bg-[#070914] text-[#FAF6F0] pb-24">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-28 sm:pt-32 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.3em] text-[#E2C792]">
              Sell / Add Property • Enterprise Unique Gallery Standard
            </span>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl font-medium mt-1">
              List Your Luxury Estate on AURELIA
            </h1>
            <p className="text-xs sm:text-sm text-white/60 mt-1">
              Every published listing requires <strong>10+ unique original photographs</strong> verified via SHA-256 &amp; Perceptual Hashing. Listings with fewer than 10 approved unique photos stay in <strong>Pending Images</strong>.
            </p>
          </div>
          {!user && (
            <Link
              to="/account"
              className="btn-amethyst rounded-full px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
            >
              <Lock className="w-3.5 h-3.5" /> Sign In to Submit
            </Link>
          )}
        </div>

        {submittedProp ? (
          <div className="dashboard-card rounded-3xl p-10 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="flex flex-wrap justify-center gap-2 font-mono-tech text-xs">
              <span className="px-3 py-1 rounded-full bg-purple-600/25 text-purple-200 border border-purple-400/35">
                {submittedProp.property_uid || submittedProp.code}
              </span>
              {submittedProp.gallery_uid && (
                <span className="px-3 py-1 rounded-full bg-[#C9A96E]/20 text-[#E2C792] border border-[#C9A96E]/35">
                  Gallery: {submittedProp.gallery_uid}
                </span>
              )}
              <span className="px-3 py-1 rounded-full bg-white/[0.06] text-white border border-white/15">
                Status: {submittedProp.approval_status}
              </span>
            </div>
            <h2 className="font-serif-editorial text-4xl text-white">{submittedProp.title}</h2>
            <p className="text-sm text-white/65 max-w-xl mx-auto">
              {uploadedCount >= 10 && missingSlots.length === 0
                ? 'All 10 mandatory unique photographs passed SHA-256 and perceptual hash verification! Your listing is queued for final Admin approval and publishing.'
                : `Your property has been created with ${uploadedCount}/10 verified unique photographs and placed in "${submittedProp.approval_status}" status. Upload remaining unique room photographs from the Property Suite to unlock public publishing.`}
            </p>

            {rejectedDuplicates.length > 0 && (
              <div className="max-w-xl mx-auto text-left rounded-2xl p-4 bg-rose-500/15 border border-rose-400/40 space-y-2">
                <p className="text-xs font-semibold text-rose-200 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" /> {rejectedDuplicates.length} Duplicate Photograph(s) Rejected
                </p>
                {rejectedDuplicates.map((d, i) => (
                  <p key={i} className="text-xs text-rose-100/80">
                    • <strong>{d.filename}</strong>: {d.message}
                  </p>
                ))}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to={`/property/${submittedProp.slug || submittedProp.id}`}
                className="btn-gold rounded-full px-6 py-3 text-xs font-semibold"
              >
                Preview Property Page
              </Link>
              <Link to="/account" className="rounded-full px-6 py-3 text-xs border border-white/15">
                View in My Account
              </Link>
            </div>
          </div>
        ) : (
          <div className="dashboard-card rounded-3xl p-6 sm:p-8 space-y-6">
            {/* Mandatory 10-Unique-Photo Independent Gallery Uploader */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#E2C792] font-semibold flex items-center gap-1.5">
                    <Camera className="w-4 h-4" /> Independent Property Gallery ({pendingPhotos.length}/10 Mandatory Unique Photos)
                  </label>
                  <p className="text-[11px] text-white/55 mt-0.5">
                    Never reuse photographs from other properties. Automatic SHA-256 &amp; perceptual similarity checks run on upload.
                  </p>
                </div>
                <span
                  className={`text-xs font-mono-tech px-3 py-1 rounded-full border ${
                    pendingPhotos.length >= 10 && missingSlots.length === 0
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                      : 'bg-amber-500/15 text-amber-200 border-amber-400/35'
                  }`}
                >
                  {pendingPhotos.length >= 10 && missingSlots.length === 0
                    ? '✓ Ready for Review'
                    : `${missingSlots.length} Categories Remaining`}
                </span>
              </div>

              {/* 10 Mandatory Category Checklist Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {MANDATORY_PHOTO_CATEGORIES.map((cat) => {
                  const hasCat = coveredSlots.has(cat);
                  return (
                    <div
                      key={cat}
                      className={`rounded-xl px-2.5 py-2 text-[10px] border flex items-center gap-1.5 ${
                        hasCat
                          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                          : 'bg-white/[0.03] border-white/10 text-white/55'
                      }`}
                    >
                      {hasCat ? <ShieldCheck className="w-3 h-3 shrink-0" /> : <span className="w-2 h-2 rounded-full bg-amber-400/60 shrink-0" />}
                      <span className="truncate">{cat}</span>
                    </div>
                  );
                })}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handlePhotoFiles(e.dataTransfer.files);
                }}
                onClick={() => photoInputRef.current?.click()}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
                  dragActive ? 'border-[#C9A96E] bg-[#C9A96E]/10' : 'border-white/15 bg-black/30 hover:border-[#C9A96E]/60'
                }`}
              >
                <Upload className="w-6 h-6 text-[#C9A96E] mx-auto mb-2" />
                <p className="text-xs font-medium text-white">
                  Drag &amp; drop 10+ unique high-resolution property photographs here, or click to select files
                </p>
                <p className="text-[11px] text-white/45 mt-1">
                  JPG, PNG, WebP up to 15 MB per photo • Auto-generates WebP thumbnails &amp; checks for duplicates
                </p>
                <input
                  ref={photoInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handlePhotoFiles(e.target.files)}
                  className="hidden"
                />
              </div>

              {uploadPct > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono-tech text-purple-300">
                    <span>Uploading &amp; verifying SHA-256 + perceptual hashes...</span>
                    <span>{uploadPct}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-purple-500 to-[#C9A96E]" style={{ width: `${uploadPct}%` }} />
                  </div>
                </div>
              )}

              {pendingPhotos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {pendingPhotos.map((item, idx) => (
                    <div key={item.id} className="relative rounded-2xl overflow-hidden border border-white/15 bg-black flex flex-col">
                      <img src={item.previewUrl} alt={item.categorySlot} className="w-full h-28 object-cover" />
                      {idx === 0 && (
                        <span className="absolute top-2 left-2 text-[9px] px-2 py-0.5 rounded bg-[#C9A96E] text-black font-bold">
                          COVER
                        </span>
                      )}
                      <div className="p-2 bg-[#0C0F21] space-y-1.5">
                        <select
                          value={item.categorySlot}
                          onChange={(e) => updatePhotoSlot(idx, e.target.value)}
                          className="w-full rounded-lg bg-black/60 border border-white/15 px-1.5 py-1 text-[10px] text-[#E2C792]"
                        >
                          {MANDATORY_PHOTO_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center justify-between text-white">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => movePhoto(idx, -1)}
                              disabled={idx === 0}
                              className="p-1 rounded bg-white/10 disabled:opacity-30"
                              title="Move Left"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => movePhoto(idx, 1)}
                              disabled={idx === pendingPhotos.length - 1}
                              className="p-1 rounded bg-white/10 disabled:opacity-30"
                              title="Move Right"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removePhoto(idx)}
                            className="p-1 rounded text-rose-300 hover:bg-rose-500/20"
                            title="Delete Image"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Video, Floor Plan & 3D Asset Uploads */}
              <div className="grid sm:grid-cols-3 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="p-3 rounded-xl bg-black/35 border border-white/12 hover:border-purple-400 text-xs flex items-center gap-2 text-left"
                >
                  <Film className="w-4 h-4 text-purple-300 shrink-0" />
                  <span className="truncate">{videoUrl ? '✓ Video Attached' : 'Upload Property Video (MP4)'}</span>
                </button>
                <input ref={videoInputRef} type="file" accept="video/*" onChange={(e) => handleSpecialMedia(e.target.files?.[0], 'video')} className="hidden" />

                <button
                  type="button"
                  onClick={() => planInputRef.current?.click()}
                  className="p-3 rounded-xl bg-black/35 border border-white/12 hover:border-[#C9A96E] text-xs flex items-center gap-2 text-left"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#E2C792] shrink-0" />
                  <span className="truncate">{floorPlanUrl ? '✓ Floor Plan Attached' : 'Upload Floor Plan (SVG/IMG)'}</span>
                </button>
                <input ref={planInputRef} type="file" accept="image/*,.pdf,.svg" onChange={(e) => handleSpecialMedia(e.target.files?.[0], 'plan')} className="hidden" />

                <button
                  type="button"
                  onClick={() => modelInputRef.current?.click()}
                  className="p-3 rounded-xl bg-black/35 border border-white/12 hover:border-sky-400 text-xs flex items-center gap-2 text-left"
                >
                  <Box className="w-4 h-4 text-sky-300 shrink-0" />
                  <span className="truncate">{model3dUrl ? '✓ 3D Model Attached' : 'Upload 3D Model (.GLB/.GLTF)'}</span>
                </button>
                <input ref={modelInputRef} type="file" accept=".glb,.gltf" onChange={(e) => handleSpecialMedia(e.target.files?.[0], 'model')} className="hidden" />
              </div>
            </div>

            {/* Core Property Metadata */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Property Name *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Villa Aurelia Horizon"
                  className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Sale / Rent</label>
                <select
                  value={form.listing_type}
                  onChange={(e) => setForm({ ...form, listing_type: e.target.value })}
                  className="w-full rounded-xl bg-[#131426] border border-white/12 px-3.5 py-2.5 text-sm text-white"
                >
                  <option>For Sale</option>
                  <option>For Rent</option>
                  <option>For Lease</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Category Group</label>
                <select
                  value={form.super_category}
                  onChange={(e) => setForm({ ...form, super_category: e.target.value })}
                  className="w-full rounded-xl bg-[#131426] border border-white/12 px-3.5 py-2.5 text-sm text-white"
                >
                  {CATEGORY_GROUPS.map((g) => (
                    <option key={g.superCategory}>{g.superCategory}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Property Type</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-xl bg-[#131426] border border-white/12 px-3.5 py-2.5 text-sm text-white"
                >
                  {CATEGORY_GROUPS.map((g) => (
                    <optgroup key={g.superCategory} label={g.superCategory}>
                      {g.items.map((it) => (
                        <option key={`${g.superCategory}-${it.name}`} value={it.name}>
                          {it.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Price (USD) *</label>
                <input
                  type="number"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                  className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm font-mono-tech text-[#E2C792]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-3">
                <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Complete Street Address *</label>
                <input
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="1200 Beverly Park Terrace, Beverly Hills, CA 90210"
                  className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <input
                placeholder="City *"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
              />
              <input
                placeholder="Locality / Neighborhood *"
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
              />
              <input
                placeholder="RERA Registration ID"
                value={form.rera_id}
                onChange={(e) => setForm({ ...form, rera_id: e.target.value })}
                className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <input
                type="number"
                placeholder="Bedrooms"
                value={form.bedrooms}
                onChange={(e) => setForm({ ...form, bedrooms: Number(e.target.value) })}
                className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="number"
                placeholder="Bathrooms"
                value={form.bathrooms}
                onChange={(e) => setForm({ ...form, bathrooms: Number(e.target.value) })}
                className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="number"
                placeholder="Area (sq.ft.)"
                value={form.sqft}
                onChange={(e) => setForm({ ...form, sqft: Number(e.target.value) })}
                className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-sm text-white"
              />
              <input
                placeholder="Land Area"
                value={form.lot_area}
                onChange={(e) => setForm({ ...form, lot_area: e.target.value })}
                className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <select
                value={form.construction_status}
                onChange={(e) => setForm({ ...form, construction_status: e.target.value })}
                className="rounded-xl bg-[#131426] border border-white/12 px-3.5 py-2.5 text-sm text-white"
              >
                <option>Ready to Move</option>
                <option>Under Construction</option>
                <option>New Launch</option>
                <option>Upcoming</option>
              </select>
              <select
                value={form.furnishing}
                onChange={(e) => setForm({ ...form, furnishing: e.target.value })}
                className="rounded-xl bg-[#131426] border border-white/12 px-3.5 py-2.5 text-sm text-white"
              >
                <option>Furnished</option>
                <option>Semi-Furnished</option>
                <option>Unfurnished</option>
              </select>
              <select
                value={form.owner_contact_permission}
                onChange={(e) =>
                  setForm({ ...form, owner_contact_permission: e.target.value as 'public' | 'authenticated' | 'private' })
                }
                className="rounded-xl bg-[#131426] border border-white/12 px-3.5 py-2.5 text-sm text-white"
              >
                <option value="authenticated">Owner Contact: Signed-in Members Only</option>
                <option value="private">Owner Contact: Relay Only (Private)</option>
                <option value="public">Owner Contact: Publicly Visible</option>
              </select>
            </div>

            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the architecture, materials, views, and special highlights (minimum 15 characters)..."
              className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white resize-none"
            />

            <input
              value={form.amenitiesText}
              onChange={(e) => setForm({ ...form, amenitiesText: e.target.value })}
              placeholder="Amenities (comma-separated)"
              className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
            />

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                disabled={saving}
                onClick={() => submitListing('Draft')}
                className="rounded-2xl px-6 py-3 text-xs font-semibold uppercase tracking-widest border border-white/15 hover:border-[#C9A96E] inline-flex items-center gap-2"
              >
                <Save className="w-4 h-4" /> Save Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => submitListing('Pending Review')}
                className="btn-gold rounded-2xl px-7 py-3 text-xs font-bold uppercase tracking-widest inline-flex items-center gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Create Property &amp; Verify Unique Gallery</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
