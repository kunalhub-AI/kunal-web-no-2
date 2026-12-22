import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Camera,
  Video,
  Box,
  Compass,
  FileSpreadsheet,
  BedDouble,
  Bath,
  Maximize,
  Car,
  ShieldCheck,
  Heart,
  Share2,
  Scale,
  ShoppingBag,
  KeyRound,
  CalendarCheck,
  BookmarkCheck,
  UserCheck,
  PhoneCall,
  Download,
  Building2,
  Landmark,
  GraduationCap,
  HeartPulse,
  Train,
  Star,
  X,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Lock,
  MessageCircle,
  Calculator,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { Navbar } from '../components/home/Navbar';
import { Property3DViewer } from '../components/three/Property3DViewer';
import { PropertyCard3D } from '../components/marketplace/PropertyCard3D';
import { FloatingCompareDock } from '../components/marketplace/FloatingCompareDock';
import { apiRequest, formatCurrency } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { useToast } from '../context/ToastContext';
import { useSound } from '../context/SoundContext';
import type { Property, PropertyReview } from '../types';

type MediaMode = 'photos' | 'videos' | '3d' | 'tour' | 'floorplan';
type ActionModal = null | 'buy' | 'rent' | 'visit' | 'owner' | 'agent';

const GALLERY_LABELS = ['Exterior View', 'Living Salon', 'Kitchen & Dining', 'Master Suite', 'Terrace & Pool', 'Estate Grounds'];
const VISIT_SLOTS = ['10:00 AM', '11:30 AM', '02:00 PM', '04:00 PM', '05:30 PM Twilight'];

export const PropertyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { savedIds, toggleSaveProperty, compareIds, toggleCompare, recordViewed, bookingPercentage } = useMarketplace();
  const { notify } = useToast();
  const { playClick, playInteraction } = useSound();

  const [property, setProperty] = useState<Property | null>(null);
  const [reviews, setReviews] = useState<PropertyReview[]>([]);
  const [similar, setSimilar] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  const [mediaMode, setMediaMode] = useState<MediaMode>('photos');
  const [photoIdx, setPhotoIdx] = useState(0);
  const [tourIdx, setTourIdx] = useState(0);
  const [tourZoom, setTourZoom] = useState(1.06);
  const [reelPlaying, setReelPlaying] = useState(true);
  const [activeModal, setActiveModal] = useState<ActionModal>(null);

  // Form states for Buy / Rent / Visit / Contact
  const [submitting, setSubmitting] = useState(false);
  const [enqForm, setEnqForm] = useState({
    customer_name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    proposed_amount: '',
    lease_duration: '12 Months',
    message: '',
  });
  const [visitForm, setVisitForm] = useState({
    visitor_name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    whatsapp: user?.whatsapp || user?.phone || '',
    visit_date: '2026-12-27',
    visit_time: '04:00 PM',
    visit_mode: 'In-Person Private Tour',
    notes: '',
  });
  const [reviewForm, setReviewForm] = useState({ author_name: user?.name || '', rating: 5, comment: '' });

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    apiRequest<{ property: Property; reviews: PropertyReview[]; similar: Property[] }>(`/api/properties/${id}`)
      .then((res) => {
        setProperty(res.property);
        setReviews(res.reviews);
        setSimilar(res.similar);
        recordViewed(res.property.id);
        document.title = `${res.property.title} (${res.property.code}) — ${res.property.city} | AURELIA`;
        setEnqForm((f) => ({
          ...f,
          customer_name: user?.name || f.customer_name,
          email: user?.email || f.email,
          phone: user?.phone || f.phone,
          proposed_amount: String(res.property.price),
          message: `I am interested in ${res.property.title} (${res.property.code}) located in ${res.property.locality}, ${res.property.city}.`,
        }));
      })
      .catch(() => setProperty(null))
      .finally(() => setLoading(false));
  }, [id, recordViewed, user]);

  // Honor ?action=buy|rent|visit from 3D Property Cards
  useEffect(() => {
    const act = searchParams.get('action') as ActionModal;
    if (act && ['buy', 'rent', 'visit', 'owner', 'agent'].includes(act)) {
      setActiveModal(act);
    }
  }, [searchParams]);

  // Video Walkthrough Reel auto-advance when on 'videos' mode
  useEffect(() => {
    if (mediaMode !== 'videos' || !reelPlaying || !property) return;
    const timer = setInterval(() => {
      setPhotoIdx((i) => (i + 1) % Math.max(1, property.images.length));
    }, 3600);
    return () => clearInterval(timer);
  }, [mediaMode, reelPlaying, property]);

  const closeModal = () => {
    setActiveModal(null);
    if (searchParams.has('action')) {
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070914] text-white">
        <Navbar />
        <div className="max-w-[1400px] mx-auto px-6 pt-32 space-y-6">
          <div className="h-[480px] rounded-3xl bg-white/[0.04] animate-pulse" />
          <div className="h-64 rounded-3xl bg-white/[0.04] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-[#070914] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <Navbar />
        <h1 className="font-serif-editorial text-4xl text-[#E2C792]">Property Not Found</h1>
        <Link to="/marketplace" className="btn-gold rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-widest">
          Return to Marketplace
        </Link>
      </div>
    );
  }

  const galleryItems = property.gallery_images || [];
  const images = galleryItems.length > 0 ? galleryItems.map((g) => g.cdn_url) : property.images;
  const activeGalleryItem = galleryItems[photoIdx % Math.max(1, galleryItems.length)];
  const tourStops = property.virtual_tour?.length
    ? property.virtual_tour
    : images.map((img, i) => ({
        id: `room-${i}`,
        label: galleryItems[i]?.category_slot || GALLERY_LABELS[i] || `View ${i + 1}`,
        image: img,
        hotspotX: 52,
        hotspotY: 54,
        nextId: `room-${(i + 1) % Math.max(1, images.length)}`,
      }));

  const currentTour = tourStops[tourIdx % tourStops.length];
  const isSaved = savedIds.includes(property.id);
  const isCompared = compareIds.includes(property.id);
  const depositAmount = Math.round((property.price * bookingPercentage) / 100);
  const monthlyRentEst = property.rent_price && property.rent_price > 0 ? property.rent_price : Math.round(property.price * 0.0045);
  const securityDepositEst = property.deposit_amount && property.deposit_amount > 0 ? property.deposit_amount : monthlyRentEst * 3;
  const estEmi = Math.round((property.price * 0.8 * (0.065 / 12) * Math.pow(1 + 0.065 / 12, 240)) / (Math.pow(1 + 0.065 / 12, 240) - 1));

  const handleShare = async () => {
    playClick();
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: property.title, text: `${property.title} — ${formatCurrency(property.price)}`, url }).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(url).catch(() => {});
      notify('Property Link Copied', 'SEO-friendly listing link copied to clipboard.', 'success');
    }
  };

  const downloadBrochure = () => {
    playClick();
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${property.title} — AURELIA Brochure</title>
      <style>body{font-family:Georgia,serif;background:#0b0d18;color:#faf6f0;padding:40px;max-width:860px;margin:auto}
      .gold{color:#c9a96e} .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:24px 0}
      .box{border:1px solid #333;padding:14px;border-radius:10px;background:#131628}</style></head>
      <body><p class="gold" style="letter-spacing:4px;font-size:11px">AURELIA LUXURY REAL ESTATE &amp; ARCHITECTURE OS</p>
      <h1>${property.title} (${property.code})</h1>
      <p>${property.location}</p>
      <h2 class="gold">${formatCurrency(property.price)}</h2>
      <p>${property.description}</p>
      <div class="grid">
        <div class="box"><strong>Type</strong><br/>${property.category}</div>
        <div class="box"><strong>Built-up Area</strong><br/>${property.sqft.toLocaleString()} sq.ft.</div>
        <div class="box"><strong>Configuration</strong><br/>${property.bedrooms} Beds / ${property.bathrooms} Baths</div>
        <div class="box"><strong>RERA ID</strong><br/>${property.rera_id || 'Verified'}</div>
        <div class="box"><strong>Booking (${bookingPercentage}%)</strong><br/>${formatCurrency(depositAmount)}</div>
        <div class="box"><strong>Advisor</strong><br/>${property.broker_name}</div>
      </div>
      <p><strong>Amenities:</strong> ${property.amenities.join(', ')}</p>
      <p style="font-size:12px;opacity:.6;margin-top:32px">Generated via AURELIA OS • concierge@aurelia-atelier.com</p></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AURELIA-Brochure-${property.code.replace('#', '')}.html`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Brochure Downloaded', `${property.title} brochure ready to view or print as PDF.`, 'success');
  };

  const downloadFloorPlan = () => {
    playClick();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560" style="background:#0a0d1a;font-family:sans-serif">
      <rect x="30" y="30" width="840" height="500" fill="none" stroke="#c9a96e" stroke-width="3"/>
      <rect x="60" y="60" width="380" height="230" fill="#131830" stroke="#c9a96e" stroke-width="1.5"/>
      <text x="80" y="95" fill="#e2c792" font-size="16">GRAND LIVING &amp; TRAVERTINE SALON</text>
      <text x="80" y="120" fill="#aaa" font-size="12">38' × 24' • Double-Height Glazing</text>
      <rect x="440" y="60" width="400" height="230" fill="#16142a" stroke="#a855f7" stroke-width="1.5"/>
      <text x="460" y="95" fill="#d8b4fe" font-size="16">MASTER SANCTUARY (${property.bedrooms} BEDROOMS)</text>
      <text x="460" y="120" fill="#aaa" font-size="12">Walk-in Dressing + ${property.bathrooms} Spa Baths</text>
      <rect x="60" y="290" width="280" height="210" fill="#131830" stroke="#c9a96e" stroke-width="1.5"/>
      <text x="80" y="325" fill="#e2c792" font-size="15">CALACATTA CULINARY ATELIER</text>
      <rect x="340" y="290" width="500" height="210" fill="#0d2238" stroke="#38bdf8" stroke-width="1.5"/>
      <text x="360" y="325" fill="#7dd3fc" font-size="15">INFINITY POOL &amp; LANDSCAPED TERRACE</text>
      <text x="60" y="548" fill="#c9a96e" font-size="12">AURELIA ARCHITECTURAL FLOOR PLAN — ${property.title} (${property.code}) • ${property.sqft.toLocaleString()} SQ.FT.</text>
    </svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AURELIA-FloorPlan-${property.code.replace('#', '')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Floor Plan Downloaded', `Architectural blueprint for ${property.code} saved.`, 'success');
  };

  const submitEnquiry = async (e: React.FormEvent, typeLabel: string) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          property_id: property.id,
          enquiry_type: typeLabel,
          customer_name: enqForm.customer_name,
          email: enqForm.email,
          phone: enqForm.phone,
          proposed_amount: Number(enqForm.proposed_amount || property.price),
          lease_duration: enqForm.lease_duration,
          message: enqForm.message,
        }),
      });
      playInteraction();
      notify(`${typeLabel} Enquiry Sent`, `Our advisor will respond shortly regarding ${property.code}.`, 'success');
      closeModal();
    } catch (err) {
      notify('Enquiry Failed', (err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const submitVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{ visit: { visit_code: string } }>('/api/visits', {
        method: 'POST',
        body: JSON.stringify({ property_id: property.id, ...visitForm }),
      });
      playInteraction();
      notify(
        'Property Visit Confirmed',
        `Visit ID ${res.visit.visit_code} booked for ${visitForm.visit_date} at ${visitForm.visit_time}.`,
        'success'
      );
      closeModal();
    } catch (err) {
      notify('Visit Scheduling Failed', (err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ review: PropertyReview }>(`/api/properties/${property.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify(reviewForm),
      });
      setReviews((prev) => [res.review, ...prev]);
      setReviewForm({ author_name: user?.name || '', rating: 5, comment: '' });
      notify('Review Published', 'Thank you for sharing your estate impression.', 'success');
    } catch (err) {
      notify('Review Error', (err as Error).message, 'error');
    }
  };

  const neighborhood = property.neighborhood || {};

  return (
    <div className="min-h-screen bg-[#070914] text-[#FAF6F0] pb-24">
      <Navbar />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-28 sm:pt-32 space-y-10">
        {/* Top Breadcrumb + Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#E2C792] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Marketplace • {property.super_category} • {property.category}
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif-editorial text-3xl sm:text-5xl font-medium text-white">
                {property.title}
              </h1>
              <span className="font-mono-tech text-xs px-3 py-1 rounded-full bg-white/[0.07] text-[#E2C792] border border-[#C9A96E]/30">
                {property.code}
              </span>
              {property.verified && (
                <span className="inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified Listing
                </span>
              )}
            </div>
            <p className="text-sm text-white/65">{property.location}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-mono-tech text-white/55">
              {property.property_uid && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10">
                  Property UID: <strong className="text-[#E2C792]">{property.property_uid}</strong>
                </span>
              )}
              {property.gallery_uid && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10">
                  Independent Gallery: <strong className="text-purple-300">{property.gallery_uid}</strong> ({images.length} Unique Photos)
                </span>
              )}
              {property.owner_agent_uid && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10">
                  Agent / Owner ID: <strong className="text-sky-300">{property.owner_agent_uid}</strong>
                </span>
              )}
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-3xl sm:text-4xl font-display font-bold text-gold-gradient">
              {formatCurrency(property.price)}
            </p>
            <p className="text-xs text-white/60 mt-1">
              {bookingPercentage}% Reservation Deposit:{' '}
              <strong className="text-[#E2C792] font-mono-tech">{formatCurrency(depositAmount)}</strong> • Est. Rent:{' '}
              <span className="text-sky-300 font-mono-tech">{formatCurrency(monthlyRentEst)}/mo</span>
            </p>
          </div>
        </div>

        {/* MEDIA & 3D STUDIO SWITCHER (Photos | Videos | 3D View | Virtual Tour | Floor Plan) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#101226] p-1.5 border border-white/10">
              {(
                [
                  { id: 'photos', label: '1. Photos', icon: Camera },
                  { id: 'videos', label: '2. Videos', icon: Video },
                  { id: '3d', label: '3. 3D View', icon: Box },
                  { id: 'tour', label: '4. Virtual Tour', icon: Compass },
                  { id: 'floorplan', label: '5. Floor Plan', icon: FileSpreadsheet },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playClick();
                      setMediaMode(tab.id);
                    }}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                      mediaMode === tab.id
                        ? 'bg-gradient-to-r from-[#C9A96E] to-[#E2C792] text-[#070914] shadow'
                        : 'text-white/70 hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadBrochure}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs bg-white/[0.05] hover:bg-white/10 border border-white/12 text-white/85"
              >
                <Download className="w-3.5 h-3.5 text-[#E2C792]" /> Property Brochure
              </button>
              <button
                type="button"
                onClick={downloadFloorPlan}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs bg-white/[0.05] hover:bg-white/10 border border-white/12 text-white/85"
              >
                <Download className="w-3.5 h-3.5 text-purple-300" /> Floor Plan
              </button>
            </div>
          </div>

          {/* Mode 1: High-Res Categorized Independent Photo Gallery (10+ Unique Photos) */}
          {mediaMode === 'photos' && (
            <div className="space-y-3">
              {images.length === 0 ? (
                <div className="h-[420px] rounded-3xl bg-[#0D0F22] border border-amber-400/30 flex flex-col items-center justify-center text-center p-8 space-y-3">
                  <Camera className="w-10 h-10 text-amber-300" />
                  <h3 className="font-serif-editorial text-2xl text-white">Independent Photo Gallery Pending</h3>
                  <p className="text-xs text-white/60 max-w-md">
                    AURELIA requires a minimum of 10 verified, zero-reuse unique photographs per published property. Photographs for this listing are currently being verified.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative h-[420px] sm:h-[540px] rounded-3xl overflow-hidden bg-black border border-white/10">
                    <img
                      src={images[photoIdx % images.length]}
                      alt={`${property.title} — ${activeGalleryItem?.category_slot || GALLERY_LABELS[photoIdx % GALLERY_LABELS.length]}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />

                    <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full px-3.5 py-1.5 text-xs bg-black/70 backdrop-blur-md border border-[#C9A96E]/40 text-[#E2C792]">
                        {activeGalleryItem?.category_slot || GALLERY_LABELS[photoIdx % GALLERY_LABELS.length]} ({photoIdx + 1}/{images.length})
                      </span>
                      <span className="rounded-full px-3 py-1 text-[10px] font-mono-tech bg-emerald-500/20 backdrop-blur-md border border-emerald-400/35 text-emerald-200">
                        SHA-256 &amp; pHash Verified Unique
                        {activeGalleryItem?.width ? ` • ${activeGalleryItem.width}×${activeGalleryItem.height}` : ''}
                      </span>
                    </div>

                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPhotoIdx((i) => (i - 1 + images.length) % images.length)}
                          className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 backdrop-blur-md text-white hover:bg-[#C9A96E] hover:text-black flex items-center justify-center transition-colors"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoIdx((i) => (i + 1) % images.length)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 backdrop-blur-md text-white hover:bg-[#C9A96E] hover:text-black flex items-center justify-center transition-colors"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Categorized WebP Thumbnail Rail */}
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {images.map((img, i) => {
                      const item = galleryItems[i];
                      const thumbSrc = item?.thumbnail_url || property.thumbnails?.[i] || img;
                      const slotLabel = item?.category_slot || GALLERY_LABELS[i % GALLERY_LABELS.length];
                      return (
                        <button
                          key={item?.image_uid || i}
                          type="button"
                          onClick={() => setPhotoIdx(i)}
                          className={`group shrink-0 w-32 rounded-xl overflow-hidden border-2 text-left transition-all bg-[#0C0F22] ${
                            i === photoIdx ? 'border-[#C9A96E] scale-[1.02]' : 'border-white/10 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img src={thumbSrc} alt={slotLabel} loading="lazy" className="w-full h-16 object-cover" />
                          <p className="px-2 py-1 text-[10px] text-white/80 truncate">{slotLabel}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mode 2: Property Video Walkthrough */}
          {mediaMode === 'videos' && (
            <div className="relative h-[420px] sm:h-[540px] rounded-3xl overflow-hidden bg-black border border-[#C9A96E]/30">
              {property.video_url ? (
                <video src={property.video_url} controls autoPlay muted className="w-full h-full object-cover" />
              ) : (
                <>
                  <motion.img
                    key={photoIdx}
                    src={images[photoIdx % images.length]}
                    alt="Architectural video tour frame"
                    initial={{ scale: 1.0, opacity: 0.7 }}
                    animate={{ scale: 1.12, opacity: 1 }}
                    transition={{ duration: 3.6, ease: 'linear' }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35" />
                  <div className="absolute top-4 left-4 glass-dark rounded-full px-4 py-1.5 text-xs text-[#E2C792]">
                    4K Architectural Cinema Reel • Chapter {photoIdx + 1}: {GALLERY_LABELS[photoIdx % GALLERY_LABELS.length]}
                  </div>
                  <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-4 glass-dark rounded-2xl px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setReelPlaying((v) => !v)}
                      className="btn-gold rounded-full px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      {reelPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{reelPlaying ? 'Pause Reel' : 'Play Walkthrough'}</span>
                    </button>
                    <div className="flex-1 flex items-center gap-1.5">
                      {images.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setPhotoIdx(i)}
                          className={`h-1.5 flex-1 rounded-full transition-all ${
                            i === photoIdx ? 'bg-[#C9A96E]' : 'bg-white/25'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Mode 3: Interactive 3D Model Viewer */}
          {mediaMode === '3d' && <Property3DViewer property={property} />}

          {/* Mode 4: 360-Degree Interactive Virtual Tour */}
          {mediaMode === 'tour' && (
            <div className="relative h-[420px] sm:h-[540px] rounded-3xl overflow-hidden bg-black border border-purple-500/35">
              <img
                src={currentTour.image}
                alt={currentTour.label}
                style={{ transform: `scale(${tourZoom})` }}
                className="w-full h-full object-cover transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35" />

              <div className="absolute top-4 left-4 glass-dark rounded-2xl px-4 py-2 border border-purple-400/30">
                <p className="text-[10px] uppercase tracking-[0.25em] text-purple-300">
                  360° Interactive Virtual Tour
                </p>
                <p className="text-sm font-semibold text-white">{currentTour.label}</p>
              </div>

              {/* Interactive Room-Hop Hotspot */}
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setTourIdx((i) => (i + 1) % tourStops.length);
                }}
                style={{ left: `${currentTour.hotspotX}%`, top: `${currentTour.hotspotY}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center"
              >
                <span className="relative flex h-10 w-10 items-center justify-center">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C9A96E] opacity-60" />
                  <span className="relative inline-flex rounded-full h-7 w-7 bg-[#C9A96E] text-black font-bold text-xs items-center justify-center shadow-xl">
                    →
                  </span>
                </span>
                <span className="mt-1.5 px-3 py-1 rounded-full bg-black/75 text-[11px] text-[#E2C792] border border-[#C9A96E]/40 whitespace-nowrap">
                  Step to Next Space
                </span>
              </button>

              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 glass-dark rounded-2xl p-3">
                <div className="flex flex-wrap gap-1.5">
                  {tourStops.map((st, idx) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setTourIdx(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs transition-all ${
                        idx === tourIdx % tourStops.length
                          ? 'bg-purple-600 text-white font-semibold'
                          : 'bg-white/[0.06] text-white/70 hover:text-white'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setTourZoom((z) => Math.min(1.45, Number((z + 0.12).toFixed(2))))}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20"
                  >
                    Zoom +
                  </button>
                  <button
                    type="button"
                    onClick={() => setTourZoom((z) => Math.max(1.0, Number((z - 0.12).toFixed(2))))}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20"
                  >
                    Zoom −
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Mode 5: Architectural Floor Plan Viewer */}
          {mediaMode === 'floorplan' && (
            <div className="rounded-3xl p-6 sm:p-8 bg-[#0C0F21] border border-[#C9A96E]/30 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.28em] text-[#E2C792]">
                    Architectural Schematic Blueprint • Scale 1:100
                  </p>
                  <h3 className="font-serif-editorial text-2xl text-white">
                    {property.title} — {property.sqft.toLocaleString()} sq.ft. Built-Up ({(property.carpet_area || Math.round(property.sqft * 0.86)).toLocaleString()} sq.ft. Carpet)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={downloadFloorPlan}
                  className="btn-gold rounded-xl px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download Blueprint
                </button>
              </div>

              {property.floor_plan_url ? (
                <img src={property.floor_plan_url} alt="Uploaded floor plan" className="w-full max-h-[440px] object-contain rounded-2xl bg-black/40" />
              ) : (
                <div className="rounded-2xl bg-[#070914] p-4 border border-white/10 overflow-x-auto">
                  <svg viewBox="0 0 880 420" className="w-full min-w-[580px] h-auto">
                    <rect x="20" y="20" width="840" height="380" fill="none" stroke="#C9A96E" strokeWidth="2.5" />
                    <rect x="40" y="40" width="360" height="190" fill="#131730" stroke="#C9A96E" strokeWidth="1.2" />
                    <text x="58" y="74" fill="#E2C792" fontSize="14" fontWeight="600">GRAND TRAVERTINE LIVING SALON</text>
                    <text x="58" y="96" fill="#9CA3AF" fontSize="11">38&apos; × 24&apos; • Floor-to-Ceiling Acoustic Glazing</text>

                    <rect x="400" y="40" width="440" height="190" fill="#18132E" stroke="#A855F7" strokeWidth="1.2" />
                    <text x="420" y="74" fill="#D8B4FE" fontSize="14" fontWeight="600">
                      PRIVATE BEDROOM WING ({property.bedrooms || 3} SUITES)
                    </text>
                    <text x="420" y="96" fill="#9CA3AF" fontSize="11">
                      {property.bathrooms || 3} Spa Bathrooms • Walk-in Couture Closets • {property.balconies || 2} Balconies
                    </text>

                    <rect x="40" y="230" width="270" height="150" fill="#131730" stroke="#C9A96E" strokeWidth="1.2" />
                    <text x="58" y="264" fill="#E2C792" fontSize="13" fontWeight="600">CHEF KITCHEN &amp; WINE VAULT</text>
                    <text x="58" y="286" fill="#9CA3AF" fontSize="11">Calacatta Monolith Island • Butler Pantry</text>

                    <rect x="310" y="230" width="530" height="150" fill="#0B1F34" stroke="#38BDF8" strokeWidth="1.2" />
                    <text x="330" y="264" fill="#7DD3FC" fontSize="13" fontWeight="600">
                      OUTDOOR TERRACE, INFINITY POOL &amp; {property.parking_spaces || 2}-CAR GALLERY
                    </text>
                    <text x="330" y="286" fill="#9CA3AF" fontSize="11">
                      Facing: {property.facing || 'East'} • Lot: {property.lot_area || 'Private Grounds'}
                    </text>
                  </svg>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ALL 8 PROMINENT PROPERTY ACTION BUTTONS */}
        <section className="dashboard-card rounded-3xl p-5 sm:p-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => {
                playClick();
                setActiveModal('buy');
              }}
              className="btn-gold rounded-2xl py-3.5 px-4 text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" /> Buy Now
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                setActiveModal('rent');
              }}
              className="rounded-2xl py-3.5 px-4 text-xs font-bold uppercase tracking-[0.16em] bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-100 flex items-center justify-center gap-2 transition-colors"
            >
              <KeyRound className="w-4 h-4" /> Rent Now
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                setActiveModal('visit');
              }}
              className="rounded-2xl py-3.5 px-4 text-xs font-bold uppercase tracking-[0.16em] bg-white/[0.07] hover:bg-white/15 border border-white/15 text-white flex items-center justify-center gap-2 transition-colors"
            >
              <CalendarCheck className="w-4 h-4 text-[#E2C792]" /> Book a Visit
            </button>

            <Link
              to={`/book-property/${property.id}`}
              onClick={() => playInteraction()}
              className="btn-amethyst rounded-2xl py-3.5 px-4 text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2"
            >
              <BookmarkCheck className="w-4 h-4" /> Book This Property
            </Link>

            <button
              type="button"
              onClick={() => {
                playClick();
                setActiveModal('owner');
              }}
              className="rounded-2xl py-3 px-4 text-xs font-semibold uppercase tracking-wider bg-black/40 hover:bg-white/[0.08] border border-white/12 text-white/90 flex items-center justify-center gap-2"
            >
              <UserCheck className="w-4 h-4 text-[#C9A96E]" /> Contact Owner
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                setActiveModal('agent');
              }}
              className="rounded-2xl py-3 px-4 text-xs font-semibold uppercase tracking-wider bg-black/40 hover:bg-white/[0.08] border border-white/12 text-white/90 flex items-center justify-center gap-2"
            >
              <PhoneCall className="w-4 h-4 text-purple-300" /> Contact Agent
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                toggleSaveProperty(property);
              }}
              className={`rounded-2xl py-3 px-4 text-xs font-semibold uppercase tracking-wider border flex items-center justify-center gap-2 transition-all ${
                isSaved
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                  : 'bg-black/40 hover:bg-white/[0.08] border-white/12 text-white/90'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              {isSaved ? 'Saved' : 'Save Property'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="rounded-2xl py-3 px-2 text-xs font-semibold uppercase tracking-wider bg-black/40 hover:bg-white/[0.08] border border-white/12 text-white/90 flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5 text-[#E2C792]" /> Share
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(property)}
                className={`rounded-2xl py-3 px-2 text-xs font-semibold uppercase tracking-wider border flex items-center justify-center gap-1.5 ${
                  isCompared
                    ? 'bg-purple-600/35 border-purple-400 text-white'
                    : 'bg-black/40 hover:bg-white/[0.08] border-white/12 text-white/90'
                }`}
              >
                <Scale className="w-3.5 h-3.5" /> {isCompared ? 'Added' : 'Compare'}
              </button>
            </div>
          </div>
        </section>

        {/* MAIN INFORMATION + NEIGHBORHOOD (ZERO MAPS!) + FINANCIAL PREVIEW */}
        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-8">
            {/* Property Overview & Architectural Specs */}
            <div className="dashboard-card rounded-3xl p-7 space-y-6">
              <div>
                <h2 className="font-serif-editorial text-3xl text-white">Architectural Description</h2>
                <p className="text-sm sm:text-base text-[#E8DFD1]/80 mt-3 leading-relaxed">
                  {property.description}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 text-xs">
                {[
                  ['Total Land Area', property.lot_area || 'Private Grounds'],
                  ['Built-up Area', property.sqft ? `${property.sqft.toLocaleString()} sq.ft.` : 'Custom'],
                  ['Carpet Area', `${(property.carpet_area || Math.round(property.sqft * 0.86)).toLocaleString()} sq.ft.`],
                  ['Bedrooms', property.bedrooms > 0 ? `${property.bedrooms} Suites` : 'Commercial / Open'],
                  ['Bathrooms', property.bathrooms > 0 ? `${property.bathrooms} Baths` : 'Custom'],
                  ['Balconies', `${property.balconies ?? 2}`],
                  ['Floors', property.floor_number || `${property.floors ?? 2} Levels`],
                  ['Parking', `${property.parking_spaces ?? 2} Covered Bays`],
                  ['Construction Year', String(property.year_built)],
                  ['Property Facing', property.facing || 'East'],
                  ['Furnishing', property.furnishing || 'Furnished'],
                  ['Possession Status', `${property.construction_status} (${property.possession_date || 'Immediate'})`],
                  ['Ownership Details', property.ownership_type || 'Freehold Title'],
                  ['Maintenance Charges', `${formatCurrency(property.maintenance_charges || 1800)} / month`],
                  ['RERA Registration', property.rera_id || 'RERA Verified'],
                  ['Builder / Architect', `${property.builder_name || 'Aurelia'} / ${property.architect}`],
                ].map(([label, val]) => (
                  <div key={label} className="p-3.5 rounded-2xl bg-black/35 border border-white/[0.06]">
                    <p className="text-[10px] uppercase tracking-wider text-white/45">{label}</p>
                    <p className="text-xs font-semibold text-white mt-1">{val}</p>
                  </div>
                ))}
              </div>

              {/* Amenities */}
              <div>
                <h3 className="text-xs uppercase tracking-[0.24em] text-[#E2C792] mb-3">
                  Curated Amenities &amp; Infrastructure
                </h3>
                <div className="flex flex-wrap gap-2">
                  {property.amenities.map((am) => (
                    <span
                      key={am}
                      className="rounded-full px-3.5 py-1.5 text-xs bg-purple-600/15 border border-purple-400/25 text-purple-100"
                    >
                      ✓ {am}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* COMPLETE LOCATION & NEIGHBORHOOD INTELLIGENCE (ZERO MAPS!) */}
            <div className="dashboard-card rounded-3xl p-7 space-y-6">
              <div>
                <span className="text-[10px] uppercase tracking-[0.28em] text-[#E2C792]">
                  Location &amp; Neighborhood Intelligence
                </span>
                <h2 className="font-serif-editorial text-3xl text-white mt-1">
                  {property.locality}, {property.city}
                </h2>
                <p className="text-sm text-white/80 mt-2 flex items-start gap-2">
                  <Building2 className="w-4 h-4 text-[#C9A96E] shrink-0 mt-0.5" />
                  <span>
                    <strong>Complete Address:</strong> {property.location}
                  </span>
                </p>
                {neighborhood.description && (
                  <p className="text-sm text-white/65 mt-2.5 leading-relaxed">
                    {neighborhood.description}
                  </p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-black/35 border border-white/[0.07] space-y-2">
                  <p className="text-[11px] uppercase tracking-wider text-[#E2C792] flex items-center gap-1.5 font-semibold">
                    <Landmark className="w-4 h-4" /> Nearby Landmarks
                  </p>
                  {(neighborhood.landmarks || [`${property.locality} Promenade (0.8 km)`]).map((x) => (
                    <p key={x} className="text-white/75">• {x}</p>
                  ))}
                </div>

                <div className="p-4 rounded-2xl bg-black/35 border border-white/[0.07] space-y-2">
                  <p className="text-[11px] uppercase tracking-wider text-purple-300 flex items-center gap-1.5 font-semibold">
                    <GraduationCap className="w-4 h-4" /> Nearby Schools
                  </p>
                  {(neighborhood.schools || [`International Baccalaureate Academy (1.4 km)`]).map((x) => (
                    <p key={x} className="text-white/75">• {x}</p>
                  ))}
                </div>

                <div className="p-4 rounded-2xl bg-black/35 border border-white/[0.07] space-y-2">
                  <p className="text-[11px] uppercase tracking-wider text-emerald-300 flex items-center gap-1.5 font-semibold">
                    <HeartPulse className="w-4 h-4" /> Hospitals &amp; Medical
                  </p>
                  {(neighborhood.hospitals || [`Sovereign Medical Center (2.1 km)`]).map((x) => (
                    <p key={x} className="text-white/75">• {x}</p>
                  ))}
                </div>

                <div className="p-4 rounded-2xl bg-black/35 border border-white/[0.07] space-y-2">
                  <p className="text-[11px] uppercase tracking-wider text-sky-300 flex items-center gap-1.5 font-semibold">
                    <Train className="w-4 h-4" /> Transportation Connectivity
                  </p>
                  {(neighborhood.transportation || [`Express Metro & Aviation Corridor`]).map((x) => (
                    <p key={x} className="text-white/75">• {x}</p>
                  ))}
                </div>
              </div>

              {/* Distances to Important Facilities */}
              {neighborhood.distances && neighborhood.distances.length > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/50 mb-3">
                    Distance to Important Facilities
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {neighborhood.distances.map((d) => (
                      <div
                        key={d.label}
                        className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-between gap-2"
                      >
                        <span className="text-white/70">{d.label}</span>
                        <span className="font-mono-tech text-[#E2C792] text-[11px] shrink-0">{d.distance}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Customer Reviews Section */}
            <div className="dashboard-card rounded-3xl p-7 space-y-6">
              <h2 className="font-serif-editorial text-3xl text-white">
                Verified Impressions &amp; Reviews ({reviews.length})
              </h2>

              <div className="space-y-3">
                {reviews.map((r) => (
                  <div key={r.id} className="p-4 rounded-2xl bg-black/35 border border-white/[0.06] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-white">{r.author_name}</p>
                        <p className="text-[10px] text-[#E2C792]">{r.author_role}</p>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-[#C9A96E] text-[#C9A96E]" />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-white/70 leading-relaxed">{r.comment}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={submitReview} className="pt-4 border-t border-white/10 space-y-3">
                <p className="text-xs uppercase tracking-wider text-[#E2C792]">Add Your Review</p>
                <div className="grid sm:grid-cols-3 gap-3">
                  <input
                    required
                    placeholder="Your Name"
                    value={reviewForm.author_name}
                    onChange={(e) => setReviewForm({ ...reviewForm, author_name: e.target.value })}
                    className="sm:col-span-2 rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
                  />
                  <select
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    className="rounded-xl bg-[#131426] border border-white/12 px-3 py-2 text-xs text-white"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                </div>
                <textarea
                  required
                  rows={2}
                  placeholder="Share your visit or architectural impressions..."
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white resize-none"
                />
                <button type="submit" className="btn-gold rounded-xl px-5 py-2 text-xs font-semibold">
                  Post Review
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT SIDEBAR: Booking Summary, Financing Snapshot & Assigned Agent */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Instant Property Booking Summary Card */}
            <div className="dashboard-card rounded-3xl p-6 space-y-4 border border-purple-500/35">
              <span className="text-[10px] uppercase tracking-[0.24em] text-purple-300">
                Configurable Reservation Protocol
              </span>
              <h3 className="font-serif-editorial text-2xl text-white">Reserve {property.title}</h3>
              <div className="space-y-2 text-xs p-4 rounded-2xl bg-black/35 border border-white/[0.07]">
                <div className="flex justify-between">
                  <span className="text-white/60">Total Property Price</span>
                  <span className="font-semibold text-white">{formatCurrency(property.price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Booking Deposit ({bookingPercentage}%)</span>
                  <span className="font-bold text-[#E2C792]">{formatCurrency(depositAmount)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-white/10">
                  <span className="text-white/60">Remaining Balance</span>
                  <span className="font-semibold text-white">{formatCurrency(property.price - depositAmount)}</span>
                </div>
              </div>
              <Link
                to={`/book-property/${property.id}`}
                className="btn-amethyst w-full rounded-2xl py-3.5 px-4 text-xs font-semibold uppercase tracking-[0.18em] flex items-center justify-center gap-2"
              >
                <BookmarkCheck className="w-4 h-4" /> Proceed to Property Booking
              </Link>
              <p className="text-[11px] text-white/45 leading-relaxed">
                Default {bookingPercentage}% reservation percentage is Admin-configurable. Full refund and cancellation terms are presented prior to server-verified payment.
              </p>
            </div>

            {/* Quick Home Loan EMI Card */}
            <div className="dashboard-card rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#E2C792]">
                <Calculator className="w-4 h-4" />
                <span className="text-xs uppercase tracking-wider font-semibold">Home Loan Estimate</span>
              </div>
              <div>
                <p className="text-2xl font-display font-bold text-white">{formatCurrency(estEmi)}/mo</p>
                <p className="text-[11px] text-white/55 mt-0.5">
                  Est. at 20% down, 6.5% APR, 20-year tenure
                </p>
              </div>
              <Link
                to={`/calculators?price=${property.price}`}
                className="w-full rounded-xl py-2.5 px-4 text-xs font-semibold border border-[#C9A96E]/40 text-[#E2C792] hover:bg-[#C9A96E]/15 flex items-center justify-center gap-2"
              >
                Open Full EMI &amp; Amortization Calculator →
              </Link>
            </div>

            {/* Assigned Agent Profile Card */}
            <div className="dashboard-card rounded-3xl p-6 space-y-4">
              <span className="text-[10px] uppercase tracking-[0.24em] text-[#E2C792]">
                Dedicated Estate Advisor
              </span>
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600/40 to-[#C9A96E]/40 border border-[#C9A96E]/40 text-white font-serif-editorial text-lg font-semibold flex items-center justify-center">
                  {property.broker_name.split(' ').map((x) => x[0]).join('').slice(0, 2)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{property.broker_name}</p>
                  <p className="text-xs text-white/55">AURELIA Private Estates</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal('agent')}
                  className="rounded-xl py-2.5 text-xs font-semibold bg-white/[0.06] hover:bg-white/12 border border-white/12 text-white"
                >
                  Message Agent
                </button>
                <a
                  href={`https://wa.me/13105550194?text=${encodeURIComponent(`Hello ${property.broker_name}, I'm enquiring about ${property.title} (${property.code}).`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl py-2.5 text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/35 text-emerald-200 flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
              </div>
            </div>
          </aside>
        </div>

        {/* Similar Properties */}
        {similar.length > 0 && (
          <section className="pt-8 border-t border-white/10 space-y-5">
            <h2 className="font-serif-editorial text-3xl text-white">Similar Properties You May Appreciate</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
              {similar.map((s) => (
                <PropertyCard3D key={s.id} property={s} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* INTERACTIVE ACTION MODALS: BUY / RENT / BOOK VISIT / CONTACT OWNER / CONTACT AGENT */}
      <AnimatePresence>
        {activeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="fixed inset-0 z-[96] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl bg-[#111327] border border-[#C9A96E]/35 shadow-2xl overflow-hidden my-auto"
            >
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
                <h3 className="font-serif-editorial text-2xl text-white capitalize">
                  {activeModal === 'buy' && `Purchase Enquiry — ${property.code}`}
                  {activeModal === 'rent' && `Rental Enquiry & Lease Terms — ${property.code}`}
                  {activeModal === 'visit' && `Schedule Property Visit — ${property.code}`}
                  {activeModal === 'owner' && `Contact Verified Owner — ${property.code}`}
                  {activeModal === 'agent' && `Contact Estate Advisor — ${property.broker_name}`}
                </h3>
                <button
                  type="button"
                  onClick={closeModal}
                  className="w-8 h-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-white/75"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* BUY / RENT / AGENT ENQUIRY FORM */}
              {(activeModal === 'buy' || activeModal === 'rent' || activeModal === 'agent') && (
                <form
                  onSubmit={(e) =>
                    submitEnquiry(
                      e,
                      activeModal === 'buy' ? 'Buy' : activeModal === 'rent' ? 'Rent' : 'Agent Enquiry'
                    )
                  }
                  className="p-6 space-y-4"
                >
                  {activeModal === 'rent' && (
                    <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-2xl bg-sky-500/10 border border-sky-400/25 text-xs">
                      <div>
                        <p className="text-white/50 text-[10px]">Monthly Rent</p>
                        <p className="font-bold text-sky-200">{formatCurrency(monthlyRentEst)}</p>
                      </div>
                      <div>
                        <p className="text-white/50 text-[10px]">Security Deposit</p>
                        <p className="font-bold text-white">{formatCurrency(securityDepositEst)}</p>
                      </div>
                      <div>
                        <p className="text-white/50 text-[10px]">Standard Lease</p>
                        <p className="font-bold text-[#E2C792]">{property.lease_term || '12 Months'}</p>
                      </div>
                    </div>
                  )}

                  {activeModal === 'buy' && (
                    <div className="p-3.5 rounded-2xl bg-[#C9A96E]/10 border border-[#C9A96E]/30 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="text-[#E2C792] font-semibold">Want to immediately reserve this property?</p>
                        <p className="text-white/60 text-[11px]">Lock with {bookingPercentage}% verified deposit ({formatCurrency(depositAmount)}).</p>
                      </div>
                      <Link
                        to={`/book-property/${property.id}`}
                        className="btn-amethyst rounded-xl px-3.5 py-2 text-[11px] font-semibold shrink-0"
                      >
                        Book Now →
                      </Link>
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Full Name *"
                      value={enqForm.customer_name}
                      onChange={(e) => setEnqForm({ ...enqForm, customer_name: e.target.value })}
                      className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Email Address *"
                      value={enqForm.email}
                      onChange={(e) => setEnqForm({ ...enqForm, email: e.target.value })}
                      className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Phone / WhatsApp *"
                      value={enqForm.phone}
                      onChange={(e) => setEnqForm({ ...enqForm, phone: e.target.value })}
                      className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white"
                    />
                    {activeModal === 'rent' ? (
                      <select
                        value={enqForm.lease_duration}
                        onChange={(e) => setEnqForm({ ...enqForm, lease_duration: e.target.value })}
                        className="rounded-xl bg-[#14162B] border border-white/12 px-3 py-2.5 text-xs text-white"
                      >
                        <option>6 Months Seasonal</option>
                        <option>12 Months Lease</option>
                        <option>24 Months Executive</option>
                        <option>36 Months Corporate</option>
                      </select>
                    ) : (
                      <input
                        type="number"
                        placeholder="Proposed Offer ($)"
                        value={enqForm.proposed_amount}
                        onChange={(e) => setEnqForm({ ...enqForm, proposed_amount: e.target.value })}
                        className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white"
                      />
                    )}
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={enqForm.message}
                    onChange={(e) => setEnqForm({ ...enqForm, message: e.target.value })}
                    className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white resize-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-gold w-full rounded-xl py-3 text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-2"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Submit {activeModal === 'rent' ? 'Rental' : activeModal === 'buy' ? 'Purchase' : 'Advisor'} Enquiry</span>
                  </button>
                </form>
              )}

              {/* BOOK A VISIT MODAL */}
              {activeModal === 'visit' && (
                <form onSubmit={submitVisit} className="p-6 space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Full Name *"
                      value={visitForm.visitor_name}
                      onChange={(e) => setVisitForm({ ...visitForm, visitor_name: e.target.value })}
                      className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Email *"
                      value={visitForm.email}
                      onChange={(e) => setVisitForm({ ...visitForm, email: e.target.value })}
                      className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Phone Number *"
                      value={visitForm.phone}
                      onChange={(e) => setVisitForm({ ...visitForm, phone: e.target.value })}
                      className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white"
                    />
                    <select
                      value={visitForm.visit_mode}
                      onChange={(e) => setVisitForm({ ...visitForm, visit_mode: e.target.value })}
                      className="rounded-xl bg-[#14162B] border border-white/12 px-3 py-2.5 text-xs text-white"
                    >
                      <option>In-Person Private Tour</option>
                      <option>Live 4K Video Walkthrough</option>
                      <option>Architect-Guided Site Inspection</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-white/55 mb-1">
                      Preferred Date *
                    </label>
                    <input
                      required
                      type="date"
                      value={visitForm.visit_date}
                      onChange={(e) => setVisitForm({ ...visitForm, visit_date: e.target.value })}
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-white/55 mb-1.5">
                      Select Time Slot *
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {VISIT_SLOTS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setVisitForm({ ...visitForm, visit_time: s })}
                          className={`px-3 py-1.5 rounded-xl text-xs border ${
                            visitForm.visit_time === s
                              ? 'bg-[#C9A96E] text-black border-[#E2C792] font-semibold'
                              : 'bg-black/35 border-white/12 text-white/75'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-gold w-full rounded-xl py-3 text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-2"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Confirm Property Visit</span>
                  </button>
                </form>
              )}

              {/* CONTACT OWNER (Privacy Permission Enforced!) */}
              {activeModal === 'owner' && (
                <div className="p-6 space-y-4">
                  {property.owner_contact_revealed && property.owner_phone ? (
                    <div className="p-4 rounded-2xl bg-emerald-500/12 border border-emerald-400/30 space-y-2 text-xs">
                      <p className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                        <CheckCircle2 className="w-4 h-4" /> Owner Privacy Permission Verified
                      </p>
                      <p className="text-white"><strong>Owner / Trust:</strong> {property.owner_name}</p>
                      <p className="text-white/80"><strong>Direct Phone:</strong> {property.owner_phone}</p>
                      <p className="text-white/80"><strong>Direct Email:</strong> {property.owner_email}</p>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/30 space-y-2 text-xs">
                      <p className="inline-flex items-center gap-1.5 text-amber-200 font-semibold">
                        <Lock className="w-4 h-4" /> Owner Privacy Shield Active
                      </p>
                      <p className="text-white/70 leading-relaxed">
                        {user
                          ? 'This owner keeps direct contact details private. Use the confidential relay form below and AURELIA will deliver your message directly to the owner.'
                          : 'Sign in to your verified Customer Account to view permitted owner details, or submit a privacy-protected relay message below.'}
                      </p>
                      {!user && (
                        <button
                          type="button"
                          onClick={() => navigate('/account')}
                          className="btn-amethyst rounded-xl px-4 py-2 text-xs font-semibold mt-1"
                        >
                          Sign In to Unlock Permitted Contact
                        </button>
                      )}
                    </div>
                  )}

                  <form onSubmit={(e) => submitEnquiry(e, 'Owner Contact Relay')} className="space-y-3">
                    <input
                      required
                      placeholder="Your Name *"
                      value={enqForm.customer_name}
                      onChange={(e) => setEnqForm({ ...enqForm, customer_name: e.target.value })}
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Your Email *"
                      value={enqForm.email}
                      onChange={(e) => setEnqForm({ ...enqForm, email: e.target.value })}
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white"
                    />
                    <textarea
                      required
                      rows={3}
                      placeholder="Write a direct message to the property owner..."
                      value={enqForm.message}
                      onChange={(e) => setEnqForm({ ...enqForm, message: e.target.value })}
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white resize-none"
                    />
                    <button type="submit" disabled={submitting} className="btn-gold w-full rounded-xl py-3 text-xs font-semibold uppercase tracking-widest">
                      Send Confidential Message to Owner
                    </button>
                  </form>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <FloatingCompareDock />
    </div>
  );
};
