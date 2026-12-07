import { cn } from '@/lib/cn';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'pulse' | 'shimmer';
}

export function Skeleton({
  className,
  variant = 'shimmer',
  ...props
}: SkeletonProps) {
  return (
    <div
      className={cn(
        'rounded-md',
        variant === 'shimmer' ? 'skeleton-shimmer' : 'skeleton-pulse bg-slate-200/80',
        className
      )}
      aria-hidden="true"
      {...props}
    />
  );
}
