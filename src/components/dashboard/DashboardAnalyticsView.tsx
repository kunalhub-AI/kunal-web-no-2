import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Building2,
  CheckCircle2,
  Clock,
  BadgeCheck,
  Image as ImageIcon,
  ShieldAlert,
  FileSpreadsheet,
  Server,
  Activity as ActivityIcon,
  BookmarkCheck,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';
import type { AnalyticsData } from '../../types';
import { formatCurrency } from '../../lib/api';

interface DashboardAnalyticsViewProps {
  analytics: AnalyticsData | null;
  loading: boolean;
  onNavigateTab: (tab: string) => void;
}

const PIE_COLORS = ['#A855F7', '#C9A96E', '#38BDF8', '#EC4899', '#10B981', '#F59E0B'];

export const DashboardAnalyticsView: React.FC<DashboardAnalyticsViewProps> = ({
  analytics,
  loading,
  onNavigateTab,
}) => {
  if (loading || !analytics) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-white/[0.04] animate-pulse" />
        ))}
      </div>
    );
  }

  const { kpis, infrastructure, cacheStats, monthlyPerformance, byCategory, leadsByStage, recentActivities } = analytics;

  const kpiCards = [
    { label: 'Total Properties', value: String(kpis.totalProperties), sub: `Scale Capacity: ${kpis.targetScaleCapacity || '200,000+'}`, icon: Building2, tab: 'properties' },
    { label: 'Published Properties', value: String(kpis.publishedProperties ?? 0), sub: '10+ Unique Photos Verified', icon: CheckCircle2, tab: 'properties' },
    { label: 'Pending Properties', value: String(kpis.pendingProperties ?? 0), sub: 'Draft / Pending Images / Review', icon: Clock, tab: 'duplicates' },
    { label: 'Available / Sold / Rented', value: `${kpis.availableProperties ?? 0} / ${kpis.soldProperties} / ${kpis.rentedProperties ?? 0}`, sub: `${kpis.verifiedListings ?? 0} Verified Listings`, icon: BadgeCheck, tab: 'properties' },
    { label: 'Total Unique Images', value: String(kpis.totalImages ?? 0), sub: 'Independent SHA-256 + pHash Galleries', icon: ImageIcon, tab: 'duplicates' },
    { label: 'Missing Image Galleries', value: String(kpis.missingImageGalleries ?? 0), sub: 'Blocked (< 10 Unique Photos)', icon: Clock, tab: 'duplicates' },
    { label: 'Duplicate Image Reports', value: String(kpis.duplicateImageReports ?? 0), sub: 'Rejected Exact & Visual Matches', icon: ShieldAlert, tab: 'duplicates' },
    { label: 'Import History Jobs', value: String(kpis.importJobsCount ?? 0), sub: 'CSV • Excel • JSON • Partner API', icon: FileSpreadsheet, tab: 'imports' },
    { label: 'Total Bookings', value: String(kpis.totalBookings ?? 0), sub: `${formatCurrency(kpis.paidBookingsVolume ?? 0, true)} Escrow (${kpis.bookingPercentage ?? 10}%)`, icon: BookmarkCheck, tab: 'bookings' },
    { label: 'Portfolio Revenue', value: formatCurrency(kpis.ytdRevenue, true), sub: `${formatCurrency(kpis.portfolioValue, true)} Active Inventory`, icon: TrendingUp, tab: 'bookings' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold text-white">AURELIA 200K+ Enterprise Admin Overview</h1>
          <p className="text-xs text-white/55 mt-0.5">
            Real-time inventory governance, 10-photo uniqueness enforcement, duplicate alerts &amp; bulk import telemetry
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onNavigateTab('imports')} className="btn-gold rounded-xl px-4 py-2 text-xs font-semibold">
            Bulk Import Data
          </button>
          <button type="button" onClick={() => onNavigateTab('duplicates')} className="btn-amethyst rounded-xl px-4 py-2 text-xs font-semibold">
            Missing Galleries &amp; Duplicates
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('properties')}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium bg-white/[0.05] border border-white/10 text-white"
          >
            <span>Properties</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-purple-300" />
          </button>
        </div>
      </div>

      {/* Infrastructure Readiness Strip (PostgreSQL + Object Storage CDN + Cache) */}
      {infrastructure && (
        <div className="rounded-2xl p-4 bg-[#120D1D] border border-purple-500/25 grid sm:grid-cols-4 gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Server className="w-4 h-4 text-[#E2C792] shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase text-white/45">Database Layer</p>
              <p className="font-medium text-white truncate">{infrastructure.databaseEngine}</p>
            </div>
          </div>
          <div>
            <p className="text-[10px] uppercase text-white/45">Object Storage &amp; CDN</p>
            <p className="font-medium text-[#E2C792] truncate">{infrastructure.provider} • {infrastructure.cdnBaseUrl}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-white/45">Cache Engine</p>
            <p className="font-medium text-purple-200 truncate">
              {infrastructure.cacheEngine} ({cacheStats?.hitRatePct ?? 0}% Hit Rate)
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-white/45">Publishing Policy</p>
            <p className="font-medium text-emerald-300">Strict ≥ 10 Unique Photos Gate Active</p>
          </div>
        </div>
      )}

      {/* 10 Enterprise KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="text-left dashboard-card rounded-2xl p-4 transition-all hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] text-white/60 font-medium">{card.label}</span>
                <Icon className="w-4 h-4 text-[#E2C792]" />
              </div>
              <p className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight">{card.value}</p>
              <p className="text-[10px] text-purple-200/80 mt-1 font-mono-tech truncate">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 dashboard-card rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-1">Monthly Portfolio &amp; Atelier Performance ($M)</h2>
          <p className="text-xs text-white/50 mb-4">Closings, reservation escrow deposits &amp; interior commissions</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="rgba(255,255,255,0.45)" fontSize={12} />
                <YAxis stroke="rgba(255,255,255,0.45)" fontSize={12} unit="M" />
                <Tooltip contentStyle={{ backgroundColor: '#160E20', borderRadius: '12px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="sales" name="Real Estate ($M)" stroke="#A855F7" fill="#A855F733" strokeWidth={2.5} />
                <Area type="monotone" dataKey="interiors" name="Interior Atelier ($M)" stroke="#C9A96E" fill="#C9A96E33" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 dashboard-card rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-1">Category Distribution</h2>
          <p className="text-xs text-white/50 mb-3">Active &amp; pending portfolio breakdown</p>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={46} outerRadius={72} paddingAngle={3}>
                  {byCategory.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v, true)} contentStyle={{ backgroundColor: '#160E20', borderRadius: '12px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {byCategory.map((cat, idx) => (
              <div key={cat.name} className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-white/75 truncate">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                  {cat.name} ({cat.count})
                </span>
                <span className="font-mono-tech text-[#E2C792]">{formatCurrency(cat.value, true)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lead Pipeline & Recent Audit Log */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 dashboard-card rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-4">Lead Pipeline</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leadsByStage} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" stroke="rgba(255,255,255,0.45)" fontSize={11} allowDecimals={false} />
                <YAxis type="category" dataKey="stage" stroke="rgba(255,255,255,0.65)" fontSize={11} width={86} />
                <Tooltip contentStyle={{ backgroundColor: '#160E20', borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#A855F7" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 dashboard-card rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-4">Audit Activity Stream</h2>
          <div className="space-y-2.5 max-h-56 overflow-y-auto">
            {recentActivities.map((act) => (
              <div key={act.id} className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.025] border border-white/[0.05]">
                <ActivityIcon className="w-4 h-4 text-purple-300 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-white truncate">{act.title}</p>
                    {act.entity_ref && <span className="font-mono-tech text-[10px] text-[#E2C792]">{act.entity_ref}</span>}
                  </div>
                  <p className="text-xs text-white/55 truncate">{act.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
