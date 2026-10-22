'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Store, Search, BarChart3, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GbpSection } from './gbp-section';
import { GscSection } from './gsc-section';
import { WebAnalyticsSection } from './web-analytics-section';
import type { OverviewDataDto } from '@/modules/overview/overview-service';
import { SPRING_LAYOUT, tabPanelVariants } from '@/components/motion/motion-presets';

export type OverviewTabId = 'gbp' | 'gsc' | 'web';

interface OverviewTabsContainerProps {
  tenantSlug: string;
  initialTab?: OverviewTabId;
  overviewData?: OverviewDataDto;
  isConnected?: boolean;
}

interface TabItem {
  id: OverviewTabId;
  label: string;
  shortLabel: string;
  kpi: string;
  badge: string;
  icon: typeof Store;
  colorClass: {
    active: string;
    iconBg: string;
    iconColor: string;
    dotColor: string;
    borderActive: string;
  };
}

export function OverviewTabsContainer({
  tenantSlug,
  initialTab = 'gbp',
  overviewData,
  isConnected = false,
}: OverviewTabsContainerProps) {
  const searchParams = useSearchParams();

  // Read URL query tab if provided
  const queryTab = searchParams.get('tab') as OverviewTabId | null;
  const [activeTab, setActiveTab] = useState<OverviewTabId>(
    queryTab && ['gbp', 'gsc', 'web'].includes(queryTab) ? queryTab : initialTab
  );

  // Sync state if URL changes externally
  useEffect(() => {
    if (queryTab && ['gbp', 'gsc', 'web'].includes(queryTab) && queryTab !== activeTab) {
      setActiveTab(queryTab);
    }
  }, [queryTab, activeTab]);

  const handleSelectTab = (tabId: OverviewTabId) => {
    setActiveTab(tabId);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tabId);
    window.history.replaceState({}, '', url.toString());
  };

  const gbpKpi = !isConnected
    ? 'Not connected'
    : overviewData?.gbp?.isMapped === false
    ? 'Not configured'
    : overviewData
    ? `${overviewData.gbp.profileViews.toLocaleString()} views • ${overviewData.gbp.calls.toLocaleString()} calls`
    : '0 views • 0 calls';

  const gscKpi = !isConnected
    ? 'Not connected'
    : overviewData?.gsc?.isMapped === false
    ? 'Not configured'
    : overviewData
    ? `${overviewData.gsc.clicks.toLocaleString()} clicks • ${overviewData.gsc.impressions.toLocaleString()} impr`
    : '0 clicks • 0 impr';

  const webKpi = !isConnected
    ? 'Not connected'
    : overviewData?.web?.isMapped === false
    ? 'Not configured'
    : overviewData
    ? `${overviewData.web.users.toLocaleString()} users • ${overviewData.web.conversions.toLocaleString()} conv`
    : '0 users • 0 conv';

  const tabs: TabItem[] = [
    {
      id: 'gbp',
      label: 'Google Business Profile',
      shortLabel: 'GBP Local',
      kpi: gbpKpi,
      badge: 'Local Presence',
      icon: Store,
      colorClass: {
        active: 'bg-white text-slate-900 border-emerald-500 shadow-2xs ring-1 ring-emerald-500/20',
        iconBg: 'bg-emerald-50 text-emerald-700',
        iconColor: 'text-emerald-700',
        dotColor: 'bg-emerald-600',
        borderActive: 'border-emerald-500',
      },
    },
    {
      id: 'gsc',
      label: 'Search Console',
      shortLabel: 'Search Console',
      kpi: gscKpi,
      badge: 'Rankings & Queries',
      icon: Search,
      colorClass: {
        active: 'bg-white text-slate-900 border-indigo-500 shadow-2xs ring-1 ring-indigo-500/20',
        iconBg: 'bg-indigo-50 text-indigo-700',
        iconColor: 'text-indigo-700',
        dotColor: 'bg-indigo-600',
        borderActive: 'border-indigo-500',
      },
    },
    {
      id: 'web',
      label: 'Web Analytics & Map',
      shortLabel: 'Web Analytics',
      kpi: webKpi,
      badge: 'Storefronts & Map',
      icon: BarChart3,
      colorClass: {
        active: 'bg-white text-slate-900 border-sky-500 shadow-2xs ring-1 ring-sky-500/20',
        iconBg: 'bg-sky-50 text-sky-700',
        iconColor: 'text-sky-700',
        dotColor: 'bg-sky-600',
        borderActive: 'border-sky-500',
      },
    },
  ];

  return (
    <div className="space-y-3.5">
      {/* Tab Selector Navigation Bar (3 Distinct Channels) */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-2.5 shadow-xs">
        <div className="flex items-center justify-between gap-2 px-2 py-1 mb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Overview Channels:
            </span>
            <span className="text-[12px] font-medium text-slate-600">
              Select a channel to view its dedicated performance dashboard
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hidden sm:flex">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Interactive channels</span>
          </div>
        </div>

        {/* 3 Channel Tabs Grid */}
        <div
          role="tablist"
          aria-label="Overview Channels"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab.id)}
                className={`relative flex items-center gap-3 p-3 rounded-lg border text-left transition-colors duration-150 cursor-pointer overflow-hidden ${
                  isActive
                    ? 'border-indigo-500/80 text-slate-900 shadow-2xs'
                    : 'bg-slate-50/70 border-slate-200/80 text-slate-600 hover:bg-white hover:border-slate-300'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="active-overview-tab"
                    className="absolute inset-0 bg-white ring-1 ring-indigo-500/20 rounded-lg pointer-events-none"
                    transition={SPRING_LAYOUT}
                  />
                )}

                {/* Channel Icon */}
                <div
                  className={`relative z-10 w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform ${
                    isActive ? tab.colorClass.iconBg : 'bg-white text-slate-500 shadow-xs border border-slate-200/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>

                {/* Tab Label & Micro KPI */}
                <div className="min-w-0 flex-1 relative z-10">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-bold truncate leading-snug">
                      {tab.label}
                    </span>
                    {isActive && (
                      <span className={`w-1.5 h-1.5 rounded-full ${tab.colorClass.dotColor} flex-shrink-0`} />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                    {tab.kpi}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedicated Tab Content Display */}
      <AnimatePresence mode="wait">
        {activeTab === 'gbp' && (
          <motion.div
            key="overview-tab-gbp"
            variants={tabPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <GbpSection tenantSlug={tenantSlug} data={overviewData?.gbp} isConnected={isConnected} />
          </motion.div>
        )}

        {activeTab === 'gsc' && (
          <motion.div
            key="overview-tab-gsc"
            variants={tabPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <GscSection tenantSlug={tenantSlug} data={overviewData?.gsc} isConnected={isConnected} />
          </motion.div>
        )}

        {activeTab === 'web' && (
          <motion.div
            key="overview-tab-web"
            variants={tabPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <WebAnalyticsSection tenantSlug={tenantSlug} data={overviewData?.web} isConnected={isConnected} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
