import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  X,
  History,
  Save,
  Printer,
  Trash2,
  FolderOpen,
  Search,
  Lock,
  FileEdit,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { AppendixKey } from './HeaderNav';
import { DraftHistoryEntry } from '../utils/draftHistory';
import { ValidationSummary } from '../utils/formValidation';

export interface CommittedHistoryItem {
  id: string;
  appendixKey: AppendixKey;
  appendixCode: string;
  appendixName: string;
  documentNo: string;
  partyOrSubject: string;
  committedAt?: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  activeRecordId: string;
  activeAppendix: AppendixKey;
  activeAppendixCode: string;
  activeAppendixName: string;
  activeDocumentNo: string;
  activeIsLocked: boolean;
  activeValidation: ValidationSummary;
  draftEntries: DraftHistoryEntry[];
  committedItems: CommittedHistoryItem[];
  onSaveCurrentDraft: () => void;
  onOpenDraft: (entry: DraftHistoryEntry) => void;
  onPrintDraft: (entry: DraftHistoryEntry) => void;
  onDeleteDraft: (historyId: string) => void;
  onOpenCommitted: (item: CommittedHistoryItem) => void;
  onPrintCommitted: (item: CommittedHistoryItem) => void;
  onPrintCurrent: () => void;
}

type HistoryTab = 'drafts' | 'committed';
type ScopeFilter = 'current' | 'all';

function formatSavedTime(iso?: string): string {
  if (!iso) return 'Just now';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-PH', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export const DocumentHistoryModal: React.FC<Props> = ({
  isOpen,
  onClose,
  activeRecordId,
  activeAppendix,
  activeAppendixCode,
  activeAppendixName,
  activeDocumentNo,
  activeIsLocked,
  activeValidation,
  draftEntries,
  committedItems,
  onSaveCurrentDraft,
  onOpenDraft,
  onPrintDraft,
  onDeleteDraft,
  onOpenCommitted,
  onPrintCommitted,
  onPrintCurrent
}) => {
  const [tab, setTab] = useState<HistoryTab>('drafts');
  const [scope, setScope] = useState<ScopeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      if (activeIsLocked && committedItems.length > 0) {
        setTab('committed');
      } else if (draftEntries.length === 0 && committedItems.length > 0) {
        setTab('committed');
      } else {
        setTab('drafts');
      }
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, activeIsLocked, draftEntries.length, committedItems.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredDrafts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return draftEntries.filter((entry) => {
      if (scope === 'current' && entry.appendixKey !== activeAppendix) return false;
      if (!q) return true;
      return (
        entry.documentNo.toLowerCase().includes(q) ||
        entry.appendixCode.toLowerCase().includes(q) ||
        entry.appendixName.toLowerCase().includes(q) ||
        entry.partyOrSubject.toLowerCase().includes(q) ||
        entry.missingFields.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [draftEntries, scope, activeAppendix, searchQuery]);

  const filteredCommitted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return committedItems.filter((item) => {
      if (scope === 'current' && item.appendixKey !== activeAppendix) return false;
      if (!q) return true;
      return (
        item.documentNo.toLowerCase().includes(q) ||
        item.appendixCode.toLowerCase().includes(q) ||
        item.appendixName.toLowerCase().includes(q) ||
        item.partyOrSubject.toLowerCase().includes(q)
      );
    });
  }, [committedItems, scope, activeAppendix, searchQuery]);

  if (!isOpen) return null;

  const missingCount = activeValidation.errors.length;
  const activeMissingList = activeValidation.errors.map((e) => e.field).join(', ');
  const normalizedActiveDocNo = (activeDocumentNo || '').trim().toLowerCase();
  const isAlreadySaved = draftEntries.some(
    (d) =>
      d.historyId === activeRecordId ||
      (Boolean(normalizedActiveDocNo) &&
        d.appendixKey === activeAppendix &&
        d.documentNo.toLowerCase() === normalizedActiveDocNo)
  );

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-sky-950/35 backdrop-blur-xs p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="document-history-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white/85 backdrop-blur-xl border border-white/90 rounded-2xl shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.95),0_24px_56px_-12px_rgba(2,132,199,0.28)] w-full max-w-4xl max-h-[94dvh] sm:max-h-[92vh] flex flex-col overflow-hidden text-[#0F172A]">
        {/* Header */}
        <div className="bg-white/60 backdrop-blur-md px-4 sm:px-5 py-3 sm:py-3.5 border-b border-white/75 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative overflow-hidden w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 via-teal-500 to-emerald-500 text-white shadow-sm shadow-teal-600/25 flex items-center justify-center shrink-0 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none">
              <History className="w-4 h-4 relative z-10" />
            </div>
            <div className="min-w-0">
              <h2
                id="document-history-title"
                className="text-sm sm:text-base font-bold tracking-tight text-[#0F172A] truncate"
              >
                Document History &amp; Incomplete Drafts
              </h2>
              <p className="text-[11px] text-[#334155] truncate">
                Opened &amp; edited drafts are saved automatically so you can resume or print anytime
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-[#334155] hover:text-[#0F172A] hover:bg-white/80 p-1.5 rounded-lg transition cursor-pointer shrink-0"
            aria-label="Close document history"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Draft Quick-Save & Print Banner */}
        {!activeIsLocked && (
          <div className="px-4 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-amber-50/70 via-white/70 to-sky-50/70 border-b border-white/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-semibold text-[#0F172A]">
                  Active Draft · {activeAppendixCode}
                </span>
                <span className="font-mono font-bold text-teal-800 tabular-nums break-all">
                  {activeDocumentNo || 'Unassigned'}
                </span>
                <span className="text-[#334155]/60" aria-hidden="true">
                  ·
                </span>
                {missingCount > 0 ? (
                  <span className="inline-flex items-center gap-1 text-rose-700 font-medium tabular-nums">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {missingCount} {missingCount === 1 ? 'field' : 'fields'} to complete
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Ready to lock</span>
                  </span>
                )}
              </div>
              {missingCount > 0 ? (
                <p className="text-[11px] text-[#334155] break-words">
                  Remaining: <span className="font-medium text-[#0F172A]">{activeMissingList}</span>
                </p>
              ) : (
                <p className="text-[11px] text-[#334155]">
                  {activeAppendixName} — all required fields filled.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={onPrintCurrent}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[36px] bg-white/80 hover:bg-white text-[#0F172A] border border-white/90 ring-1 ring-sky-900/10 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                title="Preview, print, or download this draft as A4 PDF even if incomplete"
              >
                <Printer className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                <span>Print Current</span>
              </button>

              <button
                type="button"
                onClick={onSaveCurrentDraft}
                className="relative overflow-hidden inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[36px] bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-500 text-white border border-teal-400/80 rounded-xl text-xs font-semibold shadow-sm shadow-teal-600/20 transition cursor-pointer whitespace-nowrap shrink-0 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none"
                title="Save this incomplete draft to History so you can finish or print it later"
              >
                <Save className="w-3.5 h-3.5 relative z-10 shrink-0" />
                <span className="relative z-10 truncate">
                  {isAlreadySaved ? 'Update Draft' : 'Save Draft'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Tabs, Scope Filter & Search */}
        <div className="px-4 sm:px-5 py-2.5 bg-white/50 border-b border-white/75 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 shrink-0">
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto min-w-0">
            <div className="grid grid-cols-2 sm:inline-flex items-center gap-0.5 p-0.5 bg-sky-950/5 border border-white/85 rounded-xl w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setTab('drafts')}
                className={`px-2.5 sm:px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap text-center tabular-nums ${
                  tab === 'drafts'
                    ? 'bg-white text-[#0F172A] shadow-2xs'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                <span className="sm:hidden">Drafts ({draftEntries.length})</span>
                <span className="hidden sm:inline">
                  Incomplete / Saved Drafts ({draftEntries.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab('committed')}
                className={`px-2.5 sm:px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap text-center tabular-nums ${
                  tab === 'committed'
                    ? 'bg-white text-[#0F172A] shadow-2xs'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                <span className="sm:hidden">Committed ({committedItems.length})</span>
                <span className="hidden sm:inline">
                  Committed Records ({committedItems.length})
                </span>
              </button>
            </div>

            <div className="inline-flex items-center gap-0.5 p-0.5 bg-sky-950/5 border border-white/85 rounded-lg text-[11px] self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
                  scope === 'all' ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-[#334155]'
                }`}
              >
                All Forms
              </button>
              <button
                type="button"
                onClick={() => setScope('current')}
                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
                  scope === 'current' ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-[#334155]'
                }`}
              >
                {activeAppendixCode} Only
              </button>
            </div>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-sky-800 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter Ref No., Supplier, Field..."
              className="w-full pl-8 pr-3 py-1.5 min-h-[34px] bg-white/75 border border-white/85 rounded-xl text-xs text-[#0F172A] placeholder:text-[#334155]/70 focus:outline-none focus:border-teal-400 focus:bg-white transition"
            />
          </div>
        </div>

        {/* Scrollable History List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-2.5 bg-white/35 scrollbar-thin">
          {tab === 'drafts' ? (
            filteredDrafts.length === 0 ? (
              <div className="py-10 px-4 text-center max-w-md mx-auto space-y-3">
                <div className="w-10 h-10 rounded-xl bg-white/80 border border-white flex items-center justify-center mx-auto text-teal-700 shadow-xs">
                  <FileEdit className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#0F172A]">
                    {draftEntries.length === 0
                      ? 'No saved drafts in History yet'
                      : 'No saved drafts match your filter'}
                  </p>
                  <p className="text-xs text-[#334155] leading-relaxed">
                    {draftEntries.length === 0
                      ? 'Any form draft you open or edit is recorded here automatically so you can complete remaining fields or print it anytime.'
                      : 'Try switching to "All Forms" or clearing the search input.'}
                  </p>
                </div>
                {!activeIsLocked && draftEntries.length === 0 && (
                  <button
                    type="button"
                    onClick={onSaveCurrentDraft}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-emerald-50 text-teal-900 border border-emerald-200 rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-teal-700" />
                    <span>Save Current Draft Here</span>
                  </button>
                )}
              </div>
            ) : (
              filteredDrafts.map((entry) => (
                <div
                  key={entry.historyId}
                  className="bg-white/75 hover:bg-white/90 border border-white/90 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_4px_14px_-6px_rgba(14,116,144,0.12)] transition"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-semibold text-[#0F172A]">{entry.appendixCode}</span>
                      <span className="text-[#334155]/50" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono font-bold text-teal-800 tabular-nums break-words">
                        {entry.documentNo}
                      </span>
                      {entry.historyId === activeRecordId && !activeIsLocked && (
                        <>
                          <span className="text-[#334155]/50" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[11px] font-semibold text-sky-800">
                            Currently Open
                          </span>
                        </>
                      )}
                      <span className="text-[#334155]/50" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[11px] text-[#334155] tabular-nums">
                        Saved {formatSavedTime(entry.savedAt)}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-[#0F172A] break-words">
                      {entry.partyOrSubject}
                    </p>

                    {entry.missingRequiredCount > 0 ? (
                      <p className="text-[11px] text-rose-700 break-words tabular-nums">
                        <span className="font-semibold">
                          Incomplete ({entry.missingRequiredCount}{' '}
                          {entry.missingRequiredCount === 1 ? 'field' : 'fields'}):
                        </span>{' '}
                        <span className="text-[#334155]">{entry.missingFields.join(', ')}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-emerald-700 font-medium">
                        All required fields complete · Ready to save &amp; lock
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenDraft(entry)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/85 hover:bg-white text-[#0F172A] border border-sky-900/10 hover:border-teal-400 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-teal-700" />
                      <span>Resume</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onPrintDraft(entry)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50/90 hover:bg-sky-100 text-sky-900 border border-sky-200/90 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                      title="Open A4 Print & PDF Preview for this draft"
                    >
                      <Printer className="w-3.5 h-3.5 text-sky-700" />
                      <span>Print</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteDraft(entry.historyId)}
                      className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer shrink-0"
                      title="Remove draft from history"
                      aria-label={`Delete saved draft ${entry.documentNo}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )
          ) : filteredCommitted.length === 0 ? (
            <div className="py-10 px-4 text-center max-w-md mx-auto space-y-2">
              <div className="w-10 h-10 rounded-xl bg-white/80 border border-white flex items-center justify-center mx-auto text-emerald-700 shadow-xs">
                <Lock className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#0F172A]">No committed records found</p>
              <p className="text-xs text-[#334155]">
                Completed records committed with Save &amp; Lock appear here for quick viewing and
                re-printing.
              </p>
            </div>
          ) : (
            filteredCommitted.map((item) => (
              <div
                key={`${item.appendixKey}-${item.id}`}
                className="bg-white/75 hover:bg-white/90 border border-white/90 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_4px_14px_-6px_rgba(14,116,144,0.12)] transition"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-semibold text-[#0F172A]">{item.appendixCode}</span>
                    <span className="text-[#334155]/50" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono font-bold text-teal-800 tabular-nums break-words">
                      {item.documentNo}
                    </span>
                    <span className="text-[#334155]/50" aria-hidden="true">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
                      <Lock className="w-3 h-3" />
                      <span>Locked</span>
                    </span>
                    {item.committedAt && (
                      <>
                        <span className="text-[#334155]/50" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[11px] text-[#334155] tabular-nums">
                          {formatSavedTime(item.committedAt)}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs font-medium text-[#0F172A] break-words">
                    {item.partyOrSubject}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenCommitted(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/85 hover:bg-white text-[#0F172A] border border-sky-900/10 hover:border-teal-400 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-teal-700" />
                    <span>Open</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPrintCommitted(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50/90 hover:bg-sky-100 text-sky-900 border border-sky-200/90 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5 text-sky-700" />
                    <span>Print</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-white/65 backdrop-blur-md border-t border-white/75 flex flex-wrap items-center justify-between gap-2.5 text-[11px] text-[#334155] shrink-0">
          <span className="min-w-0">
            Saved drafts remain editable and printable here until permanently locked into the
            ledger.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 min-h-[34px] bg-white/80 hover:bg-white text-[#0F172A] border border-white/90 ring-1 ring-sky-900/10 rounded-xl text-xs font-semibold transition cursor-pointer shrink-0 ml-auto"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
