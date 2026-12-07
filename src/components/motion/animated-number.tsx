'use client';

import * as React from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { EASE_ENTERPRISE } from './motion-presets';
import { formatNumber, formatPercent, formatPercentRaw, formatRankPosition } from '@/shared/lib/formatters';

export type NumberUnit =
  | 'number'
  | 'percent' // Decimal ratio: 0.052 -> "5.2%"
  | 'percentRaw' // Scaled percentage: 5.2 -> "5.2%" or 85 -> "85%"
  | 'position' // Search rank: 10.1 -> "#10.1"
  | 'currency' // Currency: 1250 -> "$1,250.00"
  | 'raw'; // Unformatted number string

export interface AnimatedNumberProps {
  value: number | string | null | undefined;
  unit?: NumberUnit;
  /** Alias for unit */
  format?: NumberUnit;
  suffix?: string;
  decimals?: number;
  className?: string;
  duration?: number;
  customFormatter?: (val: number) => string;
}

function formatWithUnit(
  val: number,
  unit: NumberUnit,
  custom?: (v: number) => string,
  decimals?: number,
  suffix?: string
): string {
  if (custom) return custom(val) + (suffix || '');

  let base = '';
  switch (unit) {
    case 'percent':
      base = formatPercent(val, decimals ?? 1);
      break;
    case 'percentRaw':
      base = formatPercentRaw(val, decimals ?? (Number.isInteger(val) ? 0 : 1));
      break;
    case 'position':
      base = formatRankPosition(val, decimals ?? 1);
      break;
    case 'currency':
      base = `$${val.toLocaleString('en-US', {
        minimumFractionDigits: decimals ?? 2,
        maximumFractionDigits: decimals ?? 2,
      })}`;
      break;
    case 'raw':
      base = decimals !== undefined ? val.toFixed(decimals) : String(Math.round(val));
      break;
    case 'number':
    default:
      base =
        decimals !== undefined
          ? val.toLocaleString('en-US', {
              minimumFractionDigits: decimals,
              maximumFractionDigits: decimals,
            })
          : formatNumber(Math.round(val));
      break;
  }
  return suffix ? `${base}${suffix}` : base;
}

export function AnimatedNumber({
  value,
  unit,
  format,
  suffix,
  decimals,
  className = '',
  duration = 0.35,
  customFormatter,
}: AnimatedNumberProps) {
  const activeUnit = unit || format || 'number';
  const shouldReduceMotion = useReducedMotion();

  // If value is null, undefined, or empty
  if (value === null || value === undefined) {
    return <span className={className}>—</span>;
  }

  // Parse numeric representation
  const numericValue = typeof value === 'number' ? value : parseFloat(String(value).replace(/[^0-9.-]/g, ''));
  const isNumeric = !Number.isNaN(numericValue) && Number.isFinite(numericValue);

  // If non-numeric string (e.g. "Unavailable", "Not connected")
  if (!isNumeric) {
    return <span className={className}>{String(value)}</span>;
  }

  // Display value state
  const [displayValue, setDisplayValue] = React.useState<string>(() =>
    formatWithUnit(numericValue, activeUnit, customFormatter, decimals, suffix)
  );

  const prevValueRef = React.useRef<number>(numericValue);
  const isInitialMount = React.useRef<boolean>(true);

  React.useEffect(() => {
    // If reduced motion is requested, render formatted value instantly
    if (shouldReduceMotion) {
      setDisplayValue(formatWithUnit(numericValue, activeUnit, customFormatter, decimals, suffix));
      prevValueRef.current = numericValue;
      return;
    }

    // Skip if value has not actually changed
    if (!isInitialMount.current && prevValueRef.current === numericValue) {
      return;
    }

    // For rank positions (#1 is best, #0 is invalid), never count up from 0 on mount
    const startVal = isInitialMount.current
      ? activeUnit === 'position'
        ? numericValue
        : 0
      : prevValueRef.current;
    isInitialMount.current = false;
    prevValueRef.current = numericValue;

    // Run smooth interpolation
    const controls = animate(startVal, numericValue, {
      duration,
      ease: EASE_ENTERPRISE,
      onUpdate: (latest) => {
        // Prevent negative values unless unit allows it (e.g., currency)
        const safeLatest = activeUnit === 'currency' ? latest : Math.max(0, latest);
        setDisplayValue(formatWithUnit(safeLatest, activeUnit, customFormatter, decimals, suffix));
      },
      onComplete: () => {
        setDisplayValue(formatWithUnit(numericValue, activeUnit, customFormatter, decimals, suffix));
      },
    });

    return () => controls.stop();
  }, [numericValue, activeUnit, duration, customFormatter, shouldReduceMotion, decimals, suffix]);

  return (
    <span className={`tabular-nums font-feature-tnum ${className}`} data-metric="true">
      {displayValue}
    </span>
  );
}
