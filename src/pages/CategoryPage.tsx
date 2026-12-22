import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Sparkles, Building2, PlusCircle } from 'lucide-react';
import { Navbar } from '../components/home/Navbar';
import { PropertyCard3D } from '../components/marketplace/PropertyCard3D';
import { FloatingCompareDock } from '../components/marketplace/FloatingCompareDock';
import { ALL_CATEGORIES, CATEGORY_GROUPS } from '../data/marketplaceCatalog';
import { apiRequest, assetUrl } from '../lib/api';
import type { Property } from '../types';

export const CategoryPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const category = ALL_CATEGORIES.find((c) => c.slug === slug) || ALL_CATEGORIES[0];

  const [exactProps, setExactProps] = useState<Property[]>([]);
  const [relatedProps, setRelatedProps] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = `${category.name} (${category.superCategory}) | AURELIA Real Estate`;
    setLoading(true);

    Promise.all([
      apiRequest<{ properties: Property[] }>(`/api/properties?category=${encodeURIComponent(category.name)}`),
      apiRequest<{ properties: Property[] }>(`/api/properties?super_category=${encodeURIComponent(category.superCategory)}`),
    ])
      .then(([exactRes, superRes]) => {
        setExactProps(exactRes.properties);
        const exactIds = new Set(exactRes.properties.map((p) => p.id));
        setRelatedProps(superRes.properties.filter((p) => !exactIds.has(p.id)).slice(0, 6));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category]);

  const siblingGroup = CATEGORY_GROUPS.find((g) => g.superCategory === category.superCategory);

  return (
    <div className="min-h-screen bg-[#070914] text-[#FAF6F0] pb-24">
      <Navbar />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-28 sm:pt-32 space-y-10">
        {/* Category Editorial Hero Banner */}
        <div className="relative rounded-[2rem] overflow-hidden border border-[#C9A96E]/30 min-h-[280px] flex items-end p-7 sm:p-10">
          <img
            src={assetUrl(category.heroImage)}
            alt={category.name}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070914] via-[#070914]/70 to-black/35" />

          <div className="relative z-10 w-full flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#E2C792] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Marketplace • {category.superCategory}
              </Link>
              <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-6xl font-medium">
                {category.name}
              </h1>
              <p className="text-sm sm:text-base text-[#E8DFD1]/80 leading-relaxed">
                {category.description}
              </p>
            </div>

            <Link
              to={`/sell?category=${encodeURIComponent(category.name)}&super=${encodeURIComponent(category.superCategory)}`}
              className="btn-gold rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 self-start lg:self-end"
            >
              <PlusCircle className="w-4 h-4" /> List a {category.name.replace(/s$/, '')}
            </Link>
          </div>
        </div>

        {/* Exact Category Listings */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-editorial text-3xl text-white">
              Verified {category.name} ({exactProps.length})
            </h2>
            <span className="text-xs font-mono-tech text-[#E2C792] uppercase">
              {category.superCategory} Portfolio
            </span>
          </div>

          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-[440px] rounded-3xl bg-white/[0.04] animate-pulse" />
              ))}
            </div>
          ) : exactProps.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {exactProps.map((p) => (
                <PropertyCard3D key={p.id} property={p} />
              ))}
            </div>
          ) : (
            <div className="dashboard-card rounded-3xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[#E2C792]">
                  <Sparkles className="w-3.5 h-3.5" /> Off-Market Private Sourcing Active
                </p>
                <h3 className="font-serif-editorial text-2xl text-white">
                  Request Private Pocket Listings for {category.name}
                </h3>
                <p className="text-xs text-white/60 max-w-xl">
                  Our private advisory desk holds discreet off-market {category.name.toLowerCase()} inventory. Submit your listing directly or explore similar {category.superCategory} estates below.
                </p>
              </div>
              <Link
                to={`/sell?category=${encodeURIComponent(category.name)}`}
                className="btn-amethyst rounded-full px-5 py-2.5 text-xs font-semibold shrink-0"
              >
                Submit Listing
              </Link>
            </div>
          )}
        </section>

        {/* Related Properties in the Same Super-Category */}
        {relatedProps.length > 0 && (
          <section className="space-y-5 pt-6 border-t border-white/10">
            <h2 className="font-serif-editorial text-3xl text-white flex items-center gap-2.5">
              <Building2 className="w-5 h-5 text-[#C9A96E]" />
              More Curated {category.superCategory} Estates
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProps.map((p) => (
                <PropertyCard3D key={p.id} property={p} />
              ))}
            </div>
          </section>
        )}

        {/* Sibling Categories */}
        {siblingGroup && (
          <section className="pt-8 border-t border-white/10 space-y-4">
            <h3 className="text-xs uppercase tracking-[0.26em] text-[#E2C792]">
              Explore All {siblingGroup.superCategory} Categories
            </h3>
            <div className="flex flex-wrap gap-2">
              {siblingGroup.items.map((it) => {
                const def = ALL_CATEGORIES.find(
                  (c) => c.superCategory === siblingGroup.superCategory && c.name === it.name
                );
                const isCurrent = def?.slug === category.slug;
                return (
                  <Link
                    key={it.name}
                    to={`/category/${def?.slug || ''}`}
                    className={`rounded-xl px-3.5 py-2 text-xs border transition-all ${
                      isCurrent
                        ? 'bg-[#C9A96E] text-black border-[#E2C792] font-semibold'
                        : 'bg-white/[0.04] border-white/10 text-white/75 hover:border-[#C9A96E]/50 hover:text-white'
                    }`}
                  >
                    {it.name}
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <FloatingCompareDock />
    </div>
  );
};
