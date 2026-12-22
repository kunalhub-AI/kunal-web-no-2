import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  Download,
  MessageCircle,
  Lock,
  Loader2,
  AlertTriangle,
  FileText,
} from 'lucide-react';
import { Navbar } from '../components/home/Navbar';
import { apiRequest, formatCurrency } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { useToast } from '../context/ToastContext';
import { useSound } from '../context/SoundContext';
import type { Property, PropertyBooking } from '../types';

export const PropertyBookingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { bookingPercentage } = useMarketplace();
  const { notify } = useToast();
  const { playBookingConfirm, playClick } = useSound();

  const [property, setProperty] = useState<Property | null>(null);
  const [livePct, setLivePct] = useState<number>(bookingPercentage);
  const [loading, setLoading] = useState(true);

  const [step, setStep] = useState<'form' | 'payment' | 'confirmed'>('form');
  const [pendingBooking, setPendingBooking] = useState<PropertyBooking | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<PropertyBooking | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    customer_name: user?.name || '',
    phone: user?.phone || '',
    whatsapp: user?.whatsapp || user?.phone || '',
    email: user?.email || '',
    address: user?.address || '',
    city: user?.city || '',
    state: user?.state || '',
    pin_code: user?.pin_code || '',
    notes: '',
    consent_accepted: false,
  });

  const [paymentMethod, setPaymentMethod] = useState<'Card Escrow' | 'Wire / ACH Escrow' | 'NetBanking / UPI Escrow'>('Card Escrow');
  const [cardLast4, setCardLast4] = useState('4242');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiRequest<{ property: Property; booking_percentage: number }>(`/api/properties/${id}`)
      .then((res) => {
        setProperty(res.property);
        if (res.booking_percentage) setLivePct(res.booking_percentage);
        document.title = `Reserve ${res.property.title} (${res.property.code}) | AURELIA Booking`;
      })
      .catch(() => setProperty(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        customer_name: f.customer_name || user.name || '',
        email: f.email || user.email || '',
        phone: f.phone || user.phone || '',
        whatsapp: f.whatsapp || user.whatsapp || user.phone || '',
        address: f.address || user.address || '',
        city: f.city || user.city || '',
        state: f.state || user.state || '',
        pin_code: f.pin_code || user.pin_code || '',
      }));
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070914] text-white">
        <Navbar />
        <div className="max-w-5xl mx-auto px-6 pt-32 h-96 animate-pulse rounded-3xl bg-white/[0.04]" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-[#070914] text-white flex flex-col items-center justify-center p-6 space-y-4">
        <Navbar />
        <h1 className="font-serif-editorial text-4xl text-[#E2C792]">Property Unavailable for Booking</h1>
        <Link to="/marketplace" className="btn-gold rounded-full px-6 py-3 text-xs font-semibold">
          Browse Available Properties
        </Link>
      </div>
    );
  }

  const bookingAmount = Math.round((property.price * livePct) / 100);
  const remainingAmount = property.price - bookingAmount;

  const handleCreatePendingBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.consent_accepted) {
      setError('Please review and accept the Booking Terms, Refund Policy, and Cancellation Conditions.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ booking: PropertyBooking }>('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          property_id: property.id,
          ...form,
        }),
      });
      setPendingBooking(res.booking);
      setStep('payment');
      playClick();
      notify('Booking Draft Locked', `Booking ID ${res.booking.booking_code} awaits server-verified payment.`, 'info');
    } catch (err) {
      setError((err as Error).message || 'Could not initialize booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmServerPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingBooking) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ booking: PropertyBooking }>(
        `/api/bookings/${pendingBooking.id}/confirm-payment`,
        {
          method: 'POST',
          body: JSON.stringify({
            payment_method: paymentMethod,
            card_last4: cardLast4,
            confirmed_amount: pendingBooking.booking_amount,
          }),
        }
      );
      setConfirmedBooking(res.booking);
      setStep('confirmed');
      playBookingConfirm();
      notify(
        'Booking Payment Verified!',
        `Booking ${res.booking.booking_code} confirmed with server receipt ${res.booking.payment_reference}.`,
        'success'
      );
    } catch (err) {
      setError((err as Error).message || 'Server payment verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const downloadReceipt = (b: PropertyBooking) => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Booking Receipt — ${b.booking_code}</title>
      <style>body{font-family:Inter,Arial,sans-serif;background:#0a0c18;color:#f8f5ef;padding:40px;max-width:780px;margin:auto}
      .card{border:1px solid #c9a96e55;border-radius:16px;padding:28px;background:#121528}
      .gold{color:#e2c792} table{width:100%;border-collapse:collapse;margin:18px 0}
      td{padding:10px 6px;border-bottom:1px solid #ffffff1a;font-size:13px} td:last-child{text-align:right;font-weight:600}</style></head>
      <body><div class="card">
        <p class="gold" style="letter-spacing:3px;font-size:11px;margin:0">AURELIA LUXURY REAL ESTATE OS — OFFICIAL BOOKING RECEIPT</p>
        <h1 style="margin:8px 0 4px">Booking ID: ${b.booking_code}</h1>
        <p style="opacity:.7;font-size:13px">Payment Reference: ${b.payment_reference} • Status: ${b.payment_status} (${b.booking_status})</p>
        <table>
          <tr><td>Property Name &amp; ID</td><td>${b.property_title} (${b.property_code})</td></tr>
          <tr><td>Property Type</td><td>${b.property_type}</td></tr>
          <tr><td>Property Location</td><td>${b.property_location}</td></tr>
          <tr><td>Customer Full Name</td><td>${b.customer_name}</td></tr>
          <tr><td>Email / Phone / WhatsApp</td><td>${b.email} • ${b.phone} • ${b.whatsapp}</td></tr>
          <tr><td>Customer Address</td><td>${b.address}, ${b.city}, ${b.state} - ${b.pin_code}</td></tr>
          <tr><td>Total Property Price</td><td>${formatCurrency(b.total_price)}</td></tr>
          <tr><td>Booking Deposit (${b.booking_percentage}%) — PAID</td><td class="gold">${formatCurrency(b.booking_amount)}</td></tr>
          <tr><td>Remaining Balance Payable at Deed</td><td>${formatCurrency(b.remaining_amount)}</td></tr>
          <tr><td>Verified Payment Method</td><td>${b.payment_method}</td></tr>
        </table>
        <p style="font-size:11px;opacity:.65;line-height:1.6">Terms &amp; Refund Policy: The ${b.booking_percentage}% reservation deposit is a configurable booking default held in escrow subject to title verification and formal purchase deed execution. Cancellations within 7 business days qualify for escrow review under AURELIA Cancellation Policy.</p>
      </div></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AURELIA-Booking-Receipt-${b.booking_code}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#070914] text-[#FAF6F0] pb-24">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-28 sm:pt-32 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to={`/property/${property.id}`}
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#E2C792] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to {property.title}
            </Link>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl font-medium mt-2">
              Property Reservation &amp; Booking
            </h1>
            <p className="text-xs sm:text-sm text-white/60 mt-1">
              Dedicated property booking workflow (separate from private design consultations)
            </p>
          </div>

          {/* Step Indicator */}
          <div className="inline-flex items-center gap-2 rounded-2xl bg-[#101225] p-2 border border-white/10 text-xs">
            {[
              ['form', '1. Customer Details'],
              ['payment', '2. Secure Escrow Payment'],
              ['confirmed', '3. Receipt & Confirmation'],
            ].map(([s, label]) => (
              <span
                key={s}
                className={`px-3 py-1.5 rounded-xl font-medium ${
                  step === s ? 'bg-[#C9A96E] text-black font-semibold' : 'text-white/50'
                }`}
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          {/* Left Form / Payment / Receipt */}
          <div className="lg:col-span-8">
            {step === 'form' && (
              <form onSubmit={handleCreatePendingBooking} className="dashboard-card rounded-3xl p-6 sm:p-8 space-y-5">
                <div className="border-b border-white/10 pb-4">
                  <h2 className="font-serif-editorial text-2xl text-white">Customer Reservation Details</h2>
                  <p className="text-xs text-white/55 mt-0.5">
                    We never collect unnecessary sensitive government ID documents during reservation.
                  </p>
                </div>

                {error && (
                  <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs text-rose-200">
                    {error}
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Full Name *</label>
                    <input
                      required
                      value={form.customer_name}
                      onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                      placeholder="Aarav Mehta"
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Gmail / Email Address *</label>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="aarav.mehta@gmail.com"
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Phone Number *</label>
                    <input
                      required
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+1 (415) 555-0192"
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">WhatsApp Number *</label>
                    <input
                      required
                      type="tel"
                      value={form.whatsapp}
                      onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                      placeholder="+14155550192"
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Current Residential Address *</label>
                  <input
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Street, Apartment / Villa No."
                    className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">City *</label>
                    <input
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="San Francisco"
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">State *</label>
                    <input
                      required
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      placeholder="California"
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">PIN / Postal Code *</label>
                    <input
                      required
                      value={form.pin_code}
                      onChange={(e) => setForm({ ...form, pin_code: e.target.value })}
                      placeholder="94109"
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                {/* Transparent Booking Terms, Refund & Cancellation Policy */}
                <div className="rounded-2xl p-4 bg-black/35 border border-[#C9A96E]/25 space-y-2.5 text-xs text-white/70">
                  <p className="font-semibold text-[#E2C792] flex items-center gap-1.5">
                    <FileText className="w-4 h-4" /> Booking Terms, Refund &amp; Cancellation Conditions
                  </p>
                  <p>
                    • <strong>Configurable Reservation Deposit ({livePct}%):</strong> Your reservation amount of{' '}
                    <strong className="text-white">{formatCurrency(bookingAmount)}</strong> ({livePct}% of {formatCurrency(property.price)}) is a configurable default held toward allocation and is not an automatic legal conveyance deed.
                  </p>
                  <p>
                    • <strong>Remaining Balance ({100 - livePct}%):</strong> {formatCurrency(remainingAmount)} is payable strictly per the signed Sale / Purchase Agreement timeline after title verification.
                  </p>
                  <p>
                    • <strong>Refund &amp; Cancellation Policy:</strong> Free cancellation review within 7 calendar days prior to deed execution. Approved refunds return to the original payment source within 7–10 business days.
                  </p>
                  <label className="flex items-start gap-2.5 pt-2 text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.consent_accepted}
                      onChange={(e) => setForm({ ...form, consent_accepted: e.target.checked })}
                      className="mt-1 accent-[#C9A96E]"
                    />
                    <span>
                      I confirm the final booking amount of <strong>{formatCurrency(bookingAmount)}</strong>, understand the configurable {livePct}% deposit notice, and accept the Booking Terms, Refund Policy, and Cancellation Policy.
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-gold w-full rounded-2xl py-4 text-xs sm:text-sm font-bold uppercase tracking-[0.2em] flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                  <span>Continue to Secure Payment ({formatCurrency(bookingAmount)})</span>
                </button>
              </form>
            )}

            {step === 'payment' && pendingBooking && (
              <form onSubmit={handleConfirmServerPayment} className="dashboard-card rounded-3xl p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <span className="font-mono-tech text-xs text-purple-300">
                      Booking Ref: {pendingBooking.booking_code} • Status: {pendingBooking.payment_status}
                    </span>
                    <h2 className="font-serif-editorial text-3xl text-white mt-1">
                      Server-Verified Escrow Payment Gateway
                    </h2>
                  </div>
                  <ShieldCheck className="w-8 h-8 text-emerald-400" />
                </div>

                {error && (
                  <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs text-rose-200">
                    {error}
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-start gap-3 text-xs text-amber-100">
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <p>
                    Final payable deposit: <strong>{formatCurrency(pendingBooking.booking_amount)}</strong> ({pendingBooking.booking_percentage}%). Your booking will ONLY be marked Paid after server-side amount verification.
                  </p>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  {(['Card Escrow', 'Wire / ACH Escrow', 'NetBanking / UPI Escrow'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`p-3.5 rounded-2xl text-xs font-semibold border transition-all text-left ${
                        paymentMethod === m
                          ? 'bg-purple-600/30 border-purple-400 text-white'
                          : 'bg-black/35 border-white/12 text-white/65 hover:text-white'
                      }`}
                    >
                      <CreditCard className="w-4 h-4 mb-2 text-[#E2C792]" />
                      {m}
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-1">
                      Account / Card Last 4 Digits
                    </label>
                    <input
                      required
                      maxLength={4}
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, ''))}
                      className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm font-mono-tech text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-1">
                      Verified Amount Due
                    </label>
                    <input
                      readOnly
                      value={formatCurrency(pendingBooking.booking_amount)}
                      className="w-full rounded-xl bg-black/60 border border-[#C9A96E]/40 px-3.5 py-2.5 text-sm font-mono-tech text-[#E2C792]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    className="rounded-2xl px-5 py-3.5 text-xs border border-white/15 text-white/75"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-amethyst flex-1 rounded-2xl py-3.5 px-6 text-xs sm:text-sm font-bold uppercase tracking-[0.18em] flex items-center justify-center gap-2"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                    <span>Authorize &amp; Verify {formatCurrency(pendingBooking.booking_amount)}</span>
                  </button>
                </div>
              </form>
            )}

            {step === 'confirmed' && confirmedBooking && (
              <div className="dashboard-card rounded-3xl p-7 sm:p-10 space-y-6 text-center">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1.5">
                  <span className="inline-block font-mono-tech text-xs px-3.5 py-1 rounded-full bg-[#C9A96E]/20 text-[#E2C792] border border-[#C9A96E]/40">
                    Unique Booking ID: {confirmedBooking.booking_code}
                  </span>
                  <h2 className="font-serif-editorial text-4xl text-white">
                    Property Reservation Confirmed!
                  </h2>
                  <p className="text-xs text-white/65">
                    Server Payment Ref: <strong className="font-mono-tech text-emerald-300">{confirmedBooking.payment_reference}</strong> • Email Confirmation Sent to {confirmedBooking.email}
                  </p>
                </div>

                <div className="text-left rounded-2xl p-5 bg-black/40 border border-white/10 grid sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-white/45 text-[10px]">Property Reserved</p>
                    <p className="font-semibold text-white">{confirmedBooking.property_title} ({confirmedBooking.property_code})</p>
                  </div>
                  <div>
                    <p className="text-white/45 text-[10px]">Customer</p>
                    <p className="font-semibold text-white">{confirmedBooking.customer_name}</p>
                  </div>
                  <div>
                    <p className="text-white/45 text-[10px]">Booking Deposit Paid ({confirmedBooking.booking_percentage}%)</p>
                    <p className="font-bold text-[#E2C792] font-mono-tech">{formatCurrency(confirmedBooking.booking_amount)}</p>
                  </div>
                  <div>
                    <p className="text-white/45 text-[10px]">Remaining Balance</p>
                    <p className="font-semibold text-white font-mono-tech">{formatCurrency(confirmedBooking.remaining_amount)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => downloadReceipt(confirmedBooking)}
                    className="btn-gold rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-widest inline-flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Download Booking Receipt
                  </button>
                  <a
                    href={`https://wa.me/${confirmedBooking.whatsapp.replace(/[^\d]/g, '') || '13105550194'}?text=${encodeURIComponent(
                      `AURELIA Booking Confirmation: ID ${confirmedBooking.booking_code} for ${confirmedBooking.property_title} (${confirmedBooking.property_code}). Deposit Paid: ${formatCurrency(confirmedBooking.booking_amount)}.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-widest bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 inline-flex items-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" /> WhatsApp Notification
                  </a>
                  <Link
                    to="/account"
                    className="rounded-full px-6 py-3 text-xs uppercase tracking-widest border border-white/15 text-white/80 hover:border-[#C9A96E]"
                  >
                    View in Customer Portal
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Right Live Calculation Breakdown */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="dashboard-card rounded-3xl overflow-hidden">
              <img src={property.images[0]} alt={property.title} className="h-44 w-full object-cover" />
              <div className="p-5 space-y-4">
                <div>
                  <span className="font-mono-tech text-[11px] text-[#E2C792]">
                    {property.code} • {property.category}
                  </span>
                  <h3 className="font-serif-editorial text-2xl text-white mt-0.5">{property.title}</h3>
                  <p className="text-xs text-white/55 mt-1">{property.location}</p>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-white/10 text-xs">
                  <div className="flex justify-between">
                    <span className="text-white/60">Total Property Price</span>
                    <span className="font-semibold text-white font-mono-tech">{formatCurrency(property.price)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/60">Booking Percentage</span>
                    <span className="font-semibold text-purple-300 font-mono-tech">{livePct}% (Configurable)</span>
                  </div>
                  <div className="flex justify-between p-3 rounded-xl bg-[#C9A96E]/15 border border-[#C9A96E]/35">
                    <span className="font-semibold text-[#E2C792]">Booking Amount Due</span>
                    <span className="font-bold text-[#E2C792] font-mono-tech text-sm">
                      {formatCurrency(bookingAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/60">Remaining Balance</span>
                    <span className="font-semibold text-white font-mono-tech">{formatCurrency(remainingAmount)}</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
