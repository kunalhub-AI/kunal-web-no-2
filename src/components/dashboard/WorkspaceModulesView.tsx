import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Trash2,
  FileText,
  Calendar as CalIcon,
  CheckCircle2,
  Sparkles,
  Users,
  Megaphone,
  Handshake,
  Activity as ActIcon,
  Shield,
  HelpCircle,
  Keyboard,
} from 'lucide-react';
import { apiRequest, formatCurrency, assetUrl } from '../../lib/api';
import type {
  Project,
  Lead,
  Offer,
  Agreement,
  CalendarEvent,
  Activity,
  Contact,
  Campaign,
  DocumentItem,
  User,
} from '../../types';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { SoundControl } from '../ui/SoundControl';

interface WorkspaceModulesViewProps {
  activeTab: string;
  onAnalyticsStale: () => void;
}

export const WorkspaceModulesView: React.FC<WorkspaceModulesViewProps> = ({
  activeTab,
  onAnalyticsStale,
}) => {
  const { notify } = useToast();
  const { user } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);

  // Quick inline creation form states
  const [showCreate, setShowCreate] = useState(false);
  const [newProj, setNewProj] = useState({
    title: '',
    category: 'Luxury Villas',
    location: 'Beverly Hills, CA',
    client_name: '',
    budget: 4500000,
    area_sqft: 5200,
    summary: '',
  });
  const [newLead, setNewLead] = useState({
    name: '',
    email: '',
    phone: '',
    interest_type: 'Residential Interior Design',
    budget_range: '$5M – $10M',
    message: 'Private consultation inquiry.',
  });
  const [newOffer, setNewOffer] = useState({
    property_code: '#5001',
    property_title: 'Villa Solis Cantilever',
    buyer_name: '',
    buyer_email: '',
    offer_amount: 8100000,
    asking_price: 8365000,
    notes: '',
  });
  const [newAgr, setNewAgr] = useState({
    title: '',
    type: 'Purchase Agreement',
    party_name: '',
    property_code: '#5001',
    value: 5200000,
  });
  const [newEvent, setNewEvent] = useState({
    title: '',
    event_type: 'Private Viewing',
    date_str: '2026-12-29',
    time_str: '16:00',
    location: 'Beverly Hills Studio',
    client_name: '',
  });
  const [newContact, setNewContact] = useState({
    name: '',
    organization: '',
    role_type: 'Client',
    email: '',
    phone: '',
    location: 'Beverly Hills',
    portfolio_value: 8000000,
  });
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    channel: 'Private Invitation',
    audience_size: 2500,
    budget: 30000,
  });
  const [newDoc, setNewDoc] = useState({
    title: '',
    category: 'Architecture',
    file_type: 'PDF',
    file_size: '5.6 MB',
    linked_ref: '#5001',
  });

  const loadModule = useCallback(async () => {
    setLoading(true);
    setShowCreate(false);
    try {
      switch (activeTab) {
        case 'projects': {
          const r = await apiRequest<{ projects: Project[] }>('/api/projects');
          setProjects(r.projects);
          break;
        }
        case 'leads': {
          const r = await apiRequest<{ leads: Lead[] }>('/api/leads');
          setLeads(r.leads);
          break;
        }
        case 'offers': {
          const r = await apiRequest<{ offers: Offer[] }>('/api/offers');
          setOffers(r.offers);
          break;
        }
        case 'agreements': {
          const r = await apiRequest<{ agreements: Agreement[] }>('/api/agreements');
          setAgreements(r.agreements);
          break;
        }
        case 'calendar': {
          const r = await apiRequest<{ events: CalendarEvent[] }>('/api/calendar');
          setEvents(r.events);
          break;
        }
        case 'activities': {
          const r = await apiRequest<{ activities: Activity[] }>('/api/activities');
          setActivities(r.activities);
          break;
        }
        case 'contacts': {
          const r = await apiRequest<{ contacts: Contact[] }>('/api/contacts?group=clients');
          setContacts(r.contacts);
          break;
        }
        case 'brokers': {
          const r = await apiRequest<{ contacts: Contact[] }>('/api/contacts?group=brokers');
          setContacts(r.contacts);
          break;
        }
        case 'campaigns': {
          const r = await apiRequest<{ campaigns: Campaign[] }>('/api/campaigns');
          setCampaigns(r.campaigns);
          break;
        }
        case 'documents': {
          const r = await apiRequest<{ documents: DocumentItem[] }>('/api/documents');
          setDocuments(r.documents);
          break;
        }
        case 'settings': {
          const r = await apiRequest<{ users: User[] }>('/api/users');
          setUsers(r.users);
          break;
        }
      }
    } catch (err) {
      notify('Load Error', (err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeTab, notify]);

  useEffect(() => {
    loadModule();
  }, [loadModule]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-12 w-64 rounded-xl bg-white/[0.04] animate-pulse" />
        <div className="h-72 rounded-2xl bg-white/[0.04] animate-pulse" />
      </div>
    );
  }

  // ---------------- PROJECTS ----------------
  if (activeTab === 'projects') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-semibold text-white">Studio Projects</h1>
            <p className="text-xs text-white/50">
              Architectural &amp; interior design commissions live-synced with the homepage monograph
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="btn-amethyst rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Commission Project
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest('/api/projects', {
                method: 'POST',
                body: JSON.stringify({
                  ...newProj,
                  images: ['/images/interior-living.jpg', '/images/hero-villa.jpg'],
                }),
              });
              notify('Project Created', `${newProj.title} added to portfolio & homepage.`, 'success');
              setNewProj({
                title: '',
                category: 'Luxury Villas',
                location: 'Beverly Hills, CA',
                client_name: '',
                budget: 4500000,
                area_sqft: 5200,
                summary: '',
              });
              onAnalyticsStale();
              loadModule();
            }}
            className="dashboard-card rounded-2xl p-5 grid sm:grid-cols-3 gap-3.5"
          >
            <input
              required
              placeholder="Project Title *"
              value={newProj.title}
              onChange={(e) => setNewProj({ ...newProj, title: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
            />
            <select
              value={newProj.category}
              onChange={(e) => setNewProj({ ...newProj, category: e.target.value })}
              className="rounded-xl bg-[#191124] border border-white/12 px-3.5 py-2 text-xs text-white"
            >
              {[
                'Luxury Villas',
                'Modern Apartments',
                'Contemporary Homes',
                'Commercial Buildings',
                'Luxury Bedrooms',
                'Premium Living Rooms',
                'Modern Kitchens',
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input
              required
              placeholder="Client Name *"
              value={newProj.client_name}
              onChange={(e) => setNewProj({ ...newProj, client_name: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
            />
            <input
              required
              placeholder="Location *"
              value={newProj.location}
              onChange={(e) => setNewProj({ ...newProj, location: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
            />
            <input
              type="number"
              placeholder="Budget ($)"
              value={newProj.budget}
              onChange={(e) => setNewProj({ ...newProj, budget: Number(e.target.value) })}
              className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
            />
            <input
              required
              placeholder="Architectural Summary *"
              value={newProj.summary}
              onChange={(e) => setNewProj({ ...newProj, summary: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
            />
            <div className="sm:col-span-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-xs text-white/65 rounded-xl border border-white/10"
              >
                Cancel
              </button>
              <button type="submit" className="btn-amethyst px-5 py-2 text-xs font-semibold rounded-xl">
                Publish Project
              </button>
            </div>
          </form>
        )}

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((p) => (
            <div key={p.id} className="dashboard-card rounded-2xl overflow-hidden flex flex-col">
              <div className="relative h-44">
                <img
                  src={assetUrl(p.images[0] || '/images/interior-living.jpg')}
                  alt={p.title}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 text-[10px] px-2.5 py-0.5 rounded-full bg-black/70 text-[#E2C792] border border-[#C9A96E]/35">
                  {p.category}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/projects/${p.id}`, { method: 'DELETE' });
                    notify('Project Archived', `${p.title} removed.`, 'info');
                    onAnalyticsStale();
                    loadModule();
                  }}
                  className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/65 text-rose-300 hover:bg-rose-600 hover:text-white"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono-tech text-white/45">
                    <span>{p.code}</span>
                    <span>{p.location}</span>
                  </div>
                  <h3 className="text-base font-semibold text-white mt-1">{p.title}</h3>
                  <p className="text-xs text-white/60 mt-1 line-clamp-2">{p.summary}</p>
                </div>
                <div className="space-y-2 pt-2 border-t border-white/[0.07]">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/55">Client: {p.client_name}</span>
                    <span className="font-mono-tech text-[#E2C792]">{formatCurrency(p.budget, true)}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-[#C9A96E]"
                      style={{ width: `${p.completion_pct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- LEADS ----------------
  if (activeTab === 'leads') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-semibold text-white">Leads &amp; Inquiries</h1>
            <p className="text-xs text-white/50">
              All website consultation submissions &amp; private referrals tracked end-to-end
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="btn-amethyst rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Lead
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest('/api/leads', { method: 'POST', body: JSON.stringify(newLead) });
              notify('Lead Added', `${newLead.name} added to CRM pipeline.`, 'success');
              setNewLead({
                name: '',
                email: '',
                phone: '',
                interest_type: 'Residential Interior Design',
                budget_range: '$5M – $10M',
                message: 'Private consultation inquiry.',
              });
              onAnalyticsStale();
              loadModule();
            }}
            className="dashboard-card rounded-2xl p-5 grid sm:grid-cols-3 gap-3"
          >
            <input
              required
              placeholder="Client Name *"
              value={newLead.name}
              onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
            />
            <input
              required
              type="email"
              placeholder="Email *"
              value={newLead.email}
              onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
            />
            <input
              placeholder="Phone"
              value={newLead.phone}
              onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
            />
            <input
              placeholder="Service Interest"
              value={newLead.interest_type}
              onChange={(e) => setNewLead({ ...newLead, interest_type: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
            />
            <input
              placeholder="Budget Range"
              value={newLead.budget_range}
              onChange={(e) => setNewLead({ ...newLead, budget_range: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button type="submit" className="btn-amethyst px-5 py-2 text-xs font-semibold rounded-xl w-full">
                Save Lead
              </button>
            </div>
          </form>
        )}

        <div className="dashboard-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/45 bg-white/[0.02]">
                <th className="py-3.5 px-4">Prospect</th>
                <th className="py-3.5 px-3">Interest / Source</th>
                <th className="py-3.5 px-3">Budget</th>
                <th className="py-3.5 px-3">Notes</th>
                <th className="py-3.5 px-3">Stage</th>
                <th className="py-3.5 px-4 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {leads.map((l) => (
                <tr key={l.id} className="hover:bg-white/[0.03]">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-white">{l.name}</p>
                    <p className="text-[11px] text-white/45">{l.email}</p>
                    {l.phone && <p className="text-[10px] text-white/35">{l.phone}</p>}
                  </td>
                  <td className="py-3.5 px-3">
                    <p className="text-white/85">{l.interest_type}</p>
                    <p className="text-[10px] text-purple-300">{l.source}</p>
                  </td>
                  <td className="py-3.5 px-3 font-mono-tech text-[#E2C792]">{l.budget_range}</td>
                  <td className="py-3.5 px-3 max-w-xs text-white/60 truncate">{l.message}</td>
                  <td className="py-3.5 px-3">
                    <select
                      value={l.status}
                      onChange={async (e) => {
                        await apiRequest(`/api/leads/${l.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        notify('Stage Updated', `${l.name} moved to ${e.target.value}.`, 'success');
                        onAnalyticsStale();
                        loadModule();
                      }}
                      className="rounded-lg bg-[#1C122A] border border-purple-400/30 px-2.5 py-1.5 text-xs text-white"
                    >
                      {['New', 'Contacted', 'Site Visit', 'Negotiation', 'Closed Won', 'Lost'].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/leads/${l.id}`, { method: 'DELETE' });
                        onAnalyticsStale();
                        loadModule();
                      }}
                      className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ---------------- OFFERS ----------------
  if (activeTab === 'offers') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-semibold text-white">Private Offers</h1>
            <p className="text-xs text-white/50">Active acquisition bids and negotiation spreads</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="btn-amethyst rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Log Offer
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest('/api/offers', { method: 'POST', body: JSON.stringify(newOffer) });
              notify('Offer Logged', 'Private bid added to negotiations.', 'success');
              loadModule();
            }}
            className="dashboard-card rounded-2xl p-5 grid sm:grid-cols-3 gap-3"
          >
            <input
              required
              placeholder="Property Title *"
              value={newOffer.property_title}
              onChange={(e) => setNewOffer({ ...newOffer, property_title: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              required
              placeholder="Buyer Name *"
              value={newOffer.buyer_name}
              onChange={(e) => setNewOffer({ ...newOffer, buyer_name: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              required
              placeholder="Offer Amount ($)"
              value={newOffer.offer_amount}
              onChange={(e) => setNewOffer({ ...newOffer, offer_amount: Number(e.target.value) })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <div className="sm:col-span-3 flex justify-end">
              <button type="submit" className="btn-amethyst px-5 py-2 rounded-xl text-xs font-semibold">
                Submit Offer Record
              </button>
            </div>
          </form>
        )}

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {offers.map((o) => (
            <div key={o.id} className="dashboard-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-xs text-[#E2C792]">
                  {o.code} • {o.property_code}
                </span>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30">
                  {o.status}
                </span>
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">{o.property_title}</h3>
                <p className="text-xs text-white/55 mt-0.5">Buyer: {o.buyer_name}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-black/30 text-xs">
                <div>
                  <p className="text-white/40 text-[10px]">Offer Bid</p>
                  <p className="font-bold text-white mt-0.5">{formatCurrency(o.offer_amount)}</p>
                </div>
                <div>
                  <p className="text-white/40 text-[10px]">Asking Price</p>
                  <p className="text-white/75 mt-0.5">{formatCurrency(o.asking_price)}</p>
                </div>
              </div>
              {o.notes && <p className="text-xs text-white/55">{o.notes}</p>}
              <div className="flex items-center gap-2 pt-1">
                {(['Accepted', 'Countered', 'Declined'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/offers/${o.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: st }),
                      });
                      notify('Offer Updated', `${o.code} marked ${st}.`, 'success');
                      loadModule();
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                      o.status === st
                        ? 'bg-purple-600 text-white border-purple-400'
                        : 'bg-white/[0.04] border-white/10 text-white/70 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- AGREEMENTS ----------------
  if (activeTab === 'agreements') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-semibold text-white">Agreements &amp; Deeds</h1>
            <p className="text-xs text-white/50">Purchase deeds, architectural retainers, and exclusive mandates</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="btn-amethyst rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Draft Agreement
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest('/api/agreements', { method: 'POST', body: JSON.stringify(newAgr) });
              notify('Agreement Drafted', `${newAgr.title} saved to legal ledger.`, 'success');
              loadModule();
            }}
            className="dashboard-card rounded-2xl p-5 grid sm:grid-cols-3 gap-3"
          >
            <input
              required
              placeholder="Agreement Title *"
              value={newAgr.title}
              onChange={(e) => setNewAgr({ ...newAgr, title: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              required
              placeholder="Counterparty *"
              value={newAgr.party_name}
              onChange={(e) => setNewAgr({ ...newAgr, party_name: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              placeholder="Contract Value ($)"
              value={newAgr.value}
              onChange={(e) => setNewAgr({ ...newAgr, value: Number(e.target.value) })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <div className="sm:col-span-3 flex justify-end">
              <button type="submit" className="btn-amethyst px-5 py-2 rounded-xl text-xs font-semibold">
                Create Draft
              </button>
            </div>
          </form>
        )}

        <div className="dashboard-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/45 bg-white/[0.02]">
                <th className="py-3.5 px-4">Code &amp; Title</th>
                <th className="py-3.5 px-3">Type</th>
                <th className="py-3.5 px-3">Counterparty</th>
                <th className="py-3.5 px-3">Value</th>
                <th className="py-3.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {agreements.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.03]">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-white">{a.title}</p>
                    <p className="font-mono-tech text-[10px] text-[#E2C792]">
                      {a.code} {a.property_code && `• ${a.property_code}`}
                    </p>
                  </td>
                  <td className="py-3.5 px-3 text-white/70">{a.type}</td>
                  <td className="py-3.5 px-3 text-white/85">{a.party_name}</td>
                  <td className="py-3.5 px-3 font-mono-tech text-white">{formatCurrency(a.value)}</td>
                  <td className="py-3.5 px-4 text-right">
                    <select
                      value={a.status}
                      onChange={async (e) => {
                        await apiRequest(`/api/agreements/${a.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        notify('Agreement Updated', `${a.code} set to ${e.target.value}.`, 'success');
                        loadModule();
                      }}
                      className="rounded-lg bg-[#1C122A] border border-purple-400/30 px-2.5 py-1 text-xs text-white"
                    >
                      {['Draft', 'Sent', 'Signed', 'Archived'].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ---------------- CALENDAR ----------------
  if (activeTab === 'calendar') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-semibold text-white">Executive Calendar</h1>
            <p className="text-xs text-white/50">Private twilight viewings, material reviews &amp; closings</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="btn-amethyst rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Schedule Viewing
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest('/api/calendar', { method: 'POST', body: JSON.stringify(newEvent) });
              notify('Event Scheduled', `${newEvent.title} added to calendar.`, 'success');
              loadModule();
            }}
            className="dashboard-card rounded-2xl p-5 grid sm:grid-cols-3 gap-3"
          >
            <input
              required
              placeholder="Appointment Title *"
              value={newEvent.title}
              onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              type="date"
              required
              value={newEvent.date_str}
              onChange={(e) => setNewEvent({ ...newEvent, date_str: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              type="time"
              value={newEvent.time_str}
              onChange={(e) => setNewEvent({ ...newEvent, time_str: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Client Name"
              value={newEvent.client_name}
              onChange={(e) => setNewEvent({ ...newEvent, client_name: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Location"
              value={newEvent.location}
              onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <button type="submit" className="btn-amethyst px-5 py-2 rounded-xl text-xs font-semibold">
              Confirm Slot
            </button>
          </form>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          {events.map((ev) => (
            <div key={ev.id} className="dashboard-card rounded-2xl p-5 flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-purple-600/20 border border-purple-400/30 flex flex-col items-center justify-center shrink-0">
                <CalIcon className="w-4 h-4 text-purple-300" />
                <span className="font-mono-tech text-[10px] text-[#E2C792] mt-0.5">{ev.time_str}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-purple-300">
                    {ev.event_type} • {ev.date_str}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/calendar/${ev.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({
                          status: ev.status === 'Completed' ? 'Scheduled' : 'Completed',
                        }),
                      });
                      loadModule();
                    }}
                    className={`text-[10px] px-2.5 py-0.5 rounded-full border ${
                      ev.status === 'Completed'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                        : 'bg-white/[0.06] text-white/75 border-white/10 hover:border-emerald-400'
                    }`}
                  >
                    {ev.status === 'Completed' ? '✓ Completed' : 'Mark Done'}
                  </button>
                </div>
                <h3 className="text-sm font-semibold text-white mt-1">{ev.title}</h3>
                <p className="text-xs text-white/55 mt-0.5">
                  {ev.client_name} — {ev.location}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- ACTIVITIES ----------------
  if (activeTab === 'activities') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-display font-semibold text-white">Activity Audit Stream</h1>
          <p className="text-xs text-white/50">Complete chronological ledger of all studio &amp; portfolio events</p>
        </div>
        <div className="dashboard-card rounded-2xl p-5 space-y-3">
          {activities.map((a) => (
            <div
              key={a.id}
              className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.025] border border-white/[0.06]"
            >
              <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-300 flex items-center justify-center shrink-0">
                <ActIcon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-white">{a.title}</p>
                  {a.entity_ref && (
                    <span className="font-mono-tech text-[10px] px-2 py-0.5 rounded bg-white/10 text-[#E2C792]">
                      {a.entity_ref}
                    </span>
                  )}
                </div>
                <p className="text-xs text-white/60 mt-0.5">{a.detail}</p>
                <p className="text-[10px] text-white/35 mt-1">
                  {a.actor_name} • {new Date(a.created_at).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- CONTACTS & BROKERS ----------------
  if (activeTab === 'contacts' || activeTab === 'brokers') {
    const isBrokers = activeTab === 'brokers';
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-semibold text-white">
              {isBrokers ? 'Brokers & External Agents' : 'Contacts & Organizations'}
            </h1>
            <p className="text-xs text-white/50">
              {isBrokers
                ? 'Vetted global luxury real estate partner network'
                : 'Private clients, family offices, and institutional counterparties'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="btn-amethyst rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add {isBrokers ? 'Broker' : 'Contact'}
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest('/api/contacts', {
                method: 'POST',
                body: JSON.stringify({
                  ...newContact,
                  role_type: isBrokers ? 'Broker' : 'Client',
                }),
              });
              notify('Directory Updated', `${newContact.name} saved.`, 'success');
              loadModule();
            }}
            className="dashboard-card rounded-2xl p-5 grid sm:grid-cols-3 gap-3"
          >
            <input
              required
              placeholder="Full Name *"
              value={newContact.name}
              onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Organization / Brokerage"
              value={newContact.organization}
              onChange={(e) => setNewContact({ ...newContact, organization: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              required
              type="email"
              placeholder="Email *"
              value={newContact.email}
              onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Phone"
              value={newContact.phone}
              onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="City / Hub"
              value={newContact.location}
              onChange={(e) => setNewContact({ ...newContact, location: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <button type="submit" className="btn-amethyst px-5 py-2 rounded-xl text-xs font-semibold">
              Save Entry
            </button>
          </form>
        )}

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {contacts.map((c) => (
            <div key={c.id} className="dashboard-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-600/25 border border-purple-400/30 flex items-center justify-center text-[#E2C792]">
                    {isBrokers ? <Handshake className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{c.name}</h3>
                    <p className="text-[11px] text-white/55">{c.organization || c.role_type}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/contacts/${c.id}`, { method: 'DELETE' });
                    loadModule();
                  }}
                  className="text-white/30 hover:text-rose-400 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-xs text-white/65 space-y-1">
                <p>{c.email}</p>
                <p className="text-white/45">
                  {c.phone} • {c.location}
                </p>
              </div>
              <div className="pt-2 border-t border-white/[0.07] flex items-center justify-between text-xs">
                <span className="text-purple-300">{c.role_type}</span>
                <span className="font-mono-tech text-[#E2C792]">
                  {formatCurrency(c.portfolio_value, true)} Volume
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- CAMPAIGNS ----------------
  if (activeTab === 'campaigns') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-semibold text-white">Luxury Campaigns</h1>
            <p className="text-xs text-white/50">Editorial placements, private family office showcases &amp; conversion ROI</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="btn-amethyst rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> New Campaign
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest('/api/campaigns', { method: 'POST', body: JSON.stringify(newCampaign) });
              notify('Campaign Scheduled', `${newCampaign.name} launched.`, 'success');
              loadModule();
            }}
            className="dashboard-card rounded-2xl p-5 grid sm:grid-cols-4 gap-3"
          >
            <input
              required
              placeholder="Campaign Name *"
              value={newCampaign.name}
              onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
              className="sm:col-span-2 rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Channel"
              value={newCampaign.channel}
              onChange={(e) => setNewCampaign({ ...newCampaign, channel: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <button type="submit" className="btn-amethyst px-5 py-2 rounded-xl text-xs font-semibold">
              Launch
            </button>
          </form>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          {campaigns.map((cp) => (
            <div key={cp.id} className="dashboard-card rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-600/20 text-purple-300 flex items-center justify-center">
                    <Megaphone className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{cp.name}</h3>
                    <p className="text-xs text-white/50">{cp.channel}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const nextStatus = cp.status === 'Active' ? 'Paused' : 'Active';
                    await apiRequest(`/api/campaigns/${cp.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ status: nextStatus }),
                    });
                    loadModule();
                  }}
                  className="text-[11px] px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-200 hover:bg-purple-600"
                >
                  {cp.status}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-black/30 text-xs">
                <div>
                  <p className="text-white/40 text-[10px]">Reach</p>
                  <p className="font-semibold text-white">{cp.audience_size.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-white/40 text-[10px]">Leads</p>
                  <p className="font-semibold text-[#E2C792]">{cp.leads_generated}</p>
                </div>
                <div>
                  <p className="text-white/40 text-[10px]">Budget</p>
                  <p className="font-semibold text-white">{formatCurrency(cp.budget)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- DOCUMENTS ----------------
  if (activeTab === 'documents') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-semibold text-white">Document Vault</h1>
            <p className="text-xs text-white/50">Architectural blueprints, material dossiers, valuations &amp; deeds</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="btn-amethyst rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Register Document
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest('/api/documents', { method: 'POST', body: JSON.stringify(newDoc) });
              notify('Document Vaulted', `${newDoc.title} added.`, 'success');
              loadModule();
            }}
            className="dashboard-card rounded-2xl p-5 grid sm:grid-cols-4 gap-3"
          >
            <input
              required
              placeholder="Document Title *"
              value={newDoc.title}
              onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
              className="sm:col-span-2 rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Category"
              value={newDoc.category}
              onChange={(e) => setNewDoc({ ...newDoc, category: e.target.value })}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white"
            />
            <button type="submit" className="btn-amethyst px-5 py-2 rounded-xl text-xs font-semibold">
              Add to Vault
            </button>
          </form>
        )}

        <div className="dashboard-card rounded-2xl divide-y divide-white/[0.06]">
          {documents.map((doc) => (
            <div key={doc.id} className="p-4 flex items-center justify-between gap-4 hover:bg-white/[0.03]">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#C9A96E]/15 border border-[#C9A96E]/30 text-[#E2C792] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{doc.title}</p>
                  <p className="text-[11px] text-white/45">
                    {doc.category} • {doc.file_type} ({doc.file_size}) • Linked: {doc.linked_ref} • By {doc.uploaded_by}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/documents/${doc.id}`, { method: 'DELETE' });
                  loadModule();
                }}
                className="p-2 rounded-lg text-white/40 hover:text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- SETTINGS & USER MANAGEMENT ----------------
  if (activeTab === 'settings') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-semibold text-white">Workspace Settings &amp; Users</h1>
          <p className="text-xs text-white/50">Role-based access control, soundscape configuration, and security status</p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 dashboard-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-400" />
                <h2 className="text-sm font-semibold text-white">Team &amp; User Management</h2>
              </div>
              <span className="text-[11px] font-mono-tech text-[#E2C792]">
                Your Role: {user?.role.toUpperCase()}
              </span>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {users.map((u) => (
                <div key={u.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-purple-600/30 border border-purple-400/40 flex items-center justify-center text-xs font-semibold text-white">
                      {u.avatar}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{u.name}</p>
                      <p className="text-[11px] text-white/50">
                        {u.email} • {u.title}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      disabled={user?.role !== 'admin'}
                      onChange={async (e) => {
                        try {
                          await apiRequest(`/api/users/${u.id}/role`, {
                            method: 'PATCH',
                            body: JSON.stringify({ role: e.target.value }),
                          });
                          notify('Role Updated', `${u.name} updated to ${e.target.value}.`, 'success');
                          loadModule();
                        } catch (err) {
                          notify('Permission Denied', (err as Error).message, 'error');
                        }
                      }}
                      className="rounded-lg bg-[#1A1128] border border-white/12 px-2.5 py-1.5 text-xs text-white disabled:opacity-50"
                    >
                      <option value="admin">Admin</option>
                      <option value="agent">Agent</option>
                      <option value="client">Client</option>
                    </select>
                    {user?.role === 'admin' && u.id !== user.id && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/api/users/${u.id}`, { method: 'DELETE' });
                          loadModule();
                        }}
                        className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 dashboard-card rounded-2xl p-6 space-y-5">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C9A96E]" /> Acoustic Preferences
            </h2>
            <p className="text-xs text-white/60 leading-relaxed">
              Toggle subtle architectural harmonics and ambient background music across both the
              public showcase and executive dashboard. Preferences persist locally.
            </p>
            <SoundControl tone="purple" />

            <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-white/60">
              <p className="flex items-center gap-2 text-emerald-300">
                <CheckCircle2 className="w-4 h-4" /> JWT Signed Session Active
              </p>
              <p className="flex items-center gap-2 text-emerald-300">
                <CheckCircle2 className="w-4 h-4" /> Persistent SQLite Storage Connected
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- HELP ----------------
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-semibold text-white">Executive Help Center</h1>
        <p className="text-xs text-white/50">Platform workflows, keyboard shortcuts &amp; technical support</p>
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        <div className="dashboard-card rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-purple-400" /> Keyboard Shortcuts &amp; Power Tools
          </h2>
          <ul className="space-y-2.5 text-xs text-white/70">
            <li className="flex items-center justify-between">
              <span>Global Command Search</span>
              <kbd className="px-2 py-0.5 rounded bg-white/10 font-mono-tech text-[#E2C792]">⌘K / Ctrl+K</kbd>
            </li>
            <li className="flex items-center justify-between">
              <span>Bulk Property Actions</span>
              <span className="text-white/50">Tick card checkboxes → Bulk Action</span>
            </li>
            <li className="flex items-center justify-between">
              <span>Direct Image Upload</span>
              <span className="text-white/50">Add/Edit Property → Upload Image File</span>
            </li>
            <li className="flex items-center justify-between">
              <span>Export Portfolio</span>
              <span className="text-white/50">Properties → Export CSV</span>
            </li>
          </ul>
        </div>
        <div className="dashboard-card rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#C9A96E]" /> Studio Concierge &amp; Architecture Support
          </h2>
          <p className="text-xs text-white/65 leading-relaxed">
            Every property, project, offer, lead, and message inside Aurelia OS is persisted in the
            local SQLite database and synced live with the public luxury website. Need custom
            enterprise SSO or MLS integration? Reach our engineering desk at{' '}
            <span className="text-[#E2C792]">platform@aurelia-atelier.com</span>.
          </p>
        </div>
      </div>
    </div>
  );
};
