import React from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  Bath,
  Maximize,
  MapPin,
  ShieldCheck,
  Heart,
  Scale,
  ArrowRight,
  Sofa,
  CalendarCheck,
  KeyRound,
  ShoppingBag,
  Camera,
} from 'lucide-react';
import type { Property } from '../../types';
import { formatCurrency } from '../../lib/api';
import { TiltCard } from '../ui/TiltCard';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useSound } from '../../context/SoundContext';

interface PropertyCard3DProps {
  property: Property;
}

const STATUS_BADGE: Record<string, string> = {
  Available: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
  'Under Offer': 'bg-amber-500/20 text-amber-200 border-amber-400/35',
  Reserved: 'bg-purple-500/20 text-purple-200 border-purple-400/35',
  Sold: 'bg-rose-500/20 text-rose-200 border-rose-400/35',
  Rented: 'bg-sky-500/20 text-sky-200 border-sky-400/35',
};

export const PropertyCard3D: React.FC<PropertyCard3DProps> = ({ property }) => {
  const { savedIds, toggleSaveProperty, compareIds, toggleCompare } = useMarketplace();
  const { playClick, playNavigate } = useSound();

  const isSaved = savedIds.includes(property.id);
  const isCompared = compareIds.includes(property.id);
  const isRentalPrimary = property.super_category === 'Rental' || property.listing_type === 'For Rent';
  const propertyUrl = `/property/${property.slug || property.id}`;
  const coverThumb = property.thumbnails?.[0] || property.images[0] || '';
  const photoCount = property.gallery_stats?.approvedCount ?? property.images.length;

  return (
    <TiltCard
      maxTilt={5}
      glareColor="rgba(201, 169, 110, 0.22)"
      className="group h-full rounded-3xl bg-gradient-to-b from-[#131428] to-[#0D0B16] border border-white/10 hover:border-[#C9A96E]/50 shadow-[0_22px_50px_-24px_rgba(0,0,0,0.85)] flex flex-col transition-all"
    >
      {/* Top Image Frame */}
      <div className="relative aspect-[16/10] overflow-hidden bg-[#0A0C1B]">
        <Link to={propertyUrl} onClick={() => playNavigate()} className="block w-full h-full">
          {coverThumb ? (
            <img
              src={coverThumb}
              alt={property.title}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-white/40 gap-2 p-6 text-center">
              <Camera className="w-7 h-7 text-[#C9A96E]/60" />
              <span className="text-[11px] uppercase tracking-widest">Independent Gallery Pending</span>
            </div>
          )}
        </Link>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0B16] via-transparent to-black/45" />

        {/* Top Left Badges: Verified + Property Type */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 max-w-[72%]">
          {property.verified && (
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold bg-emerald-500/25 backdrop-blur-md text-emerald-200 border border-emerald-400/40">
              <ShieldCheck className="w-3 h-3" /> Verified
            </span>
          )}
          <span className="rounded-full px-2.5 py-0.5 text-[10px] font-medium bg-black/60 backdrop-blur-md text-[#E2C792] border border-[#C9A96E]/35">
            {property.category}
          </span>
        </div>

        {/* Top Right Quick Save & Compare Controls */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playClick();
              toggleCompare(property);
            }}
            title="Compare Property"
            aria-label={`Compare ${property.title}`}
            className={`w-8 h-8 rounded-full backdrop-blur-md border flex items-center justify-center transition-all ${
              isCompared
                ? 'bg-purple-600 border-purple-400 text-white'
                : 'bg-black/55 border-white/15 text-white/80 hover:border-purple-400 hover:text-white'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              toggleSaveProperty(property);
            }}
            title={isSaved ? 'Remove from Saved' : 'Save Property'}
            aria-label={`Save ${property.title}`}
            className={`w-8 h-8 rounded-full backdrop-blur-md border flex items-center justify-center transition-all ${
              isSaved
                ? 'bg-rose-500 border-rose-300 text-white'
                : 'bg-black/55 border-white/15 text-white/80 hover:border-rose-400 hover:text-white'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bottom Overlay: Availability & RERA / Furnishing */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium border backdrop-blur-md ${
              STATUS_BADGE[property.status] || STATUS_BADGE.Available
            }`}
          >
            {property.status}
          </span>
          <div className="flex items-center gap-1.5">
            {photoCount > 0 && (
              <span
                title={property.gallery_uid ? `Unique Gallery ${property.gallery_uid}` : 'Verified Property Gallery'}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono-tech bg-black/70 backdrop-blur-md text-[#E2C792] border border-[#C9A96E]/35"
              >
                <Camera className="w-2.5 h-2.5" /> {photoCount}
              </span>
            )}
            {property.rera_registered && (
              <span className="rounded-full px-2 py-0.5 text-[9px] uppercase tracking-wider bg-purple-600/35 backdrop-blur-md text-purple-100 border border-purple-400/35">
                RERA
              </span>
            )}
            {property.furnishing && (
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] bg-black/60 backdrop-blur-md text-white/85 border border-white/15">
                <Sofa className="w-2.5 h-2.5 text-[#C9A96E]" />
                {property.furnishing}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-xl font-display font-bold text-white tracking-tight">
                {isRentalPrimary && property.rent_price
                  ? `${formatCurrency(property.rent_price)}/mo`
                  : formatCurrency(property.price)}
              </p>
              {property.rent_price && property.rent_price > 0 && !isRentalPrimary ? (
                <p className="text-[10px] font-mono-tech text-purple-300">
                  Rent Option: {formatCurrency(property.rent_price)}/mo
                </p>
              ) : null}
            </div>
            <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded-md bg-white/[0.06] text-[#E2C792]">
              {property.code}
            </span>
          </div>

          <Link
            to={propertyUrl}
            onClick={() => playNavigate()}
            className="block group/link"
          >
            <h3 className="font-serif-editorial text-xl sm:text-2xl font-medium text-[#FAF6F0] group-hover/link:text-[#E2C792] transition-colors line-clamp-1">
              {property.title}
            </h3>
          </Link>

          <p className="text-xs text-white/60 flex items-center gap-1.5 line-clamp-1">
            <MapPin className="w-3.5 h-3.5 text-[#C9A96E] shrink-0" />
            <span>
              {property.locality}, {property.city}
            </span>
          </p>

          {/* Specs Grid */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.08] text-[11px] text-white/80">
            <span className="inline-flex items-center gap-1.5">
              <BedDouble className="w-3.5 h-3.5 text-[#C9A96E]" />
              {property.bedrooms > 0 ? `${property.bedrooms} Beds` : 'Studio/Com'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Bath className="w-3.5 h-3.5 text-[#C9A96E]" />
              {property.bathrooms > 0 ? `${property.bathrooms} Baths` : 'Custom'}
            </span>
            <span className="inline-flex items-center gap-1.5 truncate">
              <Maximize className="w-3.5 h-3.5 text-purple-300 shrink-0" />
              {property.sqft > 0 ? `${property.sqft.toLocaleString()} ft²` : property.lot_area}
            </span>
          </div>
        </div>

        {/* 4 Required Functional Action Buttons: EXPLORE | BUY | RENT | BOOK VISIT */}
        <div className="space-y-2 pt-1">
          <Link
            to={propertyUrl}
            onClick={() => playNavigate()}
            className="btn-gold w-full rounded-xl py-2.5 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] flex items-center justify-center gap-2"
          >
            <span>Explore</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <div className="grid grid-cols-3 gap-1.5">
            <Link
              to={`${propertyUrl}?action=buy`}
              onClick={() => playClick()}
              className="rounded-xl py-2 px-1.5 text-[10px] font-semibold uppercase tracking-wider bg-purple-600/20 hover:bg-purple-600/40 border border-purple-400/30 text-purple-100 flex items-center justify-center gap-1 transition-colors"
            >
              <ShoppingBag className="w-3 h-3" /> Buy →
            </Link>
            <Link
              to={`${propertyUrl}?action=rent`}
              onClick={() => playClick()}
              className="rounded-xl py-2 px-1.5 text-[10px] font-semibold uppercase tracking-wider bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/30 text-sky-200 flex items-center justify-center gap-1 transition-colors"
            >
              <KeyRound className="w-3 h-3" /> Rent →
            </Link>
            <Link
              to={`${propertyUrl}?action=visit`}
              onClick={() => playClick()}
              className="rounded-xl py-2 px-1.5 text-[10px] font-semibold uppercase tracking-wider bg-white/[0.06] hover:bg-[#C9A96E]/25 border border-white/12 hover:border-[#C9A96E]/50 text-[#FAF6F0] flex items-center justify-center gap-1 transition-colors"
            >
              <CalendarCheck className="w-3 h-3 text-[#E2C792]" /> Visit →
            </Link>
          </div>
        </div>
      </div>
    </TiltCard>
  );
};
