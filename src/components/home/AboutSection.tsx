import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Award, Globe2, ShieldCheck, Layers } from 'lucide-react';
import { assetUrl } from '../../lib/api';

gsap.registerPlugin(ScrollTrigger);

const STATS = [
  { target: 2.4, prefix: '$', suffix: 'B+', decimals: 1, label: 'Private Estates Advised & Designed' },
  { target: 148, prefix: '', suffix: '+', decimals: 0, label: 'Bespoke Residences & Flagships' },
  { target: 14, prefix: '', suffix: ' Yrs', decimals: 0, label: 'Architectural & Interior Mastery' },
  { target: 24, prefix: '', suffix: '', decimals: 0, label: 'International Design Honors' },
];

const TEAM = [
  {
    name: 'Elena Vance, AIA',
    role: 'Managing Partner & Principal Architect',
    location: 'Beverly Hills • Zurich',
    bio: 'Former Venice Biennale architectural fellow specializing in cantilevered stone structures and coastal sanctuary engineering.',
    initials: 'EV',
  },
  {
    name: 'Soraia Al-Mansoor',
    role: 'Head of Bespoke Interior Atelier',
    location: 'London • Dubai',
    bio: 'Master of tactile warm minimalism, pairing rare Italian travertine, smoked oak, and sculptural gallery illumination.',
    initials: 'SA',
  },
  {
    name: 'Marcus Sterling',
    role: 'Director of Private Estates & Advisory',
    location: 'Beverly Hills • New York',
    bio: 'Over $1.6B in discreet off-market estate acquisitions and institutional asset stewardship for international family offices.',
    initials: 'MS',
  },
];

const ACHIEVEMENTS = [
  { title: 'AD100 Honoree', year: '2024 – 2026', detail: 'Architectural Digest Global List' },
  { title: 'RIBA Excellence', year: '2025', detail: 'International Residential Craft' },
  { title: 'Dezeen Awards', year: '2025', detail: 'Luxury Interior of the Year' },
  { title: 'Forbes Global Partner', year: '2026', detail: 'Top Private Real Estate Advisory' },
];

export const AboutSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const counterRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      STATS.forEach((stat, idx) => {
        const el = counterRefs.current[idx];
        if (!el) return;
        const obj = { val: 0 };
        gsap.to(obj, {
          val: stat.target,
          duration: 2.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = `${stat.prefix}${obj.val.toFixed(stat.decimals)}${stat.suffix}`;
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative py-24 sm:py-32 bg-[#ECE4D8] text-[#141118] overflow-hidden"
    >
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8">
        {/* Top Story Split */}
        <div className="grid lg:grid-cols-12 gap-12 items-center mb-20">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.75 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-3">
              <span className="h-[1px] w-10 bg-[#8A6932]" />
              <span className="text-[11px] tracking-[0.3em] uppercase font-semibold text-[#8A6932]">
                The Aurelia Maison
              </span>
            </div>

            <h2 className="font-serif-editorial text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.06] font-medium">
              Where Quiet Architectural Power Meets{' '}
              <span className="italic text-[#8A6932]">Sovereign</span> Stewardship
            </h2>

            <p className="text-base text-[#463F37] leading-relaxed">
              Founded in 2012 across Beverly Hills and Zurich, AURELIA was conceived to dissolve
              the friction between visionary architecture, museum-grade interior design, and
              institutional real estate asset management.
            </p>

            <p className="text-sm sm:text-base text-[#5C5349] leading-relaxed">
              Our multidisciplinary studios unite licensed architects, artisanal stone specialists,
              lighting choreographers, and private estate directors under one roof — ensuring every
              residence we envision or manage endures as both living sculpture and appreciating capital.
            </p>

            {/* Awards Strip */}
            <div className="grid grid-cols-2 gap-3.5 pt-3">
              {ACHIEVEMENTS.map((a) => (
                <div
                  key={a.title}
                  className="rounded-2xl bg-[#FAF6F0]/85 border border-[#141118]/10 p-4 flex items-start gap-3"
                >
                  <Award className="w-5 h-5 text-[#9B783B] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#141118]">{a.title}</p>
                    <p className="text-[11px] text-[#6B6156] mt-0.5">
                      {a.detail} • {a.year}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Editorial Atelier Visual Stack */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.75 }}
            className="lg:col-span-6 relative"
          >
            <div className="relative rounded-[2rem] overflow-hidden shadow-[0_32px_70px_-24px_rgba(20,17,24,0.4)] border border-[#141118]/10">
              <img
                src={assetUrl('/images/studio-atelier.jpg')}
                alt="Aurelia architectural material atelier with travertine, brass, and models"
                loading="lazy"
                className="w-full h-[460px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141118]/80 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 text-[#FAF6F0]">
                <p className="text-[10px] uppercase tracking-[0.26em] text-[#E2C792]">
                  Tactile Material Library • Beverly Hills Studio
                </p>
                <p className="font-serif-editorial text-2xl mt-1">
                  Honed Roman Travertine, Smoked Oak &amp; Brushed Champagne Brass
                </p>
              </div>
            </div>

            {/* Floating Heritage Plaque */}
            <div className="hidden sm:flex items-center gap-3 absolute -bottom-6 -left-6 bg-[#141118] text-[#FAF6F0] rounded-2xl px-5 py-4 shadow-2xl border border-[#C9A96E]/35">
              <Globe2 className="w-8 h-8 text-[#C9A96E]" />
              <div>
                <p className="font-serif-editorial text-xl text-[#E2C792]">4 Global Studios</p>
                <p className="text-[11px] text-white/65">Los Angeles • London • Zurich • Dubai</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Animated GSAP Statistics Bar */}
        <div className="rounded-3xl bg-[#130F18] text-[#FAF6F0] p-8 sm:p-10 mb-20 border border-[#C9A96E]/25 shadow-2xl">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {STATS.map((stat, idx) => (
              <div key={stat.label} className="text-center lg:text-left">
                <span
                  ref={(el) => {
                    counterRefs.current[idx] = el;
                  }}
                  className="font-serif-editorial text-4xl sm:text-5xl font-semibold text-gold-gradient block"
                >
                  {stat.prefix}0{stat.suffix}
                </span>
                <p className="text-xs uppercase tracking-[0.18em] text-[#E8DFD1]/65 mt-2">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Principal Leadership Team */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] tracking-[0.28em] uppercase font-semibold text-[#8A6932]">
                Principal Partners
              </p>
              <h3 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
                Meet the Minds Behind Every Landmark
              </h3>
            </div>
            <div className="inline-flex items-center gap-4 text-xs text-[#5E544A]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#8A6932]" /> AIA &amp; RIBA Certified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#8A6932]" /> 62 Studio Specialists
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TEAM.map((member, idx) => (
              <motion.div
                key={member.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.08 }}
                className="rounded-3xl bg-[#FAF6F0] p-7 border border-[#141118]/10 shadow-[0_16px_40px_-24px_rgba(20,17,24,0.2)] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-4 mb-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1C1426] to-[#3B2652] text-[#E2C792] font-serif-editorial text-xl font-semibold flex items-center justify-center border border-[#C9A96E]/40">
                      {member.initials}
                    </div>
                    <div>
                      <h4 className="font-serif-editorial text-2xl font-semibold text-[#141118]">
                        {member.name}
                      </h4>
                      <p className="text-xs font-medium text-[#8A6932]">{member.role}</p>
                    </div>
                  </div>
                  <p className="text-sm text-[#564D44] leading-relaxed">{member.bio}</p>
                </div>
                <p className="mt-5 pt-4 border-t border-[#141118]/8 text-[11px] font-mono-tech uppercase tracking-wider text-[#7A6F64]">
                  {member.location}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
