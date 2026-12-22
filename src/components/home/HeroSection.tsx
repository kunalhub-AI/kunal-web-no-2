import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Calendar, Sparkles, Building2 } from 'lucide-react';
import { MagneticButton } from '../ui/MagneticButton';
import { useSound } from '../../context/SoundContext';
import { assetUrl } from '../../lib/api';

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  onBookConsultation: (interest?: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onBookConsultation }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const bgImgRef = useRef<HTMLImageElement>(null);
  const { playNavigate } = useSound();

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (bgImgRef.current && sectionRef.current) {
        gsap.to(bgImgRef.current, {
          yPercent: 18,
          scale: 1.12,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative min-h-screen w-full flex flex-col justify-between overflow-hidden bg-[#09070B] pt-28 pb-10"
    >
      {/* Full-Screen Cinematic Architectural Twilight Photography with Parallax */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          ref={bgImgRef}
          src={assetUrl('/images/hero-villa.jpg')}
          alt="Cantilevered travertine luxury architectural villa at twilight"
          className="w-full h-full object-cover scale-105 opacity-75 will-change-transform"
        />
        {/* Luxury multi-layered gradient overlays */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(9,7,11,0.94) 0%, rgba(9,7,11,0.76) 48%, rgba(20,11,29,0.52) 100%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09070B] via-transparent to-black/45" />

        {/* Animated Ambient Architectural Light Orbs */}
        <motion.div
          animate={{ opacity: [0.22, 0.42, 0.22], scale: [1, 1.12, 1] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 right-1/4 w-[36rem] h-[36rem] rounded-full blur-[130px]"
          style={{ background: 'radial-gradient(circle, rgba(201,169,110,0.34), transparent 70%)' }}
        />
        <motion.div
          animate={{ opacity: [0.18, 0.35, 0.18], scale: [1, 1.16, 1] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
          className="pointer-events-none absolute bottom-10 -left-24 w-[32rem] h-[32rem] rounded-full blur-[130px]"
          style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.28), transparent 70%)' }}
        />
      </div>

      {/* Main Hero Editorial Content over Unobstructed Twilight Villa Photography */}
      <div className="relative z-10 max-w-[1400px] w-full mx-auto px-5 sm:px-8 my-auto py-12">
        <div className="max-w-3xl space-y-7">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 glass-champagne"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E2C792]" />
            <span className="text-[11px] tracking-[0.26em] uppercase text-[#FAF6F0]/90">
              International Architectural Atelier & Private Estates
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="font-serif-editorial text-5xl sm:text-6xl lg:text-[4.85rem] leading-[1.02] font-medium text-[#FAF6F0] tracking-[-0.01em]"
          >
            Sculpting{' '}
            <span className="italic text-gold-gradient font-normal">Timeless</span>{' '}
            Architecture &amp; Sovereign Living
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="text-base sm:text-lg text-[#E8DFD1]/80 max-w-2xl leading-relaxed font-light"
          >
            From cantilevered limestone sanctuaries and travertine interiors to institutional-grade
            private real estate portfolio management — AURELIA unites museum-caliber design with
            bespoke property advisory across Beverly Hills, London, Zurich, and Dubai.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center gap-4 pt-2"
          >
            <a href="#projects" onClick={() => playNavigate()}>
              <MagneticButton className="btn-gold rounded-full px-7 py-4 text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2.5">
                <span>Explore Projects</span>
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
            </a>

            <MagneticButton
              onClick={() => onBookConsultation('Private Architectural Consultation')}
              className="glass-dark rounded-full px-7 py-4 text-xs sm:text-sm font-medium uppercase tracking-[0.18em] text-[#FAF6F0] border border-[#C9A96E]/35 hover:border-[#C9A96E] inline-flex items-center gap-2.5 transition-colors"
            >
              <Calendar className="w-4 h-4 text-[#C9A96E]" />
              <span>Book Consultation</span>
            </MagneticButton>

            <Link
              to="/dashboard"
              onClick={() => playNavigate()}
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-purple-300 hover:text-purple-200 px-3 py-2 transition-colors"
            >
              <Building2 className="w-4 h-4" />
              <span>Enter Executive OS →</span>
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Bottom Architectural KPI Ribbon */}
      <div className="relative z-10 max-w-[1400px] w-full mx-auto px-5 sm:px-8 pt-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-white/10 pt-6">
          {[
            { value: '$2.4B+', label: 'Managed Estate Value' },
            { value: '148', label: 'Iconic Commissions' },
            { value: '24', label: 'Global Architecture Awards' },
            { value: '4 Cities', label: 'LA • London • Zurich • Dubai' },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 + idx * 0.08 }}
              className="flex flex-col"
            >
              <span className="font-serif-editorial text-2xl sm:text-3xl text-[#E2C792] font-semibold">
                {stat.value}
              </span>
              <span className="text-[11px] tracking-[0.18em] uppercase text-white/55 mt-0.5">
                {stat.label}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
