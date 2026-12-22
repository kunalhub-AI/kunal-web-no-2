import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Scale, X, Plus, ShieldCheck } from 'lucide-react';
import { Navbar } from '../components/home/Navbar';
import { useMarketplace } from '../context/MarketplaceContext';
import { apiRequest, formatCurrency } from '../lib/api';
import type { Property } from '../types';

export const ComparePage: React.FC = () => {
  const { compareIds, toggleCompare, clearCompare, bookingPercentage } = useMarketplace();
  const [allProperties, setAllProperties] = useState<Property[]>([]);

  useEffect(() => {
    document.title = 'Compare Luxury Properties Side-by-Side | AURELIA';
    apiRequest<{ properties: Property[] }>('/api/properties')
      .then((res) => setAllProperties(res.properties))
      .catch(() => {});
  }, []);

  const selected =
    compareIds.length > 0
      ? compareIds.map((id) => allProperties.find((p) => p.id === id)).filter((p): p is Property => Boolean(p))
      : allProperties.slice(0, 3);

  const availableToAdd = allProperties.filter((p) => !selected.some((s) => s.id === p.id));

  const rows: { label: string; render: (p: Property) => React.ReactNode }[] = [
    { label: 'Asking Price', render: (p) => <strong className="text-[#E2C792] font-mono-tech">{formatCurrency(p.price)}</strong> },
    { label: `${bookingPercentage}% Booking Deposit`, render: (p) => <span className="font-mono-tech">{formatCurrency(Math.round((p.price * bookingPercentage) / 100))}</span> },
    { label: 'Price / sq.ft.', render: (p) => <span className="font-mono-tech">{p.sqft > 0 ? formatCurrency(Math.round(p.price / p.sqft)) : 'Land'}</span> },
    { label: 'Est. Monthly Rent', render: (p) => <span className="text-sky-300 font-mono-tech">{p.rent_price ? `${formatCurrency(p.rent_price)}/mo` : '—'}</span> },
    { label: 'Property Type', render: (p) => `${p.category} (${p.super_category})` },
    { label: 'City & Locality', render: (p) => `${p.locality}, ${p.city}` },
    { label: 'Configuration', render: (p) => `${p.bedrooms} Beds • ${p.bathrooms} Baths` },
    { label: 'Built-Up / Carpet Area', render: (p) => `${p.sqft.toLocaleString()} / ${(p.carpet_area || Math.round(p.sqft * 0.86)).toLocaleString()} sq.ft.` },
    { label: 'Furnishing', render: (p) => p.furnishing || 'Furnished' },
    { label: 'Construction Status', render: (p) => p.construction_status || 'Ready to Move' },
    { label: 'RERA Registration', render: (p) => <span className="font-mono-tech text-[11px]">{p.rera_id || 'Verified'}</span> },
    { label: 'Verification', render: (p) => (p.verified ? <span className="text-emerald-300 inline-flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> Verified</span> : 'Pending') },
    { label: 'Key Amenities', render: (p) => <span className="text-[11px] text-white/70">{p.amenities.slice(0, 5).join(', ')}</span> },
  ];

  return (
    <div className="min-h-screen bg-[#070914] text-[#FAF6F0] pb-24">
      <Navbar />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-28 sm:pt-32 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-purple-300">
              <Scale className="w-3.5 h-3.5" /> Side-by-Side Portfolio Comparison
            </span>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl font-medium mt-1">
              Compare Luxury Properties
            </h1>
            <p className="text-xs text-white/55 mt-1">
              {compareIds.length > 0
                ? `Comparing your ${selected.length} selected properties`
                : 'Showing 3 featured estates — add or remove properties below'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {availableToAdd.length > 0 && selected.length < 4 && (
              <select
                defaultValue=""
                onChange={(e) => {
                  const prop = allProperties.find((x) => x.id === Number(e.target.value));
                  if (prop) toggleCompare(prop);
                  e.target.value = '';
                }}
                className="rounded-xl bg-[#131426] border border-white/15 px-3.5 py-2 text-xs text-white"
              >
                <option value="" disabled>+ Add Property to Compare...</option>
                {availableToAdd.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.code}) — {formatCurrency(p.price, true)}
                  </option>
                ))}
              </select>
            )}
            {compareIds.length > 0 && (
              <button type="button" onClick={clearCompare} className="rounded-xl px-4 py-2 text-xs border border-white/15 text-white/75 hover:text-white">
                Clear Selection
              </button>
            )}
          </div>
        </div>

        <div className="dashboard-card rounded-3xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-white/10">
                <th className="p-5 w-52 text-xs uppercase tracking-wider text-white/45 align-top">Specification</th>
                {selected.map((p) => (
                  <th key={p.id} className="p-5 align-top min-w-[230px]">
                    <div className="relative rounded-2xl overflow-hidden h-36 mb-3">
                      <img src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
                      {compareIds.includes(p.id) && (
                        <button
                          type="button"
                          onClick={() => toggleCompare(p)}
                          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-rose-600"
                          title="Remove from comparison"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="font-mono-tech text-[10px] text-[#E2C792]">{p.code}</p>
                    <p className="font-serif-editorial text-xl text-white font-medium">{p.title}</p>
                    <div className="flex gap-2 mt-3">
                      <Link to={`/property/${p.id}`} className="btn-gold flex-1 text-center rounded-lg py-1.5 text-[10px] font-bold uppercase">
                        Explore
                      </Link>
                      <Link to={`/book-property/${p.id}`} className="btn-amethyst flex-1 text-center rounded-lg py-1.5 text-[10px] font-bold uppercase">
                        Book
                      </Link>
                    </div>
                  </th>
                ))}
                {selected.length < 4 && (
                  <th className="p-5 align-middle text-center min-w-[160px]">
                    <Link to="/marketplace" className="inline-flex flex-col items-center gap-2 text-xs text-white/45 hover:text-[#E2C792]">
                      <span className="w-10 h-10 rounded-full border border-dashed border-white/25 flex items-center justify-center">
                        <Plus className="w-4 h-4" />
                      </span>
                      <span>Add Estate</span>
                    </Link>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {rows.map((r) => (
                <tr key={r.label} className="hover:bg-white/[0.025]">
                  <td className="p-4 text-white/55 font-medium">{r.label}</td>
                  {selected.map((p) => (
                    <td key={p.id} className="p-4 text-white/90">{r.render(p)}</td>
                  ))}
                  {selected.length < 4 && <td className="p-4" />}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
};
