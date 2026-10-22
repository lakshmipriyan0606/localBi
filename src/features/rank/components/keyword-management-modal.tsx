'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Plus,
  Sparkles,
  Search,
} from 'lucide-react';
import { ScopedBrandDto, ScopedLocationDto } from '@/modules/reports/report-context-service';
import { notify } from '@/lib/notify';
import { backdropVariants, dialogScaleVariants } from '@/components/motion/motion-presets';

interface KeywordManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenantSlug: string;
  brandId: string;
  brands: ScopedBrandDto[];
  locations: ScopedLocationDto[];
  onKeywordAdded: () => Promise<void>;
}

export function KeywordManagementModal({
  isOpen,
  onClose,
  tenantSlug,
  brandId,
  brands,
  locations,
  onKeywordAdded,
}: KeywordManagementModalProps) {
  const [activeTab, setActiveTab] = useState<'MANUAL' | 'GBP'>('MANUAL');
  const [term, setTerm] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState(locations[0]?.id || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [minImpressions, setMinImpressions] = useState(1);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTerm = term.trim();
    if (cleanTerm.length < 2) {
      notify.error('Keyword must be at least 2 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/tenants/${tenantSlug}/rank/keywords`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          brandId,
          term: cleanTerm,
        }),
      });
      const data = await res.json();
      if (data.success && data.keyword) {
        if (selectedLocationId) {
          await fetch(`/api/tenants/${tenantSlug}/rank/keywords`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'assign_store',
              keywordId: data.keyword.id,
              storeId: selectedLocationId,
            }),
          });
        }
        notify.success(`Keyword "${cleanTerm}" added successfully.`);
        setTerm('');
        await onKeywordAdded();
        onClose();
      } else {
        notify.error(data.error || 'Failed to add keyword.');
      }
    } catch (err: unknown) {
      notify.error(err instanceof Error ? err.message : 'Error creating keyword.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImportFromGbp = async () => {
    if (!selectedLocationId) {
      notify.error('Select a store location first.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/tenants/${tenantSlug}/rank/keywords`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'import_gbp',
          brandId,
          locationId: selectedLocationId,
          minSearches: minImpressions,
        }),
      });
      const data = await res.json();
      if (data.success) {
        notify.success(`Imported ${data.importedCount} search keywords from GBP.`);
        await onKeywordAdded();
        onClose();
      } else {
        notify.error(data.error || 'Failed to import GBP terms.');
      }
    } catch (err: unknown) {
      notify.error(err instanceof Error ? err.message : 'Error importing keywords.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeBrandName = brands.find((b) => b.id === brandId)?.name || 'Current Brand';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            variants={backdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            onClick={onClose}
          />

          {/* Modal Card */}
          <motion.div
            variants={dialogScaleVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative w-full max-w-lg bg-white rounded-2xl border border-slate-200/90 shadow-2xl p-6 z-10 space-y-5"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Plus className="h-4.5 w-4.5 text-indigo-600" />
                  Manage Tracked Keywords
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Add target search terms to track for <strong className="text-slate-800">{activeBrandName}</strong>
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tab Selector */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('MANUAL')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  activeTab === 'MANUAL'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Manual Keyword
              </button>
              <button
                onClick={() => setActiveTab('GBP')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'GBP'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="h-3 w-3 text-indigo-600" /> Import from GBP
              </button>
            </div>

            {/* Tab 1: Manual Addition */}
            {activeTab === 'MANUAL' && (
              <form onSubmit={handleManualAdd} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Keyword or Query
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. coffee shop near me, best dental clinic"
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                    autoFocus
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Keywords are automatically normalized for deterministic ranking analysis.
                  </p>
                </div>

                {locations.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Assign to Store Location (Optional)
                    </label>
                    <select
                      value={selectedLocationId}
                      onChange={(e) => setSelectedLocationId(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                    >
                      <option value="">All Locations (Brand Level)</option>
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} {loc.city ? `(${loc.city})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || term.trim().length < 2}
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-lg shadow-xs disabled:opacity-50 transition-all cursor-pointer"
                  >
                    {isSubmitting ? 'Saving Keyword...' : 'Add Tracked Keyword'}
                  </button>
                </div>
              </form>
            )}

            {/* Tab 2: GBP Import */}
            {activeTab === 'GBP' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Location to Pull Customer Search Queries
                  </label>
                  <select
                    value={selectedLocationId}
                    onChange={(e) => setSelectedLocationId(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  >
                    <option value="">Select a location...</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} {loc.city ? `(${loc.city})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Minimum Searches Threshold
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={minImpressions}
                    onChange={(e) => setMinImpressions(parseInt(e.target.value, 10) || 1)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleImportFromGbp}
                    disabled={!selectedLocationId || isSubmitting}
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-lg shadow-xs disabled:opacity-50 transition-all cursor-pointer"
                  >
                    {isSubmitting ? 'Importing...' : 'Import Customer Terms'}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
