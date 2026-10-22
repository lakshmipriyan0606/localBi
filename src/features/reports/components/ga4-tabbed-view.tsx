'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SPRING_LAYOUT, tabPanelVariants } from '@/components/motion/motion-presets';
import {
  LayoutDashboard,
  TrendingUp,
  Share2,
  Globe,
  Search,
  MapPin,
  Laptop,
} from 'lucide-react';
import { Ga4KpiGrid, Ga4KpiGridProps } from './ga4-kpi-grid';
import { Ga4TrendChart, Ga4TrendPoint } from './ga4-trend-chart';
import { Ga4ChannelsTable, Ga4ChannelRow } from './ga4-channels-table';
import { Ga4DevicesCard, Ga4DeviceRow } from './ga4-devices-card';
import { Ga4PagesTable, Ga4PageRow } from './ga4-pages-table';
import { Ga4QueriesTable, Ga4QueryRow } from './ga4-queries-table';
import { Ga4CountriesCard, Ga4CountryRow } from './ga4-countries-card';

export interface Ga4TabbedViewProps {
  tenantSlug: string;
  kpi: Ga4KpiGridProps;
  trend: Ga4TrendPoint[];
  channels: Ga4ChannelRow[];
  devices: Ga4DeviceRow[];
  pages: Ga4PageRow[];
  queries: Ga4QueryRow[];
  countries: Ga4CountryRow[];
  hasRealData?: boolean;
}

export type Ga4TabId =
  | 'overview'
  | 'trends'
  | 'channels'
  | 'devices'
  | 'pages'
  | 'queries'
  | 'geography';

export function Ga4TabbedView({
  tenantSlug,
  kpi,
  trend,
  channels,
  devices,
  pages,
  queries,
  countries,
  hasRealData = false,
}: Ga4TabbedViewProps) {
  const [activeTab, setActiveTab] = useState<Ga4TabId>('overview');

  const tabs: Array<{
    id: Ga4TabId;
    label: string;
    icon: any;
    badge?: string | number | undefined;
  }> = [
    {
      id: 'overview',
      label: 'Executive KPIs',
      icon: LayoutDashboard,
      badge: '5 KPIs',
    },
    {
      id: 'trends',
      label: 'GA4 Traffic Trends',
      icon: TrendingUp,
      badge: 'Velocity',
    },
    {
      id: 'channels',
      label: 'Traffic Channels',
      icon: Share2,
      badge: channels.length > 0 ? `${channels.length}` : undefined,
    },
    {
      id: 'devices',
      label: 'Device Hardware',
      icon: Laptop,
      badge: devices.length > 0 ? `${devices.length}` : undefined,
    },
    {
      id: 'pages',
      label: 'Landing Pages',
      icon: Globe,
      badge: pages.length > 0 ? `${pages.length}` : undefined,
    },
    {
      id: 'queries',
      label: 'Search Keywords',
      icon: Search,
      badge: queries.length > 0 ? `${queries.length}` : undefined,
    },
    {
      id: 'geography',
      label: 'Audience & Geography',
      icon: MapPin,
      badge: countries.length > 0 ? `${countries.length}` : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Modern Executive Navigation Tabs Bar */}
      <div className="rounded-xl border border-slate-200/90 bg-slate-100/70 p-1 shadow-2xs backdrop-blur-md">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative group flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer flex-shrink-0 ${
                  isActive
                    ? 'text-indigo-700 font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-ga4-tab"
                    className="absolute inset-0 rounded-lg bg-white shadow-xs border border-slate-200/90 pointer-events-none"
                    transition={SPRING_LAYOUT}
                  />
                )}
                <Icon
                  className={`relative z-10 h-4 w-4 transition-colors ${
                    isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-600'
                  }`}
                />
                <span className="relative z-10">{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`relative z-10 text-[10px] font-mono px-1.5 py-0.5 rounded-full font-bold transition-colors ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/60'
                        : 'bg-slate-200/60 text-slate-500 group-hover:bg-slate-200 group-hover:text-slate-800'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Panels with AnimatePresence cross-fade */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          variants={tabPanelVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="space-y-6"
        >
          {activeTab === 'overview' && (
            <Ga4KpiGrid {...kpi} hasRealData={hasRealData} />
          )}

          {activeTab === 'trends' && (
            <Ga4TrendChart data={trend} hasRealData={hasRealData} />
          )}

          {activeTab === 'channels' && (
            <Ga4ChannelsTable channels={channels} hasRealData={hasRealData} />
          )}

          {activeTab === 'devices' && (
            <Ga4DevicesCard tenantSlug={tenantSlug} devices={devices} hasRealData={hasRealData} />
          )}

          {activeTab === 'pages' && (
            <Ga4PagesTable pages={pages} hasRealData={hasRealData} />
          )}

          {activeTab === 'queries' && (
            <Ga4QueriesTable queries={queries} hasRealData={hasRealData} />
          )}

          {activeTab === 'geography' && (
            <Ga4CountriesCard countries={countries} hasRealData={hasRealData} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
