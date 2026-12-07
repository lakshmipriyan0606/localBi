import * as React from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  sizeVariant?: 'default' | 'sm' | 'lg';
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, sizeVariant = 'default', ...props }, ref) => {
    const sizeClasses = {
      sm: 'h-8 min-h-[32px] px-2.5 text-xs rounded-md',
      default: 'h-10 min-h-[40px] px-3.5 py-2 text-sm rounded-lg',
      lg: 'h-11 min-h-[44px] px-4 py-2.5 text-base rounded-lg',
    }[sizeVariant];

    return (
      <input
        type={type}
        className={cn(
          'flex w-full border bg-white text-slate-900 shadow-2xs transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
          sizeClasses,
          error
            ? 'border-red-500 focus-visible:ring-red-500/20 focus-visible:border-red-600'
            : 'border-slate-300/90 hover:border-slate-400 focus-visible:ring-indigo-500/20 focus-visible:border-indigo-600',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
