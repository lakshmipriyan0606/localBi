'use client';

import * as React from 'react';
import {
  TrendingUp,
  TrendingDown,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatNumber, formatPercent, formatRankPosition } from '@/shared/lib/formatters';
import { motion, useReducedMotion } from 'motion/react';
import { AnimatedNumber } from '@/components/motion/animated-number';

export type EnterpriseMetricState =
  | 'DATA'
  | 'LOADING'
  | 'NO_DATA'
  | 'NOT_CONNECTED'
  | 'STALE'
  | 'ERROR';

export type MetricAccent = 'clicks' | 'impressions' | 'ctr' | 'position' | 'conversions' | 'neutral';

export interface EnterpriseKPICardProps {
  label: string;
  value: number | string | null | undefined;
  unit?: 'number' | 'percent' | 'position' | 'currency' | 'raw';
  accent?: MetricAccent;
  icon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  deltaText?: string;
  deltaPositive?: boolean;
  deltaFavorable?: boolean;
  deltaDescription?: string;
  tooltip?: string;
  state?: EnterpriseMetricState;
  errorMessage?: string;
  trendData?: number[];
  isSelected?: boolean;
  onSelect?: () => void;
  className?: string;
}

const ACCENT_STYLES: Record<
  MetricAccent,
  {
    borderActive: string;
    pillBg: string;
    pillText: string;
    sparklineStroke: string;
  }
> = {
  clicks: {
    borderActive: 'border-[#4F46E5] ring-2 ring-[#4F46E5]/20',
    pillBg: 'bg-[#EEF2FF]',
    pillText: 'text-[#4F46E5]',
    sparklineStroke: '#4F46E5',
  },
  impressions: {
    borderActive: 'border-[#0284C7] ring-2 ring-[#0284C7]/20',
    pillBg: 'bg-[#F0F9FF]',
    pillText: 'text-[#0284C7]',
    sparklineStroke: '#0284C7',
  },
  ctr: {
    borderActive: 'border-[#0D9488] ring-2 ring-[#0D9488]/20',
    pillBg: 'bg-[#F0FDFA]',
    pillText: 'text-[#0D9488]',
    sparklineStroke: '#0D9488',
  },
  position: {
    borderActive: 'border-[#B45309] ring-2 ring-[#B45309]/20',
    pillBg: 'bg-[#FFFBEB]',
    pillText: 'text-[#B45309]',
    sparklineStroke: '#B45309',
  },
  conversions: {
    borderActive: 'border-[#7C3AED] ring-2 ring-[#7C3AED]/20',
    pillBg: 'bg-[#F5F3FF]',
    pillText: 'text-[#7C3AED]',
    sparklineStroke: '#7C3AED',
  },
  neutral: {
    borderActive: 'border-slate-400 ring-2 ring-slate-400/20',
    pillBg: 'bg-slate-100',
    pillText: 'text-slate-600',
    sparklineStroke: '#64748B',
  },
};

export function EnterpriseKPICard({
  label,
  value,
  unit = 'number',
  accent = 'neutral',
  icon: Icon,
  deltaText,
  deltaPositive: _deltaPositive,
  deltaFavorable = true,
  deltaDescription,
  tooltip,
  state = 'DATA',
  errorMessage,
  trendData,
  isSelected = false,
  onSelect,
  className = '',
}: EnterpriseKPICardProps) {
  const accentCfg = ACCENT_STYLES[accent] || ACCENT_STYLES.neutral;
  const isInteractive = Boolean(onSelect);
  const shouldReduceMotion = useReducedMotion();

  // Render primary formatted value
  const formattedValue = React.useMemo(() => {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'string') return value;

    switch (unit) {
      case 'percent':
        return formatPercent(value);
      case 'position':
        return formatRankPosition(value);
      case 'currency':
        return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      case 'raw':
        return String(value);
      case 'number':
      default:
        return formatNumber(value);
    }
  }, [value, unit]);

  // Sparkline generator with real SVG coordinates
  const sparkline = React.useMemo(() => {
    if (!trendData || trendData.length < 2) return null;

    const min = Math.min(...trendData);
    const max = Math.max(...trendData);
    const range = max - min || 1;
    const width = 110;
    const height = 24;
    const padding = 2;

    const points = trendData.map((val, idx) => {
      const x = padding + (idx / (trendData.length - 1)) * (width - 2 * padding);
      // For position, lower value is higher visually
      const normalized = unit === 'position' ? (max - val) / range : (val - min) / range;
      const y = height - padding - normalized * (height - 2 * padding);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-24 h-6 overflow-visible flex-shrink-0"
        aria-hidden="true"
      >
        <polyline
          fill="none"
          stroke={accentCfg.sparklineStroke}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points.join(' ')}
        />
      </svg>
    );
  }, [trendData, unit, accentCfg.sparklineStroke]);

  // Loading skeleton
  if (state === 'LOADING') {
    return (
      <div
        className={cn(
          'relative rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3 animate-pulse',
          className
        )}
      >
        <div className="flex items-center justify-between">
          <div className="h-3.5 w-24 bg-slate-200/80 rounded" />
          <div className="h-4 w-4 bg-slate-100 rounded" />
        </div>
        <div className="h-7 w-28 bg-slate-200/80 rounded" />
        <div className="h-3 w-36 bg-slate-100 rounded" />
      </div>
    );
  }

  return (
    <motion.div
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      aria-pressed={isInteractive ? isSelected : undefined}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (isInteractive && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelect?.();
        }
      }}
      whileHover={
        isInteractive && !shouldReduceMotion
          ? { y: -1.5, transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] } }
          : undefined
      }
      whileTap={
        isInteractive && !shouldReduceMotion
          ? { scale: 0.99, transition: { duration: 0.12 } }
          : undefined
      }
      className={cn(
        'group relative flex flex-col justify-between rounded-xl border bg-white p-4 transition-colors duration-150',
        'border-slate-200/90 shadow-xs hover:border-slate-300 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40',
        isSelected && accentCfg.borderActive,
        isInteractive && 'cursor-pointer select-none',
        className
      )}
    >
      {/* Header: Label, Icon / Accent Pill, Tooltip */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[12px] font-medium text-slate-500 truncate" title={label}>
            {label}
          </span>
          {tooltip && (
            <span
              className="text-slate-400 hover:text-slate-600 cursor-help transition-colors"
              title={tooltip}
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </span>
          )}
        </div>

        {/* Small icon or accent badge */}
        {Icon && (
          <div
            className={cn(
              'flex h-6 w-6 items-center justify-center rounded-md flex-shrink-0 transition-colors',
              accentCfg.pillBg,
              accentCfg.pillText
            )}
            aria-hidden="true"
          >
            {typeof Icon === 'function' ? <Icon className="h-3.5 w-3.5" /> : Icon}
          </div>
        )}
      </div>

      {/* Main Metric Value & Sparkline */}
      <div className="flex items-baseline justify-between gap-2 my-1">
        <div
          className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums font-feature-tnum"
          data-metric="true"
        >
          {state === 'ERROR' ? (
            <span className="text-sm font-medium text-rose-600 flex items-center gap-1">
              <AlertCircle className="h-4 w-4" />
              Unavailable
            </span>
          ) : state === 'NOT_CONNECTED' ? (
            <span className="text-sm font-medium text-slate-400">Not connected</span>
          ) : (
            <AnimatedNumber value={value} unit={unit} />
          )}
        </div>

        {/* Real sparkline (only rendered when real points >= 2) */}
        {state === 'DATA' && sparkline}
      </div>

      {/* Footer: Delta or State Metadata */}
      <div className="flex items-center justify-between text-[11px] pt-1 mt-1 border-t border-slate-100">
        {state === 'DATA' && deltaText ? (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={cn(
                'inline-flex items-center gap-0.5 font-semibold tabular-nums px-1.5 py-0.5 rounded',
                deltaFavorable
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              )}
            >
              {deltaFavorable ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {deltaText}
            </span>
            {deltaDescription && (
              <span className="text-slate-400 font-normal truncate">{deltaDescription}</span>
            )}
          </div>
        ) : state === 'STALE' ? (
          <span className="text-amber-700 font-medium">Cached data</span>
        ) : state === 'NOT_CONNECTED' ? (
          <span className="text-slate-400">Setup required</span>
        ) : state === 'ERROR' ? (
          <span className="text-rose-600 truncate">{errorMessage || 'Sync error'}</span>
        ) : (
          <span className="text-slate-400">Prior period</span>
        )}

        {isInteractive && (
          <span
            className={cn(
              'text-[10px] font-semibold uppercase tracking-wider transition-opacity',
              isSelected ? accentCfg.pillText : 'text-slate-400 opacity-0 group-hover:opacity-100'
            )}
          >
            {isSelected ? 'Active' : 'Show'}
          </span>
        )}
      </div>
    </motion.div>
  );
}
