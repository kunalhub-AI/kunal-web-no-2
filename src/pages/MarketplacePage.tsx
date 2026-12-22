import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Sparkles, Building2, PlusCircle, Clock, Layers, ChevronLeft, ChevronRight, Database } from 'lucide-react';
import { Navbar } from '../components/home/Navbar';
import {
  AdvancedPropertySearch,
  INITIAL_MARKETPLACE_FILTERS,
  type MarketplaceFilterState,
} from '../components/marketplace/AdvancedPropertySearch';
import { PropertyCard3D } from '../components/marketplace/PropertyCard3D';
import { FloatingCompareDock } from '../components/marketplace/FloatingCompareDock';
import { CATEGORY_GROUPS, ALL_CATEGORIES } from '../data/marketplaceCatalog';
import { apiRequest } from '../lib/api';
import { useMarketplace } from '../context/MarketplaceContext';
import type { Property } from '../types';

interface MarketplacePageProps {
  presetIntent?: MarketplaceFilterState['intent'];
  pageTitle?: string;
  pageSubtitle?: string;
}

export const MarketplacePage: React.FC<MarketplacePageProps> = ({
  presetIntent = 'all',
  pageTitle = 'AURELIA Luxury Property Marketplace',
  pageSubtitle = 'Explore verified villas, mansions, bungalows, penthouses, Grade-A commercial spaces, rentals, and new launch developments.',
}) => {
  const [searchParams] = useSearchParams();
  const { recentViewedIds } = useMarketplace();

  const [filters, setFilters] = useState<MarketplaceFilterState>(() => ({
    ...INITIAL_MARKETPLACE_FILTERS,
    intent: (searchParams.get('intent') as MarketplaceFilterState['intent']) || presetIntent,
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || 'All',
    city: searchParams.get('city') || '',
    minBeds: searchParams.get('minBeds') || '',
  }));

  const [properties, setProperties] = useState<Property[]>([]);
  const [allCatalog, setAllCatalog] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false, cached: false });
  const [aiSummary, setAiSummary] = useState<{ query: string; extracted: Record<string, unknown> } | null>(null);

  useEffect(() => {
    document.title = `${pageTitle} | AURELIA Real Estate OS`;
    setFilters((prev) => ({ ...prev, intent: presetIntent }));
    setPage(1);
    setAiSummary(null);
  }, [presetIntent, pageTitle]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '12');
    if (filters.intent !== 'all') params.set('intent', filters.intent);
    if (filters.search) params.set('search', filters.search);
    if (filters.category !== 'All') params.set('category', filters.category);
    if (filters.city) params.set('city', filters.city);
    if (filters.locality) params.set('locality', filters.locality);
    if (filters.project_name) params.set('project_name', filters.project_name);
    if (filters.minPrice) params.set('minPrice', filters.minPrice);
    if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
    if (filters.minBeds) params.set('minBeds', filters.minBeds);
    if (filters.minBaths) params.set('minBaths', filters.minBaths);
    if (filters.minArea) params.set('minArea', filters.minArea);
    if (filters.furnishing !== 'All') params.set('furnishing', filters.furnishing);
    if (filters.construction_status !== 'All') params.set('construction_status', filters.construction_status);
    if (filters.property_age !== 'All') params.set('property_age', filters.property_age);
    if (filters.parking) params.set('parking', filters.parking);
    if (filters.amenity) params.set('amenity', filters.amenity);
    if (filters.ready_to_move) params.set('ready_to_move', 'true');
    if (filters.rera_registered) params.set('rera_registered', 'true');
    if (filters.owner_listed) params.set('owner_listed', 'true');
    if (filters.verified) params.set('verified', 'true');
    if (filters.premium) params.set('premium', 'true');
    if (filters.sort) params.set('sort', filters.sort);

    try {
      const res = await apiRequest<{
        properties: Property[];
        total?: number;
        totalPages?: number;
        hasNextPage?: boolean;
        hasPrevPage?: boolean;
        cached?: boolean;
      }>(`/api/properties?${params.toString()}`);
      const dedup = Array.from(new Map(res.properties.map((p) => [p.id, p])).values());
      setProperties(dedup);
      setPagination({
        total: res.total ?? dedup.length,
        totalPages: res.totalPages ?? 1,
        hasNextPage: Boolean(res.hasNextPage),
        hasPrevPage: Boolean(res.hasPrevPage),
        cached: Boolean(res.cached),
      });
    } catch {
      setProperties([]);
      setPagination({ total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false, cached: false });
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    const aiQuery = searchParams.get('ai');
    if (aiQuery) {
      apiRequest<{ properties: Property[]; extractedFilters: Record<string, unknown>; query: string }>(
        '/api/properties/ai-search',
        { method: 'POST', body: JSON.stringify({ query: aiQuery }) }
      )
        .then((res) => {
          setProperties(res.properties);
          setAiSummary({ query: res.query, extracted: res.extractedFilters });
          setLoading(false);
        })
        .catch(() => fetchList());
    } else {
      fetchList();
    }
  }, [fetchList, searchParams]);

  useEffect(() => {
    apiRequest<{ properties: Property[] }>('/api/properties')
      .then((res) => setAllCatalog(res.properties))
      .catch(() => {});
  }, []);

  const recentlyViewed = recentViewedIds
    .map((id) => allCatalog.find((p) => p.id === id))
    .filter((p): p is Property => Boolean(p))
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-[#070914] text-[#FAF6F0] pb-24">
      <Navbar />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-28 sm:pt-32 space-y-10">
        {/* Marketplace Hero Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-[#E2C792]">
              <Building2 className="w-3.5 h-3.5" /> AURELIA Global Property Exchange
            </span>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.05]">
              {pageTitle}
            </h1>
            <p className="text-sm sm:text-base text-[#E8DFD1]/70 leading-relaxed">{pageSubtitle}</p>
          </div>
          <Link
            to="/sell"
            className="btn-amethyst rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 self-start lg:self-end"
          >
            <PlusCircle className="w-4 h-4" /> Sell / List Property
          </Link>
        </div>

        {/* Advanced + AI Search Module */}
        <AdvancedPropertySearch
          filters={filters}
          onChange={(next) => {
            setAiSummary(null);
            setPage(1);
            setFilters(next);
          }}
          onAiResults={(props, extracted, query) => {
            setProperties(props);
            setPagination({ total: props.length, totalPages: 1, hasNextPage: false, hasPrevPage: false, cached: false });
            setAiSummary({ query, extracted });
          }}
        />

        {/* AI Result Explanation Banner */}
        {aiSummary && (
          <div className="rounded-2xl p-4 bg-purple-600/15 border border-purple-400/35 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E2C792]" />
              <span>
                AI Search for <strong className="text-white">“{aiSummary.query}”</strong>:
              </span>
              {Object.entries(aiSummary.extracted).map(([k, v]) => (
                <span key={k} className="px-2 py-0.5 rounded-full bg-black/40 text-[#E2C792] font-mono-tech text-[10px]">
                  {k}: {String(v)}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setAiSummary(null);
                setFilters(INITIAL_MARKETPLACE_FILTERS);
              }}
              className="text-purple-200 hover:underline"
            >
              Clear AI Search
            </button>
          </div>
        )}

        {/* Active Results Grid */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-sm text-white/75">
              <span>
                Showing <strong className="text-[#E2C792] font-mono-tech">{properties.length}</strong> of{' '}
                <strong className="text-white font-mono-tech">{pagination.total.toLocaleString()}</strong>{' '}
                published listings (10+ Unique Photos Verified)
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-tech px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-white/60">
                <Database className="w-3 h-3 text-[#C9A96E]" />
                Page {page}/{pagination.totalPages} {pagination.cached ? '• Cached' : '• Indexed'}
              </span>
            </div>
            <Link to="/calculators" className="text-xs text-purple-300 hover:text-purple-200">
              Estimate Home Loan EMI &amp; Stamp Duty →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-[460px] rounded-3xl bg-white/[0.04] animate-pulse" />
              ))}
            </div>
          ) : properties.length === 0 ? (
            <div className="dashboard-card rounded-3xl p-12 text-center space-y-4">
              <h3 className="font-serif-editorial text-3xl text-[#E2C792]">
                No Exact Listings Match Your Current Filter
              </h3>
              <p className="text-sm text-white/60 max-w-md mx-auto">
                Only listings with at least 10 verified unique photographs are published publicly. Reset filters or submit a listing with its independent gallery.
              </p>
              <button
                type="button"
                onClick={() => {
                  setAiSummary(null);
                  setPage(1);
                  setFilters(INITIAL_MARKETPLACE_FILTERS);
                }}
                className="btn-gold rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-wider"
              >
                Show All Published Properties
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {properties.map((prop) => (
                  <PropertyCard3D key={prop.id} property={prop} />
                ))}
              </div>

              {/* 200K+ Scalable Server-Side Pagination Controls */}
              {pagination.totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
                  <p className="text-xs text-white/55 font-mono-tech">
                    Page {page} of {pagination.totalPages.toLocaleString()} ({pagination.total.toLocaleString()} indexed records)
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!pagination.hasPrevPage}
                      onClick={() => {
                        setPage((p) => Math.max(1, p - 1));
                        window.scrollTo({ top: 180, behavior: 'smooth' });
                      }}
                      className="rounded-xl px-3.5 py-2 text-xs font-semibold bg-white/[0.05] hover:bg-white/10 border border-white/10 disabled:opacity-35 inline-flex items-center gap-1"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Previous
                    </button>
                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, idx) => {
                      const start = Math.max(1, Math.min(page - 2, pagination.totalPages - 4));
                      const pNum = start + idx;
                      return (
                        <button
                          key={pNum}
                          type="button"
                          onClick={() => {
                            setPage(pNum);
                            window.scrollTo({ top: 180, behavior: 'smooth' });
                          }}
                          className={`w-9 h-9 rounded-xl text-xs font-mono-tech border transition-all ${
                            pNum === page
                              ? 'bg-[#C9A96E] text-black border-[#E2C792] font-bold'
                              : 'bg-white/[0.04] border-white/10 text-white/75 hover:border-[#C9A96E]/50'
                          }`}
                        >
                          {pNum}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={!pagination.hasNextPage}
                      onClick={() => {
                        setPage((p) => Math.min(pagination.totalPages, p + 1));
                        window.scrollTo({ top: 180, behavior: 'smooth' });
                      }}
                      className="rounded-xl px-3.5 py-2 text-xs font-semibold bg-white/[0.05] hover:bg-white/10 border border-white/10 disabled:opacity-35 inline-flex items-center gap-1"
                    >
                      Next <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* All Dedicated Property Category Pages Directory */}
        <section className="pt-8 border-t border-white/10 space-y-6">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-[#C9A96E]" />
            <div>
              <h2 className="font-serif-editorial text-3xl text-white">
                Browse All {ALL_CATEGORIES.length} Dedicated Property Categories
              </h2>
              <p className="text-xs text-white/55">
                Every Residential, Commercial, Rental, and New Project type has its own dedicated discovery page
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {CATEGORY_GROUPS.map((group) => (
              <div key={group.superCategory} className="dashboard-card rounded-3xl p-6 space-y-3.5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h3 className="font-serif-editorial text-2xl" style={{ color: group.accent }}>
                      {group.superCategory}
                    </h3>
                    <p className="text-[11px] text-white/55">{group.tagline}</p>
                  </div>
                  <span className="font-mono-tech text-xs px-2.5 py-1 rounded-full bg-white/[0.06] text-white/75">
                    {group.items.length} Types
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {group.items.map((item) => {
                    const def = ALL_CATEGORIES.find(
                      (c) => c.superCategory === group.superCategory && c.name === item.name
                    );
                    return (
                      <Link
                        key={`${group.superCategory}-${item.name}`}
                        to={`/category/${def?.slug || ''}`}
                        className="rounded-xl px-3 py-1.5 text-xs bg-white/[0.04] hover:bg-[#C9A96E] hover:text-black border border-white/10 text-white/80 transition-all"
                      >
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recently Viewed Properties */}
        {recentlyViewed.length > 0 && (
          <section className="pt-8 border-t border-white/10 space-y-5">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#C9A96E]" />
              <h2 className="font-serif-editorial text-3xl text-white">Recently Viewed Properties</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {recentlyViewed.map((prop) => (
                <PropertyCard3D key={`rv-${prop.id}`} property={prop} />
              ))}
            </div>
          </section>
        )}
      </main>

      <FloatingCompareDock />
    </div>
  );
};
