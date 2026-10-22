'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { BrandTable } from './brand-table';
import { BrandCreateDialog } from './brand-create-dialog';
import { useBrandsQuery } from '../hooks/use-brands';
import { Input } from '@/components/ui/input';
import { ErrorState } from '@/components/ui/error-state';
import { PageHeader } from '@/components/layout/page-header';
import { AnimatedSection } from '@/components/motion';

interface BrandsViewProps {
  tenantSlug: string;
}

export function BrandsView({ tenantSlug }: BrandsViewProps) {
  const [search, setSearch] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);

  const { data, isLoading, isFetching, isError, error, refetch } = useBrandsQuery(tenantSlug, {
    search: search || undefined,
    includeArchived: includeArchived || undefined,
  });

  return (
    <div className="space-y-6">
      <AnimatedSection zone="header">
        <PageHeader
          title="Brand Management"
          description="Configure client brand identities and manage brand-level digital assets."
          actions={<BrandCreateDialog tenantSlug={tenantSlug} />}
        />
      </AnimatedSection>

      {/* Filter toolbar */}
      <AnimatedSection zone="custom">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search brands by name or slug…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs rounded-xl"
              aria-label="Search brands"
            />
          </div>

          <label className="flex items-center gap-2 text-[12px] font-medium text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => setIncludeArchived(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Include archived</span>
          </label>
        </div>
      </AnimatedSection>

      <AnimatedSection zone="table">
        {isError ? (
          <ErrorState
            title="Failed to load brands"
            message={error?.message || 'An error occurred while loading brand records.'}
            onRetry={() => refetch()}
          />
        ) : (
          <BrandTable
            tenantSlug={tenantSlug}
            brands={data?.items}
            isLoading={isLoading || isFetching}
          />
        )}
      </AnimatedSection>
    </div>
  );
}
