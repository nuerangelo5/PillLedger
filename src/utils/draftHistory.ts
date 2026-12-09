import { AppendixKey, APPENDICES_LIST } from '../components/HeaderNav';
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
  ReportOfChecksIssued
} from '../types/gam';
import { validateSingleAppendixRecord } from './formValidation';
import { isLegacySeedPayload } from './supabaseClient';

const DRAFT_HISTORY_STORAGE_KEY = 'philledger_draft_history_v1';
const MAX_HISTORY_ENTRIES = 100;

export interface DraftHistoryEntry {
  historyId: string;
  appendixKey: AppendixKey;
  appendixCode: string;
  appendixName: string;
  documentNo: string;
  entityName: string;
  partyOrSubject: string;
  savedAt: string;
  missingRequiredCount: number;
  warningCount: number;
  missingFields: string[];
  data: unknown;
}

export function extractAppendixMetadata(
  appendixKey: AppendixKey,
  data: unknown
): { id: string; documentNo: string; entityName: string; partyOrSubject: string } {
  const rec = (data || {}) as Record<string, any>;
  const id = String(rec.id || crypto.randomUUID());
  const entityName = String(rec.entity_name || '');

  switch (appendixKey) {
    case 'app60': {
      const pr = rec as PurchaseRequest;
      return {
        id,
        documentNo: pr.pr_no || 'PR Draft',
        entityName,
        partyOrSubject: pr.office_section || pr.purpose || 'Purchase Request'
      };
    }
    case 'app61': {
      const po = rec as PurchaseOrder;
      return {
        id,
        documentNo: po.po_no || 'PO Draft',
        entityName,
        partyOrSubject: po.supplier_name || 'Supplier not set'
      };
    }
    case 'app32': {
      const dv = rec as DisbursementVoucher;
      return {
        id,
        documentNo: dv.dv_no || 'DV Draft',
        entityName,
        partyOrSubject: dv.payee || 'Payee not set'
      };
    }
    case 'app36': {
      const jev = rec as JournalEntryVoucher;
      return {
        id,
        documentNo: jev.jev_no || 'JEV Draft',
        entityName,
        partyOrSubject: jev.entries?.[0]?.accounts_explanation?.split('\n')[0] || 'Journal Entry'
      };
    }
    case 'app5': {
      const gl = rec as GeneralLedger;
      return {
        id,
        documentNo: gl.uacs_object_code || 'GL Draft',
        entityName,
        partyOrSubject: gl.account_title || 'General Ledger'
      };
    }
    case 'app6': {
      const sl = rec as SubsidiaryLedger;
      return {
        id,
        documentNo: sl.sl_account_code || 'SL Draft',
        entityName,
        partyOrSubject: sl.account_of || 'Subsidiary Account'
      };
    }
    case 'app57': {
      const slc = rec as SuppliesLedgerCard;
      return {
        id,
        documentNo: slc.item_code || 'SLC Draft',
        entityName,
        partyOrSubject: slc.item || 'Supplies Item'
      };
    }
    case 'app58': {
      const sc = rec as StockCard;
      return {
        id,
        documentNo: sc.stock_no || 'SC Draft',
        entityName,
        partyOrSubject: sc.item || 'Stock Item'
      };
    }
    case 'app44': {
      const lr = rec as LiquidationReport;
      return {
        id,
        documentNo: lr.serial_no || 'LR Draft',
        entityName,
        partyOrSubject: lr.claimant_name || 'Claimant not set'
      };
    }
    case 'app38': {
      const rci = rec as ReportOfChecksIssued;
      return {
        id,
        documentNo: rci.report_no || 'RCI Draft',
        entityName,
        partyOrSubject: rci.period_covered || 'Checks Issued'
      };
    }
  }
}

export function loadDraftHistory(): DraftHistoryEntry[] {
  try {
    const raw = localStorage.getItem(DRAFT_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item === 'object' &&
          item.historyId &&
          item.appendixKey &&
          !isLegacySeedPayload(item)
      )
      .sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
  } catch {
    return [];
  }
}

function writeDraftHistory(entries: DraftHistoryEntry[]): DraftHistoryEntry[] {
  const trimmed = entries
    .sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')))
    .slice(0, MAX_HISTORY_ENTRIES);
  try {
    localStorage.setItem(DRAFT_HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors gracefully
  }
  return trimmed;
}

export function saveDraftToHistory(
  appendixKey: AppendixKey,
  data: unknown
): { entry: DraftHistoryEntry; entries: DraftHistoryEntry[] } {
  const appMeta = APPENDICES_LIST.find((a) => a.key === appendixKey) || APPENDICES_LIST[0];
  const meta = extractAppendixMetadata(appendixKey, data);
  const unlockedSnapshot = {
    ...(data as Record<string, unknown>),
    id: meta.id,
    is_locked: false,
    committed_at: undefined
  };

  const validation = validateSingleAppendixRecord(appendixKey, unlockedSnapshot);
  const entry: DraftHistoryEntry = {
    historyId: meta.id,
    appendixKey,
    appendixCode: appMeta.code,
    appendixName: appMeta.name,
    documentNo: meta.documentNo,
    entityName: meta.entityName,
    partyOrSubject: meta.partyOrSubject,
    savedAt: new Date().toISOString(),
    missingRequiredCount: validation.errors.length,
    warningCount: validation.warnings.length,
    missingFields: validation.errors.map((e) => e.field),
    data: unlockedSnapshot
  };

  const existing = loadDraftHistory().filter((item) => item.historyId !== entry.historyId);
  const entries = writeDraftHistory([entry, ...existing]);
  return { entry, entries };
}

export function removeDraftFromHistory(historyId: string): DraftHistoryEntry[] {
  const remaining = loadDraftHistory().filter((item) => item.historyId !== historyId);
  return writeDraftHistory(remaining);
}
