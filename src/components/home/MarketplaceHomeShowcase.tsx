import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Calculator,
  TrendingUp,
  Scale,
  PlusCircle,
  HelpCircle,
  ChevronDown,
  Building2,
  Award,
} from 'lucide-react';
import {
  AdvancedPropertySearch,
  INITIAL_MARKETPLACE_FILTERS,
  type MarketplaceFilterState,
} from '../marketplace/AdvancedPropertySearch';
import { PropertyCard3D } from '../marketplace/PropertyCard3D';
import { CATEGORY_GROUPS, ALL_CATEGORIES, BUILDERS, AGENTS, FAQS } from '../../data/marketplaceCatalog';
import { apiRequest, assetUrl } from '../../lib/api';
import { useMarketplace } from '../../context/MarketplaceContext';
import type { Property } from '../../types';

export const MarketplaceHomeShowcase: React.FC = () => {
  const { recentViewedIds } = useMarketplace();
  const [filters, setFilters] = useState<MarketplaceFilterState>(INITIAL_MARKETPLACE_FILTERS);
  const [activeGroup, setActiveGroup] = useState<'Residential' | 'Commercial' | 'Rental' | 'New Projects'>('Residential');
  const [properties, setProperties] = useState<Property[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    apiRequest<{ properties: Property[] }>('/api/properties?sort=popular')
      .then((res) => setProperties(res.properties))
      .catch(() => {});
  }, []);

  const featuredListings = properties.filter((p) => p.featured).slice(0, 6);
  const newLaunchListings = properties
    .filter((p) => p.super_category === 'New Projects' || p.construction_status === 'Newly Launched' || p.construction_status === 'Under Construction')
    .slice(0, 3);
  const recentlyViewed = recentViewedIds
    .map((id) => properties.find((p) => p.id === id))
    .filter((p): p is Property => Boolean(p))
    .slice(0, 3);

  const selectedGroup = CATEGORY_GROUPS.find((g) => g.superCategory === activeGroup) || CATEGORY_GROUPS[0];

  return (
    <section className="relative py-20 sm:py-28 bg-[#070914] text-[#FAF6F0] overflow-hidden">
      <div
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[48rem] h-[24rem] rounded-full blur-[160px] opacity-20"
        style={{ background: 'radial-gradient(circle, #A855F7, #C9A96E, transparent 70%)' }}
      />

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 space-y-20">
        {/* 1. Smart AI & Advanced Marketplace Search Bar */}
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.32em] text-[#E2C792]">
                <Sparkles className="w-3.5 h-3.5" /> Complete Global Property Marketplace
              </span>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl font-medium mt-2">
                Buy, Rent, Sell &amp; Reserve <span className="italic text-gold-gradient">Verified</span> Estates
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/sell"
                className="btn-amethyst rounded-full px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <PlusCircle className="w-3.5 h-3.5" /> Sell / Add Property
              </Link>
              <Link
                to="/marketplace"
                className="rounded-full px-5 py-2.5 text-xs font-medium border border-[#C9A96E]/40 text-[#E2C792] hover:bg-[#C9A96E]/10 inline-flex items-center gap-1.5"
              >
                Explore All Listings <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <AdvancedPropertySearch filters={filters} onChange={setFilters} compactHomeMode />
        </div>

        {/* 2. All 38 Property Categories Interactive Browser */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-[#E2C792]">
                38 Specialized Category Destinations
              </p>
              <h3 className="font-serif-editorial text-3xl sm:text-4xl text-white mt-1">
                Explore by Property Classification
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_GROUPS.map((g) => (
                <button
                  key={g.superCategory}
                  type="button"
                  onClick={() => setActiveGroup(g.superCategory)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                    activeGroup === g.superCategory
                      ? 'bg-[#C9A96E] text-black'
                      : 'bg-white/[0.05] border border-white/10 text-white/75 hover:text-white'
                  }`}
                >
                  {g.superCategory} ({g.items.length})
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {selectedGroup.items.map((item) => {
              const def = ALL_CATEGORIES.find(
                (c) => c.superCategory === selectedGroup.superCategory && c.name === item.name
              );
              return (
                <Link
                  key={`${selectedGroup.superCategory}-${item.name}`}
                  to={`/category/${def?.slug || ''}`}
                  className="group relative rounded-2xl overflow-hidden h-36 border border-white/10 hover:border-[#C9A96E]/60 transition-all flex items-end p-4"
                >
                  <img
                    src={assetUrl(item.image)}
                    alt={item.name}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070914] via-[#070914]/55 to-transparent" />
                  <div className="relative z-10 w-full">
                    <p className="text-sm font-semibold text-white group-hover:text-[#E2C792] transition-colors">
                      {item.name}
                    </p>
                    <p className="text-[10px] text-white/55 line-clamp-1 mt-0.5">{item.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* 3. Featured & Verified 3D Property Cards */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-purple-300">
                Interactive 3D Cards • Verified Inventory
              </p>
              <h3 className="font-serif-editorial text-3xl sm:text-5xl text-white mt-1">
                Featured &amp; Premium <span className="italic text-gold-gradient">Listings</span>
              </h3>
            </div>
            <Link to="/buy" className="text-xs uppercase tracking-[0.2em] text-[#E2C792] hover:underline">
              View All {properties.length} Estates →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredListings.map((prop) => (
              <PropertyCard3D key={prop.id} property={prop} />
            ))}
          </div>
        </div>

        {/* 4. New Launch Developments + Recently Viewed */}
        {(newLaunchListings.length > 0 || recentlyViewed.length > 0) && (
          <div className="space-y-10">
            {newLaunchListings.length > 0 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-editorial text-3xl text-white">
                    New Launch &amp; Upcoming Developments
                  </h3>
                  <Link to="/new-projects" className="text-xs text-[#E2C792] hover:underline">
                    All New Projects →
                  </Link>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {newLaunchListings.map((p) => (
                    <PropertyCard3D key={`nl-${p.id}`} property={p} />
                  ))}
                </div>
              </div>
            )}

            {recentlyViewed.length > 0 && (
              <div className="space-y-5">
                <h3 className="font-serif-editorial text-3xl text-white">Recently Viewed Properties</h3>
                <div className="grid md:grid-cols-3 gap-6">
                  {recentlyViewed.map((p) => (
                    <PropertyCard3D key={`hrv-${p.id}`} property={p} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. Financial Suite & Property Intelligence Launchpad */}
        <div className="grid md:grid-cols-3 gap-5">
          <Link
            to="/calculators"
            className="dashboard-card rounded-3xl p-6 hover:-translate-y-1 transition-all flex flex-col justify-between gap-4"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#C9A96E]/20 border border-[#C9A96E]/35 text-[#E2C792] flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-serif-editorial text-2xl text-white">Home Loan &amp; EMI Calculator</h4>
              <p className="text-xs text-white/60 mt-1 leading-relaxed">
                Reducing-balance EMI, LTV ratio, 3-lender comparison, full amortization schedule, and downloadable report.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#E2C792]">Launch Calculator →</span>
          </Link>

          <Link
            to="/calculators?tab=valuation"
            className="dashboard-card rounded-3xl p-6 hover:-translate-y-1 transition-all flex flex-col justify-between gap-4"
          >
            <div className="w-11 h-11 rounded-2xl bg-purple-600/20 border border-purple-400/35 text-purple-200 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-serif-editorial text-2xl text-white">Valuation, Yield &amp; Price Trends</h4>
              <p className="text-xs text-white/60 mt-1 leading-relaxed">
                Estimate fair market valuation, net rental yield, 10-year ROI, stamp duty, and registration fees.
              </p>
            </div>
            <span className="text-xs font-semibold text-purple-300">Open Investment Suite →</span>
          </Link>

          <Link
            to="/compare"
            className="dashboard-card rounded-3xl p-6 hover:-translate-y-1 transition-all flex flex-col justify-between gap-4"
          >
            <div className="w-11 h-11 rounded-2xl bg-sky-500/20 border border-sky-400/35 text-sky-200 flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-serif-editorial text-2xl text-white">Side-by-Side Comparison</h4>
              <p className="text-xs text-white/60 mt-1 leading-relaxed">
                Compare up to 4 estates across price per sq.ft., RERA compliance, amenities, and 10% booking deposit.
              </p>
            </div>
            <span className="text-xs font-semibold text-sky-300">Compare Properties →</span>
          </Link>
        </div>

        {/* 6. Featured Builders & Verified Agents */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 dashboard-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-editorial text-2xl text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#C9A96E]" /> Premier Builder Profiles
              </h3>
              <Link to="/insights" className="text-xs text-[#E2C792] hover:underline">
                Insights &amp; Guides →
              </Link>
            </div>
            <div className="grid sm:grid-cols-3 gap-3.5">
              {BUILDERS.map((b) => (
                <div key={b.name} className="rounded-2xl overflow-hidden bg-black/35 border border-white/[0.07]">
                  <img src={assetUrl(b.image)} alt={b.name} className="h-24 w-full object-cover" />
                  <div className="p-3.5 space-y-1">
                    <p className="text-xs font-semibold text-white">{b.name}</p>
                    <p className="text-[10px] text-[#E2C792]">{b.delivered} • {b.experience}</p>
                    <p className="text-[10px] text-white/55 line-clamp-2">{b.specialty}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 dashboard-card rounded-3xl p-6 space-y-4">
            <h3 className="font-serif-editorial text-2xl text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-purple-300" /> Verified Advisory Partners
            </h3>
            <div className="space-y-3">
              {AGENTS.map((ag) => (
                <div key={ag.email} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-black/30 border border-white/[0.06]">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600/40 to-[#C9A96E]/35 border border-[#C9A96E]/40 text-white font-serif-editorial font-semibold flex items-center justify-center shrink-0">
                      {ag.avatar}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{ag.name}</p>
                      <p className="text-[10px] text-white/55 truncate">{ag.city}</p>
                    </div>
                  </div>
                  <span className="font-mono-tech text-[11px] text-[#E2C792] shrink-0">{ag.dealsClosed}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 7. Interactive FAQ Accordion */}
        <div className="dashboard-card rounded-3xl p-7 sm:p-9 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <HelpCircle className="w-5 h-5 text-[#C9A96E]" />
              <h3 className="font-serif-editorial text-3xl text-white">Frequently Asked Questions</h3>
            </div>
            <Link to="/insights" className="text-xs text-[#E2C792] hover:underline">
              Read Real Estate Insights →
            </Link>
          </div>
          <div className="divide-y divide-white/[0.08]">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenFaq((cur) => (cur === idx ? null : idx))}
                  className="w-full flex items-center justify-between gap-4 text-left text-sm font-medium text-white hover:text-[#E2C792]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180 text-[#C9A96E]' : 'text-white/45'}`}
                  />
                </button>
                {openFaq === idx && (
                  <p className="text-xs sm:text-sm text-white/65 mt-2.5 leading-relaxed max-w-4xl">
                    {item.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
