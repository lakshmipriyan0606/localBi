'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Lightbulb,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Filter,
  Search,
  RefreshCw,
  ShieldCheck,
  MapPin,
  FileText,
  Package,
  Layers,
  BarChart3,
} from 'lucide-react';
import {
  OpportunityDto,
  OpportunitySummaryStats,
  OpportunityStatus,
  OpportunityPriority,
  OpportunityActionType,
  DismissalReason,
  DismissalReasonValue,
  OpportunityStatusValue,
} from '@/modules/intelligence/opportunity-types';
import { ScopedBrandDto, ScopedLocationDto } from '@/modules/reports/report-context-service';
import { useActiveBrand } from '@/providers/active-brand-context';
import { AnimatedSection } from '@/components/motion/animated-section';
import { AnimatedNumber } from '@/components/motion/animated-number';
import { SPRING_LAYOUT, backdropVariants, dialogScaleVariants } from '@/components/motion/motion-presets';

interface Props {
  tenantSlug: string;
  brands: ScopedBrandDto[];
  stores: ScopedLocationDto[];
  initialBrandId?: string;
}

export function OpportunityExplorer({
  tenantSlug,
  brands,
  stores,
  initialBrandId,
}: Props) {
  const brandCtx = useActiveBrand();
  const [selectedBrandId, setSelectedBrandId] = useState<string>(
    initialBrandId || brandCtx?.activeBrandId || brands[0]?.id || ''
  );

  useEffect(() => {
    if (brandCtx?.activeBrandId && brandCtx.activeBrandId !== selectedBrandId) {
      setSelectedBrandId(brandCtx.activeBrandId);
      setSelectedStoreId('');
    }
  }, [brandCtx?.activeBrandId]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ACTIVE');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Data states
  const [opportunities, setOpportunities] = useState<OpportunityDto[]>([]);
  const [stats, setStats] = useState<OpportunitySummaryStats | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Dismissal Modal State
  const [dismissModalOpen, setDismissModalOpen] = useState<boolean>(false);
  const [dismissTargetId, setDismissTargetId] = useState<string | null>(null);
  const [selectedReason, setSelectedReason] = useState<DismissalReasonValue>(
    DismissalReason.NOT_RELEVANT
  );
  const [isSubmittingDismiss, setIsSubmittingDismiss] = useState<boolean>(false);

  useEffect(() => {
    if (!dismissModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmittingDismiss) {
        setDismissModalOpen(false);
        setDismissTargetId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dismissModalOpen, isSubmittingDismiss]);

  // Fetch opportunities
  const loadOpportunities = useCallback(async () => {
    if (!selectedBrandId) return;
    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.set('brandId', selectedBrandId);
      if (selectedStoreId) params.set('storeId', selectedStoreId);

      if (statusFilter === 'ACTIVE') {
        // default server behavior fetches OPEN, IN_REVIEW, ACCEPTED
      } else if (statusFilter !== 'ALL') {
        params.set('status', statusFilter);
      } else {
        params.set('status', 'ALL');
      }

      if (priorityFilter !== 'ALL') {
        params.set('priority', priorityFilter);
      }

      if (searchQuery.trim()) {
        params.set('search', searchQuery.trim());
      }

      const res = await fetch(
        `/api/tenants/${tenantSlug}/intelligence/opportunities?${params.toString()}`
      );
      if (!res.ok) {
        throw new Error('Failed to load opportunities');
      }

      const data = await res.json();
      setOpportunities(data.opportunities || []);
      setStats(data.stats || null);
      setTotalCount(data.total || 0);
    } catch (err: any) {
      setError(err.message || 'Error loading opportunities');
    } finally {
      setIsLoading(false);
    }
  }, [tenantSlug, selectedBrandId, selectedStoreId, statusFilter, priorityFilter, searchQuery]);

  useEffect(() => {
    loadOpportunities();
  }, [loadOpportunities]);

  // Run evaluation pipeline
  const handleRunEvaluation = async () => {
    if (!selectedBrandId) return;
    setIsEvaluating(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch(`/api/tenants/${tenantSlug}/intelligence/opportunities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brandId: selectedBrandId }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error?.message || 'Failed to run opportunity evaluation');
      }

      const result = await res.json();
      setSuccessMessage(
        `Evaluation complete! Processed factual signals: ${result.created} new recommendations detected, ${result.updated} updated.`
      );
      await loadOpportunities();
    } catch (err: any) {
      setError(err.message || 'Error running evaluation pipeline');
    } finally {
      setIsEvaluating(false);
    }
  };

  // Workflow transition
  const handleStatusChange = async (
    opportunityId: string,
    status: OpportunityStatusValue,
    dismissalReason?: string
  ) => {
    setError(null);
    try {
      const res = await fetch(
        `/api/tenants/${tenantSlug}/intelligence/opportunities/${opportunityId}/workflow`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status, dismissalReason }),
        }
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error?.message || 'Failed to update opportunity status');
      }

      await loadOpportunities();
    } catch (err: any) {
      setError(err.message || 'Failed to update status');
    }
  };

  const handleConfirmDismiss = async () => {
    if (!dismissTargetId) return;
    setIsSubmittingDismiss(true);
    try {
      await handleStatusChange(dismissTargetId, OpportunityStatus.DISMISSED, selectedReason);
      setDismissModalOpen(false);
      setDismissTargetId(null);
    } finally {
      setIsSubmittingDismiss(false);
    }
  };

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case OpportunityPriority.CRITICAL:
        return 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-500/20';
      case OpportunityPriority.HIGH:
        return 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/20';
      case OpportunityPriority.MEDIUM:
        return 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-500/20';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200 ring-slate-500/20';
    }
  };

  const getSourceBadgeClass = (source: string) => {
    switch (source) {
      case 'GSC':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'GBP':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'LOCAL_RANK':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'LOCALBI':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'MERCHANT':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  const getActionTypeLabel = (actionType: string) => {
    switch (actionType) {
      case OpportunityActionType.UPDATE_METADATA:
        return 'Update Page Metadata';
      case OpportunityActionType.IMPROVE_EXISTING_PAGE:
        return 'Improve Existing Page';
      case OpportunityActionType.CREATE_PAGE:
        return 'Create Landing Page';
      case OpportunityActionType.FIX_GBP_PROFILE:
        return 'Complete GBP Profile';
      case OpportunityActionType.RESPOND_TO_REVIEWS:
        return 'Respond to Reviews';
      case OpportunityActionType.FIX_MERCHANT_PRODUCT:
        return 'Fix Merchant Issue';
      case OpportunityActionType.INVESTIGATE_RANK_DECLINE:
        return 'Investigate Rank Drop';
      case OpportunityActionType.IMPROVE_CTA:
        return 'Optimize CTAs & Phone';
      case OpportunityActionType.ADD_KEYWORD_TRACKING:
        return 'Track Keyword Growth';
      default:
        return actionType;
    }
  };

  const statusTabs = [
    { id: 'ACTIVE', label: 'Active Recommendations' },
    { id: OpportunityStatus.ACCEPTED, label: `Accepted (${stats?.accepted ?? 0})` },
    { id: OpportunityStatus.COMPLETED, label: `Completed (${stats?.completed ?? 0})` },
    { id: OpportunityStatus.DISMISSED, label: `Dismissed (${stats?.dismissed ?? 0})` },
    { id: 'ALL', label: 'All Records' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Top Banner / Header */}
      <AnimatedSection zone="header">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200/80 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
                <Lightbulb className="w-5 h-5" />
              </span>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                SEO Opportunity Engine
              </h1>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Factual search signals, explainable recommendations, and transparent priority scoring. Zero black-box metrics.
            </p>
          </div>

          {/* Store Selector + Evaluation CTA */}
          <div className="flex flex-wrap items-center gap-3">
            {stores.length > 0 && (
              <select
                value={selectedStoreId}
                onChange={(e) => setSelectedStoreId(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-800 shadow-xs focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 transition-colors font-medium"
              >
                <option value="">All Store Locations</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={handleRunEvaluation}
              disabled={isEvaluating}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-amber-600 rounded-lg shadow-xs hover:bg-amber-700 disabled:opacity-50 transition active:scale-[0.98]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isEvaluating ? 'animate-spin' : ''}`} />
              {isEvaluating ? 'Evaluating Signals...' : 'Run Signal Evaluation'}
            </button>
          </div>
        </div>
      </AnimatedSection>

      {/* Notifications */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-700 flex items-center justify-between shadow-xs font-medium"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-rose-500 hover:text-rose-700 font-semibold p-1 transition active:scale-[0.98]"
            >
              Dismiss
            </button>
          </motion.div>
        )}

        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800 flex items-center justify-between shadow-xs font-medium"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
            <button
              onClick={() => setSuccessMessage(null)}
              className="text-emerald-600 hover:text-emerald-800 font-semibold p-1 transition active:scale-[0.98]"
            >
              Close
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* KPI Stats Overview */}
      {stats && (
        <AnimatedSection zone="kpis">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <motion.div
              whileHover={{ y: -1.5 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.15 }}
              className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Pipeline</span>
                <span className="p-2 rounded-lg bg-slate-100 text-slate-600">
                  <Layers className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-slate-900 tabular-nums">
                  <AnimatedNumber value={stats.open + stats.inReview} />
                </span>
                <span className="text-xs text-slate-500 font-normal">ready for action</span>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -1.5 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.15 }}
              className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-rose-600">Critical Priority</span>
                <span className="p-2 rounded-lg bg-rose-50 text-rose-600">
                  <AlertTriangle className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-rose-600 tabular-nums">
                  <AnimatedNumber value={stats.byPriority.critical} />
                </span>
                <span className="text-xs text-slate-500 font-normal">high commercial impact</span>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -1.5 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.15 }}
              className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-600">High Growth</span>
                <span className="p-2 rounded-lg bg-amber-50 text-amber-600">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-amber-600 tabular-nums">
                  <AnimatedNumber value={stats.byPriority.high} />
                </span>
                <span className="text-xs text-slate-500 font-normal">strong search demand</span>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -1.5 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.15 }}
              className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Accepted / Executed</span>
                <span className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-emerald-600 tabular-nums">
                  <AnimatedNumber value={stats.accepted + stats.completed} />
                </span>
                <span className="text-xs text-slate-500 font-normal tabular-nums">{stats.completed} marked done</span>
              </div>
            </motion.div>
          </div>
        </AnimatedSection>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-medium">
            {statusTabs.map((tab) => {
              const isActive = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`relative px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'text-slate-900 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-opportunity-tab"
                      className="absolute inset-0 bg-white rounded-lg shadow-xs -z-0 pointer-events-none"
                      transition={SPRING_LAYOUT}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative min-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search keyword or store..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-amber-500 focus:border-amber-500 transition-colors"
            />
          </div>
        </div>

        {/* Secondary Filters */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-medium flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Priority:
          </span>
          {['ALL', OpportunityPriority.CRITICAL, OpportunityPriority.HIGH, OpportunityPriority.MEDIUM, OpportunityPriority.LOW].map(
            (p) => (
              <button
                key={p}
                onClick={() => setPriorityFilter(p)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition active:scale-[0.98] ${
                  priorityFilter === p
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {p === 'ALL' ? 'All Priorities' : p}
              </button>
            )
          )}
        </div>
      </div>

      {/* Opportunity Cards List */}
      <AnimatedSection zone="table">
        {isLoading ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center shadow-xs">
            <RefreshCw className="w-6 h-6 text-amber-500 animate-spin mx-auto mb-3" />
            <h3 className="text-xs font-semibold text-slate-900">Loading SEO opportunities...</h3>
            <p className="text-[11px] text-slate-500 mt-1">Ingesting search signals and evaluating transparent rule engine.</p>
          </div>
        ) : opportunities.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center shadow-xs">
            <Lightbulb className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900">No opportunities match the selected criteria</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              Run the Signal Evaluation pipeline to ingest real customer search data across Google Search Console, Google Business Profile, and geo-grid tracking.
            </p>
            <button
              onClick={handleRunEvaluation}
              disabled={isEvaluating}
              className="mt-4 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-amber-600 rounded-lg shadow-xs hover:bg-amber-700 transition active:scale-[0.98]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isEvaluating ? 'animate-spin' : ''}`} />
              Run Signal Evaluation
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 px-1">
              <span className="tabular-nums">Showing {opportunities.length} of {totalCount} recommendations</span>
              <span>Sorted by deterministic Priority Score (0–100)</span>
            </div>

            {opportunities.map((opp) => (
              <motion.div
                key={opp.id}
                whileHover={{ y: -1.5 }}
                transition={{ duration: 0.15 }}
                className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs relative overflow-hidden"
              >
                {/* Left Color Accent Bar based on Priority */}
                <div
                  className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                    opp.priority === OpportunityPriority.CRITICAL
                      ? 'bg-rose-500'
                      : opp.priority === OpportunityPriority.HIGH
                      ? 'bg-amber-500'
                      : opp.priority === OpportunityPriority.MEDIUM
                      ? 'bg-blue-500'
                      : 'bg-slate-400'
                  }`}
                />

                <div className="pl-2">
                  {/* Header row: Title + Priority + Confidence + Action Type */}
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ring-1 tabular-nums ${getPriorityBadgeClass(
                            opp.priority
                          )}`}
                        >
                          {opp.priority} ({opp.priorityScore.toFixed(0)}/100)
                        </span>

                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200/80">
                          {getActionTypeLabel(opp.actionType)}
                        </span>

                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200/80 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          {opp.confidence} Confidence
                        </span>

                        {opp.status !== OpportunityStatus.OPEN && (
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                              opp.status === OpportunityStatus.ACCEPTED
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : opp.status === OpportunityStatus.COMPLETED
                                ? 'bg-slate-800 text-white border-slate-800'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            Status: {opp.status}
                          </span>
                        )}
                      </div>

                      <h2 className="text-base font-semibold text-slate-900 tracking-tight">{opp.title}</h2>
                    </div>

                    {/* Human Workflow Action Buttons */}
                    <div className="flex items-center gap-2 self-start">
                      {opp.status !== OpportunityStatus.ACCEPTED && opp.status !== OpportunityStatus.COMPLETED && (
                        <button
                          onClick={() => handleStatusChange(opp.id, OpportunityStatus.ACCEPTED)}
                          className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-lg transition active:scale-[0.98] flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Accept
                        </button>
                      )}

                      {opp.status === OpportunityStatus.ACCEPTED && (
                        <button
                          onClick={() => handleStatusChange(opp.id, OpportunityStatus.COMPLETED)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition active:scale-[0.98] flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Done
                        </button>
                      )}

                      {opp.status !== OpportunityStatus.DISMISSED && (
                        <button
                          onClick={() => {
                            setDismissTargetId(opp.id);
                            setDismissModalOpen(true);
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition active:scale-[0.98] flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5 text-slate-400" />
                          Dismiss
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Summary / Explainable Rationale */}
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{opp.summary}</p>

                  {/* Affected Entities */}
                  <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                    {opp.storeName && (
                      <span className="flex items-center gap-1 font-medium bg-slate-50 border border-slate-200/80 px-2 py-0.5 rounded-lg text-[11px]">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        Store: {opp.storeName}
                      </span>
                    )}
                    {opp.pageSlug && (
                      <span className="flex items-center gap-1 font-medium bg-slate-50 border border-slate-200/80 px-2 py-0.5 rounded-lg text-[11px]">
                        <FileText className="w-3 h-3 text-slate-400" />
                        Page: /{opp.pageSlug}
                      </span>
                    )}
                    {opp.productName && (
                      <span className="flex items-center gap-1 font-medium bg-slate-50 border border-slate-200/80 px-2 py-0.5 rounded-lg text-[11px]">
                        <Package className="w-3 h-3 text-slate-400" />
                        Product: {opp.productName}
                      </span>
                    )}
                    {opp.keywordTerm && (
                      <span className="flex items-center gap-1 font-medium bg-slate-50 border border-slate-200/80 px-2 py-0.5 rounded-lg text-[11px]">
                        <Search className="w-3 h-3 text-slate-400" />
                        Query: {opp.keywordTerm}
                      </span>
                    )}
                    <span className="text-slate-400 text-[11px] ml-auto tabular-nums">
                      Evaluated: {new Date(opp.lastEvaluatedAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Explicit Evidence Breakdown */}
                  {opp.evidence && opp.evidence.length > 0 && (
                    <div className="mt-3 bg-slate-50 border border-slate-100 rounded-xl p-3">
                      <div className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <BarChart3 className="w-3.5 h-3.5 text-slate-500" />
                        Supporting Evidence & Provenance:
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                        {opp.evidence.map((ev) => (
                          <div
                            key={ev.id}
                            className="bg-white border border-slate-200/80 rounded-lg p-2.5 flex flex-col justify-between shadow-xs"
                          >
                            <div className="flex items-center justify-between text-[11px] mb-1">
                              <span
                                className={`font-bold px-1.5 py-0.5 rounded-full border text-[9px] uppercase tracking-wider ${getSourceBadgeClass(
                                  ev.source
                                )}`}
                              >
                                {ev.source}
                              </span>
                              <span className="text-slate-400 text-[10px]">{ev.metric.replace(/_/g, ' ')}</span>
                            </div>
                            <div className="text-xs font-bold text-slate-900 tabular-nums">
                              {ev.formattedValue || String(ev.value)}
                            </div>
                            {ev.entityLabel && (
                              <div className="text-[10px] text-slate-500 truncate mt-0.5">
                                {ev.entityLabel}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Dismissal details if dismissed */}
                  {opp.status === OpportunityStatus.DISMISSED && (
                    <div className="mt-3 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-2.5">
                      <strong>Dismissed reason:</strong> {opp.dismissalReason?.replace(/_/g, ' ') || 'None provided'}{' '}
                      on {opp.dismissedAt ? new Date(opp.dismissedAt).toLocaleDateString() : 'N/A'}.
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatedSection>

      {/* Dismissal Reason Modal with AnimatePresence */}
      <AnimatePresence>
        {dismissModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
              onClick={() => {
                if (!isSubmittingDismiss) {
                  setDismissModalOpen(false);
                  setDismissTargetId(null);
                }
              }}
            />
            <motion.div
              variants={dialogScaleVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="relative z-10 bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4"
            >
              <h3 className="text-base font-semibold text-slate-900 tracking-tight">Dismiss Recommendation</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Select why this opportunity is not being pursued. This informs future signal evaluations and prevents premature re-generation.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Dismissal Reason:</label>
                <select
                  value={selectedReason}
                  onChange={(e) => setSelectedReason(e.target.value as DismissalReasonValue)}
                  className="w-full text-xs font-medium border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 text-slate-800 focus:outline-none focus:bg-white focus:ring-1 focus:ring-amber-500 focus:border-amber-500 transition-colors"
                >
                  <option value={DismissalReason.NOT_RELEVANT}>Not relevant to business strategy</option>
                  <option value={DismissalReason.ALREADY_ADDRESSED}>Already addressed / being handled</option>
                  <option value={DismissalReason.BUSINESS_DECISION}>Intentional business decision</option>
                  <option value={DismissalReason.INCORRECT_MAPPING}>Incorrect keyword or store association</option>
                  <option value={DismissalReason.LOW_PRIORITY}>Low commercial return at this time</option>
                  <option value={DismissalReason.OTHER}>Other operational reason</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setDismissModalOpen(false);
                    setDismissTargetId(null);
                  }}
                  disabled={isSubmittingDismiss}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition active:scale-[0.98]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDismiss}
                  disabled={isSubmittingDismiss}
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg shadow-xs transition active:scale-[0.98] disabled:opacity-50"
                >
                  {isSubmittingDismiss ? 'Dismissing...' : 'Confirm Dismissal'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
