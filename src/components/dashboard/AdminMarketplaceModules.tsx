import React, { useEffect, useState, useCallback } from 'react';
import {
  Download,
  CheckCircle2,
  XCircle,
  Sliders,
  Users,
  UserPlus,
  CalendarClock,
  Database,
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import type { PropertyBooking, Consultation, PropertyVisit, User } from '../../types';

interface AdminMarketplaceModulesProps {
  activeTab: 'bookings' | 'consultations' | 'customers' | 'agents';
  onRefreshGlobal: () => void;
}

export const AdminMarketplaceModules: React.FC<AdminMarketplaceModulesProps> = ({
  activeTab,
  onRefreshGlobal,
}) => {
  const { notify } = useToast();
  const { user } = useAuth();
  const { bookingPercentage, refreshSettings } = useMarketplace();

  const [bookings, setBookings] = useState<PropertyBooking[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [visits, setVisits] = useState<PropertyVisit[]>([]);
  const [customers, setCustomers] = useState<(User & { bookings_count: number; visits_count: number; enquiries_count: number })[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [pctInput, setPctInput] = useState<number>(bookingPercentage);
  const [newAgent, setNewAgent] = useState({ name: '', email: '', password: '', title: 'Senior Luxury Advisor', phone: '' });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (activeTab === 'bookings') {
        const [bRes, sRes] = await Promise.all([
          apiRequest<{ bookings: PropertyBooking[] }>('/api/bookings'),
          apiRequest<{ booking_percentage: number }>('/api/settings/public'),
        ]);
        setBookings(bRes.bookings);
        setPctInput(sRes.booking_percentage);
      } else if (activeTab === 'consultations') {
        const [cRes, vRes] = await Promise.all([
          apiRequest<{ consultations: Consultation[] }>('/api/consultations'),
          apiRequest<{ visits: PropertyVisit[] }>('/api/visits'),
        ]);
        setConsultations(cRes.consultations);
        setVisits(vRes.visits);
      } else if (activeTab === 'customers') {
        const res = await apiRequest<{ customers: typeof customers }>('/api/admin/customers');
        setCustomers(res.customers);
      } else if (activeTab === 'agents') {
        const res = await apiRequest<{ users: User[] }>('/api/users');
        setAgents(res.users.filter((u) => ['admin', 'agent'].includes(u.role)));
      }
    } catch (err) {
      notify('Load Error', (err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeTab, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const downloadReceipt = (b: PropertyBooking) => {
    const html = `<!doctype html><html><body style="font-family:sans-serif;background:#0a0c18;color:#fff;padding:36px">
      <h2 style="color:#e2c792">AURELIA Official Booking Receipt — ${b.booking_code}</h2>
      <p><strong>Property:</strong> ${b.property_title} (${b.property_code}) — ${b.property_location}</p>
      <p><strong>Customer:</strong> ${b.customer_name} | ${b.email} | ${b.phone} | WhatsApp: ${b.whatsapp}</p>
      <p><strong>Address:</strong> ${b.address}, ${b.city}, ${b.state} ${b.pin_code}</p>
      <p><strong>Total Price:</strong> ${formatCurrency(b.total_price)} | <strong>Deposit (${b.booking_percentage}%):</strong> ${formatCurrency(b.booking_amount)} | <strong>Remaining:</strong> ${formatCurrency(b.remaining_amount)}</p>
      <p><strong>Payment:</strong> ${b.payment_status} (${b.payment_reference || 'N/A'}) | <strong>Status:</strong> ${b.booking_status}</p></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AURELIA-Receipt-${b.booking_code}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="h-72 rounded-2xl bg-white/[0.04] animate-pulse" />;
  }

  // ---------------- BOOKING MANAGEMENT + CONFIGURABLE PERCENTAGE ----------------
  if (activeTab === 'bookings') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-semibold text-white">Property Booking Management</h1>
            <p className="text-xs text-white/50">
              Approve, reject, or cancel customer reservations, download receipts &amp; configure the global booking deposit percentage
            </p>
          </div>

          {/* Admin Configurable Booking Percentage (Default 10%) */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await apiRequest('/api/admin/settings', {
                  method: 'PATCH',
                  body: JSON.stringify({ booking_percentage: pctInput }),
                });
                refreshSettings();
                onRefreshGlobal();
                notify('Booking Rate Updated', `Global default reservation percentage set to ${pctInput}%.`, 'success');
              } catch (err) {
                notify('Update Denied', (err as Error).message, 'error');
              }
            }}
            className="flex items-center gap-2 rounded-2xl bg-[#160F22] border border-[#C9A96E]/35 px-4 py-2"
          >
            <Sliders className="w-4 h-4 text-[#E2C792]" />
            <span className="text-xs text-white/75">Booking %:</span>
            <input
              type="number"
              min={1}
              max={50}
              value={pctInput}
              disabled={user?.role !== 'admin'}
              onChange={(e) => setPctInput(Number(e.target.value))}
              className="w-16 rounded-lg bg-black/50 border border-white/15 px-2 py-1 text-xs font-mono-tech text-[#E2C792] text-center"
            />
            {user?.role === 'admin' && (
              <button type="submit" className="btn-gold rounded-lg px-3 py-1 text-[11px] font-semibold">
                Save %
              </button>
            )}
          </form>
        </div>

        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="dashboard-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech text-xs px-2.5 py-0.5 rounded-full bg-[#C9A96E]/20 text-[#E2C792] border border-[#C9A96E]/35">
                      {b.booking_code}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-600/20 text-purple-200 border border-purple-400/30">
                      {b.booking_status}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                      Payment: {b.payment_status}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-white mt-2">
                    {b.property_title} ({b.property_code}) — {b.property_type}
                  </h3>
                  <p className="text-xs text-white/55">{b.property_location}</p>
                </div>

                <div className="text-right text-xs">
                  <p className="text-white/45">Deposit ({b.booking_percentage}%)</p>
                  <p className="text-xl font-bold font-mono-tech text-[#E2C792]">{formatCurrency(b.booking_amount)}</p>
                  <p className="text-[11px] text-white/50">Total: {formatCurrency(b.total_price)} • Bal: {formatCurrency(b.remaining_amount)}</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-black/35 text-xs text-white/75">
                <div>
                  <p className="text-[10px] text-white/40 uppercase">Customer</p>
                  <p className="font-semibold text-white">{b.customer_name}</p>
                  <p>{b.email}</p>
                </div>
                <div>
                  <p className="text-[10px] text-white/40 uppercase">Phone &amp; WhatsApp</p>
                  <p>Tel: {b.phone}</p>
                  <p>WA: {b.whatsapp}</p>
                </div>
                <div>
                  <p className="text-[10px] text-white/40 uppercase">Address &amp; Payment Ref</p>
                  <p className="truncate">{b.address}, {b.city}, {b.state} {b.pin_code}</p>
                  <p className="font-mono-tech text-[11px] text-emerald-300">{b.payment_reference || 'Awaiting Verification'}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/bookings/${b.id}/status`, { method: 'PATCH', body: JSON.stringify({ booking_status: 'Approved' }) });
                      notify('Booking Approved', `${b.booking_code} approved and property marked Reserved.`, 'success');
                      onRefreshGlobal();
                      load();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/35 text-emerald-200"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve Booking
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/bookings/${b.id}/status`, { method: 'PATCH', body: JSON.stringify({ booking_status: 'Rejected' }) });
                      notify('Booking Rejected', `${b.booking_code} marked Rejected.`, 'info');
                      onRefreshGlobal();
                      load();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/35 text-amber-200"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/bookings/${b.id}/status`, { method: 'PATCH', body: JSON.stringify({ booking_status: 'Cancelled' }) });
                      notify('Booking Cancelled', `${b.booking_code} cancelled and refund logged.`, 'info');
                      onRefreshGlobal();
                      load();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/35 text-rose-200"
                  >
                    Cancel Booking
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => downloadReceipt(b)}
                  className="btn-gold rounded-xl px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download Receipt
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- PRIVATE CONSULTATIONS & SITE VISITS ----------------
  if (activeTab === 'consultations') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-semibold text-white">Consultations &amp; Property Visits</h1>
          <p className="text-xs text-white/50">Manage separate Atelier Private Consultations and Scheduled Estate Site Visits</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="dashboard-card rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#E2C792] flex items-center gap-2">
              <CalendarClock className="w-4 h-4" /> Private Consultations ({consultations.length})
            </h2>
            {consultations.map((c) => (
              <div key={c.id} className="p-4 rounded-xl bg-black/35 border border-white/[0.07] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="font-mono-tech text-[#E2C792]">{c.consultation_code}</span>
                  <select
                    value={c.status}
                    onChange={async (e) => {
                      await apiRequest(`/api/consultations/${c.id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) });
                      notify('Consultation Updated', `${c.consultation_code} set to ${e.target.value}.`, 'success');
                      load();
                    }}
                    className="rounded-lg bg-[#1A1228] border border-white/15 px-2 py-0.5 text-[11px] text-white"
                  >
                    {['Scheduled', 'Confirmed', 'Completed', 'Rescheduled', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <p className="font-semibold text-white">{c.full_name} — {c.consultation_type}</p>
                <p className="text-white/60">{c.preferred_date} at {c.preferred_time} • {c.email} • {c.phone}</p>
                <p className="text-white/50">{c.project_description}</p>
              </div>
            ))}
          </div>

          <div className="dashboard-card rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-purple-300 flex items-center gap-2">
              <CalendarClock className="w-4 h-4" /> Scheduled Property Visits ({visits.length})
            </h2>
            {visits.map((v) => (
              <div key={v.id} className="p-4 rounded-xl bg-black/35 border border-white/[0.07] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="font-mono-tech text-purple-300">{v.visit_code} • {v.property_code}</span>
                  <select
                    value={v.status}
                    onChange={async (e) => {
                      await apiRequest(`/api/visits/${v.id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) });
                      load();
                    }}
                    className="rounded-lg bg-[#1A1228] border border-white/15 px-2 py-0.5 text-[11px] text-white"
                  >
                    {['Scheduled', 'Completed', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <p className="font-semibold text-white">{v.visitor_name} — {v.property_title}</p>
                <p className="text-white/60">{v.visit_date} at {v.visit_time} • {v.visit_mode}</p>
                <p className="text-white/45">{v.email} • {v.phone}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- CUSTOMER MANAGEMENT ----------------
  if (activeTab === 'customers') {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-semibold text-white">Customer Directory</h1>
            <p className="text-xs text-white/50">Registered buyers &amp; tenants with enquiry, booking, and visit histories</p>
          </div>
          {user?.role === 'admin' && (
            <a
              href="/api/admin/backup"
              onClick={async (e) => {
                e.preventDefault();
                try {
                  const data = await apiRequest<Record<string, unknown>>('/api/admin/backup');
                  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `aurelia-db-backup-${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  notify('Database Backup Downloaded', 'Full JSON snapshot exported safely.', 'success');
                } catch (err) {
                  notify('Backup Error', (err as Error).message, 'error');
                }
              }}
              className="rounded-xl px-4 py-2 text-xs bg-white/[0.06] border border-white/12 text-[#E2C792] inline-flex items-center gap-1.5"
            >
              <Database className="w-3.5 h-3.5" /> Export DB Backup
            </a>
          )}
        </div>

        <div className="dashboard-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase text-white/45 bg-white/[0.02]">
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-3">Contact</th>
                <th className="py-3.5 px-3">Address</th>
                <th className="py-3.5 px-3">Bookings</th>
                <th className="py-3.5 px-3">Visits</th>
                <th className="py-3.5 px-4">Enquiries</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-white/[0.03]">
                  <td className="py-3.5 px-4 font-semibold text-white">{c.name}</td>
                  <td className="py-3.5 px-3 text-white/70">{c.email}<br /><span className="text-[11px] text-white/45">{c.phone}</span></td>
                  <td className="py-3.5 px-3 text-white/60">{c.address || '—'} {c.city ? `, ${c.city}` : ''}</td>
                  <td className="py-3.5 px-3 font-mono-tech text-[#E2C792]">{c.bookings_count}</td>
                  <td className="py-3.5 px-3 font-mono-tech text-purple-300">{c.visits_count}</td>
                  <td className="py-3.5 px-4 font-mono-tech text-sky-300">{c.enquiries_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ---------------- AGENT MANAGEMENT ----------------
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-semibold text-white">Agent &amp; Advisor Management</h1>
        <p className="text-xs text-white/50">Onboard licensed estate advisors and track performance</p>
      </div>

      {user?.role === 'admin' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiRequest('/api/admin/agents', { method: 'POST', body: JSON.stringify(newAgent) });
              notify('Agent Onboarded', `${newAgent.name} added to AURELIA Advisory Team.`, 'success');
              setNewAgent({ name: '', email: '', password: '', title: 'Senior Luxury Advisor', phone: '' });
              load();
            } catch (err) {
              notify('Error', (err as Error).message, 'error');
            }
          }}
          className="dashboard-card rounded-2xl p-5 grid sm:grid-cols-3 gap-3"
        >
          <input required placeholder="Agent Full Name *" value={newAgent.name} onChange={(e) => setNewAgent({ ...newAgent, name: e.target.value })} className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white" />
          <input required type="email" placeholder="Agent Email *" value={newAgent.email} onChange={(e) => setNewAgent({ ...newAgent, email: e.target.value })} className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white" />
          <input required type="password" minLength={8} placeholder="Initial Password (8+ chars) *" value={newAgent.password} onChange={(e) => setNewAgent({ ...newAgent, password: e.target.value })} className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white" />
          <input placeholder="Title" value={newAgent.title} onChange={(e) => setNewAgent({ ...newAgent, title: e.target.value })} className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white" />
          <input placeholder="Direct Phone" value={newAgent.phone} onChange={(e) => setNewAgent({ ...newAgent, phone: e.target.value })} className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white" />
          <button type="submit" className="btn-amethyst rounded-xl px-4 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5">
            <UserPlus className="w-3.5 h-3.5" /> Add Advisor
          </button>
        </form>
      )}

      <div className="grid md:grid-cols-3 gap-4">
        {agents.map((ag) => (
          <div key={ag.id} className="dashboard-card rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-600/30 border border-purple-400/40 flex items-center justify-center font-semibold text-white">
                {ag.avatar}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{ag.name}</p>
                <p className="text-[11px] text-[#E2C792]">{ag.title}</p>
              </div>
            </div>
            <p className="text-xs text-white/60">{ag.email}</p>
            <p className="text-[11px] text-white/45 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-purple-300" /> Role: {ag.role.toUpperCase()} {ag.phone && `• ${ag.phone}`}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
