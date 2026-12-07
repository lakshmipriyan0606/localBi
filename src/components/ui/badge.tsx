import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'bg-indigo-50 text-indigo-700 border border-indigo-200/80',
        secondary: 'bg-slate-100 text-slate-700 border border-slate-200/90',
        success: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
        warning: 'bg-amber-50 text-amber-800 border border-amber-200/80',
        danger: 'bg-rose-50 text-rose-700 border border-rose-200/80',
        neutral: 'bg-slate-100 text-slate-600 border border-slate-200/90',
        outline: 'text-slate-700 border border-slate-300 bg-white shadow-2xs',
        // Color aliases for direct design usage
        slate: 'bg-slate-100 text-slate-700 border border-slate-200/90',
        emerald: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
        amber: 'bg-amber-50 text-amber-800 border border-amber-200/80',
        indigo: 'bg-indigo-50 text-indigo-700 border border-indigo-200/80',
        purple: 'bg-purple-50 text-purple-700 border border-purple-200/80',
        blue: 'bg-sky-50 text-sky-700 border border-sky-200/80',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
  dotPulse?: boolean;
}

export function Badge({ className, variant, dot, dotPulse, children, ...props }: BadgeProps) {
  const dotColorClass = {
    default: 'bg-indigo-600',
    secondary: 'bg-slate-500',
    success: 'bg-emerald-600',
    warning: 'bg-amber-600',
    danger: 'bg-rose-600',
    neutral: 'bg-slate-400',
    outline: 'bg-slate-500',
    slate: 'bg-slate-500',
    emerald: 'bg-emerald-600',
    amber: 'bg-amber-600',
    indigo: 'bg-indigo-600',
    purple: 'bg-purple-600',
    blue: 'bg-sky-600',
  }[variant || 'default'];

  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && (
        <span className="relative flex h-1.5 w-1.5 flex-shrink-0">
          {dotPulse && (
            <span
              className={cn(
                'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
                dotColorClass
              )}
            />
          )}
          <span className={cn('relative inline-flex rounded-full h-1.5 w-1.5', dotColorClass)} />
        </span>
      )}
      {children}
    </span>
  );
}
