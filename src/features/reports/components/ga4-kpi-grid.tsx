'use client';

import {
  Users,
  MousePointerClick,
  Activity,
  Target,
  Trophy,
  Eye,
  Clock,
  ArrowUpRight,
  TrendingUp,
  Sparkles,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AnimatedNumber, AnimatedSection } from '@/components/motion';
import { formatNumber } from '@/shared/lib/formatters';

export interface Ga4KpiGridProps {
  users?: number;
  usersDelta?: number;
  sessions?: number;
  sessionsDelta?: number;
  engagedSessions?: number;
  engagedSessionsDelta?: number;
  conversionRate?: number;
  conversionRateDelta?: number;
  conversions?: number;
  conversionsDelta?: number;
  searchImpressions?: number;
  ctr?: number;
  avgPosition?: number;
  avgDuration?: string;
  brandName?: string;
  hasRealData?: boolean;
}

export function Ga4KpiGrid({
  users = 0,
  usersDelta = 0,
  sessions = 0,
  sessionsDelta = 0,
  engagedSessions = 0,
  engagedSessionsDelta = 0,
  conversionRate = 0,
  conversionRateDelta = 0,
  conversions = 0,
  conversionsDelta = 0,
  searchImpressions = 0,
  ctr = 0,
  avgPosition = 0,
  avgDuration = '—',
  brandName,
  hasRealData: _hasRealData = false,
}: Ga4KpiGridProps) {
  const engagementRate = sessions > 0 ? Math.round((engagedSessions / sessions) * 100) : 0;

  return (
    <section className="space-y-4">
      {/* Executive Command Header */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs transition-all duration-200">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 shadow-xs text-white">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold tracking-tight text-slate-900">
                  Executive Web Performance Matrix
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-2xs">
                  <span className="h-2 w-2 rounded-full bg-indigo-600" />
                  Attribution Proxy: {brandName || 'Organic Search'}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  <Sparkles className="h-3 w-3 text-indigo-600" />
                  Modeled Estimate
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Unified cross-channel visitor metrics, organic search visibility, and customer session quality
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 text-xs text-slate-600 shadow-2xs">
              <Clock className="h-3.5 w-3.5 text-indigo-600" />
              <span>Reporting Window: <strong className="text-slate-900 font-semibold">Active 30 Days</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* Primary KPI Command Grid - 5 Visual Trend Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* 1. Total Visitors */}
        <motion.div
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.99 }}
          className="group relative overflow-hidden rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all duration-150"
        >
          <div className="flex items-center justify-between relative z-10">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200/60 shadow-2xs group-hover:scale-105 transition-transform">
              <Users className="h-4.5 w-4.5" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full shadow-2xs">
              <ArrowUpRight className="h-3 w-3 text-emerald-600" />
              {usersDelta > 0 ? `+${usersDelta}%` : 'Active'}
            </span>
          </div>
          <div className="mt-3.5 relative z-10">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Visitors</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 tracking-tight font-sans tabular-nums">
                <AnimatedNumber value={users} />
              </span>
              <span className="text-[10px] text-indigo-700 font-semibold bg-indigo-50 px-1.5 py-0.5 rounded">Unique</span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 relative z-10">
            <span className="text-[11px]">Visitor Base</span>
            <span className="font-semibold text-indigo-700 flex items-center gap-1 text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
              100% Organic
            </span>
          </div>
        </motion.div>

        {/* 2. Total Sessions */}
        <motion.div
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.99 }}
          className="group relative overflow-hidden rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all duration-150"
        >
          <div className="flex items-center justify-between relative z-10">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-700 border border-sky-200/60 shadow-2xs group-hover:scale-105 transition-transform">
              <MousePointerClick className="h-4.5 w-4.5" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 bg-sky-50 border border-sky-200/80 px-2 py-0.5 rounded-full shadow-2xs">
              <ArrowUpRight className="h-3 w-3 text-sky-600" />
              {sessionsDelta > 0 ? `+${sessionsDelta}%` : '1.35x Multiplier'}
            </span>
          </div>
          <div className="mt-3.5 relative z-10">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Web Sessions</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 tracking-tight font-sans tabular-nums">
                <AnimatedNumber value={sessions} />
              </span>
              <span className="text-[10px] text-sky-700 font-semibold bg-sky-50 px-1.5 py-0.5 rounded">Visits</span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 relative z-10">
            <span className="text-[11px]">Session Depth</span>
            <span className="font-semibold text-sky-700 flex items-center gap-1 text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-600" />
              1.35x Depth
            </span>
          </div>
        </motion.div>

        {/* 3. Engaged Sessions */}
        <motion.div
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.99 }}
          className="group relative overflow-hidden rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all duration-150"
        >
          <div className="flex items-center justify-between relative z-10">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-200/60 shadow-2xs group-hover:scale-105 transition-transform">
              <Activity className="h-4.5 w-4.5" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 bg-teal-50 border border-teal-200/80 px-2 py-0.5 rounded-full shadow-2xs">
              <Zap className="h-3 w-3 text-teal-600" />
              {engagedSessionsDelta > 0 ? `+${engagedSessionsDelta}%` : `${engagementRate}% Rate`}
            </span>
          </div>
          <div className="mt-3.5 relative z-10">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Engaged Sessions</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 tracking-tight font-sans tabular-nums">
                <AnimatedNumber value={engagedSessions} />
              </span>
              <span className="text-[10px] text-teal-700 font-semibold bg-teal-50 px-1.5 py-0.5 rounded">Qualified</span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 relative z-10">
            <span className="text-[11px]">Quality Score</span>
            <span className="font-semibold text-teal-700 flex items-center gap-1 text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
              High Intent
            </span>
          </div>
        </motion.div>

        {/* 4. Conversion Rate */}
        <motion.div
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.99 }}
          className="group relative overflow-hidden rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all duration-150"
        >
          <div className="flex items-center justify-between relative z-10">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-50 text-purple-700 border border-purple-200/60 shadow-2xs group-hover:scale-105 transition-transform">
              <Target className="h-4.5 w-4.5" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 border border-purple-200/80 px-2 py-0.5 rounded-full shadow-2xs">
              {conversionRateDelta > 0 ? `+${conversionRateDelta}%` : conversionRateDelta < 0 ? `${conversionRateDelta}%` : 'Goal Events'}
            </span>
          </div>
          <div className="mt-3.5 relative z-10">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Conversion Rate</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 tracking-tight font-sans tabular-nums">
                {conversionRate > 0 ? <AnimatedNumber value={conversionRate} unit="percentRaw" decimals={1} /> : '—'}
              </span>
              <span className="text-[10px] text-purple-700 font-semibold bg-purple-50 px-1.5 py-0.5 rounded">Goal</span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 relative z-10">
            <span className="text-[11px]">Target Events</span>
            <span className="font-semibold text-purple-700 flex items-center gap-1 text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-purple-600" />
              {conversionsDelta > 0 ? `+${conversionsDelta}% Vol` : `${conversions} Tracked`}
            </span>
          </div>
        </motion.div>

        {/* 5. Search Ranking & Position */}
        <motion.div
          whileHover={{ y: -1.5 }}
          whileTap={{ scale: 0.99 }}
          className="group relative overflow-hidden rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all duration-150"
        >
          <div className="flex items-center justify-between relative z-10">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-200/60 shadow-2xs group-hover:scale-105 transition-transform">
              <Trophy className="h-4.5 w-4.5" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-full shadow-2xs">
              {avgPosition > 0 && avgPosition <= 10 ? 'Page 1 Tier' : 'Search Rank'}
            </span>
          </div>
          <div className="mt-3.5 relative z-10">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Avg Search Rank</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 tracking-tight font-sans tabular-nums">
                {avgPosition > 0 ? <AnimatedNumber value={avgPosition} format="position" decimals={1} /> : '—'}
              </span>
              <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 px-1.5 py-0.5 rounded">Rank</span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 relative z-10">
            <span className="text-[11px]">Google Visibility</span>
            <span className="font-semibold text-amber-700 flex items-center gap-1 text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              {avgPosition > 0 ? (avgPosition <= 10 ? 'Top 10 Position' : `Rank #${avgPosition.toFixed(1)}`) : 'No Rank Data'}
            </span>
          </div>
        </motion.div>
      </div>

      {/* Secondary Performance Intelligence Strip - 4 Clean Solid Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="group rounded-2xl border border-slate-200 bg-white p-3.5 flex items-center gap-3.5 shadow-xs hover:border-sky-300 hover:shadow-sm transition-all duration-200">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-600 group-hover:scale-105 transition-transform shadow-xs">
            <Eye className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Search Impressions</p>
            <p className="text-lg font-extrabold text-slate-900">{formatNumber(searchImpressions)} <span className="text-xs font-medium text-slate-500">views</span></p>
          </div>
        </div>

        <div className="group rounded-2xl border border-slate-200 bg-white p-3.5 flex items-center gap-3.5 shadow-xs hover:border-emerald-300 hover:shadow-sm transition-all duration-200">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 group-hover:scale-105 transition-transform shadow-xs">
            <MousePointerClick className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Click-Through Rate</p>
            <p className="text-lg font-extrabold text-emerald-600">{ctr.toFixed(1)}% <span className="text-xs font-medium text-emerald-700">CTR</span></p>
          </div>
        </div>

        <div className="group rounded-2xl border border-slate-200 bg-white p-3.5 flex items-center gap-3.5 shadow-xs hover:border-purple-300 hover:shadow-sm transition-all duration-200">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600 group-hover:scale-105 transition-transform shadow-xs">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Avg Session Time</p>
            <p className="text-lg font-extrabold text-slate-900">{avgDuration} <span className="text-xs font-medium text-slate-500">active</span></p>
          </div>
        </div>

        <div className="group rounded-2xl border border-slate-200 bg-white p-3.5 flex items-center gap-3.5 shadow-xs hover:border-teal-300 hover:shadow-sm transition-all duration-200">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-600 group-hover:scale-105 transition-transform shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Visitor Intent</p>
            <p className="text-lg font-extrabold text-teal-700">{(100 - (100 - engagementRate)).toFixed(0)}% <span className="text-xs font-medium text-teal-600">qualified</span></p>
          </div>
        </div>
      </div>
    </section>
  );
}
