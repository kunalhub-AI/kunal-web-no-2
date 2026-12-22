import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Bookmark,
  ChevronDown,
  LayoutGrid,
  List,
  SlidersHorizontal,
  ArrowUpDown,
  Download,
  Plus,
  MoreVertical,
  Copy,
  Check,
  BedDouble,
  Bath,
  Maximize,
  Mail,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Pencil,
  Eye,
  X,
  CheckSquare,
  Square,
  ShieldCheck,
  Star,
  ExternalLink,
  Images,
} from 'lucide-react';
import type { Property, SavedSearch } from '../../types';
import { apiRequest, formatCurrency } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';

interface PropertiesManagerViewProps {
  properties: Property[];
  loading: boolean;
  savedSearches: SavedSearch[];
  filters: {
    search: string;
    category: string;
    status: string;
    approval_status: string;
    minPrice: string;
    maxPrice: string;
    minBeds: string;
    sort: string;
  };
  onFiltersChange: (next: PropertiesManagerViewProps['filters']) => void;
  onRefresh: () => void;
  onAddProperty: () => void;
  onEditProperty: (p: Property) => void;
  onManageGallery: (p: Property) => void;
  onViewProperty: (p: Property) => void;
  onSendMail: (p: Property) => void;
  onRefreshSavedSearches: () => void;
}

const STATUS_STYLES: Record<string, string> = {
  Available: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  'Under Offer': 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  Reserved: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
  Sold: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
  Rented: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
};

/**
 * Upgraded Admin Properties Manager (Reference Image 1 Aesthetic — ZERO MAPS!)
 * Supports Grid & List Views, Approval Workflow (Draft/Pending Review/Approved/Published),
 * Verified & Featured Toggles, Bulk Actions, Save Search Presets, CSV Export, Send Mail.
 */
export const PropertiesManagerView: React.FC<PropertiesManagerViewProps> = ({
  properties,
  loading,
  savedSearches,
  filters,
  onFiltersChange,
  onRefresh,
  onAddProperty,
  onEditProperty,
  onManageGallery,
  onViewProperty,
  onSendMail,
  onRefreshSavedSearches,
}) => {
  const { notify } = useToast();
  const { playClick, playInteraction } = useSound();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [cardSlides, setCardSlides] = useState<Record<number, number>>({});
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [presetName, setPresetName] = useState('');

  const toggleSelect = (id: number) => {
    playClick();
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleCopyCode = (prop: Property) => {
    navigator.clipboard?.writeText(prop.code).catch(() => {});
    setCopiedId(prop.id);
    playClick();
    notify('Property ID Copied', `${prop.code} copied to clipboard.`, 'info');
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDeleteOne = async (prop: Property) => {
    setOpenMenuId(null);
    if (!window.confirm(`Remove ${prop.title} (${prop.code}) from inventory?`)) return;
    try {
      await apiRequest(`/api/properties/${prop.id}`, { method: 'DELETE' });
      notify('Property Removed', `${prop.title} deleted from portfolio.`, 'success');
      setSelectedIds((prev) => prev.filter((id) => id !== prop.id));
      onRefresh();
    } catch (err) {
      notify('Delete Failed', (err as Error).message, 'error');
    }
  };

  const handleAdminFlags = async (
    prop: Property,
    patch: { approval_status?: string; verified?: boolean; featured?: boolean; status?: Property['status'] },
    msg: string
  ) => {
    setOpenMenuId(null);
    try {
      await apiRequest(`/api/properties/${prop.id}/admin-flags`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      playInteraction();
      notify('Listing Updated', msg, 'success');
      onRefresh();
    } catch (err) {
      notify('Update Failed', (err as Error).message, 'error');
    }
  };

  const handleBulkAction = async (action: 'delete' | 'status' | 'publish' | 'approve' | 'bulk_edit', status?: string, priceAdjustmentPct?: number) => {
    setBulkOpen(false);
    if (selectedIds.length === 0) {
      notify('No Properties Selected', 'Tick the checkbox on one or more property cards first.', 'info');
      return;
    }
    if (action === 'delete' && !window.confirm(`Delete ${selectedIds.length} selected properties?`)) return;
    try {
      const res = await apiRequest<{ published?: number; blocked?: { id: number; reason: string }[]; affected?: number }>('/api/properties/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, action, status, priceAdjustmentPct }),
      });
      playInteraction();
      if (action === 'publish') {
        notify(
          'Bulk Publish Summary',
          `Published: ${res.published ?? 0}. Blocked (< 10 unique photos): ${res.blocked?.length ?? 0}.`,
          (res.blocked?.length ?? 0) > 0 ? 'info' : 'success'
        );
      } else {
        notify('Bulk Action Applied', `Updated ${selectedIds.length} properties.`, 'success');
      }
      setSelectedIds([]);
      onRefresh();
    } catch (err) {
      notify('Bulk Action Failed', (err as Error).message, 'error');
    }
  };

  const handleExportCsv = () => {
    playClick();
    const header = ['ID', 'Title', 'Category', 'Price', 'Location', 'Bedrooms', 'Bathrooms', 'Sqft', 'Status', 'Approval', 'Verified'];
    const rows = properties.map((p) => [
      p.code,
      `"${p.title.replace(/"/g, '""')}"`,
      p.category,
      p.price,
      `"${p.location.replace(/"/g, '""')}"`,
      p.bedrooms,
      p.bathrooms,
      p.sqft,
      p.status,
      p.approval_status || 'Published',
      p.verified ? 'Yes' : 'No',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aurelia-properties-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Portfolio Exported', `Exported ${properties.length} properties to CSV.`, 'success');
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    try {
      await apiRequest('/api/saved-searches', {
        method: 'POST',
        body: JSON.stringify({ name: presetName.trim(), query: filters }),
      });
      notify('Search Saved', `Preset "${presetName}" stored in your workspace.`, 'success');
      setPresetName('');
      setSaveModalOpen(false);
      onRefreshSavedSearches();
    } catch (err) {
      notify('Save Failed', (err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Row 1: Title + Export + Add Property */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold text-white tracking-tight">Properties</h1>
          <p className="text-xs text-white/45 mt-0.5">
            {properties.length} properties across Residential, Commercial, Rental &amp; New Projects
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium bg-[#16101F] hover:bg-[#1E152A] border border-white/10 text-white/85"
          >
            <Download className="w-3.5 h-3.5 text-white/65" />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              onAddProperty();
            }}
            className="btn-amethyst inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Add Property</span>
          </button>
        </div>
      </div>

      {/* Row 2: Search, Save Search, Bulk Action, Grid/List Toggle (No Map!), Filter, Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-xs min-w-[190px]">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
              placeholder="Search name, #ID, locality..."
              className="w-full rounded-xl bg-[#130D1B] border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-purple-500/60"
            />
          </div>

          {/* Save Search Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setSavedOpen((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs bg-[#130D1B] border border-white/10 text-white/75 hover:text-white"
            >
              <span>Save Search</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </button>
            {savedOpen && (
              <div className="absolute left-0 top-11 z-40 w-64 rounded-2xl bg-[#171022] border border-purple-500/25 shadow-2xl p-2 space-y-1">
                {savedSearches.length === 0 ? (
                  <p className="px-2.5 py-2 text-xs text-white/40">No saved searches.</p>
                ) : (
                  savedSearches.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => {
                          onFiltersChange({
                            search: String(s.query.search || ''),
                            category: String(s.query.category || 'All'),
                            status: String(s.query.status || 'All'),
                            approval_status: String(s.query.approval_status || 'All'),
                            minPrice: String(s.query.minPrice || ''),
                            maxPrice: String(s.query.maxPrice || ''),
                            minBeds: String(s.query.minBeds || ''),
                            sort: String(s.query.sort || 'newest'),
                          });
                          setSavedOpen(false);
                        }}
                        className="text-xs text-left text-white/85 truncate flex-1"
                      >
                        {s.name}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/api/saved-searches/${s.id}`, { method: 'DELETE' });
                          onRefreshSavedSearches();
                        }}
                        className="text-white/35 hover:text-rose-400 p-1"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSaveModalOpen(true)}
            title="Bookmark current filters"
            className="w-9 h-9 rounded-xl bg-[#130D1B] border border-white/10 hover:border-purple-400/50 flex items-center justify-center text-white/70 hover:text-purple-300"
          >
            <Bookmark className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Bulk Actions */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setBulkOpen((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs border ${
                selectedIds.length > 0
                  ? 'bg-purple-600/20 border-purple-400/50 text-purple-200'
                  : 'bg-[#130D1B] border-white/10 text-white/75'
              }`}
            >
              <span>Bulk Action {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </button>
            {bulkOpen && (
              <div className="absolute right-0 top-11 z-40 w-52 rounded-2xl bg-[#171022] border border-purple-500/25 shadow-2xl p-1.5 text-xs">
                <button type="button" onClick={() => handleBulkAction('approve')} className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-purple-200">
                  Bulk Approve Selected
                </button>
                <button type="button" onClick={() => handleBulkAction('publish')} className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-[#E2C792]">
                  Bulk Publish (10+ Photos)
                </button>
                <button type="button" onClick={() => handleBulkAction('bulk_edit', undefined, 5)} className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-white/80">
                  Bulk Edit: Price +5%
                </button>
                <button type="button" onClick={() => handleBulkAction('status', 'Available')} className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-emerald-300">
                  Mark Available
                </button>
                <button type="button" onClick={() => handleBulkAction('status', 'Sold')} className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-purple-300">
                  Mark Sold
                </button>
                <button type="button" onClick={() => handleBulkAction('status', 'Rented')} className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-sky-300">
                  Mark Rented
                </button>
                <div className="my-1 border-t border-white/10" />
                <button type="button" onClick={() => handleBulkAction('delete')} className="w-full text-left px-3 py-2 rounded-lg hover:bg-rose-500/15 text-rose-300">
                  Delete Selected
                </button>
              </div>
            )}
          </div>

          {/* Grid / List View Switcher (Map Removed Completely) */}
          <div className="inline-flex items-center rounded-xl bg-[#130D1B] border border-white/10 p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === 'grid' ? 'bg-gradient-to-br from-[#A855F7] to-[#7E22CE] text-white shadow' : 'text-white/50 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === 'list' ? 'bg-gradient-to-br from-[#A855F7] to-[#7E22CE] text-white shadow' : 'text-white/50 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowFilterBar((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs border ${
              showFilterBar ? 'bg-purple-600/20 border-purple-400/50 text-purple-200' : 'bg-[#130D1B] border-white/10 text-white/75'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter</span>
          </button>

          <div className="relative inline-flex items-center">
            <ArrowUpDown className="w-3.5 h-3.5 text-white/45 absolute left-3 pointer-events-none" />
            <select
              value={filters.sort}
              onChange={(e) => onFiltersChange({ ...filters, sort: e.target.value })}
              className="rounded-xl bg-[#130D1B] border border-white/10 pl-8 pr-7 py-2 text-xs text-white/85 appearance-none cursor-pointer"
            >
              <option value="newest">Newest to Oldest</option>
              <option value="oldest">Oldest to Newest</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="popular">Most Viewed</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-white/45 absolute right-2.5 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Expandable Filter Panel */}
      {showFilterBar && (
        <div className="rounded-2xl p-4 bg-[#140D1E] border border-purple-500/25 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-[10px] uppercase text-white/50 mb-1">Approval Stage</label>
            <select
              value={filters.approval_status}
              onChange={(e) => onFiltersChange({ ...filters, approval_status: e.target.value })}
              className="w-full rounded-lg bg-black/45 border border-white/10 px-2.5 py-2 text-xs text-white"
            >
              {['All', 'Published', 'Pending Images', 'Pending Review', 'Approved', 'Draft'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase text-white/50 mb-1">Availability</label>
            <select
              value={filters.status}
              onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
              className="w-full rounded-lg bg-black/45 border border-white/10 px-2.5 py-2 text-xs text-white"
            >
              {['All', 'Available', 'Under Offer', 'Reserved', 'Sold', 'Rented'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase text-white/50 mb-1">Min Price ($)</label>
            <input type="number" value={filters.minPrice} onChange={(e) => onFiltersChange({ ...filters, minPrice: e.target.value })} className="w-full rounded-lg bg-black/45 border border-white/10 px-2.5 py-2 text-xs text-white" />
          </div>
          <div>
            <label className="block text-[10px] uppercase text-white/50 mb-1">Max Price ($)</label>
            <input type="number" value={filters.maxPrice} onChange={(e) => onFiltersChange({ ...filters, maxPrice: e.target.value })} className="w-full rounded-lg bg-black/45 border border-white/10 px-2.5 py-2 text-xs text-white" />
          </div>
          <div>
            <label className="block text-[10px] uppercase text-white/50 mb-1">Min Beds</label>
            <select value={filters.minBeds} onChange={(e) => onFiltersChange({ ...filters, minBeds: e.target.value })} className="w-full rounded-lg bg-black/45 border border-white/10 px-2.5 py-2 text-xs text-white">
              <option value="">Any</option>
              <option value="2">2+</option>
              <option value="4">4+</option>
              <option value="5">5+</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => onFiltersChange({ search: '', category: 'All', status: 'All', approval_status: 'All', minPrice: '', maxPrice: '', minBeds: '', sort: 'newest' })}
            className="rounded-lg py-2 px-3 text-xs border border-white/15 text-white/75 hover:text-white"
          >
            Reset Filters
          </button>
        </div>
      )}

      {saveModalOpen && (
        <div onClick={() => setSaveModalOpen(false)} className="fixed inset-0 z-[95] bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleSavePreset} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl bg-[#160F22] border border-purple-500/30 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white">Save Filter Preset</h3>
            <input required autoFocus value={presetName} onChange={(e) => setPresetName(e.target.value)} placeholder="e.g. Pending Review Listings" className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSaveModalOpen(false)} className="px-3.5 py-2 rounded-lg text-xs text-white/65 border border-white/10">Cancel</button>
              <button type="submit" className="btn-amethyst px-4 py-2 rounded-lg text-xs font-semibold">Save Preset</button>
            </div>
          </form>
        </div>
      )}

      {/* GRID & LIST VIEWS */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-80 rounded-2xl bg-white/[0.04] animate-pulse" />)}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {properties.map((prop) => {
            const imgs = prop.thumbnails?.length ? prop.thumbnails : prop.images;
            const currentIdx = cardSlides[prop.id] || 0;
            const isSelected = selectedIds.includes(prop.id);
            const photoCount = prop.gallery_stats?.approvedCount ?? prop.images.length;

            return (
              <div key={prop.id} className={`group dashboard-card rounded-2xl overflow-hidden flex flex-col ${isSelected ? 'ring-2 ring-purple-500' : ''}`}>
                <div className="relative aspect-[16/10] bg-[#0D0A14] overflow-hidden">
                  {imgs.length > 0 ? (
                    <img
                      src={imgs[currentIdx % imgs.length]}
                      alt={prop.title}
                      onClick={() => onViewProperty(prop)}
                      className="w-full h-full object-cover cursor-pointer transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => onManageGallery(prop)}
                      className="w-full h-full flex flex-col items-center justify-center gap-2 text-xs text-amber-200/80 hover:text-[#E2C792]"
                    >
                      <Images className="w-7 h-7" />
                      <span>0/10 Photos — Click to Upload Unique Gallery</span>
                    </button>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#140D1D]/75 via-transparent to-black/35" />

                  <button
                    type="button"
                    onClick={() => toggleSelect(prop.id)}
                    className="absolute top-3 left-3 w-7 h-7 rounded-lg bg-black/55 backdrop-blur-md border border-white/20 flex items-center justify-center text-white/90"
                  >
                    {isSelected ? <CheckSquare className="w-4 h-4 text-purple-400" /> : <Square className="w-4 h-4 opacity-75" />}
                  </button>

                  <div className="absolute top-3 left-12 flex items-center gap-1">
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border backdrop-blur-md ${STATUS_STYLES[prop.status] || STATUS_STYLES.Available}`}>
                      {prop.status}
                    </span>
                    {prop.approval_status && prop.approval_status !== 'Published' && (
                      <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/25 text-amber-200 border border-amber-400/40 backdrop-blur-md">
                        {prop.approval_status}
                      </span>
                    )}
                  </div>

                  {/* 3-Dot Admin Control Menu */}
                  <div className="absolute top-3 right-3">
                    <button
                      type="button"
                      onClick={() => setOpenMenuId((cur) => (cur === prop.id ? null : prop.id))}
                      className="w-7 h-7 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center text-white/85 hover:bg-purple-600"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>

                    {openMenuId === prop.id && (
                      <div className="absolute right-0 top-9 z-30 w-48 rounded-xl bg-[#1A1127] border border-purple-500/30 shadow-2xl p-1 text-xs">
                        <button type="button" onClick={() => { setOpenMenuId(null); onManageGallery(prop); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-purple-500/20 flex items-center gap-2 text-[#E2C792]">
                          <Images className="w-3.5 h-3.5" /> 10-Photo Gallery ({photoCount}/10)
                        </button>
                        <button type="button" onClick={() => { setOpenMenuId(null); onViewProperty(prop); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/[0.07] flex items-center gap-2 text-white/85">
                          <Eye className="w-3.5 h-3.5 text-purple-300" /> Quick Inspect
                        </button>
                        <Link to={`/property/${prop.slug || prop.id}`} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-white/[0.07] flex items-center gap-2 text-[#E2C792]">
                          <ExternalLink className="w-3.5 h-3.5" /> Open Explore Page
                        </Link>
                        <button type="button" onClick={() => { setOpenMenuId(null); onEditProperty(prop); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/[0.07] flex items-center gap-2 text-white/85">
                          <Pencil className="w-3.5 h-3.5 text-[#C9A96E]" /> Edit Property
                        </button>
                        {prop.approval_status !== 'Published' && (
                          <button type="button" onClick={() => handleAdminFlags(prop, { approval_status: 'Published', verified: true }, `${prop.code} approved & published.`)} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-emerald-500/15 flex items-center gap-2 text-emerald-300">
                            <Check className="w-3.5 h-3.5" /> Approve &amp; Publish
                          </button>
                        )}
                        <button type="button" onClick={() => handleAdminFlags(prop, { verified: !prop.verified }, `${prop.code} verification toggled.`)} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/[0.07] flex items-center gap-2 text-emerald-300">
                          <ShieldCheck className="w-3.5 h-3.5" /> {prop.verified ? 'Remove Verified' : 'Mark Verified'}
                        </button>
                        <button type="button" onClick={() => handleAdminFlags(prop, { featured: !prop.featured }, `${prop.code} featured flag toggled.`)} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/[0.07] flex items-center gap-2 text-amber-300">
                          <Star className="w-3.5 h-3.5" /> {prop.featured ? 'Unfeature' : 'Feature Property'}
                        </button>
                        <button type="button" onClick={() => handleDeleteOne(prop)} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-rose-500/15 flex items-center gap-2 text-rose-300">
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    )}
                  </div>

                  {imgs.length > 1 && (
                    <>
                      <button type="button" onClick={() => setCardSlides((s) => ({ ...s, [prop.id]: (currentIdx - 1 + imgs.length) % imgs.length }))} className="opacity-0 group-hover:opacity-100 absolute left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center">
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => setCardSlides((s) => ({ ...s, [prop.id]: (currentIdx + 1) % imgs.length }))} className="opacity-0 group-hover:opacity-100 absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center">
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                        {imgs.map((_, i) => (
                          <button key={i} type="button" onClick={() => setCardSlides((s) => ({ ...s, [prop.id]: i }))} className={`h-1.5 rounded-full transition-all ${i === currentIdx % imgs.length ? 'w-3.5 bg-white' : 'w-1.5 bg-white/45'}`} />
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-lg font-display font-bold text-white">{formatCurrency(prop.price)}</span>
                      <button type="button" onClick={() => handleCopyCode(prop)} className="inline-flex items-center gap-1 text-[11px] font-mono-tech text-white/55 hover:text-[#E2C792]">
                        <span>{prop.code}</span>
                        {copiedId === prop.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                    <p className="text-xs font-medium text-white/90 truncate mt-1 flex items-center gap-1.5">
                      <span className="truncate">{prop.title}</span>
                      {prop.verified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      {prop.featured && <Star className="w-3 h-3 fill-[#C9A96E] text-[#C9A96E] shrink-0" />}
                    </p>
                    <p className="text-[11px] text-white/50 truncate mt-0.5">{prop.category} • {prop.locality}, {prop.city}</p>
                  </div>

                  <div className="flex items-center gap-3.5 text-[11px] text-white/70 pt-1">
                    {prop.bedrooms > 0 && <span className="inline-flex items-center gap-1"><BedDouble className="w-3.5 h-3.5 text-white/45" />{prop.bedrooms}</span>}
                    {prop.bathrooms > 0 && <span className="inline-flex items-center gap-1"><Bath className="w-3.5 h-3.5 text-white/45" />{prop.bathrooms}</span>}
                    <span className="inline-flex items-center gap-1"><Maximize className="w-3.5 h-3.5 text-white/45" />{prop.sqft > 0 ? `${prop.sqft.toLocaleString()} sqft` : prop.lot_area}</span>
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onManageGallery(prop)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition-colors ${
                        photoCount >= 10
                          ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                          : 'bg-amber-500/15 border-amber-400/35 text-amber-200 hover:bg-amber-500/25'
                      }`}
                    >
                      <Images className="w-3 h-3" /> {photoCount}/10 Photos
                    </button>
                    <button type="button" onClick={() => onSendMail(prop)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium bg-[#271838] hover:bg-purple-600/45 border border-purple-400/20 text-white/90">
                      <Mail className="w-3 h-3 text-purple-300" /> Mail
                    </button>
                    <Link to={`/property/${prop.slug || prop.id}`} className="text-[11px] text-[#E2C792] hover:underline">
                      Explore ↗
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="dashboard-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase text-white/45 bg-white/[0.02]">
                <th className="py-3.5 px-4">Property</th>
                <th className="py-3.5 px-3">ID</th>
                <th className="py-3.5 px-3">Category</th>
                <th className="py-3.5 px-3">Price</th>
                <th className="py-3.5 px-3">Approval</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {properties.map((prop) => (
                <tr key={prop.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img src={prop.images[0]} alt="" className="w-12 h-9 rounded-lg object-cover shrink-0" />
                      <div>
                        <p className="font-semibold text-white">{prop.title}</p>
                        <p className="text-[11px] text-white/45">{prop.locality}, {prop.city}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono-tech text-[#E2C792]">{prop.code}</td>
                  <td className="py-3 px-3 text-white/75">{prop.category}</td>
                  <td className="py-3 px-3 font-semibold text-white">{formatCurrency(prop.price)}</td>
                  <td className="py-3 px-3 text-amber-200">{prop.approval_status || 'Published'}</td>
                  <td className="py-3 px-3">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] border ${STATUS_STYLES[prop.status] || STATUS_STYLES.Available}`}>
                      {prop.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link to={`/property/${prop.id}`} className="p-1.5 rounded-lg bg-white/[0.05] text-[#E2C792]" title="Explore"><ExternalLink className="w-3.5 h-3.5" /></Link>
                      <button type="button" onClick={() => onEditProperty(prop)} className="p-1.5 rounded-lg bg-white/[0.05] text-white" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => handleDeleteOne(prop)} className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
