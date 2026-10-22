'use client';

import { useState, useMemo, useEffect } from 'react';
import { Search } from 'lucide-react';
import { LocationTable } from './location-table';
import { LocationCreateDialog } from './location-create-dialog';
import { BrandOptionDto } from '../types/location-dto';
import { useLocationsQuery } from '../hooks/use-locations';
import { Input } from '@/components/ui/input';
import { ErrorState } from '@/components/ui/error-state';
import { PageHeader } from '@/components/layout/page-header';
import { DashboardMetricCard } from '@/features/overview/components/dashboard-metric-card';
import { useActiveBrand } from '@/providers/active-brand-context';
import { AnimatedSection } from '@/components/motion';

interface LocationsViewProps {
  tenantSlug: string;
  brands: BrandOptionDto[];
}

export function LocationsView({ tenantSlug, brands }: LocationsViewProps) {
  const brandCtx = useActiveBrand();
  const [search, setSearch] = useState('');
  const [selectedBrandId, setSelectedBrandId] = useState(brandCtx?.activeBrandId || '');
  const [includeArchived, setIncludeArchived] = useState(false);

  useEffect(() => {
    if (brandCtx?.activeBrandId && brandCtx.activeBrandId !== selectedBrandId) {
      setSelectedBrandId(brandCtx.activeBrandId);
    }
  }, [brandCtx?.activeBrandId]);

  const { data, isLoading, isFetching, isError, error, refetch } = useLocationsQuery(tenantSlug, {
    search: search || undefined,
    brandId: selectedBrandId || undefined,
    includeArchived: includeArchived || undefined,
  });

  const locationsList = data?.items || [];
  const activeCount = useMemo(() => locationsList.filter((l) => !l.isArchived).length, [locationsList]);
  const uniqueCities = useMemo(() => new Set(locationsList.map((l) => l.city)).size, [locationsList]);
  const syncedGbpCount = useMemo(
    () => locationsList.filter((l) => !l.isArchived && (l.gbpSyncStatus === 'SYNCED' || l.gbpSyncStatus === 'ACTIVE')).length,
    [locationsList]
  );
  const syncPercentage = activeCount > 0 ? Math.round((syncedGbpCount / activeCount) * 100) : 0;
  const syncSublabel =
    activeCount === 0
      ? 'No active locations'
      : syncedGbpCount === activeCount
      ? 'All locations synced & active'
      : `${syncedGbpCount} of ${activeCount} locations synced`;

  return (
    <div className="space-y-4 pb-8">
      <AnimatedSection zone="header">
        <PageHeader
          title="Store Management"
          description="Register and manage physical store branches, addresses, timezones, and brand mappings."
          actions={<LocationCreateDialog tenantSlug={tenantSlug} brands={brands} />}
        />
      </AnimatedSection>

      {/* Visual Analytics Summary Cards for Locations */}
      <AnimatedSection zone="kpis" staggerChildren className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <DashboardMetricCard
          label="Active Locations"
          value={activeCount}
          icon="navigation"
          color="emerald"
          sparkColor="#10B981"
          seed={1}
        />
        <DashboardMetricCard
          label="Cities Covered"
          value={uniqueCities}
          icon="globe"
          color="blue"
          sparkColor="#3B82F6"
          seed={2}
        />
        <DashboardMetricCard
          label="Registered Brands"
          value={brands.length}
          icon="target"
          color="purple"
          sparkColor="#8B5CF6"
          seed={3}
        />
        <DashboardMetricCard
          label="GBP Sync Status"
          value={`${syncPercentage}%`}
          sublabel={syncSublabel}
          icon="check-circle"
          color="teal"
          sparkColor="#14B8A6"
          seed={4}
        />
      </AnimatedSection>

      {/* Filter toolbar */}
      <AnimatedSection zone="custom">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-xl w-full">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
              <Input
                type="text"
                placeholder="Search by store code or name…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-xs rounded-xl"
                aria-label="Search locations"
              />
            </div>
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

      {/* Location Directory Table */}
      <AnimatedSection zone="table">
        {isError ? (
          <ErrorState
            title="Failed to load locations"
            message={error?.message || 'An error occurred while loading store locations.'}
            onRetry={() => refetch()}
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <LocationTable
              tenantSlug={tenantSlug}
              locations={data?.items}
              isLoading={isLoading || isFetching}
            />
          </div>
        )}
      </AnimatedSection>
    </div>
  );
}
