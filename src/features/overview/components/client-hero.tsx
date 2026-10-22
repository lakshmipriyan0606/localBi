'use client';

import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  MapPin,
  Tag,
  Clock,
  Download,
  TrendingUp,
  Sparkles,
  Plug,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { ExportReportDialog } from './export-report-dialog';
import type { OverviewDataDto } from '@/modules/overview/overview-service';

export interface ClientHeroProps {
  tenantName: string;
  tenantSlug: string;
  activeBrandName?: string;
  locationsCount: number;
  gbpLocationsCount?: number;
  categoriesCount?: number;
  brandTagline?: string;
  storeBadgeName?: string;
  storeBadgeIcon?: string;
  marketingQuote?: {
    quote: string;
    authorOrStore: string;
  } | null;
  growthPercent?: number;
  isConnected?: boolean;
  isDataReady?: boolean;
  dataReadiness?: 'not_connected' | 'not_configured' | 'pending_sync' | 'syncing' | 'no_data' | 'ready';
  syncStatus?: 'idle' | 'syncing' | 'synced' | 'error' | 'pending';
  selectedDays?: number;
  overviewData?: OverviewDataDto | null;
}

export function ClientHero({
  tenantName,
  tenantSlug,
  activeBrandName,
  locationsCount,
  gbpLocationsCount = 0,
  categoriesCount = 0,
  brandTagline = 'Real-time local presence, search visibility, and customer analytics.',
  growthPercent,
  isConnected = false,
  isDataReady = false,
  dataReadiness,
  syncStatus = 'idle',
  selectedDays = 30,
  overviewData,
}: ClientHeroProps) {
  const [exportOpen, setExportOpen] = useState(false);

  // Derive honest data status if not explicitly passed
  const effectiveReadiness =
    dataReadiness ||
    (!isConnected
      ? 'not_connected'
      : !isDataReady
      ? 'not_configured'
      : syncStatus === 'syncing'
      ? 'syncing'
      : 'ready');

  const displayName = activeBrandName || tenantName;

  return (
    <>
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Left: Brand info & status badges */}
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="h-10 w-10 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-center flex-shrink-0 shadow-2xs">
              <Building2 className="h-5 w-5 text-slate-700" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[20px] font-bold text-slate-900 tracking-tight leading-tight truncate">
                  {displayName}
                </h1>
              </div>
              <p className="text-[12.5px] text-slate-500 mt-0.5 leading-normal">
                {brandTagline}
              </p>

              <div className="flex items-center gap-2 mt-2 flex-wrap">
                {/* 1. Honest Integration / Readiness Status Badge */}
                {effectiveReadiness === 'ready' ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200/70 rounded-md px-2 py-0.5">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Live Data &amp; Synced
                  </span>
                ) : effectiveReadiness === 'syncing' ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-800 bg-indigo-50 border border-indigo-200/70 rounded-md px-2 py-0.5">
                    <RefreshCw className="h-3 w-3 animate-spin text-indigo-600" /> Synchronizing...
                  </span>
                ) : effectiveReadiness === 'pending_sync' ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200/70 rounded-md px-2 py-0.5">
                    <Clock className="h-3 w-3 text-amber-600" /> Sync Pending
                  </span>
                ) : effectiveReadiness === 'not_configured' ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200/70 rounded-md px-2 py-0.5">
                    <AlertCircle className="h-3 w-3 text-amber-600" /> Integration Pending
                  </span>
                ) : effectiveReadiness === 'no_data' ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md px-2 py-0.5">
                    <Clock className="h-3 w-3 text-slate-500" /> No Data in Period
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md px-2 py-0.5">
                    <Plug className="h-3 w-3 text-slate-500" /> Connect Google
                  </span>
                )}

                {/* 2. Accurate Location Count */}
                <span className="inline-flex items-center gap-1 text-[11.5px] text-slate-500 font-medium">
                  <MapPin className="h-3 w-3 text-slate-400" />
                  {gbpLocationsCount > 0
                    ? `${gbpLocationsCount} Google location${gbpLocationsCount !== 1 ? 's' : ''}`
                    : locationsCount > 0
                    ? `${locationsCount} store location${locationsCount !== 1 ? 's' : ''}`
                    : '0 Google locations'}
                </span>

                {/* 3. Search Categories */}
                {categoriesCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-slate-500 font-medium">
                    <Tag className="h-3 w-3 text-slate-400" /> {categoriesCount} search categories
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Export Report button & Data Status Card */}
          <div className="hidden lg:flex items-center gap-5 flex-shrink-0">
            <div className="flex items-center gap-2.5">
              {/* Functional Export Report button */}
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-2xs transition-colors bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                title="Export performance report as CSV or printable document"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Report</span>
              </button>

              {/* Visibility Growth or Data Status Badge */}
              {effectiveReadiness === 'ready' && typeof growthPercent === 'number' && growthPercent > 0 ? (
                <div className="bg-emerald-50 border border-emerald-200/80 rounded-lg px-3 py-1.5 text-center min-w-[90px]">
                  <div className="flex items-center justify-center gap-1">
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-600 stroke-[2.5]" />
                    <span className="text-[14px] font-bold text-emerald-700 tabular-nums">+{growthPercent}%</span>
                  </div>
                  <span className="text-[10px] text-emerald-600 font-medium block leading-none mt-0.5">
                    Visibility Growth
                  </span>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-1.5 text-center min-w-[90px]">
                  <div className="flex items-center justify-center gap-1">
                    <span
                      className={`text-[13px] font-bold ${
                        effectiveReadiness === 'ready'
                          ? 'text-emerald-700'
                          : effectiveReadiness === 'syncing'
                          ? 'text-indigo-600'
                          : 'text-slate-500'
                      }`}
                    >
                      {effectiveReadiness === 'ready'
                        ? 'Active'
                        : effectiveReadiness === 'syncing'
                        ? 'Syncing'
                        : 'Pending'}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-medium block leading-none mt-0.5 ${
                      effectiveReadiness === 'ready' ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    Data Status
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Export Report Dialog Modal */}
      <ExportReportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        tenantSlug={tenantSlug}
        tenantName={displayName}
        selectedDays={selectedDays}
        overviewData={overviewData}
      />
    </>
  );
}
