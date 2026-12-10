import React, { useEffect } from 'react';
import { Lock, ShieldAlert, X, Check, UserCheck, AlertCircle, AlertTriangle } from 'lucide-react';
import { ValidationSummary } from '../utils/formValidation';

interface Props {
  isOpen: boolean;
  appendixTitle: string;
  documentNo: string;
  operatorUserId: string;
  onOperatorUserIdChange: (value: string) => void;
  isSaving: boolean;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
  validationSummary?: ValidationSummary;
}

export const CommitConfirmModal: React.FC<Props> = ({
  isOpen,
  appendixTitle,
  documentNo,
  operatorUserId,
  onOperatorUserIdChange,
  isSaving,
  onConfirm,
  onCancel,
  validationSummary
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onCancel]);

  if (!isOpen) return null;
  const hasErrors = validationSummary ? !validationSummary.isValid : false;
  const issues = validationSummary?.issues || [];

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-sky-950/30 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="commit-confirm-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSaving) onCancel();
      }}
    >
      <div className="bg-white/80 backdrop-blur-xl border border-white/90 rounded-2xl shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.95),0_20px_50px_-12px_rgba(2,132,199,0.28)] w-full max-w-lg max-h-[94dvh] sm:max-h-[92vh] flex flex-col overflow-hidden text-[#0F172A]">
        {/* Frosted Glass Header */}
        <div className="bg-white/55 backdrop-blur-md text-[#0F172A] px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-2.5 border-b border-white/75 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative overflow-hidden w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-sm shadow-teal-600/20 flex items-center justify-center shrink-0 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none">
              <Lock className="w-4 h-4 relative z-10" />
            </div>
            <div className="min-w-0">
              <h2 id="commit-confirm-title" className="text-sm font-bold tracking-tight text-[#0F172A] truncate">
                Commit &amp; Permanently Lock Record
              </h2>
              <p className="text-[11px] text-[#334155] truncate">
                Data Immutability (WORM) · Recorded to Compliance Audit Log
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="text-[#334155] hover:text-[#0F172A] hover:bg-white/75 p-1.5 rounded-lg transition cursor-pointer disabled:opacity-40 shrink-0"
            aria-label="Close confirmation dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 scrollbar-thin">
          {/* Translucent Document & Audit Metadata Box */}
          <div className="bg-white/65 backdrop-blur-md border border-white/85 rounded-xl p-3.5 space-y-2 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
            <div className="flex items-center justify-between text-xs gap-3">
              <span className="text-[#334155] font-medium shrink-0">GAM Form</span>
              <span className="font-mono font-bold text-[#0F172A] text-right truncate">
                {appendixTitle}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs border-t border-sky-950/10 pt-2 gap-3">
              <span className="text-[#334155] font-medium shrink-0">Document Ref No.</span>
              <span className="font-mono tabular-nums font-semibold text-teal-800 text-right truncate">
                {documentNo || 'Unassigned'}
              </span>
            </div>
            <div className="border-t border-sky-950/10 pt-2.5">
              <label
                htmlFor="audit-operator-user-id"
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[#334155] mb-1.5"
              >
                <UserCheck className="w-3.5 h-3.5 text-teal-700" />
                <span>Committing Officer / User ID (recorded in audit_logs)</span>
              </label>
              <input
                id="audit-operator-user-id"
                type="text"
                value={operatorUserId}
                onChange={(e) => onOperatorUserIdChange(e.target.value)}
                disabled={isSaving}
                placeholder="e.g., ACCT-2026-001 or officer@adssu.edu.ph"
                className="w-full px-3 py-2 bg-white/75 border border-sky-900/15 rounded-lg font-mono text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white/95 transition disabled:opacity-60"
              />
            </div>
          </div>

          {/* Pre-Commit Validation Checklist */}
          {issues.length > 0 && (
            <div
              className={`backdrop-blur-md border rounded-xl p-3.5 space-y-2 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] ${
                hasErrors
                  ? 'bg-rose-50/80 border-rose-200/90'
                  : 'bg-amber-50/65 border-amber-200/85'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                {hasErrors ? (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                )}
                <span>
                  {hasErrors
                    ? 'Resolve required items before locking'
                    : 'Optional review notes before locking'}
                </span>
              </div>
              <ul className="space-y-1 max-h-32 overflow-y-auto pr-1 text-[11px] text-[#334155]">
                {issues.map((issue, idx) => (
                  <li key={`${issue.field}-${idx}`} className="flex items-start gap-1.5 break-words">
                    <span
                      className={`font-semibold shrink-0 ${
                        issue.severity === 'error' ? 'text-rose-700' : 'text-amber-800'
                      }`}
                    >
                      {issue.severity === 'error' ? '•' : '◦'} {issue.field}:
                    </span>
                    <span className="min-w-0 break-words">{issue.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Translucent Immutability Warning Callout */}
          <div className="bg-amber-50/70 backdrop-blur-md border border-amber-200/85 rounded-xl p-3.5 flex items-start gap-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)]">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-[#334155] space-y-1.5">
              <p className="font-semibold text-[#0F172A]">
                Once inserted into PhilLedger, this record cannot be edited or deleted.
              </p>
              <p>
                Committing seals this document as append-only (WORM) and writes a permanent
                compliance entry (User ID, UTC timestamp, and Document Ref No.) into{' '}
                <span className="font-mono font-semibold text-[#0F172A]">audit_logs</span>.
              </p>
            </div>
          </div>

          <p className="text-[11px] text-[#334155]">
            Verify all figures, dates, UACS codes, and signatories before committing.
          </p>
        </div>

        {/* Frosted Footer Actions */}
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 bg-white/55 backdrop-blur-md border-t border-white/75 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="w-full sm:w-auto px-4 py-2 min-h-[38px] bg-white/75 hover:bg-white/95 text-[#334155] hover:text-[#0F172A] border border-white/90 ring-1 ring-sky-900/10 rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            Back to Draft
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSaving || hasErrors}
            className="w-full sm:w-auto relative overflow-hidden inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-500 text-white border border-teal-400/80 rounded-xl text-xs font-semibold shadow-md shadow-teal-600/25 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none"
          >
            {isSaving ? (
              <>
                <Lock className="w-3.5 h-3.5 animate-pulse relative z-10" />
                <span className="relative z-10">Committing &amp; Logging...</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Confirm &amp; Permanently Lock</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
