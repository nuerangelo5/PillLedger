import React, { useState, useRef, useEffect } from 'react';
import {
  FilePlus2,
  RotateCcw,
  ArrowRight,
  Download,
  Eye,
  Database,
  RefreshCw,
  MoreHorizontal,
  Lock,
  FileEdit,
  History
} from 'lucide-react';
import { ZoomSetting } from './DocumentPreviewStage';

interface RecordOption {
  id: string;
  label: string;
}

interface Props {
  isLocked: boolean;
  selectedRecordId?: string;
  onNewRecord: () => void;
  onReset: () => void;
  onNextWorkflowStep?: () => void;
  nextWorkflowLabel?: string;
  onOpenReference: () => void;
  onExportJson: () => void;
  existingRecords?: RecordOption[];
  onSelectRecord?: (id: string) => void;
  onFetchFromDb?: () => Promise<void>;
  isFetchingDb?: boolean;
  zoomLevel?: ZoomSetting;
  effectiveScalePct?: number;
  onZoomChange?: (zoom: ZoomSetting) => void;
  onOpenHistory: () => void;
  draftHistoryCount?: number;
}

const ZOOM_OPTIONS: { value: ZoomSetting; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 100, label: '100%' },
  { value: 90, label: '90%' },
  { value: 80, label: '80%' },
  { value: 70, label: '70%' }
];

export const DocumentToolbar: React.FC<Props> = ({
  isLocked,
  selectedRecordId,
  onNewRecord,
  onReset,
  onNextWorkflowStep,
  nextWorkflowLabel,
  onOpenReference,
  onExportJson,
  existingRecords = [],
  onSelectRecord,
  onFetchFromDb,
  isFetchingDb = false,
  zoomLevel = 'auto',
  effectiveScalePct = 100,
  onZoomChange,
  onOpenHistory,
  draftHistoryCount = 0
}) => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setIsMoreOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div className="no-print relative z-30 overflow-visible bg-white/[0.42] backdrop-blur-md border border-white/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_8px_24px_-6px_rgba(14,116,144,0.12)] rounded-2xl px-2.5 sm:px-3.5 py-2 sm:py-2.5 mb-3 sm:mb-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 sm:gap-3 text-[#0F172A]">
      {/* Left: Committed Records Selector & Draft/Locked Status Badge */}
      <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 min-w-0 w-full lg:w-auto">
        {existingRecords.length > 0 && onSelectRecord && (
          <div className="flex items-center gap-1.5 bg-white/60 border border-white/80 px-2.5 py-1.5 min-h-[36px] rounded-xl text-xs min-w-0 flex-1 sm:flex-initial shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
            <Database className="w-3.5 h-3.5 text-sky-800 shrink-0" />
            <select
              className="bg-transparent text-[#0F172A] text-xs outline-none font-medium cursor-pointer w-full sm:w-auto sm:max-w-[240px] min-w-0 truncate tabular-nums"
              value={isLocked && selectedRecordId ? selectedRecordId : ''}
              onChange={(e) => {
                if (e.target.value) onSelectRecord(e.target.value);
              }}
              aria-label="Select committed immutable record"
            >
              <option value="" disabled>
                Committed Records ({existingRecords.length})
              </option>
              {existingRecords.map((rec) => (
                <option key={rec.id} value={rec.id}>
                  [LOCKED] {rec.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] ${
            isLocked
              ? 'bg-emerald-50/90 text-teal-900 border-emerald-300/85'
              : 'bg-amber-50/90 text-amber-900 border-amber-300/85'
          }`}
        >
          {isLocked ? (
            <Lock className="w-3 h-3 text-teal-700 shrink-0" />
          ) : (
            <FileEdit className="w-3 h-3 text-amber-700 shrink-0" />
          )}
          <span>{isLocked ? 'Locked · Read-Only' : 'Editable Draft'}</span>
        </span>
      </div>

      {/* Right: Non-Redundant Record & Workflow Actions */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full lg:w-auto lg:justify-end shrink-0 overflow-visible">
        {/* History (Save & Print Incomplete Drafts or Open Committed Records) */}
        <button
          type="button"
          onClick={onOpenHistory}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] bg-white/60 hover:bg-white/80 text-[#0F172A] border border-white/80 hover:border-teal-400/80 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] tabular-nums"
          title="Save incomplete drafts, inspect remaining fields, or print from history"
        >
          <History className="w-3.5 h-3.5 text-sky-700 shrink-0" />
          <span>{draftHistoryCount > 0 ? `History (${draftHistoryCount})` : 'History'}</span>
        </button>

        {/* New Record */}
        <button
          type="button"
          onClick={onNewRecord}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] bg-white/60 hover:bg-white/80 text-[#0F172A] border border-white/80 hover:border-teal-400/80 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]"
          title="Start a brand-new editable draft with a unique document number"
        >
          <FilePlus2 className="w-3.5 h-3.5 text-teal-800 shrink-0" />
          <span>New Record</span>
        </button>

        {/* Next Workflow Step (PR -> PO -> DV -> JEV) */}
        {onNextWorkflowStep && nextWorkflowLabel && (
          <button
            type="button"
            onClick={onNextWorkflowStep}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] bg-emerald-50/75 hover:bg-emerald-100/85 text-teal-900 border border-emerald-200/85 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]"
            title="Carry document items forward into a new editable draft in the next workflow stage"
          >
            <span>{nextWorkflowLabel}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        )}

        {/* Secondary Utilities Popover (pinned right on narrow rows so menu opens safely inside viewport) */}
        <div className="relative overflow-visible ml-auto sm:ml-0" ref={moreRef}>
          <button
            type="button"
            onClick={() => setIsMoreOpen((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] border rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] ${
              isMoreOpen
                ? 'bg-white/85 border-teal-400 text-[#0F172A]'
                : 'bg-white/60 hover:bg-white/80 border-white/80 text-[#0F172A]'
            }`}
            aria-expanded={isMoreOpen}
            aria-haspopup="menu"
            title="More tools: Sync DB, Original COA Sheet, Sample Data, Export JSON, Sheet Zoom"
          >
            <MoreHorizontal className="w-4 h-4 text-sky-800" />
            <span className="hidden sm:inline">More</span>
          </button>

          {isMoreOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-56 max-w-[calc(100vw-1.5rem)] bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-xl py-1.5 z-50 text-xs text-[#0F172A]"
            >
              {onFetchFromDb && (
                <button
                  type="button"
                  role="menuitem"
                  disabled={isFetchingDb}
                  onClick={() => {
                    setIsMoreOpen(false);
                    onFetchFromDb();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[38px] text-left hover:bg-[#F8FAFC] transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[#64748B] shrink-0 ${
                      isFetchingDb ? 'animate-spin text-[#065F46]' : ''
                    }`}
                  />
                  <span>{isFetchingDb ? 'Syncing Database...' : 'Sync / Fetch DB'}</span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsMoreOpen(false);
                  onOpenReference();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[38px] text-left hover:bg-[#F8FAFC] transition cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                <span>Original COA Sheet</span>
              </button>

              {!isLocked && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onReset();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[38px] text-left hover:bg-[#F8FAFC] transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                  <span>Load Sample Data</span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsMoreOpen(false);
                  onExportJson();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[38px] text-left hover:bg-[#F8FAFC] transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                <span>Export JSON Backup</span>
              </button>

              {onZoomChange && (
                <div className="mt-1.5 pt-2 px-3 pb-1 border-t border-slate-100">
                  <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                    <span>Preview Fit / Zoom</span>
                    <span className="font-mono text-[#0F172A] tabular-nums">
                      {zoomLevel === 'auto' ? `Auto (${effectiveScalePct}%)` : `${zoomLevel}%`}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {ZOOM_OPTIONS.map((opt) => {
                      const active = zoomLevel === opt.value;
                      return (
                        <button
                          key={String(opt.value)}
                          type="button"
                          onClick={() => onZoomChange(opt.value)}
                          className={`py-1.5 rounded-md text-[11px] font-medium transition cursor-pointer ${
                            active
                              ? 'bg-[#0F172A] text-white'
                              : 'bg-[#F8FAFC] text-[#64748B] hover:bg-slate-200 hover:text-[#0F172A]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
