import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  SlidersHorizontal,
  RotateCcw,
  Bookmark,
  Clock,
  ChevronDown,
  ArrowUpDown,
  Loader2,
} from 'lucide-react';
import { CATEGORY_GROUPS } from '../../data/marketplaceCatalog';
import { apiRequest } from '../../lib/api';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';
import type { Property } from '../../types';

export interface MarketplaceFilterState {
  intent: 'all' | 'buy' | 'rent' | 'commercial' | 'residential' | 'new_projects';
  search: string;
  category: string;
  city: string;
  locality: string;
  project_name: string;
  minPrice: string;
  maxPrice: string;
  minBeds: string;
  minBaths: string;
  minArea: string;
  maxArea: string;
  furnishing: string;
  construction_status: string;
  property_age: string;
  parking: string;
  amenity: string;
  ready_to_move: boolean;
  rera_registered: boolean;
  owner_listed: boolean;
  verified: boolean;
  premium: boolean;
  sort: string;
}

export const INITIAL_MARKETPLACE_FILTERS: MarketplaceFilterState = {
  intent: 'all',
  search: '',
  category: 'All',
  city: '',
  locality: '',
  project_name: '',
  minPrice: '',
  maxPrice: '',
  minBeds: '',
  minBaths: '',
  minArea: '',
  maxArea: '',
  furnishing: 'All',
  construction_status: 'All',
  property_age: 'All',
  parking: '',
  amenity: '',
  ready_to_move: false,
  rera_registered: false,
  owner_listed: false,
  verified: false,
  premium: false,
  sort: 'newest',
};

interface AdvancedPropertySearchProps {
  filters: MarketplaceFilterState;
  onChange: (next: MarketplaceFilterState) => void;
  onAiResults?: (properties: Property[], extracted: Record<string, unknown>, query: string) => void;
  compactHomeMode?: boolean;
}

const AMENITY_CHIPS = ['Pool', 'Smart', 'Elevator', 'Garden', 'Cinema', 'Concierge', 'Gym', 'Beach'];

export const AdvancedPropertySearch: React.FC<AdvancedPropertySearchProps> = ({
  filters,
  onChange,
  onAiResults,
  compactHomeMode = false,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notify } = useToast();
  const { playClick, playInteraction } = useSound();
  const { recentSearches, addRecentSearch } = useMarketplace();

  const [showAdvanced, setShowAdvanced] = useState(!compactHomeMode);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<{
    cities: string[];
    localities: string[];
    properties: { id: number; title: string; city: string; locality: string; category: string }[];
  } | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (!filters.search.trim()) {
      setSuggestions(null);
      return;
    }
    const timer = setTimeout(() => {
      apiRequest<typeof suggestions>(`/api/properties/suggestions?q=${encodeURIComponent(filters.search.trim())}`)
        .then((res) => setSuggestions(res))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const handleAiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    addRecentSearch(aiPrompt.trim());
    try {
      const res = await apiRequest<{
        properties: Property[];
        extractedFilters: Record<string, unknown>;
        query: string;
      }>('/api/properties/ai-search', {
        method: 'POST',
        body: JSON.stringify({ query: aiPrompt.trim() }),
      });
      playInteraction();
      if (onAiResults) {
        onAiResults(res.properties, res.extractedFilters, res.query);
      } else {
        navigate(`/marketplace?ai=${encodeURIComponent(aiPrompt.trim())}`);
      }
      notify('Smart AI Search Complete', `Matched ${res.properties.length} curated properties.`, 'success');
    } catch (err) {
      notify('AI Search Failed', (err as Error).message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveSearch = async () => {
    if (!user) {
      notify('Sign In Required', 'Please log into your Customer Account to save search alerts.', 'info');
      navigate('/account');
      return;
    }
    const label =
      filters.search ||
      `${filters.category !== 'All' ? filters.category : 'All Estates'}${filters.city ? ` in ${filters.city}` : ''}`;
    try {
      await apiRequest('/api/saved-searches', {
        method: 'POST',
        body: JSON.stringify({ name: label, query: filters, alert_enabled: true }),
      });
      playInteraction();
      notify('Search Alert Saved', `"${label}" saved with instant listing alerts.`, 'success');
    } catch (err) {
      notify('Could Not Save Search', (err as Error).message, 'error');
    }
  };

  const intentTabs: { id: MarketplaceFilterState['intent'] | 'sell'; label: string }[] = [
    { id: 'buy', label: 'Buy' },
    { id: 'rent', label: 'Rent' },
    { id: 'sell', label: 'Sell' },
    { id: 'commercial', label: 'Commercial' },
    { id: 'residential', label: 'Residential' },
    { id: 'new_projects', label: 'New Projects' },
  ];

  return (
    <div className="rounded-3xl bg-[#0E1022]/92 backdrop-blur-xl border border-[#C9A96E]/25 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85)] p-5 sm:p-6 space-y-5">
      {/* Row 1: Intent Tabs + Smart AI Natural Language Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {intentTabs.map((tab) => {
            const active = filters.intent === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playClick();
                  if (tab.id === 'sell') {
                    navigate('/sell');
                    return;
                  }
                  onChange({ ...filters, intent: active ? 'all' : tab.id });
                }}
                className={`rounded-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#C9A96E] to-[#E2C792] text-[#09070B] shadow-md'
                    : tab.id === 'sell'
                    ? 'bg-purple-600/25 border border-purple-400/35 text-purple-200 hover:bg-purple-600/40'
                    : 'bg-white/[0.04] border border-white/10 text-white/75 hover:text-white hover:border-[#C9A96E]/45'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Smart AI Property Search */}
        <form onSubmit={handleAiSearch} className="flex items-center gap-2 flex-1 max-w-xl">
          <div className="relative flex-1">
            <Sparkles className="w-4 h-4 text-[#E2C792] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='Smart AI Search: e.g. "4 BHK verified villa in Beverly Hills under $10M with pool"'
              className="w-full rounded-xl bg-black/45 border border-purple-400/35 pl-10 pr-3 py-2 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#C9A96E]"
            />
          </div>
          <button
            type="submit"
            disabled={aiLoading}
            className="btn-amethyst rounded-xl px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>AI Find</span>
          </button>
        </form>
      </div>

      {/* Row 2: Core Marketplace Search Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        {/* Main Keyword + Autocomplete Suggestions */}
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="City, Locality, Project Name, or #ID..."
            className="w-full rounded-xl bg-black/40 border border-white/12 pl-10 pr-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#C9A96E]"
          />
          {showSuggestions && suggestions && (suggestions.cities.length > 0 || suggestions.properties.length > 0) && (
            <div className="absolute left-0 right-0 top-11 z-40 rounded-2xl bg-[#141529] border border-[#C9A96E]/35 shadow-2xl p-3 space-y-2.5 text-xs">
              {suggestions.cities.length > 0 && (
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#E2C792] mb-1">Cities</p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.cities.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onMouseDown={() => {
                          addRecentSearch(c);
                          onChange({ ...filters, city: c, search: '' });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-[#C9A96E] hover:text-black text-white/85"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {suggestions.properties.length > 0 && (
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-purple-300 mb-1">Matching Properties</p>
                  {suggestions.properties.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={() => navigate(`/property/${p.id}`)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/[0.07] flex items-center justify-between text-white/85"
                    >
                      <span className="truncate">{p.title}</span>
                      <span className="text-[10px] text-white/45 shrink-0 ml-2">{p.city}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* All 38 Grouped Property Types */}
        <select
          value={filters.category}
          onChange={(e) => onChange({ ...filters, category: e.target.value })}
          aria-label="Property Type"
          className="rounded-xl bg-[#131426] border border-white/12 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#C9A96E]"
        >
          <option value="All">All Property Types (38)</option>
          {CATEGORY_GROUPS.map((grp) => (
            <optgroup key={grp.superCategory} label={`── ${grp.superCategory} ──`}>
              {grp.items.map((it) => (
                <option key={`${grp.superCategory}-${it.name}`} value={it.name}>
                  {it.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        {/* City */}
        <select
          value={filters.city}
          onChange={(e) => onChange({ ...filters, city: e.target.value })}
          aria-label="City"
          className="rounded-xl bg-[#131426] border border-white/12 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#C9A96E]"
        >
          <option value="">All Global Cities</option>
          {['Beverly Hills', 'Los Angeles', 'Malibu', 'New York', 'London', 'Zurich', 'Dubai', 'Pacific Palisades', 'Montecito', 'West Hollywood'].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        {/* Bedrooms */}
        <select
          value={filters.minBeds}
          onChange={(e) => onChange({ ...filters, minBeds: e.target.value })}
          aria-label="Bedrooms"
          className="rounded-xl bg-[#131426] border border-white/12 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#C9A96E]"
        >
          <option value="">Bedrooms (Any)</option>
          <option value="1">1+ Bedrooms</option>
          <option value="2">2+ Bedrooms</option>
          <option value="3">3+ Bedrooms</option>
          <option value="4">4+ Bedrooms</option>
          <option value="5">5+ Bedrooms</option>
          <option value="6">6+ Bedrooms</option>
        </select>

        {/* Search / Toggle Filters */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              if (compactHomeMode) {
                const params = new URLSearchParams();
                if (filters.intent !== 'all') params.set('intent', filters.intent);
                if (filters.search) params.set('search', filters.search);
                if (filters.category !== 'All') params.set('category', filters.category);
                if (filters.city) params.set('city', filters.city);
                if (filters.minBeds) params.set('minBeds', filters.minBeds);
                navigate(`/marketplace?${params.toString()}`);
              } else {
                setShowAdvanced((v) => !v);
              }
            }}
            className="btn-gold flex-1 rounded-xl py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            {compactHomeMode ? (
              <>
                <Search className="w-3.5 h-3.5" /> Search
              </>
            ) : (
              <>
                <SlidersHorizontal className="w-3.5 h-3.5" /> {showAdvanced ? 'Less' : 'Filters'}
              </>
            )}
          </button>
          {compactHomeMode && (
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              title="Toggle Advanced Filters"
              className="p-2.5 rounded-xl bg-white/[0.06] border border-white/12 text-white/80 hover:border-[#C9A96E]"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Expandable Advanced Filters Matrix */}
      {showAdvanced && (
        <div className="pt-4 border-t border-white/10 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <input
              type="text"
              value={filters.locality}
              onChange={(e) => onChange({ ...filters, locality: e.target.value })}
              placeholder="Locality / District"
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white placeholder:text-white/35"
            />
            <input
              type="text"
              value={filters.project_name}
              onChange={(e) => onChange({ ...filters, project_name: e.target.value })}
              placeholder="Project / Builder Name"
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white placeholder:text-white/35"
            />
            <input
              type="number"
              value={filters.minPrice}
              onChange={(e) => onChange({ ...filters, minPrice: e.target.value })}
              placeholder="Min Budget ($)"
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white placeholder:text-white/35"
            />
            <input
              type="number"
              value={filters.maxPrice}
              onChange={(e) => onChange({ ...filters, maxPrice: e.target.value })}
              placeholder="Max Budget ($)"
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white placeholder:text-white/35"
            />
            <input
              type="number"
              value={filters.minArea}
              onChange={(e) => onChange({ ...filters, minArea: e.target.value })}
              placeholder="Min Area (sq.ft.)"
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white placeholder:text-white/35"
            />
            <select
              value={filters.minBaths}
              onChange={(e) => onChange({ ...filters, minBaths: e.target.value })}
              className="rounded-xl bg-[#131426] border border-white/12 px-3 py-2 text-xs text-white"
            >
              <option value="">Bathrooms (Any)</option>
              <option value="2">2+ Baths</option>
              <option value="3">3+ Baths</option>
              <option value="4">4+ Baths</option>
              <option value="5">5+ Baths</option>
            </select>

            <select
              value={filters.furnishing}
              onChange={(e) => onChange({ ...filters, furnishing: e.target.value })}
              className="rounded-xl bg-[#131426] border border-white/12 px-3 py-2 text-xs text-white"
            >
              <option value="All">Furnishing (All)</option>
              <option value="Furnished">Furnished</option>
              <option value="Semi-Furnished">Semi-Furnished</option>
              <option value="Unfurnished">Unfurnished</option>
            </select>
            <select
              value={filters.construction_status}
              onChange={(e) => onChange({ ...filters, construction_status: e.target.value })}
              className="rounded-xl bg-[#131426] border border-white/12 px-3 py-2 text-xs text-white"
            >
              <option value="All">Construction Status</option>
              <option value="Ready to Move">Ready to Move</option>
              <option value="Under Construction">Under Construction</option>
              <option value="Newly Launched">Newly Launched</option>
              <option value="Upcoming">Upcoming</option>
            </select>
            <select
              value={filters.property_age}
              onChange={(e) => onChange({ ...filters, property_age: e.target.value })}
              className="rounded-xl bg-[#131426] border border-white/12 px-3 py-2 text-xs text-white"
            >
              <option value="All">Property Age</option>
              <option value="New Construction">New Construction</option>
              <option value="1 Year">1 Year</option>
              <option value="2 Years">2 Years</option>
              <option value="3 Years">3+ Years</option>
            </select>
            <select
              value={filters.parking}
              onChange={(e) => onChange({ ...filters, parking: e.target.value })}
              className="rounded-xl bg-[#131426] border border-white/12 px-3 py-2 text-xs text-white"
            >
              <option value="">Parking Bays (Any)</option>
              <option value="1">1+ Bays</option>
              <option value="2">2+ Bays</option>
              <option value="4">4+ Bays</option>
            </select>

            {/* Sort By */}
            <div className="relative col-span-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-white/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={filters.sort}
                onChange={(e) => onChange({ ...filters, sort: e.target.value })}
                aria-label="Sort properties"
                className="w-full rounded-xl bg-[#131426] border border-white/12 pl-8 pr-7 py-2 text-xs text-white appearance-none"
              >
                <option value="newest">Sort: Newest Listings</option>
                <option value="popular">Sort: Most Popular</option>
                <option value="price_asc">Sort: Price Low to High</option>
                <option value="price_desc">Sort: Price High to Low</option>
                <option value="sqft_desc">Sort: Largest Area</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-white/45 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Toggle Pills + Amenity Chips */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['ready_to_move', 'Ready to Move'],
                  ['rera_registered', 'RERA Registered'],
                  ['owner_listed', 'Owner Listed'],
                  ['verified', 'Verified Only'],
                  ['premium', 'Premium Estates'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    playClick();
                    onChange({ ...filters, [key]: !filters[key] });
                  }}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-medium border transition-all ${
                    filters[key]
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-white/[0.03] border-white/10 text-white/65 hover:text-white'
                  }`}
                >
                  {filters[key] ? '✓ ' : '+ '}
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveSearch}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs bg-purple-600/20 border border-purple-400/35 text-purple-200 hover:bg-purple-600/35"
              >
                <Bookmark className="w-3.5 h-3.5" /> Save Search Alert
              </button>
              <button
                type="button"
                onClick={() => onChange(INITIAL_MARKETPLACE_FILTERS)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs bg-white/[0.04] border border-white/12 text-white/70 hover:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>
          </div>

          {/* Amenities Filter Strip */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-white/45 uppercase tracking-wider text-[10px] mr-1">Amenities:</span>
            {AMENITY_CHIPS.map((am) => {
              const active = filters.amenity.toLowerCase() === am.toLowerCase();
              return (
                <button
                  key={am}
                  type="button"
                  onClick={() => onChange({ ...filters, amenity: active ? '' : am })}
                  className={`px-2.5 py-1 rounded-lg border transition-all ${
                    active
                      ? 'bg-[#C9A96E] text-black border-[#E2C792] font-semibold'
                      : 'bg-black/30 border-white/10 text-white/65 hover:text-white'
                  }`}
                >
                  {am}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Searches Ribbon */}
      {recentSearches.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.07] text-[11px]">
          <span className="inline-flex items-center gap-1 text-white/45 text-[10px] uppercase tracking-wider">
            <Clock className="w-3 h-3" /> Recent Searches:
          </span>
          {recentSearches.slice(0, 5).map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => onChange({ ...filters, search: term })}
              className="px-2.5 py-0.5 rounded-full bg-white/[0.04] hover:bg-white/10 text-white/70"
            >
              {term}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
