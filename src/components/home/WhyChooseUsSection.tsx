import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Gem,
  Cpu,
  Lock,
  Clock,
  Sparkles,
  LineChart,
  ArrowUpRight,
} from 'lucide-react';
import { TiltCard } from '../ui/TiltCard';
import { MagneticButton } from '../ui/MagneticButton';
import { useSound } from '../../context/SoundContext';

const REASONS = [
  {
    metric: '99.2%',
    title: 'On-Schedule Turnkey Precision',
    description:
      'Integrated architectural, procurement, and site engineering teams eliminate fragmented handoffs and cost overruns.',
    icon: Clock,
  },
  {
    metric: '360°',
    title: 'Real-Time Aurelia OS Visibility',
    description:
      'Every estate owner and partner gains access to live property analytics, offers, agreements, and curated documents.',
    icon: Cpu,
  },
  {
    metric: '42%',
    title: 'Off-Market Private Inventory',
    description:
      'Discreet pocket listings and architecturally significant estates shared exclusively within our vetted client network.',
    icon: Lock,
  },
  {
    metric: '18.4%',
    title: 'Average Post-Atelier Appreciation',
    description:
      'Residences curated by Aurelia Atelier consistently outperform regional luxury price-per-square-foot benchmarks.',
    icon: LineChart,
  },
  {
    metric: '100%',
    title: 'Direct Quarry & Artisanal Sourcing',
    description:
      'We hand-select Roman travertine blocks in Tivoli, smoked oak in France, and cast bronze in Milanese foundries.',
    icon: Gem,
  },
  {
    metric: '24/7',
    title: 'White-Glove Estate Concierge',
    description:
      'Dedicated estate directors safeguard your architectural lighting, smart home telemetry, and seasonal hospitality.',
    icon: Sparkles,
  },
];

export const WhyChooseUsSection: React.FC = () => {
  const { playNavigate } = useSound();

  return (
    <section
      id="why-us"
      className="relative py-24 sm:py-32 bg-[#0B0810] text-[#FAF6F0] overflow-hidden"
    >
      <div
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-0 w-[44rem] h-[22rem] rounded-full blur-[160px] opacity-20"
        style={{ background: 'radial-gradient(circle, #A855F7, #C9A96E, transparent 70%)' }}
      />

      <div className="relative max-w-[1400px] mx-auto px-5 sm:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-[11px] tracking-[0.34em] uppercase text-[#E2C792]">
            The Aurelia Distinction
          </span>
          <h2 className="font-serif-editorial text-4xl sm:text-5xl lg:text-6xl font-medium mt-3 leading-[1.06]">
            Why Discerning Collectors &amp;{' '}
            <span className="italic text-amethyst-gold">Family Offices</span> Choose Us
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {REASONS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: idx * 0.06 }}
              >
                <TiltCard
                  maxTilt={6}
                  glareColor="rgba(168, 85, 247, 0.22)"
                  className="h-full rounded-3xl p-7 dashboard-card transition-all"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#C9A96E]/25 to-[#A855F7]/20 border border-[#C9A96E]/35 flex items-center justify-center text-[#E2C792]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-serif-editorial text-3xl sm:text-4xl text-gold-gradient font-semibold">
                      {item.metric}
                    </span>
                  </div>
                  <h3 className="font-serif-editorial text-2xl font-medium text-[#FAF6F0]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#E8DFD1]/68 mt-2.5 leading-relaxed">
                    {item.description}
                  </p>
                </TiltCard>
              </motion.div>
            );
          })}
        </div>

        {/* Executive Property Management Platform Bridge Banner */}
        <div className="rounded-[2rem] p-8 sm:p-12 relative overflow-hidden border border-purple-500/25 bg-gradient-to-r from-[#170F22] via-[#120C1B] to-[#1A1320] shadow-2xl">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-3">
              <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.26em] text-purple-300">
                <Sparkles className="w-3.5 h-3.5" /> Integrated Platform Suite
              </span>
              <h3 className="font-serif-editorial text-3xl sm:text-4xl font-medium text-[#FAF6F0]">
                Experience the Aurelia Property Management Command Center
              </h3>
              <p className="text-sm sm:text-base text-white/65 max-w-2xl leading-relaxed">
                Manage multi-million-dollar estates, track architectural projects, negotiate offers,
                upload high-resolution listings, and inspect live sales analytics in our dedicated dark
                executive interface.
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <Link to="/dashboard" onClick={() => playNavigate()}>
                <MagneticButton className="btn-amethyst rounded-full px-7 py-4 text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2.5">
                  <span>Launch Property Suite</span>
                  <ArrowUpRight className="w-4 h-4" />
                </MagneticButton>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
