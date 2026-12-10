import { useState, useEffect, useRef, useMemo } from 'react';
import {
  AppendixKey,
  APPENDICES_LIST
} from './components/HeaderNav';
import { SidebarNav } from './components/SidebarNav';
import { AeroBubbles } from './components/AeroBubbles';
import { DashboardView, AppendixStat } from './components/DashboardView';
import { DocumentToolbar } from './components/DocumentToolbar';
import { DocumentPreviewStage, ZoomSetting } from './components/DocumentPreviewStage';
import { PurchaseRequestForm } from './components/forms/PurchaseRequestForm';
import { PurchaseOrderForm } from './components/forms/PurchaseOrderForm';
import { DisbursementVoucherForm } from './components/forms/DisbursementVoucherForm';
import { JournalEntryVoucherForm } from './components/forms/JournalEntryVoucherForm';
import { GeneralLedgerForm } from './components/forms/GeneralLedgerForm';
import { SubsidiaryLedgerForm } from './components/forms/SubsidiaryLedgerForm';
import { SuppliesLedgerCardForm } from './components/forms/SuppliesLedgerCardForm';
import { StockCardForm } from './components/forms/StockCardForm';
import { LiquidationReportForm } from './components/forms/LiquidationReportForm';
import { ReportOfChecksIssuedForm } from './components/forms/ReportOfChecksIssuedForm';
import { SupabaseConfigModal } from './components/SupabaseConfigModal';
import { ReferenceViewerModal } from './components/ReferenceViewerModal';
import { ProcurementWorkflowModal } from './components/ProcurementWorkflowModal';
import { CommitConfirmModal } from './components/CommitConfirmModal';
import { AuditLogModal } from './components/AuditLogModal';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import {
  DocumentHistoryModal,
  CommittedHistoryItem
} from './components/DocumentHistoryModal';
import { AuthLandingPage } from './components/AuthLandingPage';

import {
  PurchaseRequest,
  PurchaseOrder,
  DisbursementVoucher,
  JournalEntryVoucher,
  GeneralLedger,
  SubsidiaryLedger,
  SuppliesLedgerCard,
  StockCard,
  LiquidationReport,
  ReportOfChecksIssued,
  CheckIssuedRow,
  Supplier,
  AuditLogEntry,
  UserAccount
} from './types/gam';

import {
  INITIAL_PURCHASE_REQUEST,
  INITIAL_PURCHASE_ORDER,
  INITIAL_DISBURSEMENT_VOUCHER,
  INITIAL_JOURNAL_ENTRY_VOUCHER,
  INITIAL_GENERAL_LEDGER,
  INITIAL_SUBSIDIARY_LEDGER,
  INITIAL_SUPPLIES_LEDGER_CARD,
  INITIAL_STOCK_CARD,
  INITIAL_LIQUIDATION_REPORT,
  INITIAL_REPORT_OF_CHECKS_ISSUED,
  SEED_SUPPLIERS,
  buildDisbursementVoucherFromRciRow
} from './data/seedData';

import {
  CommitResult,
  loadLocalFormData,
  isLegacySeedPayload,
  isSupabaseConfigured,
  getOrCreateOperatorUserId,
  setOperatorUserId,
  recordAuditLogToSupabase,
  fetchAuditLogsFromSupabase,
  savePurchaseOrderToSupabase,
  fetchPurchaseOrdersFromSupabase,
  saveDisbursementVoucherToSupabase,
  fetchDisbursementVouchersFromSupabase,
  savePurchaseRequestToSupabase,
  fetchPurchaseRequestsFromSupabase,
  saveJournalEntryVoucherToSupabase,
  fetchJournalEntryVouchersFromSupabase,
  saveGeneralLedgerToSupabase,
  fetchGeneralLedgersFromSupabase,
  saveSubsidiaryLedgerToSupabase,
  fetchSubsidiaryLedgersFromSupabase,
  saveSuppliesLedgerCardToSupabase,
  fetchSuppliesLedgerCardsFromSupabase,
  saveStockCardToSupabase,
  fetchStockCardsFromSupabase,
  saveLiquidationReportToSupabase,
  fetchLiquidationReportsFromSupabase,
  saveReportOfChecksIssuedToSupabase,
  fetchReportOfChecksIssuedFromSupabase
} from './utils/supabaseClient';

import {
  useDebouncedDraftSave,
  loadPersistedActiveAppendix,
  savePersistedActiveAppendix
} from './hooks/useDebouncedDraftSave';
import { numberToWordsPesos, formatPhilippineCurrency } from './utils/numberToWords';
import {
  printGamDocument,
  downloadGamDocumentPdf,
  saveCapturedCanvasToPdf,
  sanitizeFilename,
  PdfOrientationPreference
} from './utils/printDocument';
import {
  exportCommittedRecordsPdf,
  BatchPdfExportSummary,
  BatchPdfProgress
} from './utils/batchPdfExport';
import { validateActiveAppendixDraft, ValidationSummary } from './utils/formValidation';
import {
  DraftHistoryEntry,
  loadDraftHistory,
  saveDraftToHistory,
  removeDraftFromHistory
} from './utils/draftHistory';

import { loadSessionUser, saveSessionUser } from './utils/auth';

import {
  CheckCircle,
  AlertTriangle,
  ShieldAlert,
  Lock,
  FilePlus2,
  PanelRightOpen,
  ArrowLeft,
  Printer,
  ChevronDown,
  FileDown,
  Loader2,
  Eye,
  LogOut,
  User
} from 'lucide-react';

type ToastTone = 'success' | 'warning' | 'error';

interface ToastState {
  message: string;
  tone: ToastTone;
  actionLabel?: string;
  actionHref?: string;
  actionDownload?: string;
}

const DEFAULT_ENTITY = 'Agusan del Sur State University';
const DEFAULT_FUND = 'MDS Current';

function todayIso(): string {
  return new Date().toISOString().split('T')[0];
}

function generateUniqueDocNo(prefix: string, existingNos: string[]): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const existingSet = new Set(existingNos.map((n) => (n || '').trim().toLowerCase()));

  for (let i = 0; i < 40; i++) {
    const seq = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${prefix}-${year}-${month}-${seq}`;
    if (!existingSet.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return `${prefix}-${year}-${Date.now().toString().slice(-5)}`;
}


function formatCommittedDate(iso?: string): string {
  if (!iso) return 'Committed to Ledger';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Committed to Ledger';
  return parsed.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function App() {
  const [activeAppendix, setActiveAppendix] = useState<AppendixKey>(() =>
    loadPersistedActiveAppendix('app60')
  );
  const [currentView, setCurrentView] = useState<'dashboard' | AppendixKey>('dashboard');
  const [isLiveSupabase, setIsLiveSupabase] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isFetchingDb, setIsFetchingDb] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isExportingBatchPdf, setIsExportingBatchPdf] = useState(false);
  const [batchPdfProgress, setBatchPdfProgress] = useState<BatchPdfProgress | null>(null);
  const [zoomLevel, setZoomLevel] = useState<ZoomSetting>('auto');
  const [effectiveScalePct, setEffectiveScalePct] = useState<number>(100);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isPrintMenuOpen, setIsPrintMenuOpen] = useState(false);
  const printMenuRef = useRef<HTMLDivElement | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (printMenuRef.current && !printMenuRef.current.contains(e.target as Node)) {
        setIsPrintMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPrintMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Per-table revision counters and dirty flags to drive debounced draft auto-save safely
  const [draftRevisions, setDraftRevisions] = useState<Record<string, number>>({});
  const dirtyTablesRef = useRef<Set<string>>(new Set());

  // Modals state
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
  const [isReferenceModalOpen, setIsReferenceModalOpen] = useState(false);
  const [isWorkflowModalOpen, setIsWorkflowModalOpen] = useState(false);
  const [isCommitModalOpen, setIsCommitModalOpen] = useState(false);
  const [isAuditLogModalOpen, setIsAuditLogModalOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isFetchingAuditLogs, setIsFetchingAuditLogs] = useState(false);
  const [draftHistory, setDraftHistory] = useState<DraftHistoryEntry[]>(() =>
    loadDraftHistory()
  );

  // Authenticated operator session (kept in sessionStorage without credentials)
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => loadSessionUser());

  // Committing Officer / Operator User ID for compliance audit_logs
  const [operatorUserId, setOperatorUserIdState] = useState<string>(() => {
    const active = loadSessionUser();
    if (active) {
      return `${active.full_name} (${active.email})`;
    }
    return getOrCreateOperatorUserId();
  });

  // Core Master Data
  const [suppliers] = useState<Supplier[]>(SEED_SUPPLIERS);

  // Active Form State (unlocked drafts until committed or selected from immutable archive)
  const [prData, setPrData] = useState<PurchaseRequest>(() =>
    loadLocalFormData('purchase_requests', INITIAL_PURCHASE_REQUEST)
  );
  const [poData, setPoData] = useState<PurchaseOrder>(() =>
    loadLocalFormData('purchase_orders', INITIAL_PURCHASE_ORDER)
  );
  const [dvData, setDvData] = useState<DisbursementVoucher>(() =>
    loadLocalFormData('disbursement_vouchers', INITIAL_DISBURSEMENT_VOUCHER)
  );
  const [jevData, setJevData] = useState<JournalEntryVoucher>(() =>
    loadLocalFormData('journal_entry_vouchers', INITIAL_JOURNAL_ENTRY_VOUCHER)
  );
  const [glData, setGlData] = useState<GeneralLedger>(() =>
    loadLocalFormData('general_ledgers', INITIAL_GENERAL_LEDGER)
  );
  const [slData, setSlData] = useState<SubsidiaryLedger>(() =>
    loadLocalFormData('subsidiary_ledgers', INITIAL_SUBSIDIARY_LEDGER)
  );
  const [slcData, setSlcData] = useState<SuppliesLedgerCard>(() =>
    loadLocalFormData('supplies_ledger_cards', INITIAL_SUPPLIES_LEDGER_CARD)
  );
  const [scData, setScData] = useState<StockCard>(() =>
    loadLocalFormData('stock_cards', INITIAL_STOCK_CARD)
  );
  const [lrData, setLrData] = useState<LiquidationReport>(() =>
    loadLocalFormData('liquidation_reports', INITIAL_LIQUIDATION_REPORT)
  );
  const [rciData, setRciData] = useState<ReportOfChecksIssued>(() =>
    loadLocalFormData('report_of_checks_issued', INITIAL_REPORT_OF_CHECKS_ISSUED)
  );

  // Committed Immutable Records from Supabase PostgreSQL & Local Immutable Archive
  const [dbPrs, setDbPrs] = useState<PurchaseRequest[]>([]);
  const [dbPos, setDbPos] = useState<PurchaseOrder[]>([]);
  const [dbDvs, setDbDvs] = useState<DisbursementVoucher[]>([]);
  const [dbJevs, setDbJevs] = useState<JournalEntryVoucher[]>([]);
  const [dbGls, setDbGls] = useState<GeneralLedger[]>([]);
  const [dbSls, setDbSls] = useState<SubsidiaryLedger[]>([]);
  const [dbSlcs, setDbSlcs] = useState<SuppliesLedgerCard[]>([]);
  const [dbScs, setDbScs] = useState<StockCard[]>([]);
  const [dbLrs, setDbLrs] = useState<LiquidationReport[]>([]);
  const [dbRcis, setDbRcis] = useState<ReportOfChecksIssued[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const showNotification = (
    message: string,
    tone: ToastTone = 'success',
    action?: { label: string; href: string; download?: string }
  ) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({
      message,
      tone,
      actionLabel: action?.label,
      actionHref: action?.href,
      actionDownload: action?.download
    });
    toastTimerRef.current = window.setTimeout(
      () => {
        setToast(null);
        toastTimerRef.current = null;
      },
      action ? 10_000 : 4500
    );
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Active Document Context & Debounced LocalStorage Draft Persistence
  const getActiveRecordMeta = (): {
    id: string;
    isLocked: boolean;
    committedAt?: string;
    documentNo: string;
    table: string;
    data: unknown;
  } => {
    switch (activeAppendix) {
      case 'app60':
        return {
          id: prData.id,
          isLocked: Boolean(prData.is_locked),
          committedAt: prData.committed_at || prData.created_at,
          documentNo: prData.pr_no,
          table: 'purchase_requests',
          data: prData
        };
      case 'app61':
        return {
          id: poData.id,
          isLocked: Boolean(poData.is_locked),
          committedAt: poData.committed_at || poData.created_at,
          documentNo: poData.po_no,
          table: 'purchase_orders',
          data: poData
        };
      case 'app32':
        return {
          id: dvData.id,
          isLocked: Boolean(dvData.is_locked),
          committedAt: dvData.committed_at || dvData.created_at,
          documentNo: dvData.dv_no,
          table: 'disbursement_vouchers',
          data: dvData
        };
      case 'app36':
        return {
          id: jevData.id,
          isLocked: Boolean(jevData.is_locked),
          committedAt: jevData.committed_at || jevData.created_at,
          documentNo: jevData.jev_no,
          table: 'journal_entry_vouchers',
          data: jevData
        };
      case 'app5':
        return {
          id: glData.id,
          isLocked: Boolean(glData.is_locked),
          committedAt: glData.committed_at || glData.created_at,
          documentNo: `${glData.uacs_object_code || 'GL'} (${glData.account_title || 'General Ledger'})`,
          table: 'general_ledgers',
          data: glData
        };
      case 'app6':
        return {
          id: slData.id,
          isLocked: Boolean(slData.is_locked),
          committedAt: slData.committed_at || slData.created_at,
          documentNo: slData.sl_account_code || slData.account_of,
          table: 'subsidiary_ledgers',
          data: slData
        };
      case 'app57':
        return {
          id: slcData.id,
          isLocked: Boolean(slcData.is_locked),
          committedAt: slcData.committed_at || slcData.created_at,
          documentNo: slcData.item_code || slcData.item,
          table: 'supplies_ledger_cards',
          data: slcData
        };
      case 'app58':
        return {
          id: scData.id,
          isLocked: Boolean(scData.is_locked),
          committedAt: scData.committed_at || scData.created_at,
          documentNo: scData.stock_no || scData.item,
          table: 'stock_cards',
          data: scData
        };
      case 'app44':
        return {
          id: lrData.id,
          isLocked: Boolean(lrData.is_locked),
          committedAt: lrData.committed_at || lrData.created_at,
          documentNo: lrData.serial_no,
          table: 'liquidation_reports',
          data: lrData
        };
      case 'app38':
        return {
          id: rciData.id,
          isLocked: Boolean(rciData.is_locked),
          committedAt: rciData.committed_at || rciData.created_at,
          documentNo: rciData.report_no,
          table: 'report_of_checks_issued',
          data: rciData
        };
    }
  };

  const activeMeta = getActiveRecordMeta();
  const latestActiveContextRef = useRef({
    appendix: activeAppendix,
    meta: activeMeta,
    view: currentView
  });
  latestActiveContextRef.current = {
    appendix: activeAppendix,
    meta: activeMeta,
    view: currentView
  };

  // Track drafts explicitly removed by the user from History so background sync does not resurrect them until edited/saved again
  const deletedHistoryIdsRef = useRef<Set<string>>(new Set());

  const syncDraftIntoHistory = (
    appendixKey: AppendixKey,
    data: unknown,
    options?: { force?: boolean }
  ) => {
    const rec = data as { id?: string; is_locked?: boolean } | null | undefined;
    if (!rec || rec.is_locked) return null;
    const id = String(rec.id || '');
    if (id && !options?.force && deletedHistoryIdsRef.current.has(id)) {
      return null;
    }
    if (options?.force && id) {
      deletedHistoryIdsRef.current.delete(id);
    }
    const result = saveDraftToHistory(appendixKey, data);
    setDraftHistory(result.entries);
    return result.entry;
  };

  // Debounced auto-save for the currently active document form (with unload/tab-switch flush)
  const draftPersistence = useDebouncedDraftSave({
    tableKey: activeMeta.table,
    data: activeMeta.data,
    isLocked: activeMeta.isLocked,
    revision: draftRevisions[activeMeta.table] || 0
  });

  // Automatically record an unlocked form in History as soon as the user opens it
  useEffect(() => {
    if (!currentUser || currentView === 'dashboard' || activeMeta.isLocked) {
      return;
    }
    syncDraftIntoHistory(activeAppendix, latestActiveContextRef.current.meta.data);
  }, [currentUser, currentView, activeAppendix, activeMeta.id, activeMeta.isLocked]);

  // Keep the active unlocked draft's History entry fresh as the user edits fields
  const activeTableRevision = draftRevisions[activeMeta.table] || 0;
  useEffect(() => {
    if (!currentUser || activeMeta.isLocked || activeTableRevision <= 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      const latest = latestActiveContextRef.current;
      if (!latest.meta.isLocked) {
        syncDraftIntoHistory(latest.appendix, latest.meta.data);
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [currentUser, activeAppendix, activeMeta.table, activeMeta.isLocked, activeTableRevision]);

  const bumpDraftRevision = (table: string) => {
    dirtyTablesRef.current.add(table);
    const active = latestActiveContextRef.current.meta;
    if (active.table === table && active.id) {
      deletedHistoryIdsRef.current.delete(active.id);
    }
    setDraftRevisions((prev) => ({
      ...prev,
      [table]: (prev[table] || 0) + 1
    }));
  };

  const persistNewDraft = <T,>(table: string, draft: T) => {
    dirtyTablesRef.current.add(table);
    draftPersistence.saveDraftImmediately(table, draft);
  };

  const clearCommittedDraft = (table: string) => {
    dirtyTablesRef.current.delete(table);
    draftPersistence.clearDraft(table);
  };

  const isTableDraftProtected = (table: string): boolean => {
    return dirtyTablesRef.current.has(table) || draftPersistence.hasDraftOrPending(table);
  };

  const handleSelectAppendix = (nextAppendix: AppendixKey) => {
    draftPersistence.flushPendingSave();
    if (currentView !== 'dashboard' && !activeMeta.isLocked) {
      syncDraftIntoHistory(activeAppendix, activeMeta.data);
    }
    savePersistedActiveAppendix(nextAppendix);
    setActiveAppendix(nextAppendix);
    setCurrentView(nextAppendix);
  };

  // Guarded onChange handlers: strictly block mutations on locked records and trigger debounced draft save
  const handlePrChange = (updated: PurchaseRequest) => {
    if (prData.is_locked) return;
    setPrData({ ...updated, is_locked: false });
    bumpDraftRevision('purchase_requests');
  };

  const handlePoChange = (updated: PurchaseOrder) => {
    if (poData.is_locked) return;
    setPoData({ ...updated, is_locked: false });
    bumpDraftRevision('purchase_orders');
  };

  const handleDvChange = (updated: DisbursementVoucher) => {
    if (dvData.is_locked) return;
    setDvData({ ...updated, is_locked: false });
    bumpDraftRevision('disbursement_vouchers');
  };

  const handleJevChange = (updated: JournalEntryVoucher) => {
    if (jevData.is_locked) return;
    setJevData({ ...updated, is_locked: false });
    bumpDraftRevision('journal_entry_vouchers');
  };

  const handleGlChange = (updated: GeneralLedger) => {
    if (glData.is_locked) return;
    setGlData({ ...updated, is_locked: false });
    bumpDraftRevision('general_ledgers');
  };

  const handleSlChange = (updated: SubsidiaryLedger) => {
    if (slData.is_locked) return;
    setSlData({ ...updated, is_locked: false });
    bumpDraftRevision('subsidiary_ledgers');
  };

  const handleSlcChange = (updated: SuppliesLedgerCard) => {
    if (slcData.is_locked) return;
    setSlcData({ ...updated, is_locked: false });
    bumpDraftRevision('supplies_ledger_cards');
  };

  const handleScChange = (updated: StockCard) => {
    if (scData.is_locked) return;
    setScData({ ...updated, is_locked: false });
    bumpDraftRevision('stock_cards');
  };

  const handleLrChange = (updated: LiquidationReport) => {
    if (lrData.is_locked) return;
    setLrData({ ...updated, is_locked: false });
    bumpDraftRevision('liquidation_reports');
  };

  const handleRciChange = (updated: ReportOfChecksIssued) => {
    if (rciData.is_locked) return;
    setRciData({ ...updated, is_locked: false });
    bumpDraftRevision('report_of_checks_issued');
  };

  // Dedicated Audit Logs refresh handler
  const refreshAuditLogs = async () => {
    setIsFetchingAuditLogs(true);
    try {
      const logs = await fetchAuditLogsFromSupabase();
      setAuditLogs(logs);
    } catch (err) {
      console.warn('Error fetching audit logs:', err);
    } finally {
      setIsFetchingAuditLogs(false);
    }
  };

  // Fetch all immutable records & compliance audit logs from Supabase (and local archive)
  const fetchAllSupabaseRecords = async (loadLatestIfNoDraft = false) => {
    setIsFetchingDb(true);
    try {
      const [prs, pos, dvs, jevs, gls, sls, slcs, scs, lrs, rcis, logs] = await Promise.all([
        fetchPurchaseRequestsFromSupabase(),
        fetchPurchaseOrdersFromSupabase(),
        fetchDisbursementVouchersFromSupabase(),
        fetchJournalEntryVouchersFromSupabase(),
        fetchGeneralLedgersFromSupabase(),
        fetchSubsidiaryLedgersFromSupabase(),
        fetchSuppliesLedgerCardsFromSupabase(),
        fetchStockCardsFromSupabase(),
        fetchLiquidationReportsFromSupabase(),
        fetchReportOfChecksIssuedFromSupabase(),
        fetchAuditLogsFromSupabase()
      ]);

      setDbPrs(prs);
      setDbPos(pos);
      setDbDvs(dvs);
      setDbJevs(jevs);
      setDbGls(gls);
      setDbSls(sls);
      setDbSlcs(slcs);
      setDbScs(scs);
      setDbLrs(lrs);
      setDbRcis(rcis);
      setAuditLogs(logs);

      // On initial mount, if non-legacy committed records exist and there is no active/pending local draft,
      // display the latest committed (locked/immutable) record right away.
      if (loadLatestIfNoDraft) {
        const pickFresh = <T extends { entity_name?: string }>(list: T[]) =>
          list.find((item) => {
            if (isLegacySeedPayload(item)) return false;
            const ent = (item.entity_name || '').trim().toLowerCase();
            return Boolean(ent) && ent !== 'adssu';
          });
        const latestPr = pickFresh(prs);
        const latestPo = pickFresh(pos);
        const latestDv = pickFresh(dvs);
        const latestJev = pickFresh(jevs);
        const latestGl = pickFresh(gls);
        const latestSl = pickFresh(sls);
        const latestSlc = pickFresh(slcs);
        const latestSc = pickFresh(scs);
        const latestLr = pickFresh(lrs);
        const latestRci = pickFresh(rcis);
        if (latestPr && !isTableDraftProtected('purchase_requests')) setPrData(latestPr);
        if (latestPo && !isTableDraftProtected('purchase_orders')) setPoData(latestPo);
        if (latestDv && !isTableDraftProtected('disbursement_vouchers')) setDvData(latestDv);
        if (latestJev && !isTableDraftProtected('journal_entry_vouchers')) setJevData(latestJev);
        if (latestGl && !isTableDraftProtected('general_ledgers')) setGlData(latestGl);
        if (latestSl && !isTableDraftProtected('subsidiary_ledgers')) setSlData(latestSl);
        if (latestSlc && !isTableDraftProtected('supplies_ledger_cards')) setSlcData(latestSlc);
        if (latestSc && !isTableDraftProtected('stock_cards')) setScData(latestSc);
        if (latestLr && !isTableDraftProtected('liquidation_reports')) setLrData(latestLr);
        if (latestRci && !isTableDraftProtected('report_of_checks_issued')) setRciData(latestRci);
      }

      setIsLiveSupabase(isSupabaseConfigured());
    } catch (err) {
      console.warn('Error fetching Supabase records:', err);
    } finally {
      setIsFetchingDb(false);
    }
  };

  useEffect(() => {
    setIsLiveSupabase(isSupabaseConfigured());
    fetchAllSupabaseRecords(true);
  }, []);

  // Open Commit Confirmation Modal (strictly prevented if already locked)
  const handleRequestCommit = () => {
    if (activeMeta.isLocked) {
      showNotification(
        'This record is already committed and immutable. Click "New Record" to create a new entry.',
        'warning'
      );
      return;
    }
    setIsCommitModalOpen(true);
  };

  // Strict Append-Only Commit, Lock & Compliance Audit Log Execution
  const handleConfirmCommit = async () => {
    if (activeMeta.isLocked) {
      setIsCommitModalOpen(false);
      return;
    }

    if (!activeValidation.isValid) {
      showNotification(
        activeValidation.errors[0]?.message ||
          'Please resolve the required fields before committing and locking.',
        'warning'
      );
      return;
    }

    setIsSaving(true);
    const draftIdBeforeCommit = activeMeta.id;
    const activeApp = APPENDICES_LIST.find((a) => a.key === activeAppendix) || APPENDICES_LIST[0];
    let result: CommitResult<any> = { success: false, syncedRemote: false };
    let committedDocRefNo = activeMeta.documentNo;
    let committedEntityName = DEFAULT_ENTITY;

    switch (activeAppendix) {
      case 'app60': {
        const res = await savePurchaseRequestToSupabase(prData);
        result = res;
        if (res.success && res.record) {
          clearCommittedDraft('purchase_requests');
          setPrData(res.record);
          setDbPrs((prev) => [res.record!, ...prev.filter((r) => r.id !== res.record!.id)]);
          committedDocRefNo = res.record.pr_no;
          committedEntityName = res.record.entity_name;
        }
        break;
      }
      case 'app61': {
        const res = await savePurchaseOrderToSupabase(poData);
        result = res;
        if (res.success && res.record) {
          clearCommittedDraft('purchase_orders');
          setPoData(res.record);
          setDbPos((prev) => [res.record!, ...prev.filter((r) => r.id !== res.record!.id)]);
          committedDocRefNo = res.record.po_no;
          committedEntityName = res.record.entity_name;
        }
        break;
      }
      case 'app32': {
        const res = await saveDisbursementVoucherToSupabase(dvData);
        result = res;
        if (res.success && res.record) {
          clearCommittedDraft('disbursement_vouchers');
          setDvData(res.record);
          setDbDvs((prev) => [res.record!, ...prev.filter((r) => r.id !== res.record!.id)]);
          committedDocRefNo = res.record.dv_no;
          committedEntityName = res.record.entity_name;
        }
        break;
      }
      case 'app36': {
        const res = await saveJournalEntryVoucherToSupabase(jevData);
        result = res;
        if (res.success && res.record) {
          clearCommittedDraft('journal_entry_vouchers');
          setJevData(res.record);
          setDbJevs((prev) => [res.record!, ...prev.filter((r) => r.id !== res.record!.id)]);
          committedDocRefNo = res.record.jev_no;
          committedEntityName = res.record.entity_name;
        }
        break;
      }
      case 'app5': {
        const res = await saveGeneralLedgerToSupabase(glData);
        result = res;
        if (res.success && res.record) {
          clearCommittedDraft('general_ledgers');
          setGlData(res.record);
          setDbGls((prev) => [res.record!, ...prev.filter((r) => r.id !== res.record!.id)]);
          committedDocRefNo = `${res.record.uacs_object_code || 'GL'} - ${res.record.account_title || 'General Ledger'}`;
          committedEntityName = res.record.entity_name;
        }
        break;
      }
      case 'app6': {
        const res = await saveSubsidiaryLedgerToSupabase(slData);
        result = res;
        if (res.success && res.record) {
          clearCommittedDraft('subsidiary_ledgers');
          setSlData(res.record);
          setDbSls((prev) => [res.record!, ...prev.filter((r) => r.id !== res.record!.id)]);
          committedDocRefNo = res.record.sl_account_code || res.record.account_of;
          committedEntityName = res.record.entity_name;
        }
        break;
      }
      case 'app57': {
        const res = await saveSuppliesLedgerCardToSupabase(slcData);
        result = res;
        if (res.success && res.record) {
          clearCommittedDraft('supplies_ledger_cards');
          setSlcData(res.record);
          setDbSlcs((prev) => [res.record!, ...prev.filter((r) => r.id !== res.record!.id)]);
          committedDocRefNo = res.record.item_code || res.record.item;
          committedEntityName = res.record.entity_name;
        }
        break;
      }
      case 'app58': {
        const res = await saveStockCardToSupabase(scData);
        result = res;
        if (res.success && res.record) {
          clearCommittedDraft('stock_cards');
          setScData(res.record);
          setDbScs((prev) => [res.record!, ...prev.filter((r) => r.id !== res.record!.id)]);
          committedDocRefNo = res.record.stock_no || res.record.item;
          committedEntityName = res.record.entity_name;
        }
        break;
      }
      case 'app44': {
        const res = await saveLiquidationReportToSupabase(lrData);
        result = res;
        if (res.success && res.record) {
          clearCommittedDraft('liquidation_reports');
          setLrData(res.record);
          setDbLrs((prev) => [res.record!, ...prev.filter((r) => r.id !== res.record!.id)]);
          committedDocRefNo = res.record.serial_no;
          committedEntityName = res.record.entity_name;
        }
        break;
      }
      case 'app38': {
        const res = await saveReportOfChecksIssuedToSupabase(rciData);
        result = res;
        if (res.success && res.record) {
          clearCommittedDraft('report_of_checks_issued');
          setRciData(res.record);
          setDbRcis((prev) => [res.record!, ...prev.filter((r) => r.id !== res.record!.id)]);
          committedDocRefNo = res.record.report_no;
          committedEntityName = res.record.entity_name;
        }
        break;
      }
    }

    // Record compliance entry in 'audit_logs' capturing User ID, Timestamp, and Document Reference No.
    let auditResult: CommitResult<AuditLogEntry> | null = null;
    if (result.success && result.record) {
      auditResult = await recordAuditLogToSupabase({
        user_id: operatorUserId,
        appendix_code: activeApp.code,
        table_name: activeMeta.table,
        record_id: result.record.id,
        document_reference_no: committedDocRefNo,
        entity_name: committedEntityName,
        committed_at: result.record.committed_at || new Date().toISOString(),
        metadata: {
          appendix_name: activeApp.name,
          document_synced_remote: result.syncedRemote
        }
      });

      if (auditResult.record) {
        setAuditLogs((prev) => [
          auditResult!.record!,
          ...prev.filter((l) => l.id !== auditResult!.record!.id)
        ]);
      }

      removeDraftFromHistory(draftIdBeforeCommit);
      setDraftHistory(removeDraftFromHistory(result.record.id));
    }

    setIsSaving(false);
    setIsCommitModalOpen(false);

    if (result.duplicateKey) {
      showNotification(
        result.error ||
          'Document number already exists in the immutable ledger. Enter a unique number or click "New Record".',
        'warning'
      );
      return;
    }

    if (result.numericOverflow) {
      showNotification(
        result.error ||
          'A numeric value exceeds the maximum allowed precision. Adjust the numbers and try Save & Lock again.',
        'error'
      );
      return;
    }

    if (result.success) {
      if (result.syncedRemote && auditResult?.syncedRemote) {
        showNotification(
          `Committed & locked (${committedDocRefNo}) in Supabase. Compliance entry recorded in audit_logs.`,
          'success'
        );
      } else if (result.syncedRemote && !auditResult?.syncedRemote) {
        showNotification(
          `Committed & locked (${committedDocRefNo}) in Supabase. Audit log saved locally — verify the 'audit_logs' table in Supabase.`,
          'warning'
        );
      } else {
        showNotification(
          `Locked in Local Immutable Archive & audit trail (${result.error || 'Verify Supabase connection / RLS'}).`,
          'warning'
        );
      }
      fetchAllSupabaseRecords(false);
    } else {
      showNotification(result.error || 'Could not commit record.', 'error');
    }
  };

  // Start a fresh, editable draft for the active appendix with a guaranteed unique document number
  const handleNewRecord = () => {
    draftPersistence.flushPendingSave();
    if (!activeMeta.isLocked) {
      syncDraftIntoHistory(activeAppendix, activeMeta.data);
    }
    const today = todayIso();
    switch (activeAppendix) {
      case 'app60': {
        const fresh: PurchaseRequest = {
          id: crypto.randomUUID(),
          entity_name: DEFAULT_ENTITY,
          fund_cluster: DEFAULT_FUND,
          office_section: '',
          pr_no: generateUniqueDocNo('PR', dbPrs.map((r) => r.pr_no)),
          date: today,
          responsibility_center_code: '',
          purpose: '',
          requested_by_name: '',
          requested_by_designation: '',
          approved_by_name: '',
          approved_by_designation: '',
          items: [
            {
              id: crypto.randomUUID(),
              stock_property_no: '',
              unit: 'pc',
              item_description: '',
              quantity: 1,
              unit_cost: 0,
              total_cost: 0
            }
          ],
          is_locked: false
        };
        setPrData(fresh);
        persistNewDraft('purchase_requests', fresh);
        break;
      }
      case 'app61': {
        const fresh: PurchaseOrder = {
          id: crypto.randomUUID(),
          entity_name: DEFAULT_ENTITY,
          supplier_name: '',
          supplier_address: '',
          supplier_tin: '',
          po_no: generateUniqueDocNo('PO', dbPos.map((r) => r.po_no)),
          date: today,
          mode_of_procurement: 'NP-53.9 - Small Value Procurement',
          place_of_delivery: '',
          date_of_delivery: '',
          delivery_term: '',
          payment_term: '',
          fund_cluster: DEFAULT_FUND,
          items: [
            {
              id: crypto.randomUUID(),
              stock_property_no: '',
              unit: 'pc',
              description: '',
              quantity: 1,
              unit_cost: 0,
              amount: 0
            }
          ],
          total_amount_in_words: '',
          conforme_name: '',
          conforme_date: '',
          authorized_official_name: '',
          authorized_official_designation: '',
          funds_available_name: '',
          funds_available_designation: '',
          ors_burs_no: '',
          ors_burs_date: '',
          ors_burs_amount: 0,
          is_locked: false
        };
        setPoData(fresh);
        persistNewDraft('purchase_orders', fresh);
        break;
      }
      case 'app32': {
        const fresh: DisbursementVoucher = {
          id: crypto.randomUUID(),
          entity_name: DEFAULT_ENTITY,
          fund_cluster: DEFAULT_FUND,
          date: today,
          dv_no: generateUniqueDocNo('DV', dbDvs.map((r) => r.dv_no)),
          mode_of_payment: 'MDS Check',
          mode_of_payment_other: '',
          payee: '',
          tin_employee_no: '',
          ors_burs_no: '',
          address: '',
          particulars: [
            {
              id: crypto.randomUUID(),
              particulars: '',
              responsibility_center: '',
              mfo_pap: '',
              amount: 0
            }
          ],
          amount_due: 0,
          certified_supervisor_name: '',
          certified_supervisor_designation: '',
          accounting_entries: [
            {
              id: crypto.randomUUID(),
              account_title: '',
              uacs_code: '',
              debit: 0,
              credit: 0
            }
          ],
          cert_cash_available: false,
          cert_subject_ada: false,
          cert_docs_complete: false,
          accounting_officer_name: '',
          accounting_officer_position: '',
          accounting_date: '',
          agency_head_name: '',
          agency_head_position: '',
          approval_date: '',
          check_ada_no: '',
          check_date: '',
          bank_name_account_no: '',
          jev_no: '',
          recipient_name: '',
          receipt_date: '',
          official_receipt_no_date: '',
          is_locked: false
        };
        setDvData(fresh);
        persistNewDraft('disbursement_vouchers', fresh);
        break;
      }
      case 'app36': {
        const fresh: JournalEntryVoucher = {
          id: crypto.randomUUID(),
          entity_name: DEFAULT_ENTITY,
          fund_cluster: DEFAULT_FUND,
          jev_no: generateUniqueDocNo('JEV', dbJevs.map((r) => r.jev_no)),
          date: today,
          entries: [
            {
              id: crypto.randomUUID(),
              responsibility_center: '',
              accounts_explanation: '',
              uacs_object_code: '',
              debit: 0,
              credit: 0
            },
            {
              id: crypto.randomUUID(),
              responsibility_center: '',
              accounts_explanation: '',
              uacs_object_code: '',
              debit: 0,
              credit: 0
            }
          ],
          prepared_by_name: '',
          prepared_by_designation: '',
          certified_by_name: '',
          certified_by_designation: '',
          is_locked: false
        };
        setJevData(fresh);
        persistNewDraft('journal_entry_vouchers', fresh);
        break;
      }
      case 'app5': {
        const fresh: GeneralLedger = {
          id: crypto.randomUUID(),
          entity_name: DEFAULT_ENTITY,
          fund_cluster: DEFAULT_FUND,
          account_title: '',
          uacs_object_code: '',
          rows: [
            {
              id: crypto.randomUUID(),
              date: today,
              particulars: '',
              ref: '',
              debit: 0,
              credit: 0,
              balance: 0
            }
          ],
          is_locked: false
        };
        setGlData(fresh);
        persistNewDraft('general_ledgers', fresh);
        break;
      }
      case 'app6': {
        const fresh: SubsidiaryLedger = {
          id: crypto.randomUUID(),
          entity_name: DEFAULT_ENTITY,
          fund_cluster: DEFAULT_FUND,
          account_of: '',
          office_address: '',
          contact_person: '',
          contact_number_email: '',
          gl_account_code: '',
          sl_account_code: generateUniqueDocNo('SL', dbSls.map((r) => r.sl_account_code)),
          rows: [
            {
              id: crypto.randomUUID(),
              date: today,
              particulars: '',
              ref: '',
              debit: 0,
              credit: 0,
              balance: 0
            }
          ],
          is_locked: false
        };
        setSlData(fresh);
        persistNewDraft('subsidiary_ledgers', fresh);
        break;
      }
      case 'app57': {
        const fresh: SuppliesLedgerCard = {
          id: crypto.randomUUID(),
          entity_name: DEFAULT_ENTITY,
          fund_cluster: DEFAULT_FUND,
          item: '',
          item_code: generateUniqueDocNo('ITM', dbSlcs.map((r) => r.item_code)),
          description: '',
          reorder_point: 10,
          unit_of_measurement: 'pc',
          rows: [
            {
              id: crypto.randomUUID(),
              date: today,
              reference: '',
              receipt_qty: 0,
              receipt_unit_cost: 0,
              receipt_total_cost: 0,
              issue_qty: 0,
              issue_unit_cost: 0,
              issue_total_cost: 0,
              balance_qty: 0,
              balance_unit_cost: 0,
              balance_total_cost: 0,
              days_to_consume: ''
            }
          ],
          is_locked: false
        };
        setSlcData(fresh);
        persistNewDraft('supplies_ledger_cards', fresh);
        break;
      }
      case 'app58': {
        const fresh: StockCard = {
          id: crypto.randomUUID(),
          entity_name: DEFAULT_ENTITY,
          fund_cluster: DEFAULT_FUND,
          item: '',
          stock_no: generateUniqueDocNo('STK', dbScs.map((r) => r.stock_no)),
          description: '',
          reorder_point: 10,
          unit_of_measurement: 'pc',
          rows: [
            {
              id: crypto.randomUUID(),
              date: today,
              reference: '',
              receipt_qty: 0,
              issue_qty: 0,
              issue_office: '',
              balance_qty: 0,
              days_to_consume: ''
            }
          ],
          is_locked: false
        };
        setScData(fresh);
        persistNewDraft('stock_cards', fresh);
        break;
      }
      case 'app44': {
        const fresh: LiquidationReport = {
          id: crypto.randomUUID(),
          entity_name: DEFAULT_ENTITY,
          fund_cluster: DEFAULT_FUND,
          serial_no: generateUniqueDocNo('LR', dbLrs.map((r) => r.serial_no)),
          date: today,
          period_covered: '',
          responsibility_center_code: '',
          particulars: [
            {
              id: crypto.randomUUID(),
              particulars: '',
              amount: 0
            }
          ],
          cash_advance_dv_no: '',
          cash_advance_dv_date: '',
          cash_advance_amount: 0,
          refund_or_no: '',
          refund_or_date: '',
          refund_amount: 0,
          amount_reimbursed: 0,
          claimant_name: '',
          claimant_date: today,
          supervisor_name: '',
          supervisor_date: '',
          accounting_head_name: '',
          accounting_date: '',
          jev_no: '',
          is_locked: false
        };
        setLrData(fresh);
        persistNewDraft('liquidation_reports', fresh);
        break;
      }
      case 'app38': {
        const fresh: ReportOfChecksIssued = {
          id: crypto.randomUUID(),
          entity_name: DEFAULT_ENTITY,
          fund_cluster: 'MDS Current',
          report_no: generateUniqueDocNo('RCI', dbRcis.map((r) => r.report_no)),
          period_covered: 'June 1-30, 2026',
          bank_name_account_no: '2452-9000-00',
          sheet_no: '1',
          rows: [
            {
              id: crypto.randomUUID(),
              check_date: today,
              serial_no: '1001',
              dv_payroll_no: '',
              ors_burs_no: '',
              payee: '',
              uacs_object_code: '',
              nature_of_payment: '',
              amount: 0
            }
          ],
          certifier_name: '',
          certifier_position: '',
          is_locked: false
        };
        setRciData(fresh);
        persistNewDraft('report_of_checks_issued', fresh);
        break;
      }
    }
    showNotification('Started a new editable draft with a unique document number.', 'success');
  };

  // Load realistic University sample into an unlocked draft (with a unique doc number if seed exists)
  const handleLoadSampleDraft = () => {
    if (activeMeta.isLocked) return;
    draftPersistence.flushPendingSave();
    syncDraftIntoHistory(activeAppendix, activeMeta.data);

    switch (activeAppendix) {
      case 'app60': {
        const exists = dbPrs.some((r) => r.pr_no === INITIAL_PURCHASE_REQUEST.pr_no);
        const sample: PurchaseRequest = {
          ...INITIAL_PURCHASE_REQUEST,
          id: crypto.randomUUID(),
          pr_no: exists
            ? generateUniqueDocNo('PR', dbPrs.map((r) => r.pr_no))
            : INITIAL_PURCHASE_REQUEST.pr_no,
          is_locked: false,
          committed_at: undefined
        };
        setPrData(sample);
        persistNewDraft('purchase_requests', sample);
        break;
      }
      case 'app61': {
        const exists = dbPos.some((r) => r.po_no === INITIAL_PURCHASE_ORDER.po_no);
        const sample: PurchaseOrder = {
          ...INITIAL_PURCHASE_ORDER,
          id: crypto.randomUUID(),
          po_no: exists
            ? generateUniqueDocNo('PO', dbPos.map((r) => r.po_no))
            : INITIAL_PURCHASE_ORDER.po_no,
          is_locked: false,
          committed_at: undefined
        };
        setPoData(sample);
        persistNewDraft('purchase_orders', sample);
        break;
      }
      case 'app32': {
        const exists = dbDvs.some((r) => r.dv_no === INITIAL_DISBURSEMENT_VOUCHER.dv_no);
        const sample: DisbursementVoucher = {
          ...INITIAL_DISBURSEMENT_VOUCHER,
          id: crypto.randomUUID(),
          dv_no: exists
            ? generateUniqueDocNo('DV', dbDvs.map((r) => r.dv_no))
            : INITIAL_DISBURSEMENT_VOUCHER.dv_no,
          is_locked: false,
          committed_at: undefined
        };
        setDvData(sample);
        persistNewDraft('disbursement_vouchers', sample);
        break;
      }
      case 'app36': {
        const exists = dbJevs.some((r) => r.jev_no === INITIAL_JOURNAL_ENTRY_VOUCHER.jev_no);
        const sample: JournalEntryVoucher = {
          ...INITIAL_JOURNAL_ENTRY_VOUCHER,
          id: crypto.randomUUID(),
          jev_no: exists
            ? generateUniqueDocNo('JEV', dbJevs.map((r) => r.jev_no))
            : INITIAL_JOURNAL_ENTRY_VOUCHER.jev_no,
          is_locked: false,
          committed_at: undefined
        };
        setJevData(sample);
        persistNewDraft('journal_entry_vouchers', sample);
        break;
      }
      case 'app5': {
        const sample: GeneralLedger = {
          ...INITIAL_GENERAL_LEDGER,
          id: crypto.randomUUID(),
          is_locked: false,
          committed_at: undefined
        };
        setGlData(sample);
        persistNewDraft('general_ledgers', sample);
        break;
      }
      case 'app6': {
        const exists = dbSls.some((r) => r.sl_account_code === INITIAL_SUBSIDIARY_LEDGER.sl_account_code);
        const sample: SubsidiaryLedger = {
          ...INITIAL_SUBSIDIARY_LEDGER,
          id: crypto.randomUUID(),
          sl_account_code: exists
            ? generateUniqueDocNo('SL', dbSls.map((r) => r.sl_account_code))
            : INITIAL_SUBSIDIARY_LEDGER.sl_account_code,
          is_locked: false,
          committed_at: undefined
        };
        setSlData(sample);
        persistNewDraft('subsidiary_ledgers', sample);
        break;
      }
      case 'app57': {
        const exists = dbSlcs.some((r) => r.item_code === INITIAL_SUPPLIES_LEDGER_CARD.item_code);
        const sample: SuppliesLedgerCard = {
          ...INITIAL_SUPPLIES_LEDGER_CARD,
          id: crypto.randomUUID(),
          item_code: exists
            ? generateUniqueDocNo('ITM', dbSlcs.map((r) => r.item_code))
            : INITIAL_SUPPLIES_LEDGER_CARD.item_code,
          is_locked: false,
          committed_at: undefined
        };
        setSlcData(sample);
        persistNewDraft('supplies_ledger_cards', sample);
        break;
      }
      case 'app58': {
        const exists = dbScs.some((r) => r.stock_no === INITIAL_STOCK_CARD.stock_no);
        const sample: StockCard = {
          ...INITIAL_STOCK_CARD,
          id: crypto.randomUUID(),
          stock_no: exists
            ? generateUniqueDocNo('STK', dbScs.map((r) => r.stock_no))
            : INITIAL_STOCK_CARD.stock_no,
          is_locked: false,
          committed_at: undefined
        };
        setScData(sample);
        persistNewDraft('stock_cards', sample);
        break;
      }
      case 'app44': {
        const exists = dbLrs.some((r) => r.serial_no === INITIAL_LIQUIDATION_REPORT.serial_no);
        const sample: LiquidationReport = {
          ...INITIAL_LIQUIDATION_REPORT,
          id: crypto.randomUUID(),
          serial_no: exists
            ? generateUniqueDocNo('LR', dbLrs.map((r) => r.serial_no))
            : INITIAL_LIQUIDATION_REPORT.serial_no,
          is_locked: false,
          committed_at: undefined
        };
        setLrData(sample);
        persistNewDraft('liquidation_reports', sample);
        break;
      }
      case 'app38': {
        const exists = dbRcis.some((r) => r.report_no === INITIAL_REPORT_OF_CHECKS_ISSUED.report_no);
        const sample: ReportOfChecksIssued = {
          ...INITIAL_REPORT_OF_CHECKS_ISSUED,
          id: crypto.randomUUID(),
          report_no: exists
            ? generateUniqueDocNo('RCI', dbRcis.map((r) => r.report_no))
            : INITIAL_REPORT_OF_CHECKS_ISSUED.report_no,
          is_locked: false,
          committed_at: undefined
        };
        setRciData(sample);
        persistNewDraft('report_of_checks_issued', sample);
        break;
      }
    }
    showNotification('Loaded University sample into editable draft.', 'success');
  };

  // Select existing committed record from immutable archive (always read-only/locked)
  const handleSelectRecord = (id: string) => {
    draftPersistence.flushPendingSave();
    switch (activeAppendix) {
      case 'app60': {
        const found = dbPrs.find((r) => r.id === id);
        if (found) setPrData({ ...found, is_locked: true });
        break;
      }
      case 'app61': {
        const found = dbPos.find((r) => r.id === id);
        if (found) setPoData({ ...found, is_locked: true });
        break;
      }
      case 'app32': {
        const found = dbDvs.find((r) => r.id === id);
        if (found) setDvData({ ...found, is_locked: true });
        break;
      }
      case 'app36': {
        const found = dbJevs.find((r) => r.id === id);
        if (found) setJevData({ ...found, is_locked: true });
        break;
      }
      case 'app5': {
        const found = dbGls.find((r) => r.id === id);
        if (found) setGlData({ ...found, is_locked: true });
        break;
      }
      case 'app6': {
        const found = dbSls.find((r) => r.id === id);
        if (found) setSlData({ ...found, is_locked: true });
        break;
      }
      case 'app57': {
        const found = dbSlcs.find((r) => r.id === id);
        if (found) setSlcData({ ...found, is_locked: true });
        break;
      }
      case 'app58': {
        const found = dbScs.find((r) => r.id === id);
        if (found) setScData({ ...found, is_locked: true });
        break;
      }
      case 'app44': {
        const found = dbLrs.find((r) => r.id === id);
        if (found) setLrData({ ...found, is_locked: true });
        break;
      }
      case 'app38': {
        const found = dbRcis.find((r) => r.id === id);
        if (found) setRciData({ ...found, is_locked: true });
        break;
      }
    }
  };

  // Prepare committed records dropdown options for active appendix
  const getExistingRecordsOptions = (): { id: string; label: string }[] => {
    switch (activeAppendix) {
      case 'app60':
        return dbPrs.map((r) => ({ id: r.id, label: `${r.pr_no} - ${r.office_section || 'PR'}` }));
      case 'app61':
        return dbPos.map((r) => ({ id: r.id, label: `${r.po_no} - ${r.supplier_name || 'PO'}` }));
      case 'app32':
        return dbDvs.map((r) => ({ id: r.id, label: `${r.dv_no} - ${r.payee || 'DV'}` }));
      case 'app36':
        return dbJevs.map((r) => ({ id: r.id, label: `${r.jev_no} - ${r.date}` }));
      case 'app5':
        return dbGls.map((r) => ({
          id: r.id,
          label: `${r.uacs_object_code} - ${r.account_title}`
        }));
      case 'app6':
        return dbSls.map((r) => ({
          id: r.id,
          label: `${r.sl_account_code} - ${r.account_of}`
        }));
      case 'app57':
        return dbSlcs.map((r) => ({ id: r.id, label: `${r.item_code} - ${r.item}` }));
      case 'app58':
        return dbScs.map((r) => ({ id: r.id, label: `${r.stock_no} - ${r.item}` }));
      case 'app44':
        return dbLrs.map((r) => ({
          id: r.id,
          label: `${r.serial_no} - ${r.claimant_name || 'LR'}`
        }));
      case 'app38':
        return dbRcis.map((r) => ({
          id: r.id,
          label: `${r.report_no} - ${r.period_covered || 'RCI'}`
        }));
      default:
        return [];
    }
  };

  // Export JSON backup
  const handleExportJson = () => {
    let data: unknown = prData;
    const filename = `philledger_${activeAppendix}.json`;

    switch (activeAppendix) {
      case 'app60':
        data = prData;
        break;
      case 'app61':
        data = poData;
        break;
      case 'app32':
        data = dvData;
        break;
      case 'app36':
        data = jevData;
        break;
      case 'app5':
        data = glData;
        break;
      case 'app6':
        data = slData;
        break;
      case 'app57':
        data = slcData;
        break;
      case 'app58':
        data = scData;
        break;
      case 'app44':
        data = lrData;
        break;
      case 'app38':
        data = rciData;
        break;
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotification(`Exported ${filename}`, 'success');
  };

  // Build descriptive filename for PDF exports & fallback print downloads
  const getPdfFilenameBase = () => {
    const code = (APPENDICES_LIST.find((a) => a.key === activeAppendix)?.code || activeAppendix)
      .replace(/\s+/g, '');
    const docRef = activeMeta.documentNo || activeAppendix;
    return `PhilLedger_${code}_${docRef}`;
  };

  // Smart Print: opens native A4 print dialog, or automatically downloads crisp A4 PDF if iframe blocks window.print()
  const handlePrintDocument = async (
    orientation: PdfOrientationPreference = 'auto'
  ) => {
    if (isPrinting) return;
    setIsPrinting(true);
    try {
      const outcome = await printGamDocument(getPdfFilenameBase(), orientation);
      if (!outcome.success) {
        showNotification(outcome.error || 'Unable to prepare document for printing.', 'error');
      } else if (outcome.mode === 'pdf-fallback') {
        showNotification(
          `Print-ready A4 PDF (${outcome.filename}) — embedded preview blocks native print dialog.`,
          'success',
          outcome.downloadUrl
            ? { label: 'Save PDF', href: outcome.downloadUrl, download: outcome.filename }
            : undefined
        );
      }
    } finally {
      setIsPrinting(false);
    }
  };

  // Direct A4 PDF Export
  const handleDownloadPdf = async () => {
    if (isPrinting) return;
    setIsPrinting(true);
    try {
      const outcome = await downloadGamDocumentPdf(getPdfFilenameBase());
      if (outcome.success) {
        showNotification(
          `A4 PDF ready: ${outcome.filename}`,
          'success',
          outcome.downloadUrl
            ? { label: 'Save PDF', href: outcome.downloadUrl, download: outcome.filename }
            : undefined
        );
      } else {
        showNotification(outcome.error || 'Could not generate A4 PDF.', 'error');
      }
    } finally {
      setIsPrinting(false);
    }
  };

  // Print & PDF Preview Modal Handlers
  const handleOpenPrintPreview = () => {
    setIsPrintMenuOpen(false);
    setIsPrintPreviewOpen(true);
  };

  const handlePrintFromPreview = async (orientation: 'portrait' | 'landscape') => {
    setIsPrintPreviewOpen(false);
    await handlePrintDocument(orientation);
  };

  const handleDownloadFromPreview = async (
    canvas: HTMLCanvasElement,
    orientation: 'portrait' | 'landscape'
  ) => {
    if (isPrinting) return;
    setIsPrinting(true);
    try {
      const outcome = saveCapturedCanvasToPdf(canvas, orientation, getPdfFilenameBase());
      if (outcome.success) {
        setIsPrintPreviewOpen(false);
        showNotification(
          `Saved A4 PDF: ${outcome.filename}`,
          'success',
          outcome.downloadUrl
            ? { label: 'Save Again', href: outcome.downloadUrl, download: outcome.filename }
            : undefined
        );
      } else {
        showNotification(outcome.error || 'Could not generate A4 PDF.', 'error');
      }
    } finally {
      setIsPrinting(false);
    }
  };

  // Document History & Incomplete Draft Handlers
  const loadRecordIntoAppendix = (appendixKey: AppendixKey, rawData: unknown, locked: boolean) => {
    draftPersistence.flushPendingSave();
    savePersistedActiveAppendix(appendixKey);
    setActiveAppendix(appendixKey);
    setCurrentView(appendixKey);

    const nextRecord = { ...(rawData as Record<string, any>), is_locked: locked };
    const tableMap: Record<AppendixKey, string> = {
      app60: 'purchase_requests',
      app61: 'purchase_orders',
      app32: 'disbursement_vouchers',
      app36: 'journal_entry_vouchers',
      app5: 'general_ledgers',
      app6: 'subsidiary_ledgers',
      app57: 'supplies_ledger_cards',
      app58: 'stock_cards',
      app44: 'liquidation_reports',
      app38: 'report_of_checks_issued'
    };

    switch (appendixKey) {
      case 'app60':
        setPrData(nextRecord as PurchaseRequest);
        break;
      case 'app61':
        setPoData(nextRecord as PurchaseOrder);
        break;
      case 'app32':
        setDvData(nextRecord as DisbursementVoucher);
        break;
      case 'app36':
        setJevData(nextRecord as JournalEntryVoucher);
        break;
      case 'app5':
        setGlData(nextRecord as GeneralLedger);
        break;
      case 'app6':
        setSlData(nextRecord as SubsidiaryLedger);
        break;
      case 'app57':
        setSlcData(nextRecord as SuppliesLedgerCard);
        break;
      case 'app58':
        setScData(nextRecord as StockCard);
        break;
      case 'app44':
        setLrData(nextRecord as LiquidationReport);
        break;
      case 'app38':
        setRciData(nextRecord as ReportOfChecksIssued);
        break;
    }

    if (!locked) {
      persistNewDraft(tableMap[appendixKey], nextRecord);
    }
  };

  const handleOpenHistory = () => {
    draftPersistence.flushPendingSave();
    if (currentView !== 'dashboard' && !activeMeta.isLocked) {
      syncDraftIntoHistory(activeAppendix, activeMeta.data);
    }
    setIsHistoryModalOpen(true);
  };

  const handleSaveCurrentDraftToHistory = () => {
    if (activeMeta.isLocked) {
      showNotification('Committed records are already stored in the immutable ledger.', 'warning');
      return;
    }
    const entry = syncDraftIntoHistory(activeAppendix, activeMeta.data, { force: true });
    if (!entry) return;
    showNotification(
      entry.missingRequiredCount > 0
        ? `Saved incomplete draft (${entry.documentNo}) to History · ${entry.missingRequiredCount} ${
            entry.missingRequiredCount === 1 ? 'field' : 'fields'
          } remaining.`
        : `Saved draft (${entry.documentNo}) to History · ready to lock.`,
      'success'
    );
  };

  const handleOpenHistoryDraft = (entry: DraftHistoryEntry) => {
    deletedHistoryIdsRef.current.delete(entry.historyId);
    loadRecordIntoAppendix(entry.appendixKey, entry.data, false);
    setIsHistoryModalOpen(false);
    showNotification(`Loaded saved draft: ${entry.documentNo}`, 'success');
  };

  const handlePrintHistoryDraft = async (entry: DraftHistoryEntry) => {
    deletedHistoryIdsRef.current.delete(entry.historyId);
    loadRecordIntoAppendix(entry.appendixKey, entry.data, false);
    setIsHistoryModalOpen(false);
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
    setIsPrintPreviewOpen(true);
  };

  const handleDeleteHistoryDraft = (historyId: string) => {
    deletedHistoryIdsRef.current.add(historyId);
    setDraftHistory(removeDraftFromHistory(historyId));
    showNotification('Removed draft from History.', 'success');
  };

  const findCommittedRecordByItem = (item: CommittedHistoryItem): unknown | null => {
    switch (item.appendixKey) {
      case 'app60':
        return dbPrs.find((r) => r.id === item.id) || null;
      case 'app61':
        return dbPos.find((r) => r.id === item.id) || null;
      case 'app32':
        return dbDvs.find((r) => r.id === item.id) || null;
      case 'app36':
        return dbJevs.find((r) => r.id === item.id) || null;
      case 'app5':
        return dbGls.find((r) => r.id === item.id) || null;
      case 'app6':
        return dbSls.find((r) => r.id === item.id) || null;
      case 'app57':
        return dbSlcs.find((r) => r.id === item.id) || null;
      case 'app58':
        return dbScs.find((r) => r.id === item.id) || null;
      case 'app44':
        return dbLrs.find((r) => r.id === item.id) || null;
      case 'app38':
        return dbRcis.find((r) => r.id === item.id) || null;
    }
  };

  const handleOpenHistoryCommitted = (item: CommittedHistoryItem) => {
    const found = findCommittedRecordByItem(item);
    if (!found) return;
    loadRecordIntoAppendix(item.appendixKey, found, true);
    setIsHistoryModalOpen(false);
  };

  const handlePrintHistoryCommitted = async (item: CommittedHistoryItem) => {
    const found = findCommittedRecordByItem(item);
    if (!found) return;
    loadRecordIntoAppendix(item.appendixKey, found, true);
    setIsHistoryModalOpen(false);
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
    setIsPrintPreviewOpen(true);
  };

  // Multi-page Filing Packet PDF Export of all currently loaded committed records
  const totalLoadedCommitted =
    dbPrs.length +
    dbPos.length +
    dbDvs.length +
    dbJevs.length +
    dbGls.length +
    dbSls.length +
    dbSlcs.length +
    dbScs.length +
    dbLrs.length +
    dbRcis.length;

  const handleExportAllCommittedPdf = async (): Promise<BatchPdfExportSummary | null> => {
    if (isExportingBatchPdf) return null;
    if (totalLoadedCommitted === 0) {
      showNotification(
        'No committed records are currently loaded. Commit and lock at least one GAM form first.',
        'warning'
      );
      return null;
    }

    setIsExportingBatchPdf(true);
    setBatchPdfProgress({ current: 0, total: totalLoadedCommitted, label: 'Preparing...' });
    try {
      const summary = await exportCommittedRecordsPdf(
        {
          prs: dbPrs,
          pos: dbPos,
          dvs: dbDvs,
          jevs: dbJevs,
          gls: dbGls,
          sls: dbSls,
          slcs: dbSlcs,
          scs: dbScs,
          lrs: dbLrs,
          rcis: dbRcis
        },
        (progress) => setBatchPdfProgress(progress)
      );
      showNotification(
        `Exported ${summary.totalRecords} committed ${
          summary.totalRecords === 1 ? 'record' : 'records'
        } (${summary.totalPages} A4 pages) to ${summary.filename}.`,
        'success'
      );
      return summary;
    } catch (err: any) {
      const msg = err?.message || 'Could not compile multi-page PDF.';
      showNotification(msg, 'error');
      throw err;
    } finally {
      setIsExportingBatchPdf(false);
      setBatchPdfProgress(null);
    }
  };

  // Cross-form workflow conversion pipelines (always spawn a NEW unlocked Draft in target form)
  const handleConvertPrToPo = () => {
    draftPersistence.flushPendingSave();
    const newPoItems = prData.items.map((item) => {
      const qty = Number(item.quantity) || 0;
      const cost = Number(item.unit_cost) || 0;
      const computedAmount = Number((Number(item.total_cost) || qty * cost).toFixed(2));
      return {
        id: crypto.randomUUID(),
        stock_property_no: item.stock_property_no,
        unit: item.unit,
        description: item.item_description,
        quantity: qty,
        unit_cost: cost,
        amount: computedAmount
      };
    });

    const total = Number(
      newPoItems.reduce((s, it) => s + (Number(it.amount) || 0), 0).toFixed(2)
    );

    const nextPo: PurchaseOrder = {
      ...INITIAL_PURCHASE_ORDER,
      id: crypto.randomUUID(),
      entity_name: prData.entity_name || DEFAULT_ENTITY,
      fund_cluster: prData.fund_cluster || DEFAULT_FUND,
      po_no: generateUniqueDocNo('PO', dbPos.map((r) => r.po_no)),
      date: todayIso(),
      items: newPoItems,
      total_amount_in_words: numberToWordsPesos(total),
      ors_burs_amount: total,
      is_locked: false,
      committed_at: undefined,
      created_at: undefined
    };

    setPoData(nextPo);
    persistNewDraft('purchase_orders', nextPo);
    handleSelectAppendix('app61');
    showNotification(
      'Generated new editable Purchase Order (App 61) draft from Purchase Request.',
      'success'
    );
  };

  const handleConvertPoToDv = () => {
    draftPersistence.flushPendingSave();
    const totalAmount = Number(
      poData.items.reduce((s, it) => s + (Number(it.amount) || 0), 0).toFixed(2)
    );
    const vat5 = Number(((totalAmount * 0.05) / 1.12).toFixed(2));
    const ewt1 = Number(((totalAmount * 0.01) / 1.12).toFixed(2));
    const netDue = Number((totalAmount - vat5 - ewt1).toFixed(2));

    const nextDv: DisbursementVoucher = {
      ...INITIAL_DISBURSEMENT_VOUCHER,
      id: crypto.randomUUID(),
      entity_name: poData.entity_name || DEFAULT_ENTITY,
      fund_cluster: poData.fund_cluster || DEFAULT_FUND,
      dv_no: generateUniqueDocNo('DV', dbDvs.map((r) => r.dv_no)),
      date: todayIso(),
      payee: poData.supplier_name,
      tin_employee_no: poData.supplier_tin,
      ors_burs_no: poData.ors_burs_no,
      address: poData.supplier_address,
      amount_due: netDue,
      particulars: [
        {
          id: crypto.randomUUID(),
          particulars: `Payment for supply and delivery per PO No. ${poData.po_no} dtd ${poData.date}.\n\nGross Contract: ₱${formatPhilippineCurrency(totalAmount)}\nLess 5% Final VAT: (₱${formatPhilippineCurrency(vat5)})\nLess 1% EWT: (₱${formatPhilippineCurrency(ewt1)})\nNet Amount Payable: ₱${formatPhilippineCurrency(netDue)}`,
          responsibility_center: 'ADM-FIN-2026',
          mfo_pap: '301001000',
          amount: netDue
        }
      ],
      accounting_entries: [
        {
          id: crypto.randomUUID(),
          account_title: 'Other Supplies and Materials Expenses',
          uacs_code: '50203990-00',
          debit: totalAmount,
          credit: 0
        },
        {
          id: crypto.randomUUID(),
          account_title: 'Due to BIR - VAT',
          uacs_code: '2-02-01-010',
          debit: 0,
          credit: vat5
        },
        {
          id: crypto.randomUUID(),
          account_title: 'Due to BIR - EWT',
          uacs_code: '2-02-01-010-02',
          debit: 0,
          credit: ewt1
        },
        {
          id: crypto.randomUUID(),
          account_title: 'Accounts Payable',
          uacs_code: '2-01-01-010',
          debit: 0,
          credit: netDue
        }
      ],
      is_locked: false,
      committed_at: undefined,
      created_at: undefined
    };

    setDvData(nextDv);
    persistNewDraft('disbursement_vouchers', nextDv);
    handleSelectAppendix('app32');
    showNotification(
      'Generated new editable Disbursement Voucher (App 32) draft with withholding taxes.',
      'success'
    );
  };

  const handleConvertDvToJev = () => {
    draftPersistence.flushPendingSave();
    const safeAmountDue = Number((Number(dvData.amount_due) || 0).toFixed(2));
    const nextJev: JournalEntryVoucher = {
      ...INITIAL_JOURNAL_ENTRY_VOUCHER,
      id: crypto.randomUUID(),
      entity_name: dvData.entity_name || DEFAULT_ENTITY,
      fund_cluster: dvData.fund_cluster || DEFAULT_FUND,
      jev_no: generateUniqueDocNo('JEV', dbJevs.map((r) => r.jev_no)),
      date: todayIso(),
      entries: [
        {
          id: crypto.randomUUID(),
          responsibility_center: 'ADM-ACC-01',
          accounts_explanation: `Accounts Payable\n  (To record check payment under DV No. ${dvData.dv_no} to ${dvData.payee})`,
          uacs_object_code: '2-01-01-010',
          debit: safeAmountDue,
          credit: 0
        },
        {
          id: crypto.randomUUID(),
          responsibility_center: 'ADM-FIN-2026',
          accounts_explanation: `Cash - Modified Disbursement System (MDS), Regular\n  Check No. ${dvData.check_ada_no || '1001'} issued`,
          uacs_object_code: '1-01-04-040',
          debit: 0,
          credit: safeAmountDue
        }
      ],
      is_locked: false,
      committed_at: undefined,
      created_at: undefined
    };

    setJevData(nextJev);
    persistNewDraft('journal_entry_vouchers', nextJev);
    handleSelectAppendix('app36');
    showNotification(
      'Generated new editable Journal Entry Voucher (App 36) draft from Disbursement Voucher.',
      'success'
    );
  };

  const handleCreateDvFromRciRow = (row: CheckIssuedRow) => {
    draftPersistence.flushPendingSave();
    const rawNo = row.dv_payroll_no?.trim() || generateUniqueDocNo('DV', dbDvs.map((r) => r.dv_no));
    const alreadyCommitted = dbDvs.some(
      (r) => (r.dv_no || '').trim().toLowerCase() === rawNo.toLowerCase()
    );
    const dvNo = alreadyCommitted
      ? generateUniqueDocNo('DV', dbDvs.map((r) => r.dv_no))
      : rawNo;

    const nextDv = buildDisbursementVoucherFromRciRow(row, rciData, dvNo);
    setDvData(nextDv);
    persistNewDraft('disbursement_vouchers', nextDv);
    handleSelectAppendix('app32');
    showNotification(
      `Loaded Disbursement Voucher (${dvNo}) for ${row.payee || 'Check #' + row.serial_no}.`,
      'success'
    );
  };

  const activeValidation: ValidationSummary = useMemo(
    () =>
      validateActiveAppendixDraft(activeAppendix, {
        prData,
        poData,
        dvData,
        jevData,
        glData,
        slData,
        slcData,
        scData,
        lrData,
        rciData
      }),
    [activeAppendix, prData, poData, dvData, jevData, glData, slData, slcData, scData, lrData, rciData]
  );

  const committedHistoryItems: CommittedHistoryItem[] = useMemo(() => {
    const appMap = Object.fromEntries(APPENDICES_LIST.map((a) => [a.key, a])) as Record<
      AppendixKey,
      (typeof APPENDICES_LIST)[number]
    >;
    const items: CommittedHistoryItem[] = [
      ...dbPrs.map((r) => ({
        id: r.id,
        appendixKey: 'app60' as AppendixKey,
        appendixCode: appMap.app60.code,
        appendixName: appMap.app60.name,
        documentNo: r.pr_no,
        partyOrSubject: r.office_section || r.purpose || 'Purchase Request',
        committedAt: r.committed_at || r.created_at
      })),
      ...dbPos.map((r) => ({
        id: r.id,
        appendixKey: 'app61' as AppendixKey,
        appendixCode: appMap.app61.code,
        appendixName: appMap.app61.name,
        documentNo: r.po_no,
        partyOrSubject: r.supplier_name || 'Purchase Order',
        committedAt: r.committed_at || r.created_at
      })),
      ...dbDvs.map((r) => ({
        id: r.id,
        appendixKey: 'app32' as AppendixKey,
        appendixCode: appMap.app32.code,
        appendixName: appMap.app32.name,
        documentNo: r.dv_no,
        partyOrSubject: r.payee || 'Disbursement Voucher',
        committedAt: r.committed_at || r.created_at
      })),
      ...dbJevs.map((r) => ({
        id: r.id,
        appendixKey: 'app36' as AppendixKey,
        appendixCode: appMap.app36.code,
        appendixName: appMap.app36.name,
        documentNo: r.jev_no,
        partyOrSubject: r.entries?.[0]?.accounts_explanation?.split('\n')[0] || 'Journal Entry Voucher',
        committedAt: r.committed_at || r.created_at
      })),
      ...dbGls.map((r) => ({
        id: r.id,
        appendixKey: 'app5' as AppendixKey,
        appendixCode: appMap.app5.code,
        appendixName: appMap.app5.name,
        documentNo: r.uacs_object_code || 'GL',
        partyOrSubject: r.account_title || 'General Ledger',
        committedAt: r.committed_at || r.created_at
      })),
      ...dbSls.map((r) => ({
        id: r.id,
        appendixKey: 'app6' as AppendixKey,
        appendixCode: appMap.app6.code,
        appendixName: appMap.app6.name,
        documentNo: r.sl_account_code || 'SL',
        partyOrSubject: r.account_of || 'Subsidiary Ledger',
        committedAt: r.committed_at || r.created_at
      })),
      ...dbSlcs.map((r) => ({
        id: r.id,
        appendixKey: 'app57' as AppendixKey,
        appendixCode: appMap.app57.code,
        appendixName: appMap.app57.name,
        documentNo: r.item_code || 'SLC',
        partyOrSubject: r.item || 'Supplies Ledger Card',
        committedAt: r.committed_at || r.created_at
      })),
      ...dbScs.map((r) => ({
        id: r.id,
        appendixKey: 'app58' as AppendixKey,
        appendixCode: appMap.app58.code,
        appendixName: appMap.app58.name,
        documentNo: r.stock_no || 'SC',
        partyOrSubject: r.item || 'Stock Card',
        committedAt: r.committed_at || r.created_at
      })),
      ...dbLrs.map((r) => ({
        id: r.id,
        appendixKey: 'app44' as AppendixKey,
        appendixCode: appMap.app44.code,
        appendixName: appMap.app44.name,
        documentNo: r.serial_no,
        partyOrSubject: r.claimant_name || 'Liquidation Report',
        committedAt: r.committed_at || r.created_at
      })),
      ...dbRcis.map((r) => ({
        id: r.id,
        appendixKey: 'app38' as AppendixKey,
        appendixCode: appMap.app38.code,
        appendixName: appMap.app38.name,
        documentNo: r.report_no,
        partyOrSubject: r.period_covered || 'Report of Checks Issued',
        committedAt: r.committed_at || r.created_at
      }))
    ];
    return items.sort((a, b) => String(b.committedAt || '').localeCompare(String(a.committedAt || '')));
  }, [dbPrs, dbPos, dbDvs, dbJevs, dbGls, dbSls, dbSlcs, dbScs, dbLrs, dbRcis]);

  const currentAppMeta = APPENDICES_LIST.find((a) => a.key === activeAppendix) || APPENDICES_LIST[0];
  const existingOptions = getExistingRecordsOptions();

  let nextWorkflowLabel: string | undefined;
  let nextWorkflowAction: (() => void) | undefined;

  if (activeAppendix === 'app60') {
    nextWorkflowLabel = 'To PO (App 61)';
    nextWorkflowAction = handleConvertPrToPo;
  } else if (activeAppendix === 'app61') {
    nextWorkflowLabel = 'To DV (App 32)';
    nextWorkflowAction = handleConvertPoToDv;
  } else if (activeAppendix === 'app32') {
    nextWorkflowLabel = 'To JEV (App 36)';
    nextWorkflowAction = handleConvertDvToJev;
  }

  const appendixStats: Record<AppendixKey, AppendixStat> = {
    app60: {
      docNo: prData.pr_no,
      isLocked: Boolean(prData.is_locked),
      committedCount: dbPrs.length
    },
    app61: {
      docNo: poData.po_no,
      isLocked: Boolean(poData.is_locked),
      committedCount: dbPos.length
    },
    app32: {
      docNo: dvData.dv_no,
      isLocked: Boolean(dvData.is_locked),
      committedCount: dbDvs.length
    },
    app36: {
      docNo: jevData.jev_no,
      isLocked: Boolean(jevData.is_locked),
      committedCount: dbJevs.length
    },
    app5: {
      docNo: glData.uacs_object_code || 'GL',
      isLocked: Boolean(glData.is_locked),
      committedCount: dbGls.length
    },
    app6: {
      docNo: slData.sl_account_code || 'SL',
      isLocked: Boolean(slData.is_locked),
      committedCount: dbSls.length
    },
    app57: {
      docNo: slcData.item_code || 'SLC',
      isLocked: Boolean(slcData.is_locked),
      committedCount: dbSlcs.length
    },
    app58: {
      docNo: scData.stock_no || 'SC',
      isLocked: Boolean(scData.is_locked),
      committedCount: dbScs.length
    },
    app44: {
      docNo: lrData.serial_no,
      isLocked: Boolean(lrData.is_locked),
      committedCount: dbLrs.length
    },
    app38: {
      docNo: rciData.report_no,
      isLocked: Boolean(rciData.is_locked),
      committedCount: dbRcis.length
    }
  };

  const handleAuthenticated = (user: UserAccount, notice?: string) => {
    saveSessionUser(user);
    setCurrentUser(user);
    const identity = `${user.full_name} (${user.email})`;
    setOperatorUserIdState(identity);
    setOperatorUserId(identity);
    setCurrentView('dashboard');
    showNotification(
      notice || `Signed in as ${user.full_name}.`,
      notice ? 'warning' : 'success'
    );
  };

  const handleLogout = () => {
    draftPersistence.flushPendingSave();
    if (currentView !== 'dashboard' && !activeMeta.isLocked) {
      syncDraftIntoHistory(activeAppendix, activeMeta.data);
    }
    saveSessionUser(null);
    setCurrentUser(null);
    setCurrentView('dashboard');
    setToast(null);
    setIsMobileMenuOpen(false);
    setIsPrintMenuOpen(false);
    setIsPrintPreviewOpen(false);
    setIsCommitModalOpen(false);
    setIsAuditLogModalOpen(false);
    setIsHistoryModalOpen(false);
    setIsWorkflowModalOpen(false);
    setIsReferenceModalOpen(false);
    setIsSupabaseModalOpen(false);
  };

  if (!currentUser) {
    return <AuthLandingPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="app-shell min-h-screen bg-archival-noise flex flex-col text-[#0F172A]">
      {/* Rich Frutiger Aero Screen-Only Aurora Light Ribbons & Luminous Bokeh Orbs */}
      <div
        className="no-print fixed inset-0 -z-10 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        {/* Soft Blurred Bokeh Orbs (Sky #0EA5E9, Emerald #10B981, Cyan #22D3EE, White Highlights) */}
        <div
          className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full blur-3xl opacity-60"
          style={{ background: 'radial-gradient(circle, #0EA5E9 0%, transparent 68%)' }}
        />
        <div
          className="absolute top-4 -right-24 w-[540px] h-[540px] rounded-full blur-3xl opacity-55"
          style={{ background: 'radial-gradient(circle, #10B981 0%, transparent 68%)' }}
        />
        <div
          className="absolute top-1/3 left-1/3 w-[440px] h-[440px] rounded-full blur-3xl opacity-55"
          style={{ background: 'radial-gradient(circle, #22D3EE 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-16 left-1/4 w-[400px] h-[320px] rounded-full blur-3xl opacity-75"
          style={{ background: 'radial-gradient(circle, #FFFFFF 0%, transparent 72%)' }}
        />
        <div
          className="absolute bottom-[-140px] right-1/4 w-[580px] h-[420px] rounded-full blur-3xl opacity-45"
          style={{ background: 'radial-gradient(circle, #22D3EE 0%, transparent 70%)' }}
        />

        {/* Sweeping Translucent SVG Aurora Ribbons / Waves */}
        <svg
          className="absolute inset-0 w-full h-full opacity-90"
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="aeroRibbonA" x1="0%" y1="0%" x2="100%" y2="25%">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id="aeroRibbonB" x1="100%" y1="10%" x2="0%" y2="45%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.32" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.24" />
            </linearGradient>
            <linearGradient id="aeroRibbonC" x1="0%" y1="50%" x2="100%" y2="85%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.24" />
              <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.28" />
            </linearGradient>
          </defs>
          <path
            d="M-140,150 C240,30 580,275 960,120 C1210,20 1370,95 1580,40 L1580,195 C1350,245 1160,175 920,265 C550,405 210,165 -140,265 Z"
            fill="url(#aeroRibbonA)"
          />
          <path
            d="M-100,320 C270,210 640,425 1030,260 C1260,162 1390,220 1560,170 L1560,290 C1350,335 1210,285 980,385 C590,545 250,315 -100,415 Z"
            fill="url(#aeroRibbonB)"
          />
          <path
            d="M-120,660 C280,540 660,760 1080,610 C1290,535 1410,590 1560,550 L1560,670 C1360,715 1200,660 990,745 C580,910 240,675 -120,765 Z"
            fill="url(#aeroRibbonC)"
          />
        </svg>
      </div>

      {/* Right-Side Form Switcher Drawer (Available once inside a form) */}
      <SidebarNav
        activeAppendix={activeAppendix}
        onSelectAppendix={handleSelectAppendix}
        onReturnToDashboard={() => setCurrentView('dashboard')}
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        appendixStats={appendixStats}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Top Navigation & Workspace Bar (See-Through Frosted Aero Glass Sheen) */}
      <header className="no-print bg-white/45 backdrop-blur-md text-[#0F172A] border-b border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_8px_24px_-6px_rgba(14,116,144,0.12)] sticky top-0 z-40 h-14 px-2.5 sm:px-6 lg:px-8">
        {currentView === 'dashboard' ? (
          <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-2 sm:gap-6">
            {/* Left: Brand Wordmark */}
            <button
              type="button"
              onClick={() => setCurrentView('dashboard')}
              className="flex items-center gap-2 font-bold text-sm sm:text-base tracking-tight text-[#0F172A] hover:text-teal-900 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span
                className="relative overflow-hidden w-2.5 h-5 rounded-full bg-gradient-to-b from-emerald-400 via-teal-500 to-cyan-600 inline-block shadow-sm shadow-teal-600/30 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/30"
                aria-hidden="true"
              />
              <span>PhilLedger</span>
            </button>

            {/* Center: Single-Source System Navigation */}
            <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-[#334155]">
              <button
                type="button"
                onClick={() => setIsWorkflowModalOpen(true)}
                className="hover:text-[#0F172A] transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                7-Stage Workflow
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAuditLogModalOpen(true);
                  refreshAuditLogs();
                }}
                className="hover:text-[#0F172A] transition whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                Audit Logs ({auditLogs.length})
              </button>
              <button
                type="button"
                onClick={() => setIsSupabaseModalOpen(true)}
                className="hover:text-[#0F172A] transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isLiveSupabase ? 'Supabase Live' : 'Connect Supabase'}
              </button>
            </nav>

            {/* Right: Signed-In User, Log Out & Glossy Primary CTA */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/60 border border-white/85 text-xs font-medium text-[#0F172A] max-w-[180px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]"
                title={`${currentUser.full_name} (${currentUser.email})`}
              >
                <User className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                <span className="truncate">{currentUser.full_name}</span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-full text-xs font-semibold bg-white/70 hover:bg-rose-50 text-[#0F172A] hover:text-rose-800 border border-white/85 hover:border-rose-200 transition cursor-pointer whitespace-nowrap shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]"
                title={`Log out ${currentUser.email}`}
                aria-label="Log Out"
              >
                <LogOut className="w-3.5 h-3.5 text-teal-700" />
                <span className="hidden sm:inline">Log Out</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectAppendix(activeAppendix)}
                className="relative overflow-hidden inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[36px] rounded-full text-xs font-semibold bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-500 text-white border border-teal-400/80 transition cursor-pointer whitespace-nowrap shrink-0 shadow-md shadow-teal-600/25 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none"
              >
                <span className="relative z-10 sm:hidden">
                  Open {currentAppMeta.code.replace('Appendix ', 'App ')}
                </span>
                <span className="relative z-10 hidden sm:inline">
                  Open {currentAppMeta.code}
                </span>
              </button>
            </div>
          </div>
        ) : (
          /* Form Workspace Single-Row Toolbar: Left (Back), Center (Title + Appendix Badge), Right (Print / Lock / Switch Form) */
          <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-1.5 sm:gap-3">
            {/* Left: Back to Dashboard */}
            <button
              type="button"
              onClick={() => {
                setIsPrintMenuOpen(false);
                setIsPrintPreviewOpen(false);
                setCurrentView('dashboard');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] bg-white/75 hover:bg-white/95 text-[#0F172A] border border-white/80 hover:border-teal-400 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)]"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-teal-700" />
              <span className="hidden sm:inline">Back to Dashboard</span>
              <span className="sm:hidden">Back</span>
            </button>

            {/* Center: Document Title & Appendix Badge */}
            <div className="flex items-center justify-center gap-2 min-w-0">
              <span className="px-2 sm:px-2.5 py-0.5 rounded-full bg-emerald-50/90 border border-emerald-200/90 font-mono text-[11px] font-semibold text-teal-800 whitespace-nowrap truncate shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
                <span className="sm:hidden">{currentAppMeta.code.replace('Appendix ', 'App ')}</span>
                <span className="hidden sm:inline">{currentAppMeta.code}</span>
              </span>
              <span className="hidden md:inline font-semibold text-sm tracking-tight text-[#0F172A] truncate">
                {currentAppMeta.name}
              </span>
            </div>

            {/* Right: Print / Lock / Switch Form */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Save & Lock or Locked Status */}
              {activeMeta.isLocked ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold bg-emerald-50/90 text-teal-800 border border-emerald-200 cursor-not-allowed whitespace-nowrap shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]"
                  title="Committed records are permanently immutable (WORM)."
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Locked</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestCommit}
                  disabled={isSaving}
                  className="relative overflow-hidden inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold transition cursor-pointer bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-500 text-white border border-teal-400/80 disabled:opacity-50 whitespace-nowrap shrink-0 shadow-md shadow-teal-600/25 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none"
                  title="Commit this record permanently (immutable once inserted)"
                >
                  <Lock className="w-3.5 h-3.5 relative z-10" />
                  <span className="hidden sm:inline relative z-10">{isSaving ? 'Committing...' : 'Save & Lock'}</span>
                  <span className="sm:hidden relative z-10">{isSaving ? '...' : 'Lock'}</span>
                </button>
              )}

              {/* Print / Download A4 PDF Split Control (Opens Preview First) */}
              <div className="relative inline-flex rounded-xl shadow-md shadow-sky-600/25 shrink-0" ref={printMenuRef}>
                <button
                  type="button"
                  onClick={handleOpenPrintPreview}
                  disabled={isPrinting}
                  className="relative overflow-hidden inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] bg-gradient-to-b from-sky-400 via-sky-500 to-cyan-600 hover:from-sky-300 hover:to-cyan-500 text-white rounded-l-xl text-xs font-semibold transition cursor-pointer disabled:opacity-70 whitespace-nowrap after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none"
                  title="Preview A4 layout before printing or downloading PDF"
                >
                  {isPrinting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin relative z-10" />
                  ) : (
                    <Printer className="w-3.5 h-3.5 relative z-10" />
                  )}
                  <span className="hidden sm:inline relative z-10">{isPrinting ? 'Preparing...' : 'Print / PDF'}</span>
                </button>

                <button
                  type="button"
                  disabled={isPrinting}
                  onClick={() => setIsPrintMenuOpen((v) => !v)}
                  className="relative overflow-hidden inline-flex items-center px-1.5 py-1.5 min-h-[36px] bg-gradient-to-b from-sky-500 to-cyan-700 hover:from-sky-400 hover:to-cyan-600 text-white border-l border-white/25 rounded-r-xl transition cursor-pointer disabled:opacity-70 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/20 after:pointer-events-none"
                  aria-label="More print and PDF options"
                  aria-expanded={isPrintMenuOpen}
                  aria-haspopup="menu"
                >
                  <ChevronDown className="w-3.5 h-3.5 relative z-10" />
                </button>

                {isPrintMenuOpen && (
                  <div
                    role="menu"
                    className="pointer-events-auto absolute right-0 top-full mt-1.5 w-56 max-w-[calc(100vw-1rem)] bg-white/95 backdrop-blur-xl border border-white/90 ring-1 ring-sky-900/10 rounded-xl shadow-xl py-1.5 z-50 text-xs text-[#0F172A]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      disabled={isPrinting}
                      onClick={() => handleOpenPrintPreview()}
                      className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-left hover:bg-sky-50/75 active:bg-sky-100/80 transition cursor-pointer font-medium disabled:opacity-50"
                    >
                      <Eye className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                      <span>Print &amp; PDF Preview</span>
                    </button>
                    <div className="my-1 border-t border-slate-200/70" />
                    <button
                      type="button"
                      role="menuitem"
                      disabled={isPrinting}
                      onClick={() => {
                        setIsPrintMenuOpen(false);
                        void handlePrintDocument();
                      }}
                      className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-left hover:bg-sky-50/75 active:bg-sky-100/80 transition cursor-pointer disabled:opacity-50"
                    >
                      <Printer className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      <span>Print Directly (A4)</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={isPrinting}
                      onClick={() => {
                        setIsPrintMenuOpen(false);
                        void handleDownloadPdf();
                      }}
                      className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-left hover:bg-sky-50/75 active:bg-sky-100/80 transition cursor-pointer disabled:opacity-50"
                    >
                      <FileDown className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      <span>Download PDF Directly</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Switch Form (Opens Right-Side Drawer) */}
              <button
                type="button"
                onClick={() => {
                  setIsPrintMenuOpen(false);
                  setIsMobileMenuOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-medium bg-white/75 hover:bg-white/95 text-[#0F172A] border border-white/80 hover:border-teal-400 transition cursor-pointer whitespace-nowrap shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)]"
                aria-label="Switch Form"
                title="Open form switcher on the right"
              >
                <PanelRightOpen className="w-3.5 h-3.5 text-teal-700" />
                <span className="hidden md:inline">Switch Form</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Mobile-only compact utility row on Dashboard */}
      {currentView === 'dashboard' && (
        <div className="no-print md:hidden border-b border-white/75 bg-white/[0.42] backdrop-blur-md px-3 py-2 flex items-center justify-between gap-3 overflow-x-auto text-xs font-semibold text-[#334155]">
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setIsWorkflowModalOpen(true)}
              className="whitespace-nowrap shrink-0 hover:text-[#0F172A] cursor-pointer py-1"
            >
              7-Stage Workflow
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAuditLogModalOpen(true);
                refreshAuditLogs();
              }}
              className="whitespace-nowrap shrink-0 hover:text-[#0F172A] cursor-pointer tabular-nums py-1"
            >
              Audit Logs ({auditLogs.length})
            </button>
            <button
              type="button"
              onClick={() => setIsSupabaseModalOpen(true)}
              className="whitespace-nowrap shrink-0 hover:text-[#0F172A] cursor-pointer py-1"
            >
              {isLiveSupabase ? 'Supabase Live' : 'Connect Supabase'}
            </button>
          </div>
          <span className="text-[11px] font-medium text-teal-900 truncate max-w-[140px] shrink-0">
            {currentUser.full_name}
          </span>
        </div>
      )}

      {/* Main Form Working Canvas or Dashboard */}
      <main className="relative flex-1 py-3 sm:py-5 px-2.5 sm:px-6 lg:px-8 overflow-x-clip">
        {/* Scrollable Page-Bound Refractive Frutiger Aero Glass Bubbles (Screen Only) */}
        <AeroBubbles isDashboard={currentView === 'dashboard'} />

        <div className="app-canvas relative z-10 max-w-6xl mx-auto overflow-visible">
          {/* Notification Toast (visible on both Dashboard and Form Workspace) */}
          {toast && (
            <div
              className={`no-print fixed top-16 left-3 right-3 sm:left-auto sm:right-6 z-[60] sm:max-w-md px-4 py-2.5 rounded-xl shadow-lg border flex items-center justify-between gap-2.5 text-xs ${
                toast.tone === 'success'
                  ? 'bg-[#0F172A] text-white border-slate-800'
                  : toast.tone === 'warning'
                  ? 'bg-amber-950 text-amber-100 border-amber-800'
                  : 'bg-rose-950 text-rose-100 border-rose-800'
              }`}
              role="status"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {toast.tone === 'success' && (
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                {toast.tone === 'warning' && (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                {toast.tone === 'error' && (
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span className="leading-snug">{toast.message}</span>
              </div>
              {toast.actionHref && toast.actionLabel && (
                <a
                  href={toast.actionHref}
                  download={toast.actionDownload}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold transition whitespace-nowrap"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>{toast.actionLabel}</span>
                </a>
              )}
            </div>
          )}

          {currentView === 'dashboard' ? (
            <DashboardView
              onSelectAppendix={handleSelectAppendix}
              lastActiveAppendix={activeAppendix}
              appendixStats={appendixStats}
              isSupabaseLive={isLiveSupabase}
              committedPrs={dbPrs}
              committedPos={dbPos}
              committedDvs={dbDvs}
              committedJevs={dbJevs}
              onExportAllPdf={handleExportAllCommittedPdf}
              isExportingBatchPdf={isExportingBatchPdf}
              batchPdfProgress={batchPdfProgress}
              onOpenHistory={handleOpenHistory}
              draftHistoryCount={draftHistory.length}
            />
          ) : (
            <>
          {/* Record, Workflow & Zoom Utility Strip (Zero duplicate Print/Lock controls) */}
          <DocumentToolbar
            isLocked={activeMeta.isLocked}
            selectedRecordId={activeMeta.id}
            onNewRecord={handleNewRecord}
            onReset={handleLoadSampleDraft}
            onNextWorkflowStep={nextWorkflowAction}
            nextWorkflowLabel={nextWorkflowLabel}
            onOpenReference={() => setIsReferenceModalOpen(true)}
            onExportJson={handleExportJson}
            existingRecords={existingOptions}
            onSelectRecord={handleSelectRecord}
            onFetchFromDb={() => fetchAllSupabaseRecords(false)}
            isFetchingDb={isFetchingDb}
            zoomLevel={zoomLevel}
            effectiveScalePct={effectiveScalePct}
            onZoomChange={setZoomLevel}
            onOpenHistory={handleOpenHistory}
            draftHistoryCount={draftHistory.length}
          />

          {/* Immutability Notice (Shown only when viewing a committed locked record; hidden on Print) */}
          {activeMeta.isLocked && (
            <div className="no-print relative z-10 bg-emerald-50/90 border border-emerald-200 text-emerald-950 rounded-xl px-4 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#0F6B4E] text-white flex items-center justify-center shrink-0">
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <div className="text-xs leading-snug">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-semibold tracking-tight">
                      Committed Audit Record — Immutable (Read-Only)
                    </span>
                    <span className="text-emerald-700 font-mono text-[11px]">
                      · {formatCommittedDate(activeMeta.committedAt)}
                    </span>
                  </div>
                  <p className="text-emerald-800/80 text-[11px] mt-0.5">
                    WORM immutability active: this committed GAM record cannot be modified or deleted.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNewRecord}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 shadow-2xs"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-[#0F6B4E]" />
                <span>Create New Record</span>
              </button>
            </div>
          )}

          {/* Document Sheet Canvas - Auto-Fit Responsive Stage Preserving Pure White Paper & Sharp Black Borders */}
          <DocumentPreviewStage
            designWidth={
              activeAppendix === 'app5' ||
              activeAppendix === 'app6' ||
              activeAppendix === 'app57' ||
              activeAppendix === 'app58' ||
              activeAppendix === 'app38'
                ? 960
                : 820
            }
            zoomSetting={zoomLevel}
            onEffectiveScaleChange={setEffectiveScalePct}
            contentKey={`${activeAppendix}-${activeMeta.id}`}
          >
            {activeAppendix === 'app60' && (
              <PurchaseRequestForm
                data={prData}
                onChange={handlePrChange}
                isLocked={Boolean(prData.is_locked)}
              />
            )}

            {activeAppendix === 'app61' && (
              <PurchaseOrderForm
                data={poData}
                onChange={handlePoChange}
                availableSuppliers={suppliers}
                isLocked={Boolean(poData.is_locked)}
              />
            )}

            {activeAppendix === 'app32' && (
              <DisbursementVoucherForm
                data={dvData}
                onChange={handleDvChange}
                isLocked={Boolean(dvData.is_locked)}
              />
            )}

            {activeAppendix === 'app36' && (
              <JournalEntryVoucherForm
                data={jevData}
                onChange={handleJevChange}
                isLocked={Boolean(jevData.is_locked)}
              />
            )}

            {activeAppendix === 'app5' && (
              <GeneralLedgerForm
                data={glData}
                onChange={handleGlChange}
                isLocked={Boolean(glData.is_locked)}
              />
            )}

            {activeAppendix === 'app6' && (
              <SubsidiaryLedgerForm
                data={slData}
                onChange={handleSlChange}
                isLocked={Boolean(slData.is_locked)}
              />
            )}

            {activeAppendix === 'app57' && (
              <SuppliesLedgerCardForm
                data={slcData}
                onChange={handleSlcChange}
                isLocked={Boolean(slcData.is_locked)}
              />
            )}

            {activeAppendix === 'app58' && (
              <StockCardForm
                data={scData}
                onChange={handleScChange}
                isLocked={Boolean(scData.is_locked)}
              />
            )}

            {activeAppendix === 'app44' && (
              <LiquidationReportForm
                data={lrData}
                onChange={handleLrChange}
                isLocked={Boolean(lrData.is_locked)}
              />
            )}

            {activeAppendix === 'app38' && (
              <ReportOfChecksIssuedForm
                data={rciData}
                onChange={handleRciChange}
                isLocked={Boolean(rciData.is_locked)}
                onCreateDvFromRow={handleCreateDvFromRciRow}
              />
            )}
          </DocumentPreviewStage>
            </>
          )}
        </div>
      </main>

      {/* Quiet Frosted Glass Attribution Footer (Screen Only) */}
      <footer className="no-print bg-white/[0.42] backdrop-blur-md text-[#334155] border-t border-white/75 text-xs py-4 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-medium">
            PhilLedger · Commission on Audit Government Accounting Manual (GAM) Volume II
          </span>
          <span className="text-[11px] text-[#334155]">
            Immutable Append-Only Ledger Records
          </span>
        </div>
      </footer>

      {/* Modals */}
      <CommitConfirmModal
        isOpen={isCommitModalOpen}
        appendixTitle={`${currentAppMeta.code}: ${currentAppMeta.name}`}
        documentNo={activeMeta.documentNo}
        operatorUserId={operatorUserId}
        onOperatorUserIdChange={(val) => {
          setOperatorUserIdState(val);
          if (val.trim()) setOperatorUserId(val);
        }}
        isSaving={isSaving}
        onConfirm={handleConfirmCommit}
        onCancel={() => {
          if (!isSaving) setIsCommitModalOpen(false);
        }}
        validationSummary={activeValidation}
      />

      <AuditLogModal
        isOpen={isAuditLogModalOpen}
        onClose={() => setIsAuditLogModalOpen(false)}
        logs={auditLogs}
        isLoading={isFetchingAuditLogs}
        onRefresh={refreshAuditLogs}
        onExportAllPdf={handleExportAllCommittedPdf}
        isExportingBatchPdf={isExportingBatchPdf}
        batchPdfProgress={batchPdfProgress}
        totalLoadedRecords={totalLoadedCommitted}
      />

      <SupabaseConfigModal
        isOpen={isSupabaseModalOpen}
        onClose={() => setIsSupabaseModalOpen(false)}
        onConfigUpdated={() => {
          setIsLiveSupabase(isSupabaseConfigured());
          fetchAllSupabaseRecords(false);
        }}
      />

      <ReferenceViewerModal
        isOpen={isReferenceModalOpen}
        onClose={() => setIsReferenceModalOpen(false)}
        activeAppendix={activeAppendix}
      />

      <ProcurementWorkflowModal
        isOpen={isWorkflowModalOpen}
        onClose={() => setIsWorkflowModalOpen(false)}
        onSelectAppendix={handleSelectAppendix}
      />

      <PrintPreviewModal
        isOpen={isPrintPreviewOpen}
        onClose={() => {
          if (!isPrinting) setIsPrintPreviewOpen(false);
        }}
        appendixCode={currentAppMeta.code}
        appendixName={currentAppMeta.name}
        documentNo={activeMeta.documentNo}
        isLocked={activeMeta.isLocked}
        filenameBase={sanitizeFilename(getPdfFilenameBase())}
        isPrinting={isPrinting}
        onPrint={handlePrintFromPreview}
        onDownloadFromPreview={handleDownloadFromPreview}
      />

      <DocumentHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        activeRecordId={activeMeta.id}
        activeAppendix={activeAppendix}
        activeAppendixCode={currentAppMeta.code}
        activeAppendixName={currentAppMeta.name}
        activeDocumentNo={activeMeta.documentNo}
        activeIsLocked={activeMeta.isLocked}
        activeValidation={activeValidation}
        draftEntries={draftHistory}
        committedItems={committedHistoryItems}
        onSaveCurrentDraft={handleSaveCurrentDraftToHistory}
        onOpenDraft={handleOpenHistoryDraft}
        onPrintDraft={handlePrintHistoryDraft}
        onDeleteDraft={handleDeleteHistoryDraft}
        onOpenCommitted={handleOpenHistoryCommitted}
        onPrintCommitted={handlePrintHistoryCommitted}
        onPrintCurrent={async () => {
          setIsHistoryModalOpen(false);
          if (currentView === 'dashboard') {
            setCurrentView(activeAppendix);
            await new Promise<void>((resolve) => {
              requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
            });
          }
          setIsPrintPreviewOpen(true);
        }}
      />
    </div>
  );
}
