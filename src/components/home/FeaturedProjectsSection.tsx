import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Maximize2, ArrowUpRight, X, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { apiRequest, formatCurrency, assetUrl } from '../../lib/api';
import type { Project } from '../../types';
import { TiltCard } from '../ui/TiltCard';
import { useSound } from '../../context/SoundContext';

const CATEGORIES = [
  'All',
  'Luxury Villas',
  'Modern Apartments',
  'Contemporary Homes',
  'Commercial Buildings',
  'Luxury Bedrooms',
  'Premium Living Rooms',
  'Modern Kitchens',
];

interface FeaturedProjectsSectionProps {
  onInquireProject: (projectTitle: string) => void;
}

export const FeaturedProjectsSection: React.FC<FeaturedProjectsSectionProps> = ({
  onInquireProject,
}) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [selected, setSelected] = useState<Project | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const { playClick, playHover, playInteraction } = useSound();

  useEffect(() => {
    setLoading(true);
    const query = activeCategory === 'All' ? '' : `?category=${encodeURIComponent(activeCategory)}`;
    apiRequest<{ projects: Project[] }>(`/api/projects${query}`)
      .then((res) => setProjects(res.projects))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activeCategory]);

  const openProject = (proj: Project) => {
    playClick();
    setSlideIdx(0);
    setSelected(proj);
  };

  return (
    <section id="projects" className="relative py-24 sm:py-32 bg-[#09070B] text-[#FAF6F0] overflow-hidden">
      {/* Subtle violet & gold atmospheric backdrop */}
      <div
        className="pointer-events-none absolute top-0 right-0 w-[34rem] h-[34rem] rounded-full blur-[160px] opacity-20"
        style={{ background: 'radial-gradient(circle, #9333EA, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute bottom-0 left-0 w-[34rem] h-[34rem] rounded-full blur-[160px] opacity-20"
        style={{ background: 'radial-gradient(circle, #C9A96E, transparent 70%)' }}
      />

      <div className="relative max-w-[1400px] mx-auto px-5 sm:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-3 mb-4">
              <span className="h-[1px] w-10 bg-[#C9A96E]" />
              <span className="text-[11px] tracking-[0.32em] uppercase text-[#E2C792]">
                Curated Monograph
              </span>
            </div>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.05]">
              Featured Architectural <span className="italic text-gold-gradient">Works</span>
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#E8DFD1]/65 max-w-md leading-relaxed">
            Every completed project below is live-synced with our studio portfolio registry — explore
            residences, sky penthouses, sanctuaries, and landmark commercial buildings.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-12">
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onMouseEnter={() => playHover()}
                onClick={() => {
                  playClick();
                  setActiveCategory(cat);
                }}
                className={`rounded-full px-4 py-2 text-xs tracking-wider transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#C9A96E] to-[#DFC188] text-[#09070B] font-semibold shadow-lg shadow-[#C9A96E]/25'
                    : 'bg-white/[0.04] border border-white/10 text-white/70 hover:text-white hover:border-[#C9A96E]/45'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Gallery Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 rounded-3xl bg-white/[0.04] animate-pulse" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="glass-dark rounded-3xl p-12 text-center">
            <p className="font-serif-editorial text-2xl text-[#E2C792]">
              No commissions match this filter yet.
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory('All')}
              className="mt-4 btn-gold rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-wider"
            >
              View Entire Monograph
            </button>
          </div>
        ) : (
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            <AnimatePresence mode="popLayout">
              {projects.map((proj, idx) => (
                <motion.div
                  key={proj.id}
                  layout
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.5, delay: idx * 0.05 }}
                  className={idx === 0 && activeCategory === 'All' ? 'md:col-span-2' : ''}
                >
                  <TiltCard
                    maxTilt={5}
                    onClick={() => openProject(proj)}
                    className="group cursor-pointer h-[410px] rounded-3xl bg-[#14101A] border border-white/10 hover:border-[#C9A96E]/45 transition-all"
                  >
                    <img
                      src={assetUrl(proj.images[0] || '/images/hero-villa.jpg')}
                      alt={proj.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#09070B] via-[#09070B]/35 to-transparent" />

                    {/* Top Meta Bar */}
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                      <span className="rounded-full px-3 py-1 text-[10px] tracking-[0.2em] uppercase bg-black/55 backdrop-blur-md text-[#E2C792] border border-[#C9A96E]/35">
                        {proj.category}
                      </span>
                      <span className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center text-white/80 group-hover:bg-[#C9A96E] group-hover:text-black transition-all">
                        <Maximize2 className="w-4 h-4" />
                      </span>
                    </div>

                    {/* Bottom Project Details */}
                    <div className="absolute bottom-0 inset-x-0 p-6">
                      <div className="flex items-center gap-2 text-xs text-[#E8DFD1]/75 mb-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#C9A96E]" />
                        <span>{proj.location}</span>
                        <span className="opacity-40">•</span>
                        <span className="font-mono-tech">{proj.year}</span>
                      </div>

                      <h3 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[#FAF6F0] group-hover:text-[#F6E6C2] transition-colors">
                        {proj.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-white/65 mt-2 line-clamp-2">
                        {proj.summary}
                      </p>

                      <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between text-xs">
                        <span className="font-mono-tech text-[#E2C792]">
                          {proj.area_sqft.toLocaleString()} sq ft • {formatCurrency(proj.budget, true)}
                        </span>
                        <span className="inline-flex items-center gap-1 uppercase tracking-[0.18em] text-[10px] text-white/80 group-hover:text-[#E2C792]">
                          Case Study <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </TiltCard>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Interactive Case Study Lightbox Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-[95] bg-black/85 backdrop-blur-lg flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl rounded-3xl overflow-hidden bg-[#120D18] border border-[#C9A96E]/30 shadow-2xl my-auto"
            >
              {/* Image Carousel */}
              <div className="relative h-72 sm:h-96 bg-black">
                <img
                  src={assetUrl(selected.images[slideIdx] || selected.images[0] || '/images/hero-villa.jpg')}
                  alt={selected.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#120D18] via-transparent to-black/40" />

                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close project case study"
                  className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black"
                >
                  <X className="w-5 h-5" />
                </button>

                {selected.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIdx((i) => (i - 1 + selected.images.length) % selected.images.length)
                      }
                      aria-label="Previous image"
                      className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center hover:bg-[#C9A96E] hover:text-black transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlideIdx((i) => (i + 1) % selected.images.length)}
                      aria-label="Next image"
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center hover:bg-[#C9A96E] hover:text-black transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <span className="text-[10px] tracking-[0.26em] uppercase text-[#E2C792]">
                      {selected.code} • {selected.category}
                    </span>
                    <h3 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
                      {selected.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {selected.images.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSlideIdx(i)}
                        aria-label={`View image ${i + 1}`}
                        className={`h-1.5 rounded-full transition-all ${
                          i === slideIdx ? 'w-6 bg-[#C9A96E]' : 'w-1.5 bg-white/40'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Project Specs & Narrative */}
              <div className="p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-white/45">Location</p>
                    <p className="text-sm font-medium mt-1">{selected.location}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-white/45">Total Area</p>
                    <p className="text-sm font-mono-tech text-[#E2C792] mt-1">
                      {selected.area_sqft.toLocaleString()} sq ft
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-white/45">Commission</p>
                    <p className="text-sm font-mono-tech mt-1">{formatCurrency(selected.budget, true)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-white/45">Status</p>
                    <p className="text-sm text-emerald-300 mt-1">
                      {selected.status} ({selected.completion_pct}%)
                    </p>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-[#E8DFD1]/85 leading-relaxed">
                  {selected.summary}
                </p>

                {(selected.challenge || selected.solution) && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
                      <p className="text-[11px] uppercase tracking-[0.2em] text-[#C9A96E] mb-1.5">
                        Architectural Brief
                      </p>
                      <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                        {selected.challenge}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
                      <p className="text-[11px] uppercase tracking-[0.2em] text-purple-300 mb-1.5">
                        Spatial Execution
                      </p>
                      <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                        {selected.solution}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="inline-flex items-center gap-2 text-xs text-white/55">
                    <Sparkles className="w-4 h-4 text-[#C9A96E]" />
                    <span>Client: {selected.client_name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playInteraction();
                      const title = selected.title;
                      setSelected(null);
                      onInquireProject(`Similar commission to ${title}`);
                    }}
                    className="btn-gold rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em]"
                  >
                    Commission a Similar Project
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
