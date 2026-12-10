import React, { useState } from 'react';
import { AppendixKey, APPENDICES_LIST } from './HeaderNav';
import { CommittedVolumeChart } from './CommittedVolumeChart';
import {
  PurchaseRequest,
  PurchaseOrder,
  DisbursementVoucher,
  JournalEntryVoucher
} from '../types/gam';
import {
  ArrowRight,
  Search,
  LayoutGrid,
  List,
  Lock,
  FileEdit,
  FileSpreadsheet,
  FileDown,
  Loader2,
  History
} from 'lucide-react';
import { BatchPdfProgress } from '../utils/batchPdfExport';

export interface AppendixStat {
  docNo: string;
  isLocked: boolean;
  committedCount: number;
}

interface Props {
  onSelectAppendix: (key: AppendixKey) => void;
  lastActiveAppendix: AppendixKey;
  appendixStats: Record<AppendixKey, AppendixStat>;
  isSupabaseLive: boolean;
  committedPrs: PurchaseRequest[];
  committedPos: PurchaseOrder[];
  committedDvs: DisbursementVoucher[];
  committedJevs: JournalEntryVoucher[];
  onExportAllPdf?: () => Promise<unknown>;
  isExportingBatchPdf?: boolean;
  batchPdfProgress?: BatchPdfProgress | null;
  onOpenHistory?: () => void;
  draftHistoryCount?: number;
}

const SIMPLE_DESCRIPTIONS: Record<AppendixKey, string> = {
  app60: 'Requisition supplies and equipment',
  app61: 'Official supplier purchase order contract',
  app32: 'Authorize payment voucher and deductions',
  app38: 'Summary report of checks issued',
  app44: 'Accountability report for cash advances',
  app36: 'Double-entry journal entry voucher',
  app5: 'Master ledger classifying UACS accounts',
  app6: 'Sub-ledger tracking individual suppliers',
  app57: 'Inventory supplies ledger card',
  app58: 'Warehouse supply stock card'
};

const CATEGORY_PILL_STYLES: Record<string, string> = {
  Procurement: 'bg-indigo-50/85 text-indigo-700 border-indigo-200/90',
  Disbursement: 'bg-emerald-50/85 text-emerald-700 border-emerald-200/90',
  Accounting: 'bg-amber-50/85 text-amber-700 border-amber-200/90',
  Inventory: 'bg-cyan-50/85 text-cyan-700 border-cyan-200/90'
};

const ICON_WELL_STYLES: Record<string, string> = {
  Procurement:
    'from-sky-400/25 via-indigo-400/20 to-cyan-400/25 text-indigo-700 ring-indigo-500/15',
  Disbursement:
    'from-emerald-400/25 via-teal-400/20 to-cyan-400/25 text-teal-800 ring-teal-500/15',
  Accounting:
    'from-amber-400/25 via-orange-300/20 to-sky-400/20 text-amber-800 ring-amber-500/15',
  Inventory:
    'from-cyan-400/25 via-sky-400/20 to-teal-400/25 text-cyan-800 ring-cyan-500/15'
};

const GLASS_PANEL =
  'bg-white/[0.42] backdrop-blur-md border border-white/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_8px_24px_-6px_rgba(14,116,144,0.12)]';

const AERO_PRIMARY_BTN =
  "relative overflow-hidden bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white border border-teal-400/80 shadow-md shadow-teal-600/25 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none";

export const DashboardView: React.FC<Props> = ({
  onSelectAppendix,
  lastActiveAppendix,
  appendixStats,
  isSupabaseLive,
  committedPrs,
  committedPos,
  committedDvs,
  committedJevs,
  onExportAllPdf,
  isExportingBatchPdf = false,
  batchPdfProgress = null,
  onOpenHistory,
  draftHistoryCount = 0
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const categories = ['All', 'Procurement', 'Disbursement', 'Accounting', 'Inventory'];

  const totalCommitted = (Object.values(appendixStats) as AppendixStat[]).reduce(
    (sum, s) => sum + (s?.committedCount || 0),
    0
  );

  const filteredItems = APPENDICES_LIST.filter((item) => {
    const matchesCategory =
      selectedCategory === 'All' || item.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.code.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      (SIMPLE_DESCRIPTIONS[item.key] || '').toLowerCase().includes(q) ||
      (appendixStats[item.key]?.docNo || '').toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="max-w-6xl mx-auto py-1.5 sm:py-4 space-y-4 sm:space-y-5 text-[#0F172A]">
      {/* Translucent Frosted Glass Command Header */}
      <section
        className={`${GLASS_PANEL} rounded-2xl px-4 py-3.5 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 sm:gap-4`}
      >
        <div className="space-y-1">
          <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-[#0F172A]">
            Government Accounting &amp; Procurement Forms
          </h1>
          <p className="text-xs sm:text-sm text-[#334155]">
            COA GAM Volume II workspace for live peso computations, immutable records, and A4 printouts.
          </p>
        </div>

        {/* Live Metric Pill Badges */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-white/55 backdrop-blur-md border border-white/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] text-[11px] sm:text-xs font-mono font-medium text-[#0F172A] tabular-nums">
            <FileSpreadsheet className="w-3.5 h-3.5 text-sky-700 shrink-0" />
            <span>10 Appendices</span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-emerald-50/70 backdrop-blur-md border border-emerald-200/85 text-[11px] sm:text-xs font-mono font-medium text-teal-900 tabular-nums shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
            <Lock className="w-3 h-3 text-teal-700 shrink-0" />
            <span>{totalCommitted} Locked</span>
          </span>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full backdrop-blur-md border text-[11px] sm:text-xs font-mono font-medium shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] ${
              isSupabaseLive
                ? 'bg-cyan-50/75 border-cyan-200/85 text-cyan-900'
                : 'bg-white/55 border-white/80 text-[#334155]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isSupabaseLive ? 'bg-emerald-500' : 'bg-sky-500'
              }`}
            />
            <span>{isSupabaseLive ? 'Supabase Live' : 'Local Archive'}</span>
          </span>

          {onExportAllPdf && (
            <button
              type="button"
              onClick={onExportAllPdf}
              disabled={totalCommitted === 0 || isExportingBatchPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1 min-h-[34px] rounded-full bg-white/75 hover:bg-white/95 border border-white/90 hover:border-teal-400/80 text-xs font-semibold text-[#0F172A] shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_4px_12px_-4px_rgba(14,116,144,0.16)] transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed tabular-nums"
              title={
                totalCommitted === 0
                  ? 'Commit and lock at least one GAM form to export a filing PDF'
                  : 'Export all currently loaded committed records into a single multi-page A4 PDF'
              }
            >
              {isExportingBatchPdf ? (
                <Loader2 className="w-3.5 h-3.5 text-teal-700 animate-spin shrink-0" />
              ) : (
                <FileDown className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              )}
              <span>
                {isExportingBatchPdf
                  ? batchPdfProgress
                    ? `Exporting ${batchPdfProgress.current}/${batchPdfProgress.total}...`
                    : 'Compiling PDF...'
                  : 'Export All PDF'}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Unified Filter & Search Toolbar */}
      <section className="space-y-3.5 sm:space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 sm:gap-3">
          {/* Glossy Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 sm:px-3.5 py-1.5 min-h-[36px] rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? AERO_PRIMARY_BTN
                      : 'bg-white/[0.42] backdrop-blur-md text-[#334155] border border-white/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_6px_16px_-4px_rgba(14,116,144,0.1)] hover:bg-white/60 hover:text-[#0F172A] hover:border-teal-400/75'
                  }`}
                >
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>

          {/* See-Through Frosted Glass Search Input, Grid/List View Toggle & History */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto">
            <div className="relative w-full sm:w-60 lg:w-64 min-w-0">
              <Search className="w-4 h-4 text-sky-800 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <input
                type="text"
                className={`w-full pl-9 pr-4 py-2 min-h-[38px] ${GLASS_PANEL} rounded-xl text-xs text-[#0F172A] placeholder:text-[#334155]/80 outline-none focus:border-teal-400/80 focus:bg-white/65 transition`}
                placeholder="Search appendix, form, or ref no..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
              <div
                className={`inline-flex items-center p-1 ${GLASS_PANEL} rounded-xl shrink-0`}
                role="group"
                aria-label="Directory view mode"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg transition cursor-pointer ${
                    viewMode === 'grid'
                      ? AERO_PRIMARY_BTN
                      : 'text-[#334155] hover:text-[#0F172A]'
                  }`}
                  title="Grid view"
                  aria-label="Grid view"
                >
                  <LayoutGrid className="w-3.5 h-3.5 relative z-10" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg transition cursor-pointer ${
                    viewMode === 'table'
                      ? AERO_PRIMARY_BTN
                      : 'text-[#334155] hover:text-[#0F172A]'
                  }`}
                  title="List view"
                  aria-label="List view"
                >
                  <List className="w-3.5 h-3.5 relative z-10" />
                </button>
              </div>

              {onOpenHistory && (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] ${GLASS_PANEL} hover:bg-white/65 hover:border-teal-400/80 rounded-xl text-xs font-semibold text-[#0F172A] transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums`}
                  title="Open saved incomplete drafts & document history"
                >
                  <History className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                  <span>{draftHistoryCount > 0 ? `History (${draftHistoryCount})` : 'History'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Directory Content: Translucent Frosted Glass 3-Column Bento Grid OR Compact Ledger List */}
        {filteredItems.length === 0 ? (
          <div className={`text-center py-12 ${GLASS_PANEL} rounded-2xl text-[#334155] text-xs space-y-3`}>
            <p>No GAM appendices found matching &ldquo;{searchQuery}&rdquo;.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className={`${AERO_PRIMARY_BTN} px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer transition`}
            >
              <span className="relative z-10">Reset Filters</span>
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {filteredItems.map((item) => {
              const IconComp = item.icon;
              const simpleDesc = SIMPLE_DESCRIPTIONS[item.key] || item.desc;
              const stat = appendixStats[item.key];
              const isRecent = lastActiveAppendix === item.key;
              const categoryPill =
                CATEGORY_PILL_STYLES[item.category] ||
                'bg-slate-50/85 text-slate-700 border-slate-200';
              const iconWellTone =
                ICON_WELL_STYLES[item.category] ||
                'from-sky-400/25 via-cyan-300/20 to-emerald-400/25 text-teal-800 ring-sky-500/15';

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectAppendix(item.key)}
                  className={`text-left rounded-2xl p-4 sm:p-5 ${GLASS_PANEL} transition-all duration-200 flex flex-col justify-between cursor-pointer group hover:-translate-y-0.5 hover:bg-white/60 hover:border-teal-400/75 hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_16px_32px_-8px_rgba(13,148,136,0.22)] ${
                    isRecent ? 'border-teal-400/80 ring-1 ring-teal-500/25' : ''
                  }`}
                >
                  <div className="space-y-3 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs font-bold text-[#0F172A] whitespace-nowrap">
                          {item.code}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${categoryPill}`}
                        >
                          {item.category}
                        </span>
                      </div>

                      {/* Glossy Aero Icon Tile */}
                      <div
                        className={`relative overflow-hidden p-2 rounded-xl transition-all duration-200 shrink-0 border border-white/85 ring-1 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_4px_12px_-2px_rgba(14,165,233,0.18)] after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/35 after:pointer-events-none ${
                          isRecent
                            ? 'bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 text-white ring-teal-500/30'
                            : `bg-gradient-to-br ${iconWellTone} group-hover:from-emerald-500 group-hover:via-teal-500 group-hover:to-cyan-600 group-hover:text-white group-hover:ring-teal-500/30`
                        }`}
                      >
                        <IconComp className="w-4 h-4 relative z-10" />
                      </div>
                    </div>

                    <div>
                      <h3 className="font-bold text-[15px] tracking-tight text-[#0F172A] group-hover:text-teal-950 transition-colors">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#334155] mt-1 leading-relaxed">
                        {simpleDesc}
                      </p>
                    </div>
                  </div>

                  <div className="w-full pt-3.5 mt-4 border-t border-sky-950/10 flex items-center justify-between gap-2 text-xs min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                          stat?.isLocked
                            ? 'bg-emerald-50/90 text-teal-900 border-emerald-300/85'
                            : 'bg-amber-50/90 text-amber-900 border-amber-300/85'
                        }`}
                      >
                        {stat?.isLocked ? (
                          <Lock className="w-2.5 h-2.5 text-teal-700 shrink-0" />
                        ) : (
                          <FileEdit className="w-2.5 h-2.5 text-amber-700 shrink-0" />
                        )}
                        <span>{stat?.isLocked ? 'Locked' : 'Draft'}</span>
                      </span>

                      <span className="font-mono text-[11px] font-medium text-[#334155] min-w-0 break-words tabular-nums">
                        {stat?.docNo || 'New Draft'}
                        {stat && stat.committedCount > 0
                          ? ` · ${stat.committedCount} saved`
                          : ''}
                      </span>
                    </div>

                    <ArrowRight className="w-4 h-4 text-[#334155] group-hover:text-teal-800 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* Frosted Glass Ledger Table View */
          <div className={`${GLASS_PANEL} rounded-2xl overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-white/45 border-b border-white/70 text-[#0F172A] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                    <th className="py-2.5 px-3 sm:py-3 sm:px-4 w-24 sm:w-32">Appendix</th>
                    <th className="py-2.5 px-3 sm:py-3 sm:px-4">Form Title</th>
                    <th className="py-2.5 px-3 sm:py-3 sm:px-4 hidden sm:table-cell">Category</th>
                    <th className="py-2.5 px-3 sm:py-3 sm:px-4 w-24 sm:w-28">Status</th>
                    <th className="py-2.5 px-3 sm:py-3 sm:px-4 hidden md:table-cell">Active Ref No.</th>
                    <th className="py-2.5 px-3 sm:py-3 sm:px-4 text-right w-16 sm:w-24">Saved</th>
                    <th className="py-2.5 px-2.5 sm:py-3 sm:px-4 text-right w-10 sm:w-14"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/70">
                  {filteredItems.map((item) => {
                    const stat = appendixStats[item.key];
                    const categoryPill =
                      CATEGORY_PILL_STYLES[item.category] ||
                      'bg-slate-50/85 text-slate-700 border-slate-200';
                    return (
                      <tr
                        key={item.key}
                        onClick={() => onSelectAppendix(item.key)}
                        className="bg-white/20 border-b border-white/70 last:border-b-0 hover:bg-white/65 hover:bg-gradient-to-r hover:from-emerald-100/35 hover:via-white/65 hover:to-cyan-100/35 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(20,184,166,0.12)] transition-all duration-150 cursor-pointer group"
                      >
                        <td className="py-2.5 px-3 sm:py-3 sm:px-4 font-mono font-bold text-[#0F172A] whitespace-nowrap">
                          {item.code}
                        </td>
                        <td className="py-2.5 px-3 sm:py-3 sm:px-4 min-w-0">
                          <div className="font-semibold text-[#0F172A] group-hover:text-teal-950 transition-colors break-words">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-[#334155] break-words">
                            {SIMPLE_DESCRIPTIONS[item.key]}
                          </div>
                        </td>
                        <td className="py-3 px-4 hidden sm:table-cell">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${categoryPill}`}
                          >
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${
                              stat?.isLocked
                                ? 'bg-emerald-50/90 text-teal-900 border-emerald-300/85'
                                : 'bg-amber-50/90 text-amber-900 border-amber-300/85'
                            }`}
                          >
                            {stat?.isLocked ? (
                              <Lock className="w-2.5 h-2.5 text-teal-700 shrink-0" />
                            ) : (
                              <FileEdit className="w-2.5 h-2.5 text-amber-700 shrink-0" />
                            )}
                            <span>{stat?.isLocked ? 'Locked' : 'Draft'}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-[#334155] hidden md:table-cell tabular-nums break-words max-w-[180px]">
                          {stat?.docNo || '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-medium tabular-nums text-[#0F172A]">
                          {stat?.committedCount || 0}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <ArrowRight className="w-4 h-4 text-[#334155] group-hover:text-teal-800 group-hover:translate-x-0.5 transition-all inline-block" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Monthly Committed Document Volume Chart (PR, PO, DV, JEV) */}
      <CommittedVolumeChart
        prs={committedPrs}
        pos={committedPos}
        dvs={committedDvs}
        jevs={committedJevs}
      />
    </div>
  );
};
