'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Copy,
  ExternalLink,
  RefreshCw,
  FileEdit,
  Check,
  X,
} from 'lucide-react';

import { useActiveBrand } from '@/providers/active-brand-context';
import { AnimatedSection } from '@/components/motion/animated-section';
import { AnimatedNumber } from '@/components/motion/animated-number';
import { SPRING_LAYOUT, tabPanelVariants } from '@/components/motion/motion-presets';

interface ScopedBrand {
  id: string;
  name: string;
}

interface ScopedLocation {
  id: string;
  brandId: string;
  name: string;
  city: string;
}

interface ListingsDashboardProps {
  tenantSlug: string;
  brands: ScopedBrand[];
  locations: ScopedLocation[];
  initialBrandId?: string;
  initialStoreId?: string;
}

export function ListingsDashboard({
  tenantSlug,
  brands,
  locations,
  initialBrandId,
  initialStoreId,
}: ListingsDashboardProps) {
  const brandCtx = useActiveBrand();
  const [selectedBrandId, setSelectedBrandId] = useState<string>(
    initialBrandId || brandCtx?.activeBrandId || brands[0]?.id || ''
  );

  useEffect(() => {
    if (brandCtx?.activeBrandId && brandCtx.activeBrandId !== selectedBrandId) {
      setSelectedBrandId(brandCtx.activeBrandId);
    }
  }, [brandCtx?.activeBrandId]);

  const filteredStores = locations.filter((loc) =>
    selectedBrandId ? loc.brandId === selectedBrandId : true
  );

  const [selectedStoreId, setSelectedStoreId] = useState<string>(
    initialStoreId || filteredStores[0]?.id || ''
  );

  useEffect(() => {
    if (filteredStores.length > 0 && !filteredStores.some((s) => s.id === selectedStoreId)) {
      setSelectedStoreId(filteredStores[0]!.id);
    }
  }, [selectedBrandId, filteredStores, selectedStoreId]);

  const [activeTab, setActiveTab] = useState<'listings' | 'changesets' | 'duplicates' | 'hours'>('listings');

  // State
  const [summary, setSummary] = useState<any>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [changesets, setChangesets] = useState<any[]>([]);
  const [duplicates, setDuplicates] = useState<any[]>([]);
  const [hours, setHours] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchSummary = async () => {
    try {
      const res = await fetch(`/api/tenants/${tenantSlug}/listings/summary${selectedBrandId ? `?brandId=${selectedBrandId}` : ''}`);
      if (res.ok) {
        const json = await res.json();
        setSummary(json.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStoreData = async () => {
    if (!selectedStoreId) return;
    setLoading(true);
    try {
      const [listRes, changeRes, dupRes, hourRes] = await Promise.all([
        fetch(`/api/tenants/${tenantSlug}/listings/stores/${selectedStoreId}`),
        fetch(`/api/tenants/${tenantSlug}/listings/changesets`),
        fetch(`/api/tenants/${tenantSlug}/listings/duplicates?storeId=${selectedStoreId}`),
        fetch(`/api/tenants/${tenantSlug}/listings/stores/${selectedStoreId}/hours`),
      ]);

      if (listRes.ok) {
        const json = await listRes.json();
        setListings(json.data || []);
      }
      if (changeRes.ok) {
        const json = await changeRes.json();
        setChangesets(json.data || []);
      }
      if (dupRes.ok) {
        const json = await dupRes.json();
        setDuplicates(json.data || []);
      }
      if (hourRes.ok) {
        const json = await hourRes.json();
        setHours(json.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [selectedBrandId]);

  useEffect(() => {
    fetchStoreData();
  }, [selectedStoreId]);

  const handleAuditAll = async () => {
    if (!selectedStoreId) return;
    setActionLoading('audit');
    try {
      const res = await fetch(`/api/tenants/${tenantSlug}/listings/stores/${selectedStoreId}`, {
        method: 'POST',
      });
      if (res.ok) {
        setNotice({ message: 'Store listings audit completed successfully.', type: 'success' });
        await fetchStoreData();
        await fetchSummary();
      } else {
        setNotice({ message: 'Failed to run audit.', type: 'error' });
      }
    } catch {
      setNotice({ message: 'Network error during audit.', type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleProposeChangeSet = async (listingId: string) => {
    setActionLoading(`propose-${listingId}`);
    try {
      const res = await fetch(`/api/tenants/${tenantSlug}/listings/changesets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId }),
      });
      if (res.ok) {
        setNotice({ message: 'Change set proposed for review.', type: 'success' });
        await fetchStoreData();
        await fetchSummary();
      } else {
        const data = await res.json();
        setNotice({ message: data.error?.message || 'Failed to propose change set.', type: 'error' });
      }
    } catch {
      setNotice({ message: 'Error proposing change set.', type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReviewChangeSet = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    setActionLoading(`review-${id}`);
    try {
      const res = await fetch(`/api/tenants/${tenantSlug}/listings/changesets/${id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, reviewNote: `Human reviewed via dashboard` }),
      });
      if (res.ok) {
        setNotice({ message: `Change set ${decision.toLowerCase()} successfully.`, type: 'success' });
        await fetchStoreData();
        await fetchSummary();
      } else {
        const data = await res.json();
        setNotice({ message: data.error?.message || 'Review action failed.', type: 'error' });
      }
    } catch {
      setNotice({ message: 'Network error during review.', type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleResolveDuplicate = async (id: string, status: string) => {
    setActionLoading(`dup-${id}`);
    try {
      const res = await fetch(`/api/tenants/${tenantSlug}/listings/duplicates/${id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, resolutionNote: 'Resolved via LocalBI UI' }),
      });
      if (res.ok) {
        setNotice({ message: 'Duplicate candidate resolved.', type: 'success' });
        await fetchStoreData();
        await fetchSummary();
      }
    } catch {
      setNotice({ message: 'Failed to resolve duplicate.', type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleSaveHours = async () => {
    if (!selectedStoreId) return;
    setActionLoading('save-hours');
    try {
      const res = await fetch(`/api/tenants/${tenantSlug}/listings/stores/${selectedStoreId}/hours`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hours }),
      });
      if (res.ok) {
        setNotice({ message: 'Store hours saved successfully.', type: 'success' });
        await fetchStoreData();
      } else {
        setNotice({ message: 'Failed to save store hours.', type: 'error' });
      }
    } catch {
      setNotice({ message: 'Network error saving hours.', type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const tabs = [
    { id: 'listings' as const, label: `Directory Presence (${listings.length})` },
    { id: 'changesets' as const, label: `Review Queue (${changesets.filter((c) => c.status === 'PENDING').length})` },
    { id: 'duplicates' as const, label: `Duplicates (${duplicates.length})` },
    { id: 'hours' as const, label: 'Structured Hours' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <AnimatedSection zone="header">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Local Listings & Citations
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              NAP consistency audit, duplicate detection, and human-in-the-loop sync engine across major directories.
            </p>
          </div>

          {/* Store Selector & NAP Audit Action */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              className="text-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 shadow-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 font-medium transition-colors"
            >
              {filteredStores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.city})
                </option>
              ))}
            </select>

            <button
              onClick={handleAuditAll}
              disabled={actionLoading === 'audit' || !selectedStoreId}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 transition active:scale-[0.98]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${actionLoading === 'audit' ? 'animate-spin' : ''}`} />
              Run NAP Audit
            </button>
          </div>
        </div>
      </AnimatedSection>

      {/* Notification Banner */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`flex items-center justify-between rounded-xl p-3 text-xs font-medium border shadow-xs ${
              notice.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            <span>{notice.message}</span>
            <button
              onClick={() => setNotice(null)}
              className="font-bold ml-4 p-1 hover:opacity-70 transition active:scale-[0.98]"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Summary KPI Cards */}
      <AnimatedSection zone="kpis">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <motion.div
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.15 }}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <span>NAP Health</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              {summary ? <AnimatedNumber value={summary.healthScore} unit="percentRaw" decimals={0} /> : '—'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Consistent directory data</div>
          </motion.div>

          <motion.div
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.15 }}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <span>Connected</span>
              <Building2 className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              {summary ? <AnimatedNumber value={summary.totalListings} /> : '—'}
            </div>
            <div className="mt-1 text-[11px] text-emerald-600 font-medium tabular-nums">
              {summary ? `${summary.healthyListings} healthy` : ''}
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.15 }}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <span>Mismatches</span>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-600 tabular-nums">
              {summary ? <AnimatedNumber value={summary.mismatchedListings} /> : '—'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Requires correction</div>
          </motion.div>

          <motion.div
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.15 }}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <span>Duplicates</span>
              <Copy className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-indigo-600 tabular-nums">
              {summary ? <AnimatedNumber value={summary.openDuplicates} /> : '—'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Flagged candidates</div>
          </motion.div>

          <motion.div
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.15 }}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <span>Review Queue</span>
              <Clock className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-indigo-600 tabular-nums">
              {summary ? <AnimatedNumber value={summary.pendingChangeSets} /> : '—'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Pending changesets</div>
          </motion.div>
        </div>
      </AnimatedSection>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-3.5 py-2.5 text-xs font-semibold rounded-lg transition-colors ${
                  isActive ? 'text-indigo-600 font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="active-listings-tab"
                    className="absolute inset-0 bg-indigo-50/80 border border-indigo-100 rounded-lg -z-0 pointer-events-none"
                    transition={SPRING_LAYOUT}
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Panels with AnimatePresence */}
      <AnimatePresence mode="wait">
        {activeTab === 'listings' && (
          <motion.div
            key="listings"
            variants={tabPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="space-y-4"
          >
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-500">Loading directory listings...</div>
            ) : listings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center bg-slate-50/50">
                <Building2 className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-2 text-sm font-semibold text-slate-900">No directory listings mapped yet</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Run an initial discovery or map a Google Business Profile or Apple Business Connect listing.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {listings.map((item) => (
                  <motion.div
                    key={item.id}
                    whileHover={{ y: -1.5 }}
                    transition={{ duration: 0.15 }}
                    className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{item.capabilities?.name || item.provider}</span>
                          {item.capabilities?.isManualOnly ? (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200/80">
                              Manual Portal
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200/80">
                              API Sync
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Status: <span className="font-medium text-slate-700">{item.status}</span>
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          item.napOverallStatus === 'HEALTHY'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : item.napOverallStatus === 'MISMATCH'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {item.napOverallStatus}
                      </span>
                    </div>

                    {/* NAP field comparison */}
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-medium">Business Name:</span>
                        <span className={`font-semibold ${item.napNameStatus === 'MATCH' ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {item.snapshotName || '(empty)'} ({item.napNameStatus})
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-medium">Phone Number:</span>
                        <span className={`font-semibold ${item.napPhoneStatus === 'MATCH' ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {item.snapshotPhone || '(empty)'} ({item.napPhoneStatus})
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-medium">Physical Address:</span>
                        <span className={`font-semibold ${item.napAddressStatus === 'MATCH' ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {item.snapshotAddress ? item.snapshotAddress.slice(0, 30) + '...' : '(empty)'} ({item.napAddressStatus})
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-medium">Website URL:</span>
                        <span className={`font-semibold ${item.napWebsiteStatus === 'MATCH' ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {item.snapshotWebsite || '(empty)'} ({item.napWebsiteStatus})
                        </span>
                      </div>
                    </div>

                    {/* Action Footer */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      {item.providerUrl ? (
                        <a
                          href={item.providerUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium transition active:scale-[0.98]"
                        >
                          View in Directory <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">No external link</span>
                      )}

                      {item.napOverallStatus === 'MISMATCH' && (
                        <button
                          onClick={() => handleProposeChangeSet(item.id)}
                          disabled={actionLoading === `propose-${item.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 border border-indigo-200/80 hover:bg-indigo-100 transition active:scale-[0.98]"
                        >
                          <FileEdit className="h-3.5 w-3.5" />
                          Propose Correction
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Tab 2: Change Sets Queue */}
        {activeTab === 'changesets' && (
          <motion.div
            key="changesets"
            variants={tabPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="space-y-4"
          >
            {changesets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center bg-slate-50/50">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                <h3 className="mt-2 text-sm font-semibold text-slate-900">No pending change sets</h3>
                <p className="mt-1 text-xs text-slate-500">All directory profiles match canonical data.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {changesets.map((cs) => (
                  <motion.div
                    key={cs.id}
                    whileHover={{ y: -1.5 }}
                    transition={{ duration: 0.15 }}
                    className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-900">{cs.listing?.provider || 'Listing'}</span>
                        <span className="ml-2 text-xs text-slate-500 tabular-nums">
                          Proposed: {new Date(cs.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          cs.status === 'PENDING'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : cs.status === 'APPLIED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : cs.status === 'MANUAL_ACTION_REQUIRED'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {cs.status}
                      </span>
                    </div>

                    {/* Diff items */}
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-2 text-xs">
                      {(cs.proposedChanges || []).map((diff: any, idx: number) => (
                        <div key={idx} className="border-b border-slate-200 pb-2 last:border-0 last:pb-0">
                          <div className="font-semibold text-slate-800 uppercase tracking-wider text-[11px]">{diff.field}</div>
                          <div className="grid grid-cols-2 gap-2 mt-1">
                            <div className="text-rose-700">
                              <span className="text-slate-500 font-medium">Current Provider:</span> {diff.providerValue || '(none)'}
                            </div>
                            <div className="text-emerald-700">
                              <span className="text-slate-500 font-medium">Canonical Target:</span> {diff.canonicalValue}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Review Note / Manual Instructions */}
                    {cs.reviewNote && (
                      <div className="text-xs bg-blue-50 border border-blue-200 text-blue-900 p-3 rounded-xl whitespace-pre-wrap font-mono">
                        {cs.reviewNote}
                      </div>
                    )}

                    {/* Action buttons if PENDING */}
                    {cs.status === 'PENDING' && (
                      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => handleReviewChangeSet(cs.id, 'REJECTED')}
                          disabled={actionLoading === `review-${cs.id}`}
                          className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 transition active:scale-[0.98]"
                        >
                          <X className="h-3.5 w-3.5 text-rose-500" />
                          Reject
                        </button>
                        <button
                          onClick={() => handleReviewChangeSet(cs.id, 'APPROVED')}
                          disabled={actionLoading === `review-${cs.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition active:scale-[0.98]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve & Apply
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Tab 3: Duplicate Candidates */}
        {activeTab === 'duplicates' && (
          <motion.div
            key="duplicates"
            variants={tabPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="space-y-4"
          >
            {duplicates.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center bg-slate-50/50">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                <h3 className="mt-2 text-sm font-semibold text-slate-900">No duplicate candidates detected</h3>
                <p className="mt-1 text-xs text-slate-500">No overlapping listings found on active providers.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {duplicates.map((dup) => (
                  <motion.div
                    key={dup.id}
                    whileHover={{ y: -1.5 }}
                    transition={{ duration: 0.15 }}
                    className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{dup.provider}</span>
                        <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700 border border-purple-200/80">
                          {dup.confidence} Confidence
                        </span>
                      </div>
                      <span className="text-xs text-slate-500 font-medium">Status: {dup.status}</span>
                    </div>

                    <p className="text-xs text-slate-600">{dup.evidenceSummary}</p>

                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span>Shared Phone: {dup.sharedPhone ? 'Yes' : 'No'}</span>
                      <span>Shared Address: {dup.sharedAddress ? 'Yes' : 'No'}</span>
                      <span>Shared Place ID: {dup.sharedPlaceId ? 'Yes' : 'No'}</span>
                    </div>

                    {dup.status === 'OPEN' && (
                      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => handleResolveDuplicate(dup.id, 'DISMISSED')}
                          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 transition active:scale-[0.98]"
                        >
                          Dismiss
                        </button>
                        <button
                          onClick={() => handleResolveDuplicate(dup.id, 'CONFIRMED_DUPLICATE')}
                          className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-purple-700 transition active:scale-[0.98]"
                        >
                          Confirm Duplicate
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Tab 4: Structured Store Hours */}
        {activeTab === 'hours' && (
          <motion.div
            key="hours"
            variants={tabPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-6"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-900 tracking-tight">Structured Weekly Hours</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Canonical opening and closing hours distributed to all verified directory profiles.
              </p>
            </div>

            <div className="space-y-3">
              {days.map((dayName, index) => {
                const currentDay = hours.find((h) => h.dayOfWeek === index) || {
                  dayOfWeek: index,
                  isClosed: false,
                  openTime: '09:00',
                  closeTime: '18:00',
                };

                return (
                  <div key={index} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                    <span className="w-28 text-xs font-semibold text-slate-900">{dayName}</span>

                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={currentDay.isClosed}
                          onChange={(e) => {
                            const updated = [...hours];
                            const idx = updated.findIndex((h) => h.dayOfWeek === index);
                            if (idx >= 0) {
                              updated[idx] = { ...updated[idx], isClosed: e.target.checked };
                            } else {
                              updated.push({ dayOfWeek: index, isClosed: e.target.checked, openTime: '09:00', closeTime: '18:00' });
                            }
                            setHours(updated);
                          }}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        Closed
                      </label>

                      {!currentDay.isClosed && (
                        <div className="flex items-center gap-2 text-xs">
                          <input
                            type="time"
                            value={currentDay.openTime || '09:00'}
                            onChange={(e) => {
                              const updated = [...hours];
                              const idx = updated.findIndex((h) => h.dayOfWeek === index);
                              if (idx >= 0) {
                                updated[idx] = { ...updated[idx], openTime: e.target.value };
                              } else {
                                updated.push({ dayOfWeek: index, isClosed: false, openTime: e.target.value, closeTime: '18:00' });
                              }
                              setHours(updated);
                            }}
                            className="rounded-lg border border-slate-200 px-2 py-1 text-slate-800 text-xs font-medium bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                          />
                          <span className="text-slate-400 font-medium">to</span>
                          <input
                            type="time"
                            value={currentDay.closeTime || '18:00'}
                            onChange={(e) => {
                              const updated = [...hours];
                              const idx = updated.findIndex((h) => h.dayOfWeek === index);
                              if (idx >= 0) {
                                updated[idx] = { ...updated[idx], closeTime: e.target.value };
                              } else {
                                updated.push({ dayOfWeek: index, isClosed: false, openTime: '09:00', closeTime: e.target.value });
                              }
                              setHours(updated);
                            }}
                            className="rounded-lg border border-slate-200 px-2 py-1 text-slate-800 text-xs font-medium bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <button
                onClick={handleSaveHours}
                disabled={actionLoading === 'save-hours'}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 transition active:scale-[0.98]"
              >
                Save Store Hours
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
