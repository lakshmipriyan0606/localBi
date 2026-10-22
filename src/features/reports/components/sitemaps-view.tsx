'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  RefreshCw,
  Trash2,
  Filter,
  FileCode,
} from 'lucide-react';
import { browserClient } from '@/lib/http/browser-client';
import { notify } from '@/lib/notify';
import type {
  GscSitemapItem,
  GscSitemapsSummary,
} from '@/modules/integrations/google/gsc-sitemaps-service';

export interface SitemapsViewProps {
  tenantSlug: string;
  propertyUrl: string;
}

export function SitemapsView({ tenantSlug, propertyUrl }: SitemapsViewProps) {
  const [data, setData] = useState<GscSitemapsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // New Sitemap Input
  const [sitemapInput, setSitemapInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Top URL Inspection bar
  const [inspectUrlInput, setInspectUrlInput] = useState('');
  const [isInspecting, setIsInspecting] = useState(false);

  // Filter
  const [filterText, setFilterText] = useState('');
  const [showFilter, setShowFilter] = useState(false);

  const fetchSitemaps = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await browserClient.get<{ success: boolean; data: GscSitemapsSummary }>(
        `/tenants/${tenantSlug}/reports/gsc/sitemaps`
      );
      if (res.data?.success) {
        setData(res.data.data);
        if (isManualRefresh) {
          notify.success('Updated sitemaps from Google Search Console!');
        }
      }
    } catch (err: unknown) {
      notify.error((err as Error).message || 'Failed to fetch GSC sitemaps');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSitemaps();
  }, [tenantSlug]);

  const handleSubmitSitemap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sitemapInput.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await browserClient.post<{ success: boolean; data: GscSitemapItem }>(
        `/tenants/${tenantSlug}/reports/gsc/sitemaps`,
        { sitemapUrl: sitemapInput.trim() }
      );
      if (res.data?.success) {
        notify.success('Sitemap submitted to Google Search Console!');
        setSitemapInput('');
        await fetchSitemaps();
      }
    } catch (err: unknown) {
      notify.error((err as Error).message || 'Failed to submit sitemap to GSC');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSitemap = async (sitemapUrl: string) => {
    if (!confirm(`Are you sure you want to remove sitemap "${sitemapUrl}" from Google Search Console?`)) {
      return;
    }

    try {
      await browserClient.delete(
        `/tenants/${tenantSlug}/reports/gsc/sitemaps`,
        { data: { sitemapUrl } }
      );
      notify.success('Sitemap removed from Google Search Console');
      await fetchSitemaps();
    } catch (err: unknown) {
      notify.error((err as Error).message || 'Failed to delete sitemap');
    }
  };

  const handleInspectUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const target = inspectUrlInput.trim() || propertyUrl;
    setIsInspecting(true);
    window.location.href = `/client/${tenantSlug}/reports/gsc/pages?inspect=${encodeURIComponent(target)}`;
  };

  const cleanSitePrefix = propertyUrl ? propertyUrl.replace(/\/$/, '') + '/' : 'https://.../';
  const sitemaps = data?.sitemaps || [];
  const filteredSitemaps = sitemaps.filter((s) =>
    s.path.toLowerCase().includes(filterText.toLowerCase())
  );

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#dadce0] bg-white p-12 text-center space-y-3 font-sans">
        <div className="w-8 h-8 border-3 border-[#0f9d58] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-medium text-[#202124]">Connecting to Google Search Console Sitemaps API...</p>
        <p className="text-[11px] text-[#5f6368]">Retrieving submitted XML sitemaps and index status.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* ── Top Google Search Console URL Inspection Search Bar ── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex-1 max-w-2xl rounded-lg border border-slate-200/90 bg-white hover:border-slate-300 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 shadow-2xs transition-all px-3.5 py-1.5 flex items-center gap-2.5">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <form onSubmit={handleInspectUrl} className="flex-1 flex items-center gap-2">
            <input
              type="text"
              placeholder={`Inspect any URL in "${propertyUrl}"`}
              value={inspectUrlInput}
              onChange={(e) => setInspectUrlInput(e.target.value)}
              className="w-full bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isInspecting}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 shrink-0 px-2.5 py-1 rounded-md hover:bg-indigo-50 cursor-pointer disabled:opacity-50 transition-colors"
            >
              Inspect
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={() => fetchSitemaps(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs cursor-pointer disabled:opacity-50 self-end sm:self-auto transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-indigo-600' : 'text-slate-500'}`} />
          <span>{refreshing ? 'Syncing...' : 'Sync with GSC'}</span>
        </button>
      </div>

      {/* ── Title Header ── */}
      <div className="pt-1">
        <h2 className="text-[20px] font-bold text-slate-900 tracking-tight">
          Sitemaps
        </h2>
        <p className="text-[12.5px] text-slate-500 mt-0.5">
          Submit and track XML sitemaps registered with Google Search Console
        </p>
      </div>

      {/* ── Card 1: Add a new sitemap ── */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          Add a new sitemap
        </h3>

        <form onSubmit={handleSubmitSitemap} className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 flex items-center rounded-lg border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 py-1.5 px-3 transition-all">
            <span className="text-xs font-mono text-slate-400 select-none truncate shrink-0">
              {cleanSitePrefix}
            </span>
            <input
              type="text"
              placeholder="sitemap.xml"
              value={sitemapInput}
              onChange={(e) => setSitemapInput(e.target.value)}
              className="flex-1 min-w-[120px] bg-transparent text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none pl-1"
            />
          </div>

          <button
            type="submit"
            disabled={!sitemapInput.trim() || isSubmitting}
            className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer shrink-0 ${
              sitemapInput.trim() && !isSubmitting
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
            }`}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Sitemap'}
          </button>
        </form>
      </div>

      {/* ── Card 2: Submitted sitemaps ── */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Submitted sitemaps
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Active sitemap discovery indexes recognized by Google
            </p>
          </div>

          <div className="flex items-center gap-2">
            {showFilter && (
              <input
                type="text"
                placeholder="Filter by sitemap..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                className="px-2.5 py-1 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-indigo-500 shadow-2xs"
                autoFocus
              />
            )}
            <button
              type="button"
              onClick={() => setShowFilter(!showFilter)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 transition-colors cursor-pointer shadow-2xs"
              title="Filter by sitemap"
            >
              <Filter className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Sitemaps Table */}
        <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-slate-600 text-[11.5px] font-semibold select-none">
                <th className="py-2.5 px-3">Sitemap</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Submitted</th>
                <th className="py-2.5 px-3">Last read</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Discovered pages</th>
                <th className="py-2.5 px-3 text-right">Discovered videos</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSitemaps.length > 0 ? (
                filteredSitemaps.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <FileCode className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <a
                          href={item.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-indigo-600 hover:text-indigo-800 hover:underline truncate max-w-sm"
                        >
                          {item.path}
                        </a>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-500">
                      {item.type}
                    </td>
                    <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">
                      {item.submitted}
                    </td>
                    <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">
                      {item.lastRead}
                    </td>
                    <td className="py-3 px-3">
                      {item.status === 'Success' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                          Success
                        </span>
                      ) : item.status === 'Pending' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80">
                          Pending
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-[11px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80">
                          {item.status}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-900 tabular-nums" data-numeric="true">
                      {item.discoveredPages.toLocaleString('en-US')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-900 tabular-nums" data-numeric="true">
                      {item.discoveredVideos.toLocaleString('en-US')}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteSitemap(item.path)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Delete sitemap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500 text-xs">
                    No sitemaps submitted yet. Enter a sitemap URL above (e.g. <span className="font-mono text-slate-700 font-medium">sitemap.xml</span>) and click Submit.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ── Table Pagination Bar ── */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <div className="text-[11.5px] text-slate-400">
            {filteredSitemaps.length > 0
              ? `Showing 1–${filteredSitemaps.length} of ${filteredSitemaps.length} sitemaps`
              : '0 sitemaps found'}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11.5px] text-slate-400">Google Search Console verified</span>
          </div>
        </div>
      </div>
    </div>
  );
}
