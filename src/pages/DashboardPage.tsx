import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Home,
  FolderKanban,
  Users,
  Tag,
  FileSignature,
  Calendar,
  Activity,
  Building,
  UserCheck,
  Megaphone,
  FileText,
  Settings,
  HelpCircle,
  Search,
  Plus,
  Bell,
  Mail,
  ChevronLeft,
  ChevronRight,
  LogOut,
  ExternalLink,
  Menu,
  X,
  BookmarkCheck,
  CalendarClock,
  UserCircle2,
  ShieldCheck,
  FileSpreadsheet,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSound } from '../context/SoundContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, formatCurrency } from '../lib/api';
import type {
  Property,
  AnalyticsData,
  NotificationItem,
  MessageItem,
  SavedSearch,
} from '../types';
import { BrandLogo } from '../components/ui/BrandLogo';
import { SoundControl } from '../components/ui/SoundControl';
import { DashboardAuthGate } from '../components/dashboard/DashboardAuthGate';
import { DashboardAnalyticsView } from '../components/dashboard/DashboardAnalyticsView';
import { PropertiesManagerView } from '../components/dashboard/PropertiesManagerView';
import { WorkspaceModulesView } from '../components/dashboard/WorkspaceModulesView';
import { AdminMarketplaceModules } from '../components/dashboard/AdminMarketplaceModules';
import { AdminDataImportAndDuplicatesView } from '../components/dashboard/AdminDataImportAndDuplicatesView';
import { PropertyGalleryManagerModal } from '../components/dashboard/PropertyGalleryManagerModal';
import { PropertyFormModal } from '../components/dashboard/PropertyFormModal';
import { PropertyDetailModal } from '../components/dashboard/PropertyDetailModal';
import { SendMailModal } from '../components/dashboard/SendMailModal';

const PRIMARY_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'properties', label: 'Properties', icon: Home },
  { id: 'imports', label: 'Data Import (200K+)', icon: FileSpreadsheet },
  { id: 'duplicates', label: 'Image Guard & Duplicates', icon: ShieldAlert },
  { id: 'bookings', label: 'Property Bookings', icon: BookmarkCheck },
  { id: 'consultations', label: 'Consultations & Visits', icon: CalendarClock },
  { id: 'customers', label: 'Customers', icon: UserCircle2 },
  { id: 'agents', label: 'Agents Team', icon: ShieldCheck },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'leads', label: 'Leads', icon: Users },
  { id: 'offers', label: 'Offers', icon: Tag },
  { id: 'agreements', label: 'Agreements', icon: FileSignature },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'activities', label: 'Activities', icon: Activity },
  { id: 'contacts', label: 'Contacts & Organizations', icon: Building },
  { id: 'brokers', label: 'Brokers & Agents', icon: UserCheck },
  { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
  { id: 'documents', label: 'Documents', icon: FileText },
];

const SECONDARY_NAV = [
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help', icon: HelpCircle },
];

export const DashboardPage: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth();
  const { playClick, playNavigate } = useSound();
  const { notify } = useToast();

  const [activeTab, setActiveTab] = useState<string>('properties');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [properties, setProperties] = useState<Property[]>([]);
  const [propsLoading, setPropsLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    status: 'All',
    approval_status: 'All',
    minPrice: '',
    maxPrice: '',
    minBeds: '',
    sort: 'newest',
  });
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);

  const [notifOpen, setNotifOpen] = useState(false);
  const [msgOpen, setMsgOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [globalResults, setGlobalResults] = useState<{
    properties: { id: number; code: string; title: string; price: number; location: string }[];
    projects: { id: number; code: string; title: string; category: string }[];
    leads: { id: number; name: string; email: string; status: string }[];
    contacts: { id: number; name: string; organization: string; role_type: string }[];
  } | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [formProperty, setFormProperty] = useState<Property | null | undefined>(undefined);
  const [galleryProperty, setGalleryProperty] = useState<Property | null>(null);
  const [detailProperty, setDetailProperty] = useState<Property | null>(null);
  const [mailProperty, setMailProperty] = useState<Property | null>(null);

  const isStaff = Boolean(user && ['admin', 'agent'].includes(user.role));

  const fetchProperties = useCallback(async () => {
    if (!isStaff) return;
    setPropsLoading(true);
    const params = new URLSearchParams({ include_unapproved: 'true' });
    if (filters.search) params.set('search', filters.search);
    if (filters.category !== 'All') params.set('category', filters.category);
    if (filters.status !== 'All') params.set('status', filters.status);
    if (filters.approval_status !== 'All') params.set('approval_status', filters.approval_status);
    if (filters.minPrice) params.set('minPrice', filters.minPrice);
    if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
    if (filters.minBeds) params.set('minBeds', filters.minBeds);
    if (filters.sort) params.set('sort', filters.sort);

    try {
      const res = await apiRequest<{ properties: Property[] }>(`/api/properties?${params.toString()}`);
      setProperties(res.properties);
    } catch (err) {
      notify('Inventory Error', (err as Error).message, 'error');
    } finally {
      setPropsLoading(false);
    }
  }, [isStaff, filters, notify]);

  const fetchMeta = useCallback(async () => {
    if (!isStaff) return;
    setAnalyticsLoading(true);
    try {
      const [ana, notifs, msgs, saved] = await Promise.all([
        apiRequest<AnalyticsData>('/api/analytics'),
        apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
        apiRequest<{ messages: MessageItem[] }>('/api/messages'),
        apiRequest<{ savedSearches: SavedSearch[] }>('/api/saved-searches'),
      ]);
      setAnalytics(ana);
      setNotifications(notifs.notifications);
      setMessages(msgs.messages);
      setSavedSearches(saved.savedSearches);
    } catch {
      // handled gracefully
    } finally {
      setAnalyticsLoading(false);
    }
  }, [isStaff]);

  useEffect(() => {
    document.title = 'AURELIA Executive Property Suite & Admin OS';
  }, []);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isStaff || !globalQuery.trim()) {
      setGlobalResults(null);
      return;
    }
    const timer = setTimeout(() => {
      apiRequest<typeof globalResults>(`/api/search?q=${encodeURIComponent(globalQuery.trim())}`)
        .then((res) => setGlobalResults(res))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [globalQuery, isStaff]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#09060C] flex items-center justify-center text-[#E2C792] text-xs uppercase tracking-[0.3em]">
        Initializing Aurelia Executive OS...
      </div>
    );
  }

  // Enforce Role-Based Access Control: Only Admin & Agent staff access Executive Suite
  if (!user || !isStaff) {
    return (
      <div className="min-h-screen bg-[#09060C]">
        {user && !isStaff && (
          <div className="bg-amber-500/15 border-b border-amber-400/35 px-4 py-3 text-center text-xs text-amber-100 flex flex-wrap items-center justify-center gap-3">
            <span>
              Signed in as Customer (<strong>{user.email}</strong>). Executive Admin Suite requires Admin or Advisor sign-in.
            </span>
            <Link to="/account" className="underline text-[#E2C792] font-semibold">
              Go to Customer Account
            </Link>
            <button type="button" onClick={logout} className="underline text-rose-300 font-semibold">
              Switch to Admin Login
            </button>
          </div>
        )}
        <DashboardAuthGate />
      </div>
    );
  }

  const unreadNotifs = notifications.filter((n) => !n.is_read).length;
  const unreadMsgs = messages.filter((m) => !m.is_read).length;

  const markAllRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
    fetchMeta();
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-[#0C0811] border-r border-white/[0.07]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.06] shrink-0">
        <Link to="/" onClick={() => playNavigate()}>
          <BrandLogo variant="purple" compact={!isMobile && sidebarCollapsed} subtitle={!isMobile && sidebarCollapsed ? undefined : 'Admin OS'} />
        </Link>
        {isMobile ? (
          <button type="button" onClick={() => setMobileNavOpen(false)} className="p-1.5 rounded-lg bg-white/[0.06] text-white/70">
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              playClick();
              setSidebarCollapsed((v) => !v);
            }}
            className="w-7 h-7 rounded-lg bg-white/[0.05] hover:bg-white/12 flex items-center justify-center text-white/65 hover:text-white"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5" aria-label="Admin dashboard navigation">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playNavigate();
                setActiveTab(item.id);
                if (isMobile) setMobileNavOpen(false);
              }}
              title={!isMobile && sidebarCollapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                active
                  ? 'text-white bg-gradient-to-r from-[#7E22CE]/65 via-[#581C87]/35 to-transparent border-l-2 border-[#C084FC]'
                  : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E9D5FF]' : 'text-white/45'}`} />
              {(isMobile || !sidebarCollapsed) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="p-2.5 border-t border-white/[0.06] space-y-0.5 shrink-0">
        {SECONDARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playNavigate();
                setActiveTab(item.id);
                if (isMobile) setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                active ? 'text-white bg-purple-600/30 border-l-2 border-[#C084FC]' : 'text-white/55 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {(isMobile || !sidebarCollapsed) && <span>{item.label}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );

  const isAdminMarketplaceTab = ['bookings', 'consultations', 'customers', 'agents'].includes(activeTab);
  const isEnterpriseDataTab = ['imports', 'duplicates'].includes(activeTab);

  return (
    <div className="min-h-screen bg-[#08050B] text-[#FAF6F0] flex">
      <aside className={`hidden lg:block shrink-0 transition-all duration-300 sticky top-0 h-screen ${sidebarCollapsed ? 'w-[74px]' : 'w-64'}`}>
        {renderSidebarContent(false)}
      </aside>

      {mobileNavOpen && (
        <div onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm lg:hidden">
          <div onClick={(e) => e.stopPropagation()} className="w-64 h-full">{renderSidebarContent(true)}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 sticky top-0 z-40 px-4 sm:px-6 bg-[#0C0812]/90 backdrop-blur-xl border-b border-white/[0.07] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button type="button" onClick={() => setMobileNavOpen(true)} className="lg:hidden p-2 rounded-xl bg-white/[0.05] text-white/80">
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search properties, leads, contacts and more"
                className="w-full rounded-xl bg-[#140E1C] border border-white/10 pl-10 pr-14 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-purple-500/60"
              />
              <kbd className="hidden sm:inline-flex items-center absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-white/[0.07] text-[10px] font-mono-tech text-white/50">
                ⌘ K
              </kbd>

              {globalResults && globalQuery.trim() && (
                <div className="absolute left-0 right-0 top-11 z-50 rounded-2xl bg-[#160F22] border border-purple-500/30 shadow-2xl p-3 space-y-3 max-h-96 overflow-y-auto">
                  {globalResults.properties.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        const full = properties.find((x) => x.id === p.id);
                        setActiveTab('properties');
                        setGlobalQuery('');
                        if (full) setDetailProperty(full);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/[0.07] flex items-center justify-between text-xs"
                    >
                      <span className="text-white">{p.title} <span className="text-white/45 font-mono-tech">{p.code}</span></span>
                      <span className="text-[#E2C792] font-mono-tech">{formatCurrency(p.price, true)}</span>
                    </button>
                  ))}
                  {globalResults.leads.map((l) => (
                    <button key={l.id} type="button" onClick={() => { setActiveTab('leads'); setGlobalQuery(''); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/[0.07] flex items-center justify-between text-xs">
                      <span className="text-white">Lead: {l.name}</span>
                      <span className="text-purple-300">{l.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button type="button" onClick={() => { playClick(); setFormProperty(null); }} title="Quick Add Property" className="w-8 h-8 rounded-full btn-amethyst flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </button>
            <div className="hidden md:block"><SoundControl compact tone="purple" /></div>

            <div className="relative">
              <button type="button" onClick={() => { setNotifOpen((v) => !v); setMsgOpen(false); setProfileOpen(false); }} className="relative w-9 h-9 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-white/75 hover:text-white">
                <Bell className="w-4 h-4" />
                {unreadNotifs > 0 && <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-purple-500 text-[10px] font-bold text-white flex items-center justify-center">{unreadNotifs}</span>}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-11 z-50 w-80 rounded-2xl bg-[#160F22] border border-purple-500/30 shadow-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Notifications</span>
                    <button type="button" onClick={markAllRead} className="text-[11px] text-purple-300 hover:underline">Mark all read</button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <div key={n.id} className="p-2.5 rounded-xl text-xs bg-white/[0.03] border border-white/[0.06]">
                        <p className="font-semibold text-white">{n.title}</p>
                        <p className="text-[11px] text-white/65 mt-0.5">{n.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button type="button" onClick={() => { setMsgOpen((v) => !v); setNotifOpen(false); setProfileOpen(false); }} className="relative w-9 h-9 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-white/75 hover:text-white">
                <Mail className="w-4 h-4" />
                {unreadMsgs > 0 && <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-fuchsia-500 text-[10px] font-bold text-white flex items-center justify-center">{unreadMsgs}</span>}
              </button>
              {msgOpen && (
                <div className="absolute right-0 top-11 z-50 w-80 rounded-2xl bg-[#160F22] border border-purple-500/30 shadow-2xl p-4 space-y-2 max-h-72 overflow-y-auto">
                  {messages.map((m) => (
                    <div key={m.id} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs">
                      <p className="font-semibold text-white truncate">{m.recipient_name}</p>
                      <p className="text-[11px] text-purple-200 truncate">{m.subject}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <button type="button" onClick={() => { setProfileOpen((v) => !v); setNotifOpen(false); setMsgOpen(false); }} className="flex items-center gap-2 rounded-full pl-1.5 pr-3 py-1 bg-white/[0.04] border border-white/10">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-[#C9A96E] text-[#09070B] font-bold text-xs flex items-center justify-center">{user.avatar}</div>
                <span className="hidden sm:inline text-xs font-medium text-white/90">{user.name}</span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-11 z-50 w-56 rounded-2xl bg-[#160F22] border border-purple-500/30 shadow-2xl p-2 text-xs space-y-1">
                  <Link to="/" className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] flex items-center gap-2 text-[#E2C792]"><ExternalLink className="w-3.5 h-3.5" /> Public Marketplace</Link>
                  <Link to="/marketplace" className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] flex items-center gap-2 text-white/80"><Home className="w-3.5 h-3.5" /> Browse All Listings</Link>
                  <button type="button" onClick={logout} className="w-full text-left px-3 py-2 rounded-lg hover:bg-rose-500/15 flex items-center gap-2 text-rose-300"><LogOut className="w-3.5 h-3.5" /> Sign Out</button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardAnalyticsView analytics={analytics} loading={analyticsLoading} onNavigateTab={(tab) => setActiveTab(tab)} />
          )}

          {activeTab === 'properties' && (
            <PropertiesManagerView
              properties={properties}
              loading={propsLoading}
              savedSearches={savedSearches}
              filters={filters}
              onFiltersChange={setFilters}
              onRefresh={() => {
                fetchProperties();
                fetchMeta();
              }}
              onAddProperty={() => setFormProperty(null)}
              onEditProperty={(p) => setFormProperty(p)}
              onManageGallery={(p) => setGalleryProperty(p)}
              onViewProperty={(p) => setDetailProperty(p)}
              onSendMail={(p) => setMailProperty(p)}
              onRefreshSavedSearches={fetchMeta}
            />
          )}

          {isAdminMarketplaceTab && (
            <AdminMarketplaceModules
              activeTab={activeTab as 'bookings' | 'consultations' | 'customers' | 'agents'}
              onRefreshGlobal={() => {
                fetchProperties();
                fetchMeta();
              }}
            />
          )}

          {isEnterpriseDataTab && (
            <AdminDataImportAndDuplicatesView
              mode={activeTab as 'imports' | 'duplicates'}
              onOpenGallery={(p) => setGalleryProperty(p)}
              onRefreshGlobal={() => {
                fetchProperties();
                fetchMeta();
              }}
            />
          )}

          {activeTab !== 'dashboard' && activeTab !== 'properties' && !isAdminMarketplaceTab && !isEnterpriseDataTab && (
            <WorkspaceModulesView activeTab={activeTab} onAnalyticsStale={fetchMeta} />
          )}
        </main>
      </div>

      {formProperty !== undefined && (
        <PropertyFormModal
          property={formProperty}
          onClose={() => setFormProperty(undefined)}
          onSaved={(saved) => {
            const wasNew = !formProperty;
            setFormProperty(undefined);
            fetchProperties();
            fetchMeta();
            if (wasNew) setGalleryProperty(saved);
          }}
        />
      )}
      {galleryProperty && (
        <PropertyGalleryManagerModal
          property={galleryProperty}
          onClose={() => setGalleryProperty(null)}
          onUpdated={() => {
            fetchProperties();
            fetchMeta();
          }}
        />
      )}
      {detailProperty && (
        <PropertyDetailModal property={detailProperty} onClose={() => setDetailProperty(null)} onEdit={(p) => { setDetailProperty(null); setFormProperty(p); }} onSendMail={(p) => { setDetailProperty(null); setMailProperty(p); }} />
      )}
      {mailProperty && (
        <SendMailModal property={mailProperty} onClose={() => setMailProperty(null)} onSent={fetchMeta} />
      )}
    </div>
  );
};
