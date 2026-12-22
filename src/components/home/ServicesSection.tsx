import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sofa,
  Building,
  Compass,
  Grid2x2,
  KeyRound,
  BriefcaseBusiness,
  ArrowUpRight,
  X,
  CheckCircle2,
} from 'lucide-react';
import { TiltCard } from '../ui/TiltCard';
import { useSound } from '../../context/SoundContext';
import { assetUrl } from '../../lib/api';

interface ServiceItem {
  id: string;
  number: string;
  title: string;
  tagline: string;
  description: string;
  image: string;
  icon: React.ComponentType<{ className?: string }>;
  deliverables: string[];
  timeline: string;
}

const SERVICES: ServiceItem[] = [
  {
    id: 'residential-interior',
    number: '01',
    title: 'Residential Interior Design',
    tagline: 'Tactile Sanctuaries & Bespoke Materiality',
    description:
      'Museum-grade interior architecture featuring honed Roman travertine, bespoke millwork, sculptural lighting, and curated European furniture collections.',
    image: '/images/interior-living.jpg',
    icon: Sofa,
    deliverables: [
      'Full Spatial Architecture & 3D Photorealistic Visualizations',
      'Custom Stone, Smoked-Oak & Champagne-Brass Millwork Schedules',
      'Bespoke Furniture, Art Curation & Turnkey White-Glove Styling',
    ],
    timeline: '4 – 9 Months Turnkey',
  },
  {
    id: 'commercial-interior',
    number: '02',
    title: 'Commercial Interior Design',
    tagline: 'Flagship Atriums, Galleries & Private Clubs',
    description:
      'Atmospheric commercial environments engineered to elevate luxury hospitality, private family offices, retail flagships, and architectural art galleries.',
    image: '/images/property-atrium-6.jpg',
    icon: Building,
    deliverables: [
      'Brand-Aligned Spatial Choreography & Wayfinding Architecture',
      'Acoustic Engineering, Biophilic Atriums & Gallery Lighting',
      'End-to-End Contractor Coordination & Regulatory Execution',
    ],
    timeline: '6 – 14 Months',
  },
  {
    id: 'luxury-architecture',
    number: '03',
    title: 'Luxury Architecture',
    tagline: 'Ground-Up Cantilevered Estates & Pavilions',
    description:
      'Signature ground-up residences and sculptural villas defined by structural elegance, dramatic light choreography, and passive climate performance.',
    image: '/images/hero-villa.jpg',
    icon: Compass,
    deliverables: [
      'Site Feasibility, Solar Studies & Concept Massing Models',
      'BIM Structural Coordination & Landscape Masterplanning',
      'On-Site Principal Architect Supervision Through Handover',
    ],
    timeline: '14 – 24 Months',
  },
  {
    id: 'space-planning',
    number: '04',
    title: 'Space Planning',
    tagline: 'Harmonic Proportion & Circadian Flow',
    description:
      'Intelligent spatial reconfiguration maximizing natural sightlines, acoustic privacy, gallery wall proportion, and effortless indoor-outdoor transitions.',
    image: '/images/interior-kitchen.jpg',
    icon: Grid2x2,
    deliverables: [
      'Multi-Scenario Floorplan Optimization & Circulation Audits',
      'Lighting Layer Blueprints & Smart Home Automation Zones',
      'Ergonomic Kitchen, Dressing & Private Wellness Layouts',
    ],
    timeline: '4 – 8 Weeks',
  },
  {
    id: 'property-consultation',
    number: '05',
    title: 'Property Consultation',
    tagline: 'Architectural Due Diligence & Off-Market Advisory',
    description:
      'Strategic acquisition advisory combining architectural feasibility, renovation ROI modeling, and exclusive access to off-market trophy estates.',
    image: '/images/property-villa-1.jpg',
    icon: KeyRound,
    deliverables: [
      'Pre-Acquisition Architectural Potential & Structural Audit',
      'Private Valuation Benchmarking & Appreciation Forecasting',
      'Discreet Negotiation & Off-Market Dossier Access',
    ],
    timeline: 'Bespoke Advisory Retainer',
  },
  {
    id: 'real-estate-management',
    number: '06',
    title: 'Real Estate Management',
    tagline: 'Executive Portfolio Governance via Aurelia OS',
    description:
      'Comprehensive asset stewardship powered by our real-time executive management suite — uniting tenancy, agreements, valuation telemetry, and concierge upkeep.',
    image: '/images/commercial-tower.jpg',
    icon: BriefcaseBusiness,
    deliverables: [
      'Live Portfolio Telemetry, Offers & Agreement Lifecycle Suite',
      'Preventative Architectural Maintenance & Estate Staffing',
      'Quarterly Financial Reporting & Yield Optimization Strategy',
    ],
    timeline: 'Ongoing Asset Stewardship',
  },
];

interface ServicesSectionProps {
  onSelectServiceForConsult: (serviceTitle: string) => void;
}

/**
 * Warm Travertine Beige & Charcoal Luxury Editorial Services Section
 * Creates the iconic luxury contrast inspired by high-fashion architectural studios.
 */
export const ServicesSection: React.FC<ServicesSectionProps> = ({
  onSelectServiceForConsult,
}) => {
  const [activeService, setActiveService] = useState<ServiceItem | null>(null);
  const { playClick, playInteraction } = useSound();

  return (
    <section
      id="services"
      className="relative py-24 sm:py-32 bg-[#F2ECE2] text-[#141118] overflow-hidden"
    >
      {/* Subtle architectural blueprint grid texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'linear-gradient(#141118 1px, transparent 1px), linear-gradient(90deg, #141118 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }}
      />

      <div className="relative max-w-[1400px] mx-auto px-5 sm:px-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-16">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-3 mb-4">
              <span className="h-[1px] w-10 bg-[#9C7A3C]" />
              <span className="text-[11px] tracking-[0.3em] uppercase font-semibold text-[#8A6932]">
                Atelier Disciplines
              </span>
            </div>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.06] text-[#141118]">
              Six Integrated Pillars of{' '}
              <span className="italic text-[#8A6932]">Architectural</span> Excellence
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#4A423B] max-w-md leading-relaxed">
            Every commission receives seamless continuity — from first travertine sketch and
            structural engineering to private acquisition and lifetime asset stewardship.
          </p>
        </div>

        {/* 6 Interactive 3D Service Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {SERVICES.map((service, idx) => {
            const Icon = service.icon;
            return (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, delay: idx * 0.07 }}
              >
                <TiltCard
                  maxTilt={6}
                  glareColor="rgba(201, 169, 110, 0.28)"
                  onClick={() => {
                    playClick();
                    setActiveService(service);
                  }}
                  className="group cursor-pointer h-full rounded-3xl bg-[#FAF6F0] border border-[#141118]/10 shadow-[0_20px_50px_-25px_rgba(20,17,24,0.22)] hover:shadow-[0_28px_60px_-20px_rgba(20,17,24,0.34)] transition-shadow flex flex-col"
                >
                  {/* High-res photography with smooth zoom */}
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={assetUrl(service.image)}
                      alt={service.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141118]/75 via-[#141118]/15 to-transparent" />

                    {/* Animated Floating Service Icon Badge */}
                    <div className="absolute top-4 left-4 w-11 h-11 rounded-2xl bg-[#141118]/80 backdrop-blur-md border border-[#C9A96E]/45 flex items-center justify-center text-[#E2C792] transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110">
                      <Icon className="w-5 h-5" />
                    </div>

                    <span className="absolute top-4 right-4 font-mono-tech text-xs px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-[#E2C792] border border-white/15">
                      {service.number}
                    </span>

                    <div className="absolute bottom-3.5 left-4 right-4">
                      <p className="text-[10px] tracking-[0.22em] uppercase text-[#E2C792]">
                        {service.tagline}
                      </p>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-serif-editorial text-2xl font-semibold text-[#141118] group-hover:text-[#7E5D28] transition-colors">
                        {service.title}
                      </h3>
                      <p className="text-sm text-[#544B42] mt-2.5 leading-relaxed">
                        {service.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#141118]/8 flex items-center justify-between">
                      <span className="text-[11px] font-mono-tech text-[#7A6F64]">
                        {service.timeline}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#141118] group-hover:text-[#8A6932] transition-colors">
                        <span>Explore</span>
                        <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </div>
                </TiltCard>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Service Detail Monograph Modal */}
      <AnimatePresence>
        {activeService && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveService(null)}
            className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-3xl overflow-hidden bg-[#120E17] text-[#FAF6F0] border border-[#C9A96E]/30 shadow-2xl"
            >
              <div className="relative h-56">
                <img
                  src={assetUrl(activeService.image)}
                  alt={activeService.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#120E17] via-[#120E17]/30 to-transparent" />
                <button
                  type="button"
                  onClick={() => setActiveService(null)}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black transition-colors"
                  aria-label="Close service details"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="absolute bottom-4 left-6">
                  <span className="text-[10px] tracking-[0.26em] uppercase text-[#E2C792]">
                    Discipline {activeService.number} • {activeService.timeline}
                  </span>
                  <h3 className="font-serif-editorial text-3xl font-medium mt-1">
                    {activeService.title}
                  </h3>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-5">
                <p className="text-sm text-[#E8DFD1]/80 leading-relaxed">
                  {activeService.description}
                </p>

                <div className="space-y-2.5">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#C9A96E]">
                    Core Deliverables
                  </p>
                  {activeService.deliverables.map((d) => (
                    <div key={d} className="flex items-start gap-2.5 text-sm text-[#FAF6F0]/85">
                      <CheckCircle2 className="w-4 h-4 text-[#C9A96E] shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveService(null)}
                    className="px-5 py-2.5 rounded-full text-xs uppercase tracking-wider border border-white/15 text-white/75 hover:text-white"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playInteraction();
                      const title = activeService.title;
                      setActiveService(null);
                      onSelectServiceForConsult(title);
                    }}
                    className="btn-gold px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-[0.18em]"
                  >
                    Commission This Service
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
