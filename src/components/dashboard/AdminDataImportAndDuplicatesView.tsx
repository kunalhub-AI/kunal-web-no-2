import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Download,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Image as ImageIcon,
  ShieldAlert,
  Webhook,
  Loader2,
} from 'lucide-react';
import { apiRequest, getStoredToken } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { ImportJob, ImportJobError, DuplicateImageReport, Property } from '../../types';

interface AdminDataImportAndDuplicatesViewProps {
  mode: 'imports' | 'duplicates';
  onOpenGallery: (prop: Property) => void;
  onRefreshGlobal: () => void;
}

export const AdminDataImportAndDuplicatesView: React.FC<AdminDataImportAndDuplicatesViewProps> = ({
  mode,
  onOpenGallery,
  onRefreshGlobal,
}) => {
  const { notify } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [selectedJob, setSelectedJob] = useState<{ job: ImportJob; errors: ImportJobError[] } | null>(null);
  const [uploading, setUploading] = useState(false);

  // Authorized Partner API Feed state
  const [partnerName, setPartnerName] = useState('Sotheby Licensed Partner API');
  const [authConfirmed, setAuthConfirmed] = useState(false);
  const [apiJsonText, setApiJsonText] = useState(
    JSON.stringify(
      [
        {
          external_source_id: 'LIC-2026-881',
          title: 'Villa Belvedere Sovereign Terrace',
          super_category: 'Residential',
          category: 'Luxury Villas',
          listing_type: 'For Sale',
          price: 9450000,
          address: '910 Belvedere Crest Ave, Beverly Hills, CA 90210',
          city: 'Beverly Hills',
          locality: 'Beverly Crest',
          bedrooms: 5,
          bathrooms: 6,
          sqft: 6400,
          description: 'Licensed partner limestone villa featuring heated infinity pool, private wine cellar, and panoramic views.',
        },
      ],
      null,
      2
    )
  );

  // Duplicates & Missing Galleries state
  const [reports, setReports] = useState<DuplicateImageReport[]>([]);
  const [missingGalleryProps, setMissingGalleryProps] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === 'imports') {
        const res = await apiRequest<{ jobs: ImportJob[] }>('/api/admin/imports');
        setJobs(res.jobs);
      } else {
        const [repRes, propRes] = await Promise.all([
          apiRequest<{ reports: DuplicateImageReport[] }>('/api/admin/duplicate-reports'),
          apiRequest<{ properties: Property[] }>('/api/properties?include_unapproved=true&missing_images_only=true&limit=50'),
        ]);
        setReports(repRes.reports);
        setMissingGalleryProps(propRes.properties);
      }
    } catch (err) {
      notify('Load Error', (err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [mode, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFileImport = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    try {
      const token = getStoredToken();
      const res = await fetch('/api/admin/imports/file', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed');
      notify('Import Queued', data.message, 'success');
      setTimeout(() => {
        loadData();
        onRefreshGlobal();
      }, 650);
    } catch (err) {
      notify('Import Error', (err as Error).message, 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleApiFeedIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsed = JSON.parse(apiJsonText);
      const res = await apiRequest<{ message: string }>('/api/admin/imports/api-feed', {
        method: 'POST',
        body: JSON.stringify({
          partner_name: partnerName,
          authorization_confirmed: authConfirmed,
          properties: Array.isArray(parsed) ? parsed : parsed.properties,
        }),
      });
      notify('Authorized API Feed Queued', res.message, 'success');
      setTimeout(() => {
        loadData();
        onRefreshGlobal();
      }, 650);
    } catch (err) {
      notify('API Feed Error', (err as Error).message, 'error');
    }
  };

  const inspectJob = async (jobId: number) => {
    const res = await apiRequest<{ job: ImportJob; errors: ImportJobError[] }>(`/api/admin/imports/${jobId}`);
    setSelectedJob(res);
  };

  const downloadErrorsCsv = async (jobId: number) => {
    const token = getStoredToken();
    const res = await fetch(`/api/admin/imports/${jobId}/errors.csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const text = await res.text();
    const blob = new Blob([text], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aurelia-failed-imports-job-${jobId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="h-72 rounded-2xl bg-white/[0.04] animate-pulse" />;
  }

  // ---------------- BULK PROPERTY DATA IMPORT SYSTEM ----------------
  if (mode === 'imports') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-semibold text-white">Enterprise Property Data Import System</h1>
            <p className="text-xs text-white/50">
              Bulk CSV, Excel (.xlsx/.xls), JSON &amp; Authorized Partner API ingestion engineered for 200,000+ listings
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/api/admin/imports/template.csv"
              className="rounded-xl px-4 py-2 text-xs bg-white/[0.06] border border-white/12 text-[#E2C792] inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> CSV Template
            </a>
            <button type="button" onClick={loadData} className="rounded-xl px-3.5 py-2 text-xs bg-white/[0.06] border border-white/12 text-white inline-flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Jobs
            </button>
          </div>
        </div>

        {/* 7-Stage Pipeline Indicator */}
        <div className="dashboard-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tech text-[#E2C792]">
          {['1. Upload', '2. Validate', '3. Check Duplicates', '4. Validate 10 Images', '5. Review', '6. Approve', '7. Publish'].map((step) => (
            <span key={step} className="px-3 py-1 rounded-lg bg-purple-600/15 border border-purple-400/25">
              {step}
            </span>
          ))}
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* File Upload Card */}
          <div className="lg:col-span-6 dashboard-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-white font-semibold text-sm">
              <FileSpreadsheet className="w-4 h-4 text-[#E2C792]" />
              <span>Bulk File Import (CSV / Excel .xlsx / JSON)</span>
            </div>
            <div
              onClick={() => fileRef.current?.click()}
              className="cursor-pointer rounded-2xl border-2 border-dashed border-purple-400/35 bg-black/30 hover:border-[#C9A96E] p-8 text-center space-y-2 transition-colors"
            >
              {uploading ? <Loader2 className="w-7 h-7 animate-spin text-[#C9A96E] mx-auto" /> : <Upload className="w-7 h-7 text-purple-300 mx-auto" />}
              <p className="text-xs font-medium text-white">Click to upload licensed CSV, Excel (.xlsx/.xls), or JSON property feed</p>
              <p className="text-[11px] text-white/45">
                Automatically checks duplicate IDs/addresses, invalid prices, missing descriptions &amp; blocks unauthorized 99acres content.
              </p>
              <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls,.json" onChange={(e) => handleFileImport(e.target.files?.[0])} className="hidden" />
            </div>
          </div>

          {/* Authorized Partner API Feed Card */}
          <form onSubmit={handleApiFeedIngest} className="lg:col-span-6 dashboard-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-white font-semibold text-sm">
              <Webhook className="w-4 h-4 text-purple-300" />
              <span>Authorized Partner API Feed Ingestion</span>
            </div>
            <input
              required
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              placeholder="Licensed Builder / MLS Partner Name"
              className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white"
            />
            <textarea
              rows={5}
              value={apiJsonText}
              onChange={(e) => setApiJsonText(e.target.value)}
              className="w-full rounded-xl bg-black/45 border border-white/12 p-3 text-[11px] font-mono-tech text-[#E2C792] resize-none"
            />
            <label className="flex items-start gap-2 text-[11px] text-white/75 cursor-pointer">
              <input type="checkbox" checked={authConfirmed} onChange={(e) => setAuthConfirmed(e.target.checked)} className="mt-0.5 accent-[#C9A96E]" />
              <span>I confirm this feed originates from an explicitly licensed partner/owner/builder (no unauthorized 99acres data).</span>
            </label>
            <button type="submit" className="btn-amethyst rounded-xl px-5 py-2 text-xs font-semibold">
              Run Authorized API Import Worker
            </button>
          </form>
        </div>

        {/* Import History Ledger */}
        <div className="dashboard-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Import History &amp; Validation Telemetry ({jobs.length})</h2>
          {jobs.length === 0 ? (
            <p className="text-xs text-white/50">No import jobs run yet. Upload a CSV/Excel/JSON file or test the Authorized Partner API feed above.</p>
          ) : (
            <div className="space-y-3">
              {jobs.map((j) => (
                <div key={j.id} className="p-4 rounded-2xl bg-black/35 border border-white/[0.08] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-tech text-xs text-[#E2C792]">{j.job_uid}</span>
                      <span className="mx-2 text-white/30">•</span>
                      <span className="text-sm font-semibold text-white">{j.source_name}</span>
                      <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-purple-600/25 text-purple-200">{j.source_type}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">{j.status}</span>
                      <button type="button" onClick={() => inspectJob(j.id)} className="text-xs text-[#E2C792] hover:underline">
                        Inspect Details
                      </button>
                      {j.failed_rows > 0 && (
                        <button type="button" onClick={() => downloadErrorsCsv(j.id)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] bg-rose-500/20 text-rose-200 border border-rose-400/35">
                          <Download className="w-3 h-3" /> Failed CSV ({j.failed_rows})
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-[11px] font-mono-tech">
                    <div className="p-2 rounded-lg bg-white/[0.03]"><span className="text-white/45 block text-[9px]">TOTAL</span>{j.total_rows}</div>
                    <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-300"><span className="text-white/55 block text-[9px]">IMPORTED</span>{j.successful_rows}</div>
                    <div className="p-2 rounded-lg bg-rose-500/10 text-rose-300"><span className="text-white/55 block text-[9px]">FAILED</span>{j.failed_rows}</div>
                    <div className="p-2 rounded-lg bg-amber-500/10 text-amber-300"><span className="text-white/55 block text-[9px]">DUPLICATES</span>{j.duplicate_rows}</div>
                    <div className="p-2 rounded-lg bg-purple-500/10 text-purple-200"><span className="text-white/55 block text-[9px]">MISSING PHOTOS</span>{j.missing_photos_rows}</div>
                    <div className="p-2 rounded-lg bg-white/[0.03]"><span className="text-white/45 block text-[9px]">BAD PRICE</span>{j.invalid_price_rows}</div>
                    <div className="p-2 rounded-lg bg-white/[0.03]"><span className="text-white/45 block text-[9px]">NO DESC</span>{j.missing_desc_rows}</div>
                    <div className="p-2 rounded-lg bg-white/[0.03]"><span className="text-white/45 block text-[9px]">PENDING APPR</span>{j.pending_approval_rows}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedJob && (
            <div className="mt-4 p-4 rounded-2xl bg-[#191127] border border-rose-400/30 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-rose-200">
                  Row Error Audit — {selectedJob.job.job_uid} ({selectedJob.errors.length} failed rows)
                </p>
                <button type="button" onClick={() => setSelectedJob(null)} className="text-xs text-white/60 hover:text-white">Close</button>
              </div>
              {selectedJob.errors.map((e) => (
                <div key={e.id} className="p-2.5 rounded-xl bg-black/45 text-xs flex flex-wrap justify-between gap-2">
                  <span className="font-mono-tech text-rose-300">Row #{e.row_number} [{e.error_code}]</span>
                  <span className="text-white/80 flex-1">{e.error_message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------------- DUPLICATE IMAGE REPORTS & MISSING 10-PHOTO GALLERIES ----------------
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-semibold text-white">Image Uniqueness &amp; Missing 10-Photo Galleries</h1>
        <p className="text-xs text-white/50">
          Live SHA-256 + 64-bit Perceptual Hash duplicate rejection ledger and properties awaiting 10 unique room photos
        </p>
      </div>

      {/* Missing 10-Photo Galleries Queue */}
      <div className="dashboard-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#E2C792] flex items-center gap-2">
            <ImageIcon className="w-4 h-4" /> Missing Image Galleries ({missingGalleryProps.length} Pending Images)
          </h2>
          <span className="text-xs text-white/50">Blocked from Publishing until 10 unique categories are complete</span>
        </div>

        {missingGalleryProps.length === 0 ? (
          <p className="text-xs text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> All property galleries meet the 10-unique-photograph requirement!
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {missingGalleryProps.map((p) => (
              <div key={p.id} className="p-4 rounded-2xl bg-black/35 border border-amber-400/25 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono-tech">
                    <span className="text-[#E2C792]">{p.code}</span>
                    <span className="text-amber-300">{p.gallery_stats?.approvedCount ?? 0}/10 Photos</span>
                    <span className="text-white/40 truncate">{p.gallery_uid}</span>
                  </div>
                  <p className="text-sm font-semibold text-white truncate mt-0.5">{p.title}</p>
                  <p className="text-[11px] text-white/50 truncate">
                    Missing: {(p.gallery_stats?.missingCategories || []).slice(0, 3).join(', ')}...
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenGallery(p)}
                  className="btn-amethyst rounded-xl px-3.5 py-2 text-xs font-semibold shrink-0"
                >
                  Upload Photos
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Duplicate Image Reports Ledger */}
      <div className="dashboard-card rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-rose-300 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4" /> Duplicate Image Detection Reports ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p className="text-xs text-white/55">
            No duplicate upload attempts recorded yet. Upload a duplicate or visually similar photo inside any property gallery to see SHA-256 &amp; Perceptual Hash rejection logged here.
          </p>
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <div key={r.id} className="p-4 rounded-2xl bg-black/35 border border-rose-400/25 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3.5 min-w-0">
                  {r.matched_image_url && (
                    <img src={r.matched_image_url} alt="Matched existing" className="w-16 h-12 rounded-xl object-cover border border-rose-400/35 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-white flex items-center gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                      <span>{r.attempted_filename} → {r.attempted_property_code || `Property #${r.attempted_property_id}`}</span>
                    </p>
                    <p className="text-rose-200/85 mt-0.5">
                      {r.detection_method} ({r.similarity_pct}% match, Hamming {r.hamming_distance}) with existing {r.matched_property_code || r.matched_gallery_uid}
                    </p>
                    <p className="font-mono-tech text-[10px] text-white/45 mt-0.5">
                      pHash: {r.perceptual_hash} • Actor: {r.actor_email}
                    </p>
                  </div>
                </div>
                <select
                  value={r.resolution_status}
                  onChange={async (e) => {
                    await apiRequest(`/api/admin/duplicate-reports/${r.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ resolution_status: e.target.value }),
                    });
                    loadData();
                  }}
                  className="rounded-lg bg-[#1A1128] border border-white/15 px-2.5 py-1 text-xs text-white"
                >
                  {['Rejected', 'Replacement Requested', 'Replaced', 'Reviewed'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
