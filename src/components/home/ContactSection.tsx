import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  Phone,
  Building2,
  Send,
  MessageCircle,
  CheckCircle2,
  Loader2,
  ExternalLink,
  Play,
  LayoutDashboard,
  Calendar,
  Clock,
  GraduationCap,
  HeartPulse,
  Train,
  Landmark,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';
import { MagneticButton } from '../ui/MagneticButton';
import { BrandLogo } from '../ui/BrandLogo';

interface ContactSectionProps {
  preselectedInterest?: string;
  onReplayIntro: () => void;
}

/**
 * ZERO MAPS — Complete Address, Locality, Landmarks, Schools, Hospitals,
 * Transportation & Facility Distances for every Global Aurelia Atelier Hub.
 */
const STUDIO_OFFICES = [
  {
    city: 'Beverly Hills',
    locality: 'Golden Triangle / Wilshire Corridor',
    address: '9450 Wilshire Blvd, Penthouse Suite 900, Beverly Hills, CA 90212',
    phone: '+1 (310) 555-0194',
    neighborhood:
      'Situated in the heart of Beverly Hills’ architectural and luxury advisory corridor, steps from Rodeo Drive galleries and private banking institutions.',
    landmarks: ['Rodeo Drive Luxury Promenade (0.6 km)', 'Beverly Gardens Park (0.9 km)'],
    schoolsHospitals: ['Cedars-Sinai Medical Center (3.2 km)', 'Beverly Hills Preparatory Academy (1.8 km)'],
    transit: ['Wilshire Purple Line Station (1.4 km)', 'Van Nuys Private Aviation Jet Center (22 min)', 'LAX International Airport (28 min)'],
  },
  {
    city: 'London',
    locality: 'Mayfair, Westminster',
    address: '24 Mount Street, Mayfair, London W1K 2TH, United Kingdom',
    phone: '+44 20 7946 0821',
    neighborhood:
      'Historic Mayfair townhouse atelier surrounded by heritage architecture, private member clubs, and European art houses.',
    landmarks: ['Grosvenor Square Gardens (0.3 km)', 'Bond Street Luxury Quarter (0.5 km)'],
    schoolsHospitals: ['The London Clinic, Harley Street (1.6 km)', 'Westminster International School (2.4 km)'],
    transit: ['Bond Street Elizabeth Line (0.5 km)', 'Farnborough Private Jet Terminal (45 min)', 'Heathrow Airport (38 min)'],
  },
  {
    city: 'Zurich',
    locality: 'Kreis 1 / Bahnhofstrasse',
    address: 'Bahnhofstrasse 42, 8001 Zürich, Switzerland',
    phone: '+41 44 580 12 90',
    neighborhood:
      'Discreet Swiss private banking and architectural hub overlooking Lake Zurich’s promenade and historic guild quarters.',
    landmarks: ['Paradeplatz Financial Square (0.4 km)', 'Lake Zurich Promenade (0.8 km)'],
    schoolsHospitals: ['University Hospital Zurich (1.7 km)', 'Zurich International School (4.1 km)'],
    transit: ['Zürich Hauptbahnhof Express Rail (0.7 km)', 'Zurich Kloten Private Aviation (18 min)'],
  },
  {
    city: 'Dubai',
    locality: 'DIFC Gate District',
    address: 'DIFC Gate Village 8, Level 14, Downtown Dubai, UAE',
    phone: '+971 4 321 8840',
    neighborhood:
      'Premier Middle East architectural and sovereign real estate advisory center connected to iconic skyline residences.',
    landmarks: ['Museum of the Future (0.9 km)', 'Downtown Boulevard & Burj District (1.8 km)'],
    schoolsHospitals: ['Emirates Specialty Hospital (2.6 km)', 'DIFC Academy & International Schools (1.5 km)'],
    transit: ['Emirates Towers Metro Station (0.4 km)', 'DXB Private Jet Terminal (14 min)'],
  },
];

const TIME_SLOTS = [
  '09:30 AM',
  '11:00 AM',
  '01:30 PM',
  '03:00 PM',
  '04:30 PM',
  '06:00 PM',
];

const CONSULTATION_TYPES = [
  'Residential Interior Design',
  'Commercial Interior Design',
  'Luxury Architecture',
  'Space Planning',
  'Property Consultation',
  'Real Estate Portfolio Advisory',
];

export const ContactSection: React.FC<ContactSectionProps> = ({
  preselectedInterest,
  onReplayIntro,
}) => {
  const { notify } = useToast();
  const { playInteraction, playClick } = useSound();

  const [selectedOffice, setSelectedOffice] = useState(STUDIO_OFFICES[0]);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    current_address: '',
    consultation_type: 'Residential Interior Design',
    preferred_date: '2026-12-26',
    preferred_time: '11:00 AM',
    estimated_investment: '$5M – $10M',
    project_description: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{ code: string; message: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (preselectedInterest) {
      setForm((f) => ({
        ...f,
        consultation_type: preselectedInterest,
        project_description:
          f.project_description ||
          `I would like to schedule a private consultation regarding ${preselectedInterest}.`,
      }));
    }
  }, [preselectedInterest]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.full_name.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!form.email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (form.phone.trim().length < 6) {
      setErrorMsg('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (form.project_description.trim().length < 5) {
      setErrorMsg('Please provide a brief project description.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ consultation: { consultation_code: string }; message: string }>(
        '/api/consultations',
        {
          method: 'POST',
          body: JSON.stringify(form),
        }
      );
      setConfirmation({ code: res.consultation.consultation_code, message: res.message });
      playInteraction();
      notify('Private Consultation Confirmed', res.message, 'success');
    } catch (err) {
      const msg = (err as Error).message || 'Could not schedule consultation.';
      setErrorMsg(msg);
      notify('Booking Error', msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `Hello AURELIA Concierge — I would like to arrange a ${form.consultation_type} private consultation on ${form.preferred_date} at ${form.preferred_time}.`
  );

  return (
    <footer id="contact" className="relative bg-[#070914] text-[#FAF6F0] pt-24 pb-12 overflow-hidden">
      <div
        className="pointer-events-none absolute top-0 right-1/4 w-[36rem] h-[28rem] rounded-full blur-[160px] opacity-15"
        style={{ background: 'radial-gradient(circle, #C9A96E, transparent 70%)' }}
      />

      <div className="relative max-w-[1400px] mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-10 pb-20 border-b border-white/10">
          {/* Left: Structured Location Intelligence (NO MAPS!) + Direct Contact + WhatsApp */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="inline-flex items-center gap-3 mb-3">
                <span className="h-[1px] w-10 bg-[#C9A96E]" />
                <span className="text-[11px] tracking-[0.32em] uppercase text-[#E2C792]">
                  Separate Private Consultation Desk
                </span>
              </div>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl font-medium leading-[1.06]">
                Schedule an Atelier <span className="italic text-gold-gradient">Consultation</span>
              </h2>
              <p className="text-sm text-[#E8DFD1]/68 mt-3 leading-relaxed">
                Dedicated architectural, interior design, and investment advisory scheduling—kept
                strictly separate from our property reservation booking workflow.
              </p>
            </div>

            {/* Direct Contact */}
            <div className="grid sm:grid-cols-2 gap-3">
              <a
                href="mailto:concierge@aurelia-atelier.com"
                className="glass-dark rounded-2xl p-4 hover:border-[#C9A96E]/45 transition-colors flex items-start gap-3"
              >
                <Mail className="w-5 h-5 text-[#C9A96E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-white/45">Private Desk</p>
                  <p className="text-xs font-medium text-[#FAF6F0] mt-0.5 break-all">
                    concierge@aurelia-atelier.com
                  </p>
                </div>
              </a>

              <a
                href={`tel:${selectedOffice.phone.replace(/[^+\d]/g, '')}`}
                className="glass-dark rounded-2xl p-4 hover:border-[#C9A96E]/45 transition-colors flex items-start gap-3"
              >
                <Phone className="w-5 h-5 text-[#C9A96E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-white/45">Direct Studio Line</p>
                  <p className="text-xs font-medium text-[#FAF6F0] mt-0.5">{selectedOffice.phone}</p>
                </div>
              </a>
            </div>

            {/* WhatsApp Concierge */}
            <a
              href={`https://wa.me/13105550194?text=${whatsappText}`}
              target="_blank"
              rel="noreferrer"
              onClick={() => playClick()}
              className="group w-full rounded-2xl p-4 bg-gradient-to-r from-emerald-500/15 to-emerald-600/5 border border-emerald-400/30 hover:border-emerald-400/60 transition-all flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-emerald-200">
                    WhatsApp Private Advisory Concierge
                  </p>
                  <p className="text-xs text-emerald-100/65">
                    Instant studio confirmation &amp; dossier sharing
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-emerald-300 group-hover:translate-x-0.5 transition-transform" />
            </a>

            {/* Structured Studio Location & Neighborhood Card (NO MAP!) */}
            <div className="rounded-3xl p-5 bg-[#101224] border border-white/10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#C9A96E]">
                  Global Atelier Offices
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {STUDIO_OFFICES.map((st) => (
                    <button
                      key={st.city}
                      type="button"
                      onClick={() => {
                        playClick();
                        setSelectedOffice(st);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider transition-all ${
                        selectedOffice.city === st.city
                          ? 'bg-[#C9A96E] text-black font-semibold'
                          : 'bg-white/[0.05] text-white/65 hover:text-white'
                      }`}
                    >
                      {st.city}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-black/35 border border-white/[0.06]">
                  <div className="flex items-start gap-2.5">
                    <Building2 className="w-4 h-4 text-[#C9A96E] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white">
                        Aurelia {selectedOffice.city} — {selectedOffice.locality}
                      </p>
                      <p className="text-white/70 mt-0.5">{selectedOffice.address}</p>
                      <p className="text-white/50 mt-1.5 leading-relaxed">{selectedOffice.neighborhood}</p>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.06]">
                    <p className="text-[10px] uppercase tracking-wider text-[#E2C792] flex items-center gap-1 mb-1">
                      <Landmark className="w-3 h-3" /> Nearby Landmarks
                    </p>
                    {selectedOffice.landmarks.map((l) => (
                      <p key={l} className="text-[11px] text-white/70">• {l}</p>
                    ))}
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.06]">
                    <p className="text-[10px] uppercase tracking-wider text-purple-300 flex items-center gap-1 mb-1">
                      <GraduationCap className="w-3 h-3" /> <HeartPulse className="w-3 h-3" /> Schools &amp; Hospitals
                    </p>
                    {selectedOffice.schoolsHospitals.map((s) => (
                      <p key={s} className="text-[11px] text-white/70">• {s}</p>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.06]">
                  <p className="text-[10px] uppercase tracking-wider text-sky-300 flex items-center gap-1 mb-1">
                    <Train className="w-3 h-3" /> Transportation &amp; Connectivity
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {selectedOffice.transit.map((t) => (
                      <span key={t} className="text-[11px] text-white/70">• {t}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Dedicated Private Consultation Form with Calendar & Time Slots */}
          <div className="lg:col-span-7">
            <div className="rounded-[2rem] p-7 sm:p-10 dashboard-card">
              {confirmation ? (
                <div className="py-10 text-center space-y-5">
                  <div className="w-16 h-16 rounded-full bg-[#C9A96E]/15 border border-[#C9A96E]/40 text-[#E2C792] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <span className="inline-block font-mono-tech text-xs px-3 py-1 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30">
                    Appointment ID: {confirmation.code}
                  </span>
                  <h3 className="font-serif-editorial text-3xl sm:text-4xl text-[#FAF6F0]">
                    Private Consultation Confirmed
                  </h3>
                  <p className="text-sm text-[#E8DFD1]/75 max-w-md mx-auto leading-relaxed">
                    {confirmation.message}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setConfirmation(null)}
                      className="rounded-full px-6 py-2.5 text-xs uppercase tracking-widest border border-white/15 hover:border-[#C9A96E]"
                    >
                      Book Another Appointment
                    </button>
                    <Link
                      to="/marketplace"
                      className="btn-gold rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-widest"
                    >
                      Browse Properties
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                    <div>
                      <h3 className="font-serif-editorial text-2xl sm:text-3xl text-[#FAF6F0]">
                        Book Private Consultation
                      </h3>
                      <p className="text-xs text-white/55 mt-0.5">
                        Select your preferred appointment date, time slot &amp; studio discipline
                      </p>
                    </div>
                    <Link
                      to="/marketplace"
                      className="text-[11px] font-mono-tech px-3 py-1 rounded-full bg-[#C9A96E]/15 text-[#E2C792] border border-[#C9A96E]/30 hover:bg-[#C9A96E]/25"
                    >
                      Looking to Reserve a Property? →
                    </Link>
                  </div>

                  {errorMsg && (
                    <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs text-rose-200">
                      {errorMsg}
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.full_name}
                        onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                        placeholder="Victoria Kensington"
                        className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-[#FAF6F0] placeholder:text-white/30 focus:outline-none focus:border-[#C9A96E]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="victoria@private-office.com"
                        className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-[#FAF6F0] placeholder:text-white/30 focus:outline-none focus:border-[#C9A96E]"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                        Phone / WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+1 (310) 555-0199"
                        className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-[#FAF6F0] placeholder:text-white/30 focus:outline-none focus:border-[#C9A96E]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                        Current Address
                      </label>
                      <input
                        type="text"
                        value={form.current_address}
                        onChange={(e) => setForm({ ...form, current_address: e.target.value })}
                        placeholder="Street, City, Country"
                        className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-[#FAF6F0] placeholder:text-white/30 focus:outline-none focus:border-[#C9A96E]"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                        Consultation Type
                      </label>
                      <select
                        value={form.consultation_type}
                        onChange={(e) => setForm({ ...form, consultation_type: e.target.value })}
                        className="w-full rounded-xl bg-[#130D1B] border border-white/12 px-3.5 py-2.5 text-sm text-[#FAF6F0] focus:outline-none focus:border-[#C9A96E]"
                      >
                        {CONSULTATION_TYPES.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                        Estimated Investment
                      </label>
                      <select
                        value={form.estimated_investment}
                        onChange={(e) => setForm({ ...form, estimated_investment: e.target.value })}
                        className="w-full rounded-xl bg-[#130D1B] border border-white/12 px-3.5 py-2.5 text-sm text-[#FAF6F0] focus:outline-none focus:border-[#C9A96E]"
                      >
                        <option>$1M – $3M</option>
                        <option>$3M – $5M</option>
                        <option>$5M – $10M</option>
                        <option>$10M – $25M</option>
                        <option>$25M+ Trophy Estate</option>
                      </select>
                    </div>
                  </div>

                  {/* Appointment Calendar + Available Time Slots */}
                  <div className="grid sm:grid-cols-12 gap-3.5 items-start">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#C9A96E]" /> Preferred Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={form.preferred_date}
                        onChange={(e) => setForm({ ...form, preferred_date: e.target.value })}
                        className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-[#FAF6F0] focus:outline-none focus:border-[#C9A96E]"
                      />
                    </div>
                    <div className="sm:col-span-7">
                      <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1.5 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#C9A96E]" /> Available Time Slots *
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {TIME_SLOTS.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => {
                              playClick();
                              setForm({ ...form, preferred_time: slot });
                            }}
                            className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all ${
                              form.preferred_time === slot
                                ? 'bg-[#C9A96E] text-black border-[#E2C792] font-semibold'
                                : 'bg-black/35 border-white/12 text-white/75 hover:border-[#C9A96E]/50'
                            }`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                      Project Description *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={form.project_description}
                      onChange={(e) => setForm({ ...form, project_description: e.target.value })}
                      placeholder="Describe your architectural vision, interior scope, or estate portfolio objectives..."
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-[#FAF6F0] placeholder:text-white/30 focus:outline-none focus:border-[#C9A96E] resize-none"
                    />
                  </div>

                  <MagneticButton
                    type="submit"
                    disabled={submitting}
                    className="btn-gold w-full rounded-2xl py-3.5 px-6 text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] inline-flex items-center justify-center gap-2.5 disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Scheduling Appointment...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Confirm Private Consultation</span>
                      </>
                    )}
                  </MagneticButton>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Footer Links & Bottom Bar */}
        <div className="pt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6 pb-8 border-b border-white/[0.07] text-xs text-white/55">
          <div className="space-y-3">
            <BrandLogo variant="gold" subtitle="Luxury Real Estate OS" />
            <p className="leading-relaxed">
              International luxury property marketplace, architectural atelier, and sovereign estate management suite.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#E2C792]">Marketplace</p>
            <div className="flex flex-col gap-1.5">
              <Link to="/buy" className="hover:text-white">Buy Residential Estates</Link>
              <Link to="/rent" className="hover:text-white">Luxury Rentals &amp; Leases</Link>
              <Link to="/commercial" className="hover:text-white">Commercial &amp; Showrooms</Link>
              <Link to="/new-projects" className="hover:text-white">New Launch Projects</Link>
              <Link to="/sell" className="hover:text-[#E2C792]">Sell / List Your Property</Link>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#E2C792]">Tools &amp; Intelligence</p>
            <div className="flex flex-col gap-1.5">
              <Link to="/calculators" className="hover:text-white">Home Loan &amp; EMI Calculator</Link>
              <Link to="/calculators?tab=valuation" className="hover:text-white">Property Valuation Estimator</Link>
              <Link to="/calculators?tab=yield" className="hover:text-white">Rental Yield &amp; ROI Suite</Link>
              <Link to="/compare" className="hover:text-white">Side-by-Side Comparison</Link>
              <Link to="/insights" className="hover:text-white">Real Estate Insights &amp; FAQ</Link>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#E2C792]">Portals</p>
            <div className="flex flex-col gap-1.5">
              <Link to="/account" className="hover:text-white">Customer Account Dashboard</Link>
              <Link to="/dashboard" className="text-purple-300 hover:text-purple-200 inline-flex items-center gap-1.5">
                <LayoutDashboard className="w-3.5 h-3.5" /> Executive Admin Property Suite
              </Link>
              <button
                type="button"
                onClick={onReplayIntro}
                className="text-left inline-flex items-center gap-1.5 hover:text-[#E2C792]"
              >
                <Play className="w-3 h-3" /> Replay 3D Villa Intro
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-[11px] text-white/40">
          <span>© {new Date().getFullYear()} AURELIA Luxury Real Estate &amp; Architecture OS. All rights reserved.</span>
          <span>RERA-Compliant Verified Listings • Transparent Escrow Protocols</span>
        </div>
      </div>
    </footer>
  );
};
