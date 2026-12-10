import React, { useEffect, useMemo, useState } from 'react';
import { AuditLogEntry } from '../types/gam';
import { exportCommittedGamArchiveZip } from '../utils/bulkExport';
import {
  X,
  ScrollText,
  RefreshCw,
  Search,
  Download,
  Lock,
  Archive,
  CheckCircle2,
  AlertCircle,
  FileDown,
  Loader2
} from 'lucide-react';
import { BatchPdfExportSummary, BatchPdfProgress } from '../utils/batchPdfExport';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  logs: AuditLogEntry[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onExportAllPdf?: () => Promise<BatchPdfExportSummary | null>;
  isExportingBatchPdf?: boolean;
  batchPdfProgress?: BatchPdfProgress | null;
  totalLoadedRecords?: number;
}

type CategoryFilter = 'all' | 'procurement' | 'disbursement' | 'accounting' | 'inventory';

function getCategoryForTable(tableName: string): Exclude<CategoryFilter, 'all'> {
  if (tableName === 'purchase_requests' || tableName === 'purchase_orders') return 'procurement';
  if (
    tableName === 'disbursement_vouchers' ||
    tableName === 'liquidation_reports' ||
    tableName === 'report_of_checks_issued'
  ) {
    return 'disbursement';
  }
  if (
    tableName === 'journal_entry_vouchers' ||
    tableName === 'general_ledgers' ||
    tableName === 'subsidiary_ledgers'
  ) {
    return 'accounting';
  }
  return 'inventory';
}

function formatAuditTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

function escapeCsvCell(val: string): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const AuditLogModal: React.FC<Props> = ({
  isOpen,
  onClose,
  logs,
  isLoading,
  onRefresh,
  onExportAllPdf,
  isExportingBatchPdf = false,
  batchPdfProgress = null,
  totalLoadedRecords = 0
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [isBulkExporting, setIsBulkExporting] = useState(false);
  const [bulkStatus, setBulkStatus] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      if (category !== 'all' && getCategoryForTable(entry.table_name) !== category) {
        return false;
      }
      if (!q) return true;
      return (
        entry.document_reference_no.toLowerCase().includes(q) ||
        entry.user_id.toLowerCase().includes(q) ||
        entry.appendix_code.toLowerCase().includes(q) ||
        entry.table_name.toLowerCase().includes(q) ||
        (entry.entity_name || '').toLowerCase().includes(q)
      );
    });
  }, [logs, searchQuery, category]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBulkExporting && !isExportingBatchPdf) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isBulkExporting, isExportingBatchPdf, onClose]);

  if (!isOpen) return null;

  const handleExportCsv = () => {
    const headers = [
      'Audit ID',
      'Committed Timestamp (UTC)',
      'User ID',
      'Action',
      'Appendix',
      'Table',
      'Document Reference No.',
      'Record ID',
      'Entity Name'
    ];
    const rows = filteredLogs.map((l) => [
      l.id,
      l.committed_at,
      l.user_id,
      l.action,
      l.appendix_code,
      l.table_name,
      l.document_reference_no,
      l.record_id,
      l.entity_name || ''
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `philledger_audit_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleBulkExport = async () => {
    if (isBulkExporting) return;
    setIsBulkExporting(true);
    setBulkStatus(null);
    try {
      const summary = await exportCommittedGamArchiveZip();
      setBulkStatus({
        tone: 'success',
        message: `Downloaded ${summary.filename} — ${summary.totalRecords} committed GAM ${
          summary.totalRecords === 1 ? 'record' : 'records'
        } and ${summary.totalAuditLogs} audit ${
          summary.totalAuditLogs === 1 ? 'entry' : 'entries'
        } packaged in JSON.`
      });
    } catch (err: any) {
      setBulkStatus({
        tone: 'error',
        message: err?.message || 'Unable to generate ZIP archive for bulk export.'
      });
    } finally {
      setIsBulkExporting(false);
    }
  };

  const handleBatchPdfExport = async () => {
    if (!onExportAllPdf || isExportingBatchPdf) return;
    setBulkStatus(null);
    try {
      const summary = await onExportAllPdf();
      if (summary) {
        setBulkStatus({
          tone: 'success',
          message: `Downloaded ${summary.filename} — ${summary.totalRecords} committed ${
            summary.totalRecords === 1 ? 'record' : 'records'
          } compiled across ${summary.totalPages} A4 pages.`
        });
      }
    } catch (err: any) {
      setBulkStatus({
        tone: 'error',
        message: err?.message || 'Unable to generate multi-page filing PDF.'
      });
    }
  };

  const filterTabs: { key: CategoryFilter; label: string }[] = [
    { key: 'all', label: 'All Entries' },
    { key: 'procurement', label: 'Procurement' },
    { key: 'disbursement', label: 'Disbursement' },
    { key: 'accounting', label: 'Accounting' },
    { key: 'inventory', label: 'Inventory' }
  ];

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-sky-950/30 backdrop-blur-xs p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-log-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isBulkExporting && !isExportingBatchPdf) {
          onClose();
        }
      }}
    >
      <div className="bg-white/75 backdrop-blur-xl rounded-2xl w-full max-w-5xl max-h-[94dvh] sm:max-h-[90vh] flex flex-col border border-white/90 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.95),0_20px_50px_-12px_rgba(2,132,199,0.28)] text-[#0F172A] overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/80 flex items-center justify-between gap-2.5 bg-gradient-to-r from-sky-100/75 via-emerald-50/75 to-cyan-100/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative overflow-hidden p-2 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-sm shadow-teal-600/25 shrink-0 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none">
              <ScrollText className="w-5 h-5 relative z-10" />
            </div>
            <div className="min-w-0">
              <h2 id="audit-log-modal-title" className="text-sm sm:text-base font-bold tracking-tight text-[#0F172A] truncate">
                Compliance Audit Trail
              </h2>
              <p className="text-[11px] sm:text-xs text-[#334155] truncate">
                Immutable append-only log of committed GAM documents · {logs.length} total{' '}
                {logs.length === 1 ? 'entry' : 'entries'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#334155] hover:text-[#0F172A] rounded-xl hover:bg-white/80 border border-transparent hover:border-white/90 transition cursor-pointer shrink-0"
            aria-label="Close audit log modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="px-4 sm:px-5 py-2.5 sm:py-3 bg-white/45 backdrop-blur-md border-b border-white/80 flex flex-col lg:flex-row lg:flex-wrap lg:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          {/* Interactive Category Segmented Control */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white/55 backdrop-blur-md rounded-xl border border-white/85 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] w-full lg:w-auto">
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setCategory(tab.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition cursor-pointer whitespace-nowrap ${
                  category === tab.key
                    ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-sm shadow-teal-600/20 font-semibold'
                    : 'text-[#334155] hover:text-[#0F172A] hover:bg-white/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Actions */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:justify-end">
            <div className="relative w-full sm:w-60 min-w-0">
              <Search className="w-3.5 h-3.5 text-sky-800 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Ref No., User ID, Appendix..."
                className="w-full pl-8 pr-3 py-1.5 min-h-[34px] bg-white/70 backdrop-blur-md border border-white/85 rounded-xl text-xs text-[#0F172A] placeholder:text-[#334155]/70 focus:outline-none focus:border-teal-400 focus:bg-white/95 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] transition"
              />
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] bg-white/70 hover:bg-white/90 border border-white/85 hover:border-teal-400/75 rounded-xl text-xs font-medium text-[#0F172A] transition cursor-pointer whitespace-nowrap disabled:opacity-50 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]"
              title="Refresh audit logs from Supabase"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-teal-800 ${isLoading ? 'animate-spin text-teal-600' : ''}`}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredLogs.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/70 hover:bg-white/90 border border-white/85 hover:border-teal-400/75 rounded-xl text-xs font-medium text-[#0F172A] transition cursor-pointer whitespace-nowrap disabled:opacity-40 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]"
              title="Download filtered audit log as CSV"
            >
              <Download className="w-3.5 h-3.5 text-teal-800" />
              <span>Export CSV</span>
            </button>

            {onExportAllPdf && (
              <button
                type="button"
                onClick={handleBatchPdfExport}
                disabled={isExportingBatchPdf || totalLoadedRecords === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/70 hover:bg-white/90 border border-white/85 hover:border-teal-400/75 rounded-xl text-xs font-medium text-[#0F172A] transition cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] tabular-nums"
                title={
                  totalLoadedRecords === 0
                    ? 'Commit and lock at least one GAM record first'
                    : 'Export all currently loaded committed records into a single multi-page A4 PDF'
                }
              >
                {isExportingBatchPdf ? (
                  <Loader2 className="w-3.5 h-3.5 text-teal-700 animate-spin" />
                ) : (
                  <FileDown className="w-3.5 h-3.5 text-teal-800" />
                )}
                <span>
                  {isExportingBatchPdf
                    ? batchPdfProgress
                      ? `PDF ${batchPdfProgress.current}/${batchPdfProgress.total}...`
                      : 'Building PDF...'
                    : 'Export All PDF'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleBulkExport}
              disabled={isBulkExporting}
              className="relative overflow-hidden inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-500 text-white border border-teal-400/80 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap disabled:opacity-60 shadow-md shadow-teal-600/20 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none"
              title="Download a ZIP archive containing all committed GAM records (JSON) and audit logs"
            >
              <Archive className={`w-3.5 h-3.5 relative z-10 ${isBulkExporting ? 'animate-pulse' : ''}`} />
              <span className="relative z-10">
                {isBulkExporting ? 'Archiving...' : 'Bulk Export (.zip)'}
              </span>
            </button>
          </div>
        </div>

        {/* Bulk Export Status Feedback */}
        {bulkStatus && (
          <div
            role="status"
            className={`px-5 py-2.5 border-b border-white/80 backdrop-blur-md flex items-center justify-between gap-3 text-xs ${
              bulkStatus.tone === 'success'
                ? 'bg-emerald-50/85 text-emerald-950'
                : 'bg-rose-50/85 text-rose-950'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {bulkStatus.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
              )}
              <span className="font-medium truncate">{bulkStatus.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setBulkStatus(null)}
              className="text-[11px] font-semibold px-2 py-0.5 rounded-lg hover:bg-white/70 transition cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Data Table Viewport */}
        <div className="flex-1 overflow-auto bg-white/45 backdrop-blur-md">
          {isLoading && logs.length === 0 ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="h-10 bg-white/60 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-12 px-6">
              <div className="max-w-md mx-auto bg-white/65 backdrop-blur-md border border-white/85 rounded-2xl p-6 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_8px_24px_-6px_rgba(14,116,144,0.12)]">
                <div className="relative overflow-hidden w-11 h-11 rounded-xl bg-gradient-to-br from-sky-400/25 via-teal-400/20 to-emerald-400/25 border border-white/90 flex items-center justify-center mx-auto mb-3 text-teal-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-[#0F172A]">
                  {logs.length === 0
                    ? 'No committed audit entries yet'
                    : 'No audit entries match your filter'}
                </h3>
                <p className="text-xs text-[#334155] mt-1.5 leading-relaxed">
                  {logs.length === 0
                    ? 'Every time you commit and lock any GAM form, PhilLedger automatically records the committing User ID, exact timestamp, and document reference number in the immutable audit_logs table.'
                    : 'Try clearing the search query or switching back to All Entries.'}
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Mobile Card View (< md) */}
              <div className="md:hidden divide-y divide-sky-950/10">
                {filteredLogs.map((entry) => (
                  <div key={entry.id} className="p-3.5 space-y-1.5 bg-white/35">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono tabular-nums font-bold text-xs text-teal-800 break-all">
                        {entry.document_reference_no}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-800 whitespace-nowrap shrink-0">
                        Committed &amp; Locked
                      </span>
                    </div>
                    <div className="text-xs text-[#0F172A]">
                      <span className="font-semibold">{entry.appendix_code}</span>
                      <span className="text-[#334155]/60 mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono text-[11px] text-[#334155] break-all">
                        {entry.table_name}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] text-[#334155] font-mono">
                      <span className="truncate max-w-full" title={entry.user_id}>
                        {entry.user_id}
                      </span>
                      <span className="tabular-nums shrink-0">
                        {formatAuditTimestamp(entry.committed_at)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Ledger Table (>= md) */}
              <table className="hidden md:table w-full text-left border-collapse min-w-[760px]">
                <thead className="bg-white/75 backdrop-blur-md border-b border-sky-950/10 sticky top-0 z-10">
                  <tr className="text-[11px] font-semibold text-[#0F172A]">
                    <th className="py-2.5 px-4 whitespace-nowrap">Committed Timestamp</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">User ID</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Document Ref No.</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">GAM Form</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-950/10 text-xs">
                  {filteredLogs.map((entry) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-white/65 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[11px] text-[#334155] whitespace-nowrap">
                        {formatAuditTimestamp(entry.committed_at)}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-[#0F172A] max-w-[200px] truncate" title={entry.user_id}>
                        {entry.user_id}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums font-bold text-teal-800 whitespace-nowrap">
                        {entry.document_reference_no}
                      </td>
                      <td className="py-2.5 px-4 text-[#0F172A] whitespace-nowrap">
                        <span className="font-semibold">{entry.appendix_code}</span>
                        <span className="text-[#334155]/60 mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] text-[#334155]">
                          {entry.table_name}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-emerald-800 font-semibold whitespace-nowrap">
                        Committed &amp; Locked
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-white/65 backdrop-blur-md border-t border-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] flex flex-wrap items-center justify-between gap-2 text-xs text-[#334155] shrink-0">
          <span className="min-w-0">
            Write-Once, Read-Many (WORM) compliance ledger · Rows in <strong className="font-mono text-[#0F172A]">audit_logs</strong> cannot be modified or deleted.
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 bg-white/80 hover:bg-white text-[#0F172A] border border-white/90 hover:border-teal-400/80 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_4px_12px_-4px_rgba(2,132,199,0.12)] transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
