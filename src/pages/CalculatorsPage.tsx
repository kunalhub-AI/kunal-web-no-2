import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import {
  Calculator,
  RotateCcw,
  Download,
  TrendingUp,
  Building2,
  Landmark,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { Navbar } from '../components/home/Navbar';
import { formatCurrency } from '../lib/api';
import { useToast } from '../context/ToastContext';

type CalcTab = 'emi' | 'valuation' | 'yield' | 'stamp' | 'trends';

const PRICE_TRENDS_DATA = [
  { year: '2022', beverlyHills: 1620, mayfair: 2450, zurich: 1890, dubai: 980 },
  { year: '2023', beverlyHills: 1740, mayfair: 2580, zurich: 1960, dubai: 1180 },
  { year: '2024', beverlyHills: 1860, mayfair: 2690, zurich: 2050, dubai: 1360 },
  { year: '2025', beverlyHills: 1995, mayfair: 2820, zurich: 2180, dubai: 1520 },
  { year: '2026', beverlyHills: 2140, mayfair: 2980, zurich: 2310, dubai: 1690 },
];

function computeEmi(principal: number, annualRate: number, years: number) {
  const n = Math.max(1, Math.round(years * 12));
  const r = annualRate / 12 / 100;
  if (principal <= 0) return { emi: 0, totalPayment: 0, totalInterest: 0 };
  if (r <= 0) {
    return { emi: principal / n, totalPayment: principal, totalInterest: 0 };
  }
  const factor = Math.pow(1 + r, n);
  const emi = (principal * r * factor) / (factor - 1);
  const totalPayment = emi * n;
  return { emi, totalPayment, totalInterest: totalPayment - principal };
}

export const CalculatorsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { notify } = useToast();

  const initialPrice = Number(searchParams.get('price')) || 5000000;
  const initialTab = (searchParams.get('tab') as CalcTab) || 'emi';

  const [tab, setTab] = useState<CalcTab>(initialTab);

  // EMI Calculator State
  const [propertyPrice, setPropertyPrice] = useState(initialPrice);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(6.5);
  const [tenureYears, setTenureYears] = useState(20);
  const [processingFeePct, setProcessingFeePct] = useState(0.75);

  // Valuation Estimator State
  const [valCity, setValCity] = useState<'Beverly Hills' | 'London' | 'Zurich' | 'Dubai' | 'New York'>('Beverly Hills');
  const [valType, setValType] = useState<'Luxury Villa' | 'Penthouse' | 'Apartment' | 'Commercial'>('Luxury Villa');
  const [valSqft, setValSqft] = useState(5200);
  const [valFurnished, setValFurnished] = useState(true);
  const [valPool, setValPool] = useState(true);

  // Rental Yield & ROI State
  const [roiPrice, setRoiPrice] = useState(5000000);
  const [monthlyRent, setMonthlyRent] = useState(26000);
  const [annualCosts, setAnnualCosts] = useState(42000);
  const [appreciationRate, setAppreciationRate] = useState(6.5);

  // Stamp Duty & Registration State
  const [stampRegion, setStampRegion] = useState<'California' | 'New York' | 'London UK' | 'Dubai DLD' | 'Mumbai / India'>('California');
  const [stampPrice, setStampPrice] = useState(5000000);

  useEffect(() => {
    document.title = 'Home Loan EMI, Valuation, Yield & Stamp Duty Calculators | AURELIA';
  }, []);

  const downPayment = Math.round((propertyPrice * downPaymentPct) / 100);
  const loanAmount = Math.max(0, propertyPrice - downPayment);
  const ltvRatio = propertyPrice > 0 ? (loanAmount / propertyPrice) * 100 : 0;
  const processingFee = Math.round((loanAmount * processingFeePct) / 100);

  const emiStats = useMemo(() => computeEmi(loanAmount, interestRate, tenureYears), [loanAmount, interestRate, tenureYears]);
  const totalOutlay = emiStats.totalPayment + downPayment + processingFee;

  // Amortization Schedule (Yearly summary)
  const amortization = useMemo(() => {
    const rows: { year: number; opening: number; principalPaid: number; interestPaid: number; closing: number }[] = [];
    let balance = loanAmount;
    const r = interestRate / 12 / 100;
    const emi = emiStats.emi;
    for (let y = 1; y <= tenureYears; y++) {
      const opening = balance;
      let yPrin = 0;
      let yInt = 0;
      for (let m = 0; m < 12; m++) {
        if (balance <= 0) break;
        const interestM = balance * r;
        const principalM = Math.min(balance, Math.max(0, emi - interestM));
        balance -= principalM;
        yInt += interestM;
        yPrin += principalM;
      }
      rows.push({
        year: y,
        opening: Math.round(opening),
        principalPaid: Math.round(yPrin),
        interestPaid: Math.round(yInt),
        closing: Math.max(0, Math.round(balance)),
      });
    }
    return rows;
  }, [loanAmount, interestRate, tenureYears, emiStats.emi]);

  // 3-Lender Loan Comparison
  const lenderComparisons = useMemo(() => {
    return [
      { lender: 'AURELIA Private Bank', rate: Math.max(3.5, interestRate - 0.25), feePct: 0.5 },
      { lender: 'Sovereign Prime Mortgage', rate: interestRate, feePct: processingFeePct },
      { lender: 'Global Heritage Lending', rate: interestRate + 0.4, feePct: 1.0 },
    ].map((l) => {
      const res = computeEmi(loanAmount, l.rate, tenureYears);
      return {
        ...l,
        emi: res.emi,
        totalInterest: res.totalInterest,
        fee: Math.round((loanAmount * l.feePct) / 100),
      };
    });
  }, [loanAmount, interestRate, tenureYears, processingFeePct]);

  // Valuation calculation
  const basePerSqft: Record<string, number> = {
    'Beverly Hills': 1850,
    London: 2550,
    Zurich: 2100,
    Dubai: 1450,
    'New York': 2200,
  };
  const typeMult: Record<string, number> = {
    'Luxury Villa': 1.18,
    Penthouse: 1.24,
    Apartment: 1.0,
    Commercial: 1.12,
  };
  const estValuation = Math.round(
    valSqft *
      basePerSqft[valCity] *
      typeMult[valType] *
      (valFurnished ? 1.08 : 1.0) *
      (valPool ? 1.07 : 1.0)
  );

  // Rental Yield & ROI calculation
  const annualGrossRent = monthlyRent * 12;
  const annualNetRent = Math.max(0, annualGrossRent - annualCosts);
  const grossYield = roiPrice > 0 ? (annualGrossRent / roiPrice) * 100 : 0;
  const netYield = roiPrice > 0 ? (annualNetRent / roiPrice) * 100 : 0;
  const valueYear5 = Math.round(roiPrice * Math.pow(1 + appreciationRate / 100, 5));
  const valueYear10 = Math.round(roiPrice * Math.pow(1 + appreciationRate / 100, 10));
  const tenYearTotalReturn = valueYear10 - roiPrice + annualNetRent * 10;

  // Stamp Duty calculation
  const stampRates: Record<string, { dutyPct: number; regPct: number; legalPct: number }> = {
    California: { dutyPct: 1.1, regPct: 0.4, legalPct: 0.5 },
    'New York': { dutyPct: 2.25, regPct: 0.65, legalPct: 0.75 },
    'London UK': { dutyPct: 10.0, regPct: 0.35, legalPct: 0.6 },
    'Dubai DLD': { dutyPct: 4.0, regPct: 0.25, legalPct: 0.4 },
    'Mumbai / India': { dutyPct: 6.0, regPct: 1.0, legalPct: 0.5 },
  };
  const activeStamp = stampRates[stampRegion];
  const stampDutyAmt = Math.round((stampPrice * activeStamp.dutyPct) / 100);
  const regFeeAmt = Math.round((stampPrice * activeStamp.regPct) / 100);
  const legalFeeAmt = Math.round((stampPrice * activeStamp.legalPct) / 100);

  const resetEmi = () => {
    setPropertyPrice(5000000);
    setDownPaymentPct(20);
    setInterestRate(6.5);
    setTenureYears(20);
    setProcessingFeePct(0.75);
  };

  const downloadEmiReport = () => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>AURELIA Home Loan Report</title>
      <style>body{font-family:Inter,Arial,sans-serif;background:#0a0c18;color:#f8f5ef;padding:36px;max-width:860px;margin:auto}
      table{width:100%;border-collapse:collapse;margin:18px 0} th,td{padding:8px 10px;border-bottom:1px solid #ffffff1a;font-size:12px;text-align:right} th:first-child,td:first-child{text-align:left}</style></head>
      <body><h1 style="color:#e2c792">AURELIA — Home Loan &amp; EMI Amortization Report</h1>
      <p>Property Price: <strong>${formatCurrency(propertyPrice)}</strong> | Down Payment (${downPaymentPct}%): <strong>${formatCurrency(downPayment)}</strong> | Loan Amount: <strong>${formatCurrency(loanAmount)}</strong> | LTV: <strong>${ltvRatio.toFixed(1)}%</strong></p>
      <p>Interest Rate: <strong>${interestRate}% p.a.</strong> | Tenure: <strong>${tenureYears} Years</strong> | Monthly EMI: <strong style="color:#e2c792">${formatCurrency(emiStats.emi)}</strong> | Total Interest: <strong>${formatCurrency(emiStats.totalInterest)}</strong></p>
      <table><thead><tr><th>Year</th><th>Opening Balance</th><th>Principal Paid</th><th>Interest Paid</th><th>Closing Balance</th></tr></thead>
      <tbody>${amortization
        .map(
          (r) =>
            `<tr><td>Year ${r.year}</td><td>${formatCurrency(r.opening)}</td><td>${formatCurrency(r.principalPaid)}</td><td>${formatCurrency(r.interestPaid)}</td><td>${formatCurrency(r.closing)}</td></tr>`
        )
        .join('')}</tbody></table>
      <p style="font-size:11px;opacity:.65">Disclaimer: All figures are reducing-balance financial estimates for planning purposes. Actual loan approval, LTV ratios, interest rates, and fees depend on your lending institution.</p></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AURELIA-Home-Loan-Report-${new Date().toISOString().slice(0, 10)}.html`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Loan Report Downloaded', 'Amortization & EMI calculation report saved.', 'success');
  };

  return (
    <div className="min-h-screen bg-[#070914] text-[#FAF6F0] pb-24">
      <Navbar />

      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-28 sm:pt-32 space-y-8">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-[#E2C792]">
            <Calculator className="w-3.5 h-3.5" /> AURELIA Financial &amp; Advisory Intelligence
          </span>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl font-medium">
            Home Loan EMI, Valuation, Yield &amp; Stamp Duty Suite
          </h1>
        </div>

        {/* Suite Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['emi', 'Home Loan & EMI Calculator'],
              ['valuation', 'Property Valuation Estimator'],
              ['yield', 'Rental Yield & ROI'],
              ['stamp', 'Stamp Duty & Registration'],
              ['trends', 'Price Trends'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-2xl px-5 py-2.5 text-xs font-semibold transition-all ${
                tab === id
                  ? 'bg-gradient-to-r from-[#C9A96E] to-[#E2C792] text-[#070914] shadow'
                  : 'bg-[#111327] border border-white/10 text-white/75 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: ADVANCED HOME LOAN & EMI CALCULATOR */}
        {tab === 'emi' && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-12 gap-6">
              {/* Left Sliders */}
              <div className="lg:col-span-6 dashboard-card rounded-3xl p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif-editorial text-2xl text-white">Configure Loan Parameters</h2>
                  <button
                    type="button"
                    onClick={resetEmi}
                    className="inline-flex items-center gap-1.5 text-xs text-white/60 hover:text-[#E2C792]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </button>
                </div>

                {/* Property Price */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/70">Property Price</span>
                    <span className="font-mono-tech font-bold text-[#E2C792]">{formatCurrency(propertyPrice)}</span>
                  </div>
                  <input
                    type="range"
                    min={500000}
                    max={25000000}
                    step={100000}
                    value={propertyPrice}
                    onChange={(e) => setPropertyPrice(Number(e.target.value))}
                    className="w-full accent-[#C9A96E]"
                  />
                </div>

                {/* Down Payment */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/70">Down Payment ({downPaymentPct}%)</span>
                    <span className="font-mono-tech font-bold text-white">{formatCurrency(downPayment)}</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={70}
                    step={1}
                    value={downPaymentPct}
                    onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                    className="w-full accent-purple-500"
                  />
                  <div className="flex gap-2 pt-1">
                    {[10, 20, 30, 40].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setDownPaymentPct(p)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-mono-tech border ${
                          downPaymentPct === p ? 'bg-purple-600 border-purple-400 text-white' : 'bg-black/30 border-white/10 text-white/60'
                        }`}
                      >
                        {p}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interest Rate */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/70">Annual Interest Rate (% p.a.)</span>
                    <span className="font-mono-tech font-bold text-[#E2C792]">{interestRate.toFixed(2)}%</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={14}
                    step={0.05}
                    value={interestRate}
                    onChange={(e) => setInterestRate(Number(e.target.value))}
                    className="w-full accent-[#C9A96E]"
                  />
                </div>

                {/* Loan Tenure */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/70">Loan Tenure</span>
                    <span className="font-mono-tech font-bold text-white">{tenureYears} Years ({tenureYears * 12} Months)</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={30}
                    step={1}
                    value={tenureYears}
                    onChange={(e) => setTenureYears(Number(e.target.value))}
                    className="w-full accent-purple-500"
                  />
                </div>

                {/* Processing Fee */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/70">Lender Processing Fee ({processingFeePct}%)</span>
                    <span className="font-mono-tech text-white/80">{formatCurrency(processingFee)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2.5}
                    step={0.05}
                    value={processingFeePct}
                    onChange={(e) => setProcessingFeePct(Number(e.target.value))}
                    className="w-full accent-[#C9A96E]"
                  />
                </div>

                <button
                  type="button"
                  onClick={downloadEmiReport}
                  className="btn-gold w-full rounded-2xl py-3 text-xs font-semibold uppercase tracking-widest inline-flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" /> Download Calculation Report
                </button>
              </div>

              {/* Right Live Results + Donut Breakdown */}
              <div className="lg:col-span-6 dashboard-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-5">
                <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-600/20 to-[#C9A96E]/15 border border-[#C9A96E]/35 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.22em] text-[#E2C792]">Monthly EMI</p>
                    <p className="text-3xl sm:text-4xl font-display font-bold text-white mt-1">
                      {formatCurrency(emiStats.emi)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-white/55">Loan-to-Value (LTV)</p>
                    <p className="font-mono-tech text-xl font-bold text-purple-300">{ltvRatio.toFixed(1)}%</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-black/35 border border-white/[0.07]">
                    <p className="text-white/45 text-[10px]">Principal Loan</p>
                    <p className="font-bold text-white mt-1">{formatCurrency(loanAmount)}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-black/35 border border-white/[0.07]">
                    <p className="text-white/45 text-[10px]">Total Interest</p>
                    <p className="font-bold text-purple-300 mt-1">{formatCurrency(emiStats.totalInterest)}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-black/35 border border-white/[0.07]">
                    <p className="text-white/45 text-[10px]">Total Payment (All-In)</p>
                    <p className="font-bold text-[#E2C792] mt-1">{formatCurrency(totalOutlay)}</p>
                  </div>
                </div>

                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Down Payment', value: downPayment },
                          { name: 'Loan Principal', value: loanAmount },
                          { name: 'Total Interest', value: Math.round(emiStats.totalInterest) },
                        ]}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                      >
                        <Cell fill="#38BDF8" />
                        <Cell fill="#C9A96E" />
                        <Cell fill="#A855F7" />
                      </Pie>
                      <Tooltip
                        formatter={(v: number) => formatCurrency(v)}
                        contentStyle={{ backgroundColor: '#131426', borderColor: '#C9A96E55', borderRadius: '12px', fontSize: '12px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 p-3 flex items-start gap-2 text-[11px] text-amber-100/85">
                  <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    Disclaimer: Calculations use a standard reducing-balance EMI formula and represent planning estimates only. Final interest rates, LTV ratios, and approval depend on the lending institution.
                  </span>
                </div>
              </div>
            </div>

            {/* 3-Lender Loan Comparison */}
            <div className="dashboard-card rounded-3xl p-6 space-y-4">
              <h3 className="font-serif-editorial text-2xl text-white">Side-by-Side Private Lender Comparison</h3>
              <div className="grid md:grid-cols-3 gap-4">
                {lenderComparisons.map((l, idx) => (
                  <div
                    key={l.lender}
                    className={`p-5 rounded-2xl border ${
                      idx === 0 ? 'bg-[#C9A96E]/10 border-[#C9A96E]/45' : 'bg-black/35 border-white/10'
                    }`}
                  >
                    <p className="text-xs font-semibold text-white">{l.lender}</p>
                    <p className="font-mono-tech text-2xl font-bold text-[#E2C792] mt-2">
                      {formatCurrency(l.emi)}<span className="text-xs font-normal text-white/50">/mo</span>
                    </p>
                    <div className="mt-3 pt-3 border-t border-white/10 space-y-1 text-xs text-white/65">
                      <p>Indicative Rate: <strong className="text-white">{l.rate.toFixed(2)}% p.a.</strong></p>
                      <p>Total Interest: <strong className="text-white">{formatCurrency(l.totalInterest)}</strong></p>
                      <p>Processing Fee: <strong className="text-white">{formatCurrency(l.fee)}</strong></p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Yearly Amortization Schedule */}
            <div className="dashboard-card rounded-3xl p-6 space-y-4">
              <h3 className="font-serif-editorial text-2xl text-white">Yearly Amortization Schedule</h3>
              <div className="max-h-72 overflow-y-auto overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[#121426] text-[10px] uppercase tracking-wider text-white/55">
                    <tr>
                      <th className="py-2.5 px-3">Year</th>
                      <th className="py-2.5 px-3">Opening Balance</th>
                      <th className="py-2.5 px-3">Principal Paid</th>
                      <th className="py-2.5 px-3">Interest Paid</th>
                      <th className="py-2.5 px-3">Closing Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] font-mono-tech">
                    {amortization.map((r) => (
                      <tr key={r.year} className="hover:bg-white/[0.03]">
                        <td className="py-2.5 px-3 text-[#E2C792]">Year {r.year}</td>
                        <td className="py-2.5 px-3 text-white/75">{formatCurrency(r.opening)}</td>
                        <td className="py-2.5 px-3 text-emerald-300">{formatCurrency(r.principalPaid)}</td>
                        <td className="py-2.5 px-3 text-purple-300">{formatCurrency(r.interestPaid)}</td>
                        <td className="py-2.5 px-3 text-white">{formatCurrency(r.closing)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PROPERTY VALUATION ESTIMATOR */}
        {tab === 'valuation' && (
          <div className="dashboard-card rounded-3xl p-7 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-serif-editorial text-3xl text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#C9A96E]" /> Automated Property Valuation Estimator
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-1">Global Market City</label>
                  <select
                    value={valCity}
                    onChange={(e) => setValCity(e.target.value as typeof valCity)}
                    className="w-full rounded-xl bg-[#131426] border border-white/12 px-3.5 py-2.5 text-sm text-white"
                  >
                    {Object.keys(basePerSqft).map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-1">Property Asset Class</label>
                  <select
                    value={valType}
                    onChange={(e) => setValType(e.target.value as typeof valType)}
                    className="w-full rounded-xl bg-[#131426] border border-white/12 px-3.5 py-2.5 text-sm text-white"
                  >
                    {Object.keys(typeMult).map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-white/70">Built-up Area</span>
                  <span className="font-mono-tech text-[#E2C792]">{valSqft.toLocaleString()} sq.ft.</span>
                </div>
                <input
                  type="range"
                  min={800}
                  max={20000}
                  step={100}
                  value={valSqft}
                  onChange={(e) => setValSqft(Number(e.target.value))}
                  className="w-full accent-[#C9A96E]"
                />
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-black/35 border border-white/12 cursor-pointer">
                  <input type="checkbox" checked={valFurnished} onChange={(e) => setValFurnished(e.target.checked)} className="accent-[#C9A96E]" />
                  Designer Turnkey Furnished (+8%)
                </label>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-black/35 border border-white/12 cursor-pointer">
                  <input type="checkbox" checked={valPool} onChange={(e) => setValPool(e.target.checked)} className="accent-[#C9A96E]" />
                  Private Pool / Sky Terrace (+7%)
                </label>
              </div>
            </div>
            <div className="lg:col-span-5 p-6 rounded-3xl bg-gradient-to-br from-[#C9A96E]/20 to-purple-600/15 border border-[#C9A96E]/35 text-center space-y-2">
              <Building2 className="w-8 h-8 text-[#E2C792] mx-auto" />
              <p className="text-xs uppercase tracking-[0.24em] text-white/65">Estimated Fair Market Valuation</p>
              <p className="text-4xl sm:text-5xl font-display font-bold text-gold-gradient">
                {formatCurrency(estValuation)}
              </p>
              <p className="text-xs text-white/60 font-mono-tech">
                Range: {formatCurrency(Math.round(estValuation * 0.94))} – {formatCurrency(Math.round(estValuation * 1.06))}
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: RENTAL YIELD & INVESTMENT RETURN */}
        {tab === 'yield' && (
          <div className="dashboard-card rounded-3xl p-7 grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-serif-editorial text-3xl text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-purple-300" /> Rental Yield &amp; 10-Yr ROI
              </h2>
              <div>
                <label className="block text-xs text-white/65 mb-1">Acquisition Price ($)</label>
                <input type="number" value={roiPrice} onChange={(e) => setRoiPrice(Number(e.target.value))} className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-white/65 mb-1">Expected Monthly Rent ($)</label>
                <input type="number" value={monthlyRent} onChange={(e) => setMonthlyRent(Number(e.target.value))} className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-white/65 mb-1">Annual Maintenance / Tax Costs ($)</label>
                <input type="number" value={annualCosts} onChange={(e) => setAnnualCosts(Number(e.target.value))} className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-white/65">Annual Capital Appreciation</span>
                  <span className="font-mono-tech text-[#E2C792]">{appreciationRate}%</span>
                </div>
                <input type="range" min={2} max={14} step={0.5} value={appreciationRate} onChange={(e) => setAppreciationRate(Number(e.target.value))} className="w-full accent-[#C9A96E]" />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-black/35 border border-white/10">
                  <p className="text-xs text-white/50">Gross Rental Yield</p>
                  <p className="text-3xl font-bold text-[#E2C792] mt-1">{grossYield.toFixed(2)}%</p>
                </div>
                <div className="p-5 rounded-2xl bg-black/35 border border-white/10">
                  <p className="text-xs text-white/50">Net Rental Yield (Cap Rate)</p>
                  <p className="text-3xl font-bold text-purple-300 mt-1">{netYield.toFixed(2)}%</p>
                </div>
                <div className="p-5 rounded-2xl bg-black/35 border border-white/10">
                  <p className="text-xs text-white/50">Projected Asset Value (Year 5)</p>
                  <p className="text-2xl font-bold text-white mt-1">{formatCurrency(valueYear5)}</p>
                </div>
                <div className="p-5 rounded-2xl bg-purple-600/15 border border-purple-400/35">
                  <p className="text-xs text-purple-200">10-Year Total Wealth Gain (Equity + Rent)</p>
                  <p className="text-2xl font-bold text-emerald-300 mt-1">{formatCurrency(tenYearTotalReturn)}</p>
                </div>
              </div>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={Array.from({ length: 11 }, (_, yr) => ({
                      year: `Yr ${yr}`,
                      value: Math.round((roiPrice * Math.pow(1 + appreciationRate / 100, yr)) / 1_000_000 * 10) / 10,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="year" stroke="rgba(255,255,255,0.45)" fontSize={11} />
                    <YAxis stroke="rgba(255,255,255,0.45)" fontSize={11} unit="M" />
                    <Tooltip contentStyle={{ backgroundColor: '#131426', borderRadius: '12px', fontSize: '12px' }} />
                    <Area type="monotone" dataKey="value" name="Projected Value ($M)" stroke="#C9A96E" fill="#C9A96E33" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STAMP DUTY & REGISTRATION COST ESTIMATOR */}
        {tab === 'stamp' && (
          <div className="dashboard-card rounded-3xl p-7 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-serif-editorial text-3xl text-white flex items-center gap-2">
                <Landmark className="w-5 h-5 text-[#C9A96E]" /> Stamp Duty &amp; Registration Cost
              </h2>
              <div>
                <label className="block text-xs text-white/60 mb-1">Jurisdiction / Region</label>
                <select
                  value={stampRegion}
                  onChange={(e) => setStampRegion(e.target.value as typeof stampRegion)}
                  className="w-full rounded-xl bg-[#131426] border border-white/12 px-3.5 py-2.5 text-sm text-white"
                >
                  {Object.keys(stampRates).map((r) => <option key={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-white/60 mb-1">Property Purchase Consideration ($)</label>
                <input
                  type="number"
                  value={stampPrice}
                  onChange={(e) => setStampPrice(Number(e.target.value))}
                  className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm font-mono-tech text-[#E2C792]"
                />
              </div>
            </div>
            <div className="lg:col-span-6 p-6 rounded-2xl bg-black/35 border border-white/10 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-white/65">Stamp Duty / Transfer Tax ({activeStamp.dutyPct}%)</span>
                <span className="font-mono-tech font-bold text-[#E2C792]">{formatCurrency(stampDutyAmt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/65">Deed Registration Fee ({activeStamp.regPct}%)</span>
                <span className="font-mono-tech text-white">{formatCurrency(regFeeAmt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/65">Escrow &amp; Conveyancing Est. ({activeStamp.legalPct}%)</span>
                <span className="font-mono-tech text-white">{formatCurrency(legalFeeAmt)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-white/10 text-base">
                <span className="font-semibold text-white">Total Closing &amp; Registration Costs</span>
                <span className="font-mono-tech font-bold text-purple-300">
                  {formatCurrency(stampDutyAmt + regFeeAmt + legalFeeAmt)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: GLOBAL LUXURY PRICE TRENDS */}
        {tab === 'trends' && (
          <div className="dashboard-card rounded-3xl p-7 space-y-5">
            <div>
              <h2 className="font-serif-editorial text-3xl text-white">Global Luxury Price-Per-Sq.Ft. Trends</h2>
              <p className="text-xs text-white/55">5-year prime residential benchmark across AURELIA flagship hubs ($ / sq.ft.)</p>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={PRICE_TRENDS_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="year" stroke="rgba(255,255,255,0.5)" fontSize={12} />
                  <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} tickFormatter={(v) => `$${v}`} />
                  <Tooltip contentStyle={{ backgroundColor: '#131426', borderRadius: '12px', fontSize: '12px' }} />
                  <Line type="monotone" dataKey="mayfair" name="London Mayfair" stroke="#C9A96E" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="zurich" name="Zurich Kreis 1" stroke="#A855F7" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="beverlyHills" name="Beverly Hills" stroke="#38BDF8" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="dubai" name="Dubai DIFC" stroke="#10B981" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
