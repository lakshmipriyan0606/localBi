'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  MapPin,
  Plus,
} from 'lucide-react';
import { KeywordPerformanceItemDto } from '@/modules/rank/keyword-service';
import { RankTrendPointDto } from '@/modules/rank/rank-run-service';
import { RankingTrendChart } from './ranking-trend-chart';
import { ScopedLocationDto } from '@/modules/reports/report-context-service';
import { notify } from '@/lib/notify';
import { backdropVariants, SPRING_DRAWER } from '@/components/motion/motion-presets';
import { formatRankPosition } from '@/shared/lib/formatters';

interface KeywordDetailsDrawerProps {
  keyword: KeywordPerformanceItemDto | null;
  tenantSlug: string;
  locations: ScopedLocationDto[];
  onClose: () => void;
  onRefreshData?: () => void;
}

export function KeywordDetailsDrawer({
  keyword,
  tenantSlug,
  locations,
  onClose,
  onRefreshData,
}: KeywordDetailsDrawerProps) {
  const [trend, setTrend] = useState<RankTrendPointDto[]>([]);
  const [isLoadingTrend, setIsLoadingTrend] = useState(false);
  const [selectedStoreToAssign, setSelectedStoreToAssign] = useState<string>('');
  const [isAssigning, setIsAssigning] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && keyword) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [keyword, onClose]);

  // Load trend when keyword changes
  useEffect(() => {
    if (!keyword) return;
    loadKeywordTrend(keyword.id);
  }, [keyword?.id]);

  const loadKeywordTrend = async (keywordId: string) => {
    setIsLoadingTrend(true);
    try {
      const res = await fetch(
        `/api/tenants/${tenantSlug}/rank/runs?keywordId=${keywordId}&trend=true&days=30`
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.trend)) {
        setTrend(data.trend);
      } else {
        setTrend([]);
      }
    } catch (err: unknown) {
      console.error('Error fetching trend:', err);
      setTrend([]);
    } finally {
      setIsLoadingTrend(false);
    }
  };

  const handleAssignStore = async () => {
    if (!keyword || !selectedStoreToAssign) return;
    setIsAssigning(true);
    try {
      const res = await fetch(`/api/tenants/${tenantSlug}/rank/keywords`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'assign_store',
          keywordId: keyword.id,
          storeId: selectedStoreToAssign,
        }),
      });
      const data = await res.json();
      if (data.success) {
        notify.success('Store location assigned to keyword.');
        setSelectedStoreToAssign('');
        if (onRefreshData) onRefreshData();
      } else {
        notify.error(data.error || 'Failed to assign store.');
      }
    } catch (err: unknown) {
      notify.error(err instanceof Error ? err.message : 'Error assigning store.');
    } finally {
      setIsAssigning(false);
    }
  };

  // Find stores for this brand not yet assigned
  const assignedStoreIds = new Set(keyword?.assignedStores?.map((s) => s.id) || []);
  const unassignedStores = locations.filter(
    (l) => keyword && l.brandId === keyword.brandId && !assignedStoreIds.has(l.id)
  );

  return (
    <AnimatePresence>
      {keyword && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            variants={backdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            onClick={onClose}
          />

          {/* Slide-over Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={SPRING_DRAWER}
            className="relative bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col border-l border-slate-200/90 z-10"
          >
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                    {keyword.term}
                  </h2>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      keyword.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                        : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                    }`}
                  >
                    {keyword.status}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-500">
                  <span>Source: {keyword.source.replace('_IMPORT', '')}</span>
                  <span>•</span>
                  <span>Locale: {keyword.locale} ({keyword.country})</span>
                  <span>•</span>
                  <span>Added: {new Date(keyword.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              {/* Telemetry Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {/* Local Rank */}
                <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                    Local Rank
                  </span>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {formatRankPosition(keyword.latestRank)}
                  </div>
                  <span className="text-[10px] text-slate-400 tabular-nums">
                    {keyword.previousRank !== null ? `Prev: #${keyword.previousRank}` : 'First scan'}
                  </span>
                </div>

                {/* Top 3 Coverage */}
                <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                    Top 3 Pack
                  </span>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {keyword.top3Coverage !== null ? `${keyword.top3Coverage}%` : '—'}
                  </div>
                  <span className="text-[10px] text-slate-400">Local 3-Pack prominence</span>
                </div>

                {/* GSC Clicks */}
                <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                    GSC Clicks
                  </span>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {keyword.hasGscData ? keyword.gscClicks.toLocaleString() : '—'}
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {keyword.hasGscData ? `${keyword.gscCtr}% CTR` : 'No GSC queries'}
                  </span>
                </div>

                {/* GSC Position */}
                <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                    GSC Avg Pos
                  </span>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {formatRankPosition(keyword.gscAvgPosition)}
                  </div>
                  <span className="text-[10px] text-slate-400">Web search average</span>
                </div>
              </div>

              {/* Historical Trend Chart Component */}
              <div>
                <RankingTrendChart
                  keywordTerm={keyword.term}
                  trend={trend}
                  isLoading={isLoadingTrend}
                  onRefresh={() => loadKeywordTrend(keyword.id)}
                />
              </div>

              {/* Assigned Physical Stores */}
              <div className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-emerald-600" />
                      Assigned Store Locations ({keyword.assignedStores.length})
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Physical locations configured to scan this keyword across geo-grid perimeters
                    </p>
                  </div>
                </div>

                {keyword.assignedStores.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    This keyword is not yet assigned to any specific physical store location.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {keyword.assignedStores.map((store) => (
                      <div
                        key={store.id}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="font-semibold text-slate-900">
                            {store.name}
                          </span>
                          {store.city && (
                            <span className="text-slate-400">({store.city})</span>
                          )}
                        </div>
                        <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                          Tracking
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick Store Assignment */}
                {unassignedStores.length > 0 && (
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <select
                      value={selectedStoreToAssign}
                      onChange={(e) => setSelectedStoreToAssign(e.target.value)}
                      className="flex-1 text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                    >
                      <option value="">Select store to track...</option>
                      {unassignedStores.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} ({st.city || 'Store'})
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleAssignStore}
                      disabled={!selectedStoreToAssign || isAssigning}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-lg shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {isAssigning ? 'Assigning...' : 'Assign'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
