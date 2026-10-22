'use client';

import React from 'react';
import { motion } from 'motion/react';
import {
  TrendingUp,
  TrendingDown,
  Award,
  BarChart3,
  Search,
  MousePointerClick,
  Eye,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { SeoPerformanceSummaryDto } from '@/modules/rank/keyword-service';
import { AnimatedNumber, AnimatedSection } from '@/components/motion';
import { formatRankPosition } from '@/shared/lib/formatters';

interface SeoPerformanceSummaryProps {
  summary: SeoPerformanceSummaryDto | null;
  isLoading?: boolean;
}

export function SeoPerformanceSummary({ summary, isLoading }: SeoPerformanceSummaryProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs animate-pulse h-28"
          >
            <div className="h-3 w-20 bg-slate-200 rounded mb-3" />
            <div className="h-7 w-14 bg-slate-200 rounded mb-2" />
            <div className="h-2.5 w-24 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const s = summary || {
    totalTrackedKeywords: 0,
    activeKeywordsCount: 0,
    pausedKeywordsCount: 0,
    keywordsWithRankData: 0,
    improvedCount: 0,
    declinedCount: 0,
    unchangedCount: 0,
    top3Count: 0,
    top10Count: 0,
    top20Count: 0,
    beyond20Count: 0,
    totalGscClicks: 0,
    totalGscImpressions: 0,
    averageGscCtr: 0,
    averageGscPosition: null,
    lastScanTime: null,
    lastSyncTime: null,
  };

  const rankDataPercent =
    s.totalTrackedKeywords > 0
      ? Math.round((s.keywordsWithRankData / s.totalTrackedKeywords) * 100)
      : 0;

  return (
    <AnimatedSection zone="kpis" className="space-y-3.5">
      {/* 6 Top-Level KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Card 1: Tracked Keywords */}
        <motion.div
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.99 }}
          className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 hover:shadow-sm transition-all duration-150"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Tracked Keywords</span>
            <Search className="h-4 w-4 text-emerald-600" />
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              <AnimatedNumber value={s.totalTrackedKeywords} />
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-0.5 text-emerald-700 font-medium">
                <CheckCircle2 className="h-3 w-3" /> {s.activeKeywordsCount} Active
              </span>
              {s.pausedKeywordsCount > 0 && (
                <>
                  <span>•</span>
                  <span>{s.pausedKeywordsCount} Paused</span>
                </>
              )}
            </div>
          </div>
        </motion.div>

        {/* Card 2: Local Rank Coverage */}
        <motion.div
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.99 }}
          className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 hover:shadow-sm transition-all duration-150"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">With Rank Data</span>
            <Award className="h-4 w-4 text-teal-600" />
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              <AnimatedNumber value={s.keywordsWithRankData} />
              <span className="text-xs font-medium text-slate-500 ml-1.5 font-sans">
                ({rankDataPercent}%)
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Verified geo-grid scans</p>
          </div>
        </motion.div>

        {/* Card 3: Ranking Movement */}
        <motion.div
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.99 }}
          className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 hover:shadow-sm transition-all duration-150"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Rank Movement</span>
            <Sparkles className="h-4 w-4 text-indigo-600" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60 tabular-nums">
                <TrendingUp className="h-3 w-3" /> +{s.improvedCount}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200/60 tabular-nums">
                <TrendingDown className="h-3 w-3" /> -{s.declinedCount}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              {s.unchangedCount} unchanged vs scan
            </p>
          </div>
        </motion.div>

        {/* Card 4: GSC Impressions */}
        <motion.div
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.99 }}
          className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 hover:shadow-sm transition-all duration-150"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider">GSC Impressions</span>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-sky-50 text-sky-700 border border-sky-200/60">
                Web
              </span>
            </div>
            <Eye className="h-4 w-4 text-sky-600" />
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              <AnimatedNumber value={s.totalGscImpressions} />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Search query views</p>
          </div>
        </motion.div>

        {/* Card 5: GSC Clicks & CTR */}
        <motion.div
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.99 }}
          className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 hover:shadow-sm transition-all duration-150"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider">GSC Clicks</span>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                Web
              </span>
            </div>
            <MousePointerClick className="h-4 w-4 text-indigo-600" />
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              <AnimatedNumber value={s.totalGscClicks} />
              <span className="text-xs font-semibold text-indigo-700 ml-1.5 font-sans">
                {s.averageGscCtr}% CTR
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Organic search clicks</p>
          </div>
        </motion.div>

        {/* Card 6: GSC Average Position */}
        <motion.div
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.99 }}
          className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 hover:shadow-sm transition-all duration-150"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Avg GSC Rank</span>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200/60">
                Web
              </span>
            </div>
            <BarChart3 className="h-4 w-4 text-amber-600" />
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {formatRankPosition(s.averageGscPosition)}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Search Console rank</p>
          </div>
        </motion.div>
      </div>

      {/* Position Bands Distribution Strip */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <Award className="h-4 w-4 text-emerald-600" />
            Position Bands:
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              Top 3: {s.top3Count}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200/60 tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-600" />
              4–10: {s.top10Count}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/60 tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
              11–20: {s.top20Count}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
              &gt;20: {s.beyond20Count}
            </span>
          </div>
        </div>

        {/* Freshness Timestamps */}
        <div className="flex items-center gap-3 text-xs text-slate-500">
          {s.lastScanTime && (
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-emerald-600" />
              Last Geo Scan: {new Date(s.lastScanTime).toLocaleDateString()}
            </span>
          )}
          {s.lastSyncTime && (
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-indigo-600" />
              GSC Sync: {new Date(s.lastSyncTime).toLocaleDateString()}
            </span>
          )}
        </div>
      </div>
    </AnimatedSection>
  );
}
