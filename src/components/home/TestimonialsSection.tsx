import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Quote, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSound } from '../../context/SoundContext';
import { assetUrl } from '../../lib/api';

const TESTIMONIALS = [
  {
    id: 1,
    quote:
      'Aurelia transformed our blufftop parcel in Malibu into a living work of museum sculpture. Every sunset reflects across the cantilevered travertine soffits with breathtaking calm — and their executive suite kept every blueprint, milestone, and acquisition detail effortless.',
    author: 'Henrik & Astrid Lindqvist',
    title: 'Principals, Nordic Sovereign Estates',
    project: 'Villa Solis Cantilever • Beverly Hills & Malibu',
    image: '/images/property-villa-1.jpg',
    rating: 5,
  },
  {
    id: 2,
    quote:
      'Soraia and her interior atelier possess an uncanny mastery of restraint and warmth. Our Mayfair salon feels simultaneously timeless and deeply serene — like stepping inside a private gallery where every curve of boucle and slab of travertine belongs.',
    author: 'Camille Laurent',
    title: 'Founder, Maison Laurent Paris',
    project: 'The Alabaster Salon Residence • London',
    image: '/images/interior-living.jpg',
    rating: 5,
  },
  {
    id: 3,
    quote:
      'Having both our architects and private estate advisors inside one unified platform changed how our family office acquires trophy properties. From off-market sourcing to turnkey interior delivery, Aurelia sets the global benchmark.',
    author: 'Alexander Rothschild',
    title: 'Managing Director, Private Family Office',
    project: 'Skyline Penthouse & Commercial Flagship • Zurich / LA',
    image: '/images/property-penthouse-5.jpg',
    rating: 5,
  },
];

export const TestimonialsSection: React.FC = () => {
  const [index, setIndex] = useState(0);
  const { playClick } = useSound();

  const current = TESTIMONIALS[index];

  const prev = () => {
    playClick();
    setIndex((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  };

  const next = () => {
    playClick();
    setIndex((i) => (i + 1) % TESTIMONIALS.length);
  };

  return (
    <section
      id="testimonials"
      className="relative py-24 sm:py-32 bg-[#F2ECE2] text-[#141118] overflow-hidden"
    >
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <div className="inline-flex items-center gap-3 mb-3">
              <span className="h-[1px] w-10 bg-[#8A6932]" />
              <span className="text-[11px] tracking-[0.3em] uppercase font-semibold text-[#8A6932]">
                Client Voices
              </span>
            </div>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl font-medium">
              Enduring Trust Across <span className="italic text-[#8A6932]">Continents</span>
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous testimonial"
              className="w-12 h-12 rounded-full border border-[#141118]/20 hover:bg-[#141118] hover:text-[#FAF6F0] flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next testimonial"
              className="w-12 h-12 rounded-full border border-[#141118]/20 hover:bg-[#141118] hover:text-[#FAF6F0] flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="rounded-[2.25rem] bg-[#130E18] text-[#FAF6F0] overflow-hidden border border-[#C9A96E]/25 shadow-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="grid lg:grid-cols-12"
            >
              <div className="lg:col-span-5 relative min-h-[280px] lg:min-h-[420px]">
                <img
                  src={assetUrl(current.image)}
                  alt={current.project}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#130E18] via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#130E18]" />
              </div>

              <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: current.rating }).map((_, i) => (
                        <Star
                          key={i}
                          className="w-4 h-4 fill-[#C9A96E] text-[#C9A96E]"
                        />
                      ))}
                    </div>
                    <Quote className="w-9 h-9 text-[#C9A96E]/35" />
                  </div>

                  <blockquote className="font-serif-editorial text-2xl sm:text-3xl leading-[1.35] text-[#FAF6F0] font-normal italic">
                    “{current.quote}”
                  </blockquote>
                </div>

                <div className="mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-base font-semibold text-[#FAF6F0]">{current.author}</p>
                    <p className="text-xs text-[#E2C792] mt-0.5">{current.title}</p>
                    <p className="text-[11px] font-mono-tech text-white/45 mt-1">
                      {current.project}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {TESTIMONIALS.map((t, i) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          playClick();
                          setIndex(i);
                        }}
                        aria-label={`View testimonial ${i + 1}`}
                        className={`h-2 rounded-full transition-all ${
                          i === index ? 'w-8 bg-[#C9A96E]' : 'w-2 bg-white/25 hover:bg-white/45'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
