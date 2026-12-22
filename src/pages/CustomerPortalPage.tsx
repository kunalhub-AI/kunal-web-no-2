import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  User as UserIcon,
  Heart,
  Clock,
  BookmarkCheck,
  CreditCard,
  CalendarCheck,
  MessageSquare,
  Bell,
  Settings,
  LogOut,
  Download,
  Scale,
  Loader2,
  Building2,
  Sparkles,
} from 'lucide-react';
import { Navbar } from '../components/home/Navbar';
import { PropertyCard3D } from '../components/marketplace/PropertyCard3D';
import { SoundControl } from '../components/ui/SoundControl';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, formatCurrency } from '../lib/api';
import type {
  Property,
  PropertyBooking,
  PropertyVisit,
  PropertyEnquiry,
  SavedSearch,
  NotificationItem,
} from '../types';

type CustomerTab =
  | 'profile'
  | 'shortlisted'
  | 'searches'
  | 'bookings'
  | 'payments'
  | 'visits'
  | 'enquiries'
  | 'listings'
  | 'notifications'
  | 'settings';

export const CustomerPortalPage: React.FC = () => {
  const { user, loading: authLoading, login, register, refreshUser, logout } = useAuth();
  const { recentSearches, compareIds } = useMarketplace();
  const { notify } = useToast();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('customer@aurelia-atelier.com');
  const [authPassword, setAuthPassword] = useState('Aurelia@2026');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState('');

  const [tab, setTab] = useState<CustomerTab>('shortlisted');
  const [overview, setOverview] = useState<{
    savedProperties: Property[];
    bookings: PropertyBooking[];
    visits: PropertyVisit[];
    enquiries: PropertyEnquiry[];
    savedSearches: SavedSearch[];
    notifications: NotificationItem[];
    myListings: Property[];
  } | null>(null);

  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    whatsapp: '',
    address: '',
    city: '',
    state: '',
    pin_code: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiRequest<NonNullable<typeof overview>>('/api/customer/overview');
      setOverview(res);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    document.title = 'Customer Account & Dashboard | AURELIA Real Estate OS';
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        whatsapp: user.whatsapp || '',
        address: user.address || '',
        city: user.city || '',
        state: user.state || '',
        pin_code: user.pin_code || '',
      });
      loadOverview();
    }
  }, [user, loadOverview]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    setAuthBusy(true);
    try {
      if (authMode === 'login') {
        const u = await login(authEmail, authPassword);
        notify(`Welcome, ${u.name}`, 'Your customer dashboard is ready.', 'success');
      } else {
        const u = await register({
          name: regName,
          email: authEmail,
          password: authPassword,
          phone: regPhone,
          accountType: 'customer',
        });
        notify(`Account Created`, `Welcome to AURELIA, ${u.name}.`, 'success');
      }
    } catch (err) {
      setAuthErr((err as Error).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/api/auth/profile', { method: 'PUT', body: JSON.stringify(profileForm) });
      await refreshUser();
      notify('Profile Updated', 'Your residential & contact details were saved.', 'success');
    } catch (err) {
      notify('Save Failed', (err as Error).message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const downloadReceipt = (b: PropertyBooking) => {
    const html = `<!doctype html><html><body style="font-family:sans-serif;background:#0a0c18;color:#fff;padding:36px">
      <h2 style="color:#e2c792">AURELIA Booking Receipt — ${b.booking_code}</h2>
      <p>Property: ${b.property_title} (${b.property_code})</p>
      <p>Customer: ${b.customer_name} (${b.email})</p>
      <p>Total Price: ${formatCurrency(b.total_price)} | Booking Deposit (${b.booking_percentage}%): ${formatCurrency(b.booking_amount)} | Remaining: ${formatCurrency(b.remaining_amount)}</p>
      <p>Payment Status: ${b.payment_status} | Payment Reference: ${b.payment_reference}</p></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Receipt-${b.booking_code}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#070914] text-white flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#C9A96E]" />
      </div>
    );
  }

  // CUSTOMER AUTH PORTAL
  if (!user) {
    return (
      <div className="min-h-screen bg-[#070914] text-[#FAF6F0] pb-20">
        <Navbar />
        <div className="max-w-lg mx-auto px-4 pt-32">
          <div className="dashboard-card rounded-3xl p-7 sm:p-9 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-[0.26em] text-[#E2C792]">Customer Account</span>
                <h1 className="font-serif-editorial text-3xl text-white mt-1">
                  {authMode === 'login' ? 'Sign In to My Portfolio' : 'Create Customer Account'}
                </h1>
              </div>
              <div className="inline-flex rounded-full bg-white/[0.06] p-1 border border-white/10 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthEmail('customer@aurelia-atelier.com');
                    setAuthPassword('Aurelia@2026');
                  }}
                  className={`px-3 py-1 rounded-full ${authMode === 'login' ? 'bg-[#C9A96E] text-black font-semibold' : 'text-white/65'}`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthEmail('');
                    setAuthPassword('');
                  }}
                  className={`px-3 py-1 rounded-full ${authMode === 'register' ? 'bg-[#C9A96E] text-black font-semibold' : 'text-white/65'}`}
                >
                  Register
                </button>
              </div>
            </div>

            {authErr && <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs text-rose-200">{authErr}</div>}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <>
                  <input
                    required
                    placeholder="Full Name *"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="w-full rounded-xl bg-black/40 border border-white/12 px-4 py-3 text-sm text-white"
                  />
                  <input
                    placeholder="Phone / WhatsApp"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full rounded-xl bg-black/40 border border-white/12 px-4 py-3 text-sm text-white"
                  />
                </>
              )}
              <input
                required
                type="email"
                placeholder="Email Address *"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full rounded-xl bg-black/40 border border-white/12 px-4 py-3 text-sm text-white"
              />
              <input
                required
                type="password"
                minLength={8}
                placeholder="Password (8+ chars) *"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full rounded-xl bg-black/40 border border-white/12 px-4 py-3 text-sm text-white"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="btn-gold w-full rounded-2xl py-3.5 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2"
              >
                {authBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{authMode === 'login' ? 'Sign In' : 'Register Customer Account'}</span>
              </button>
            </form>

            {authMode === 'login' && (
              <div className="rounded-2xl bg-[#C9A96E]/10 border border-[#C9A96E]/30 p-3.5 text-[11px] font-mono-tech text-white/75 space-y-1">
                <p className="text-[#E2C792] font-sans font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Pre-filled Demo Customer
                </p>
                <p>Email: customer@aurelia-atelier.com • Pass: Aurelia@2026</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const navTabs: { id: CustomerTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'shortlisted', label: `Shortlisted (${overview?.savedProperties.length ?? 0})`, icon: Heart },
    { id: 'bookings', label: `My Bookings (${overview?.bookings.length ?? 0})`, icon: BookmarkCheck },
    { id: 'payments', label: 'My Payments', icon: CreditCard },
    { id: 'visits', label: `Property Visits (${overview?.visits.length ?? 0})`, icon: CalendarCheck },
    { id: 'enquiries', label: `My Enquiries (${overview?.enquiries.length ?? 0})`, icon: MessageSquare },
    { id: 'searches', label: 'Recent & Saved Searches', icon: Clock },
    { id: 'listings', label: `My Listings (${overview?.myListings.length ?? 0})`, icon: Building2 },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#070914] text-[#FAF6F0] pb-24">
      <Navbar />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-28 sm:pt-32 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#C9A96E] to-purple-600 text-[#070914] font-serif-editorial text-xl font-bold flex items-center justify-center">
              {user.avatar}
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-[0.26em] text-[#E2C792]">Customer Dashboard</span>
              <h1 className="font-serif-editorial text-3xl sm:text-4xl text-white">{user.name}</h1>
              <p className="text-xs text-white/55">{user.email} • {user.role.toUpperCase()}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/compare" className="rounded-xl px-4 py-2 text-xs bg-purple-600/20 border border-purple-400/35 text-purple-200 inline-flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" /> Compare ({compareIds.length})
            </Link>
            <Link to="/sell" className="btn-gold rounded-xl px-4 py-2 text-xs font-semibold">
              + Sell Property
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                notify('Signed Out', 'You have signed out of your customer account.', 'info');
              }}
              className="rounded-xl px-4 py-2 text-xs bg-rose-500/15 border border-rose-400/30 text-rose-200 inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Sidebar Menu */}
          <aside className="lg:col-span-3 dashboard-card rounded-3xl p-3 space-y-1 h-fit">
            {navTabs.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    tab === item.id
                      ? 'bg-gradient-to-r from-[#C9A96E]/25 to-purple-600/20 text-[#E2C792] border-l-2 border-[#C9A96E]'
                      : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Main Tab Content */}
          <div className="lg:col-span-9 space-y-6">
            {tab === 'shortlisted' && (
              <div className="space-y-4">
                <h2 className="font-serif-editorial text-3xl text-white">My Shortlisted &amp; Saved Properties</h2>
                {overview && overview.savedProperties.length > 0 ? (
                  <div className="grid md:grid-cols-2 gap-5">
                    {overview.savedProperties.map((p) => (
                      <PropertyCard3D key={p.id} property={p} />
                    ))}
                  </div>
                ) : (
                  <div className="dashboard-card rounded-3xl p-10 text-center space-y-3">
                    <p className="text-sm text-white/65">You haven&apos;t shortlisted any estates yet.</p>
                    <Link to="/marketplace" className="btn-gold inline-block rounded-full px-6 py-2.5 text-xs font-semibold">
                      Explore Luxury Marketplace
                    </Link>
                  </div>
                )}
              </div>
            )}

            {tab === 'bookings' && (
              <div className="space-y-4">
                <h2 className="font-serif-editorial text-3xl text-white">My Property Bookings</h2>
                {overview?.bookings.length ? (
                  overview.bookings.map((b) => (
                    <div key={b.id} className="dashboard-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <span className="font-mono-tech text-xs text-[#E2C792]">{b.booking_code} • {b.property_code}</span>
                        <h3 className="text-base font-semibold text-white">{b.property_title}</h3>
                        <p className="text-xs text-white/55">
                          Deposit ({b.booking_percentage}%): <strong className="text-white">{formatCurrency(b.booking_amount)}</strong> • Remaining: {formatCurrency(b.remaining_amount)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] px-3 py-1 rounded-full bg-purple-600/25 border border-purple-400/35 text-purple-200">
                          {b.booking_status} ({b.payment_status})
                        </span>
                        <button
                          type="button"
                          onClick={() => downloadReceipt(b)}
                          className="btn-gold rounded-xl px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" /> Receipt
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="dashboard-card rounded-2xl p-8 text-center text-sm text-white/60">No property bookings yet.</div>
                )}
              </div>
            )}

            {tab === 'payments' && (
              <div className="dashboard-card rounded-3xl p-6 space-y-4">
                <h2 className="font-serif-editorial text-3xl text-white">My Verified Escrow Payments</h2>
                <div className="divide-y divide-white/[0.07] text-xs">
                  {(overview?.bookings || []).filter((b) => b.payment_reference).map((b) => (
                    <div key={b.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">{b.payment_reference} — {b.property_title}</p>
                        <p className="text-white/50">{b.payment_method} • Booking {b.booking_code}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono-tech font-bold text-[#E2C792]">{formatCurrency(b.booking_amount)}</p>
                        <p className="text-emerald-300 text-[10px]">{b.payment_status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'visits' && (
              <div className="dashboard-card rounded-3xl p-6 space-y-4">
                <h2 className="font-serif-editorial text-3xl text-white">My Property Visits</h2>
                {overview?.visits.length ? (
                  overview.visits.map((v) => (
                    <div key={v.id} className="p-4 rounded-2xl bg-black/35 border border-white/[0.07] flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-white">{v.property_title} ({v.property_code})</p>
                        <p className="text-white/55">{v.visit_date} at {v.visit_time} • {v.visit_mode}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">
                        {v.visit_code} • {v.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-white/55">No property visits scheduled yet.</p>
                )}
              </div>
            )}

            {tab === 'enquiries' && (
              <div className="dashboard-card rounded-3xl p-6 space-y-4">
                <h2 className="font-serif-editorial text-3xl text-white">My Property Enquiries</h2>
                {overview?.enquiries.length ? (
                  overview.enquiries.map((e) => (
                    <div key={e.id} className="p-4 rounded-2xl bg-black/35 border border-white/[0.07] space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-semibold text-white">{e.enquiry_type} — {e.property_title} ({e.property_code})</span>
                        <span className="text-[#E2C792]">{e.status}</span>
                      </div>
                      <p className="text-white/60">{e.message}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-white/55">No enquiries submitted yet.</p>
                )}
              </div>
            )}

            {tab === 'searches' && (
              <div className="dashboard-card rounded-3xl p-6 space-y-6">
                <div>
                  <h2 className="font-serif-editorial text-3xl text-white">Saved Search Alerts</h2>
                  <div className="mt-3 space-y-2">
                    {(overview?.savedSearches || []).map((s) => (
                      <div key={s.id} className="p-3.5 rounded-xl bg-black/35 border border-white/10 flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">{s.name}</span>
                        <span className="text-emerald-300 text-[10px] uppercase">Alert Active</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#E2C792] mb-2">My Recent Searches</h3>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.length ? (
                      recentSearches.map((q) => (
                        <Link
                          key={q}
                          to={`/marketplace?search=${encodeURIComponent(q)}`}
                          className="px-3 py-1.5 rounded-full bg-white/[0.06] text-xs text-white/80 hover:bg-[#C9A96E] hover:text-black"
                        >
                          {q}
                        </Link>
                      ))
                    ) : (
                      <p className="text-xs text-white/50">No recent searches recorded yet.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'listings' && (
              <div className="dashboard-card rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif-editorial text-3xl text-white">My Submitted Property Listings</h2>
                  <Link to="/sell" className="btn-gold rounded-xl px-4 py-2 text-xs font-semibold">+ Add Listing</Link>
                </div>
                {overview?.myListings.length ? (
                  overview.myListings.map((p) => (
                    <div key={p.id} className="p-4 rounded-2xl bg-black/35 border border-white/10 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-semibold text-white">{p.title} ({p.code})</p>
                        <p className="text-white/55">{p.location} • {formatCurrency(p.price)}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-purple-600/25 text-purple-200 border border-purple-400/35">
                        {p.approval_status}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-white/55">You have not listed a property for sale or rent yet.</p>
                )}
              </div>
            )}

            {tab === 'notifications' && (
              <div className="dashboard-card rounded-3xl p-6 space-y-3">
                <h2 className="font-serif-editorial text-3xl text-white">Notifications</h2>
                {(overview?.notifications || []).map((n) => (
                  <div key={n.id} className="p-3.5 rounded-2xl bg-black/35 border border-white/[0.07] text-xs">
                    <p className="font-semibold text-white">{n.title}</p>
                    <p className="text-white/60 mt-0.5">{n.detail}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === 'profile' && (
              <form onSubmit={handleProfileSave} className="dashboard-card rounded-3xl p-6 space-y-4">
                <h2 className="font-serif-editorial text-3xl text-white">My Profile</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} placeholder="Full Name" className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
                  <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="Phone Number" className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
                  <input value={profileForm.whatsapp} onChange={(e) => setProfileForm({ ...profileForm, whatsapp: e.target.value })} placeholder="WhatsApp Number" className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
                  <input value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} placeholder="Residential Address" className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
                  <input value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} placeholder="City" className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
                  <input value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} placeholder="State" className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
                  <input value={profileForm.pin_code} onChange={(e) => setProfileForm({ ...profileForm, pin_code: e.target.value })} placeholder="PIN Code" className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
                </div>
                <button type="submit" disabled={savingProfile} className="btn-gold rounded-xl px-6 py-2.5 text-xs font-semibold">
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </form>
            )}

            {tab === 'settings' && (
              <div className="dashboard-card rounded-3xl p-6 space-y-5">
                <h2 className="font-serif-editorial text-3xl text-white">Account &amp; Acoustic Settings</h2>
                <p className="text-xs text-white/60">Control optional ambient soundscapes and UI audio harmonics.</p>
                <SoundControl tone="gold" />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
