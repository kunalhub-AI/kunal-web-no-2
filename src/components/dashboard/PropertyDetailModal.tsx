import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  BedDouble,
  Bath,
  Maximize,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Mail,
  Pencil,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import type { Property } from '../../types';
import { formatCurrency, assetUrl } from '../../lib/api';

interface PropertyDetailModalProps {
  property: Property;
  onClose: () => void;
  onEdit: (prop: Property) => void;
  onSendMail: (prop: Property) => void;
}

export const PropertyDetailModal: React.FC<PropertyDetailModalProps> = ({
  property,
  onClose,
  onEdit,
  onSendMail,
}) => {
  const [imgIdx, setImgIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const images = property.images.length > 0 ? property.images : [assetUrl('/images/property-villa-1.jpg')];

  const copyId = () => {
    navigator.clipboard?.writeText(property.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[95] bg-black/82 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-3xl bg-[#130D1B] border border-purple-500/30 shadow-2xl overflow-hidden my-auto"
      >
        {/* Interactive Image Gallery */}
        <div className="relative h-72 sm:h-96 bg-black">
          <img
            src={assetUrl(images[imgIdx])}
            alt={property.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#130D1B] via-transparent to-black/40" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close property details"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black"
          >
            <X className="w-4 h-4" />
          </button>

          <span className="absolute top-4 left-4 rounded-full px-3 py-1 text-[11px] font-medium bg-black/65 backdrop-blur-md border border-purple-400/35 text-purple-200">
            {property.status} • {property.category}
          </span>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setImgIdx((i) => (i - 1 + images.length) % images.length)}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center hover:bg-purple-600 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setImgIdx((i) => (i + 1) % images.length)}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center hover:bg-purple-600 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="absolute bottom-4 left-6 right-6 flex items-center gap-2 overflow-x-auto">
              {images.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setImgIdx(idx)}
                  className={`shrink-0 w-16 h-11 rounded-lg overflow-hidden border-2 transition-all ${
                    idx === imgIdx ? 'border-[#C9A96E] scale-105' : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details Body */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-2xl sm:text-3xl font-display font-bold text-white">
                  {formatCurrency(property.price)}
                </span>
                <button
                  type="button"
                  onClick={copyId}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 bg-white/[0.06] text-xs font-mono-tech text-[#E2C792] hover:bg-white/10"
                >
                  <span>{property.code}</span>
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
              <h3 className="font-serif-editorial text-2xl sm:text-3xl text-[#FAF6F0] mt-1">
                {property.title}
              </h3>
              <p className="text-xs text-white/60 mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-purple-400" />
                <span>{property.location}</span>
                <span>•</span>
                <span>{property.subtitle}</span>
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onEdit(property)}
                className="rounded-xl px-4 py-2.5 text-xs font-medium bg-white/[0.06] hover:bg-white/12 border border-white/10 text-white inline-flex items-center gap-1.5"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => onSendMail(property)}
                className="btn-amethyst rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" /> Send Dossier Mail
              </button>
            </div>
          </div>

          {/* Specs Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07] text-xs">
            <div className="flex items-center gap-2">
              <BedDouble className="w-4 h-4 text-purple-300" />
              <div>
                <p className="text-white/45 text-[10px]">Bedrooms</p>
                <p className="font-semibold text-white">{property.bedrooms || '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Bath className="w-4 h-4 text-purple-300" />
              <div>
                <p className="text-white/45 text-[10px]">Bathrooms</p>
                <p className="font-semibold text-white">{property.bathrooms || '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Maximize className="w-4 h-4 text-[#C9A96E]" />
              <div>
                <p className="text-white/45 text-[10px]">Living Area</p>
                <p className="font-semibold text-white">
                  {property.sqft ? `${property.sqft.toLocaleString()} sqft` : property.lot_area}
                </p>
              </div>
            </div>
            <div>
              <p className="text-white/45 text-[10px]">Architect</p>
              <p className="font-semibold text-white truncate">{property.architect}</p>
            </div>
            <div>
              <p className="text-white/45 text-[10px]">Year Built</p>
              <p className="font-semibold text-[#E2C792] font-mono-tech">{property.year_built}</p>
            </div>
          </div>

          <p className="text-sm text-white/75 leading-relaxed">{property.description}</p>

          {property.amenities.length > 0 && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/50 mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#C9A96E]" /> Signature Amenities
              </p>
              <div className="flex flex-wrap gap-2">
                {property.amenities.map((a) => (
                  <span
                    key={a}
                    className="rounded-full px-3 py-1 text-xs bg-purple-500/12 border border-purple-400/25 text-purple-200"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
