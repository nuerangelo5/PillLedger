import { createClient, SupabaseClient } from '@supabase/supabase-js';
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
  AuditLogEntry,
  UserAccount
} from '../types/gam';
import { numberToWordsPesos } from './numberToWords';
import {
  normalizeEmail,
  isValidEmail,
  hashPassword,
  verifyPassword,
  sanitizeUserAccount
} from './auth';

// Exact Supabase Project Credentials provided by User
const DEFAULT_SUPABASE_URL = 'https://syxqbfrqjasgfymclbbb.supabase.co';
const DEFAULT_SUPABASE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN5eHFiZnJxamFzZ2Z5bWNsYmJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM5Nzc1NjIsImV4cCI6MjEwOTU1MzU2Mn0.8t2uwLcwaAz0JyXoxBMLh4dsIR6KZudqii-UcaRTupo';

const STORAGE_KEY_URL = 'philgam_supabase_url';
const STORAGE_KEY_KEY = 'philgam_supabase_key';

let customSupabaseClient: SupabaseClient | null = null;

export interface CommitResult<T> {
  success: boolean;
  syncedRemote: boolean;
  duplicateKey?: boolean;
  numericOverflow?: boolean;
  record?: T;
  error?: string;
}

export function getSupabaseCredentials(): { url: string; anonKey: string } {
  const url =
    localStorage.getItem(STORAGE_KEY_URL) ||
    (import.meta as any).env?.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_URL;
  const anonKey =
    localStorage.getItem(STORAGE_KEY_KEY) ||
    (import.meta as any).env?.VITE_SUPABASE_ANON_KEY ||
    DEFAULT_SUPABASE_KEY;
  return { url, anonKey };
}

export function setSupabaseCredentials(url: string, anonKey: string): void {
  localStorage.setItem(STORAGE_KEY_URL, url.trim());
  localStorage.setItem(STORAGE_KEY_KEY, anonKey.trim());
  customSupabaseClient = null;
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseCredentials();
  return Boolean(url && anonKey && url.startsWith('http'));
}

export function getSupabaseClient(): SupabaseClient | null {
  if (customSupabaseClient) return customSupabaseClient;
  const { url, anonKey } = getSupabaseCredentials();
  if (url && anonKey && url.startsWith('http')) {
    try {
      customSupabaseClient = createClient(url, anonKey);
      return customSupabaseClient;
    } catch (e) {
      console.warn('Failed to initialize Supabase client:', e);
      return null;
    }
  }
  return null;
}

export async function testSupabaseConnection(): Promise<{ success: boolean; message: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      message: 'Supabase credentials are not configured or invalid.'
    };
  }

  try {
    const { error } = await client
      .from('purchase_requests')
      .select('count', { count: 'exact', head: true });
    if (error) {
      if (error.code === '42P01') {
        return {
          success: true,
          message:
            'Connected to Supabase! (Tables not created yet. Run the SQL schema from the SQL Schema button).'
        };
      }
      return { success: false, message: `Supabase error: ${error.message}` };
    }
    return {
      success: true,
      message: 'Successfully connected to your Supabase project (syxqbfrqjasgfymclbbb)!'
    };
  } catch (err: any) {
    return { success: false, message: err.message || 'Connection attempt failed.' };
  }
}

function generateUuid(): string {
  return crypto.randomUUID();
}

// ---------------------------------------------------------------------
// LOCAL IMMUTABLE ARCHIVE & DRAFT STORAGE HELPERS
// ---------------------------------------------------------------------

function getArchiveKey(table: string): string {
  return `philledger_immutable_${table}`;
}

function getDraftKey(table: string): string {
  return `philledger_draft_${table}`;
}

const LEGACY_CONTENT_MARKERS = [
  'philcopy',
  'iloilo',
  'pap-a4-80gsm',
  'bb-2024-11',
  '2024-11-0142',
  '2024-11-0089',
  '2024-11-0428',
  '2024-11-0312',
  'sl-ap-2024-0089',
  'lr-2024-11-0019',
  'santillan',
  'delgado',
  'navarro',
  'polytechnic',
  'philippine state university',
  'human resource management office',
  'hrmo'
];

export function isLegacySeedPayload(obj: unknown): boolean {
  if (!obj || typeof obj !== 'object') return false;
  try {
    const serialized = JSON.stringify(obj).toLowerCase();
    return LEGACY_CONTENT_MARKERS.some((marker) => serialized.includes(marker));
  } catch {
    return false;
  }
}

const DRAFT_TABLE_KEYS = [
  'purchase_requests',
  'purchase_orders',
  'disbursement_vouchers',
  'journal_entry_vouchers',
  'general_ledgers',
  'subsidiary_ledgers',
  'supplies_ledger_cards',
  'stock_cards',
  'liquidation_reports',
  'report_of_checks_issued'
];

const RCI_2026_MIGRATION_FLAG = 'philledger_rci_2026_migrated_v3';

function isStaleEntityName(value: unknown): boolean {
  const trimmed = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return (
    !trimmed ||
    trimmed === 'adssu' ||
    trimmed.includes('polytechnic') ||
    trimmed.includes('philippine state university')
  );
}

function ensureLegacyLocalCachePurged(): void {
  try {
    if (localStorage.getItem(RCI_2026_MIGRATION_FLAG) === '1') return;

    for (const table of DRAFT_TABLE_KEYS) {
      const key = getDraftKey(table);
      const raw = localStorage.getItem(key);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const isOldSeedRci =
            table === 'report_of_checks_issued' &&
            (parsed?.report_no !== '2026-06-06' ||
              !Array.isArray(parsed?.rows) ||
              parsed.rows.length !== 18);
          if (
            isLegacySeedPayload(parsed) ||
            isStaleLegacySeedDraft(parsed) ||
            isOldSeedRci ||
            isStaleEntityName(parsed?.entity_name)
          ) {
            localStorage.removeItem(key);
          }
        } catch {
          localStorage.removeItem(key);
        }
      }

      const archiveKey = getArchiveKey(table);
      const rawArchive = localStorage.getItem(archiveKey);
      if (rawArchive) {
        try {
          const parsedArchive = JSON.parse(rawArchive);
          if (Array.isArray(parsedArchive)) {
            const cleanedArchive = parsedArchive.filter(
              (entry) => !isLegacySeedPayload(entry) && !isStaleEntityName(entry?.entity_name)
            );
            localStorage.setItem(archiveKey, JSON.stringify(cleanedArchive));
          }
        } catch {
          localStorage.removeItem(archiveKey);
        }
      }
    }

    const historyKey = 'philledger_draft_history_v1';
    const rawHistory = localStorage.getItem(historyKey);
    if (rawHistory) {
      try {
        const parsedHistory = JSON.parse(rawHistory);
        if (Array.isArray(parsedHistory)) {
          const cleaned = parsedHistory.filter(
            (entry) =>
              !isLegacySeedPayload(entry) && !isStaleEntityName(entry?.data?.entity_name)
          );
          localStorage.setItem(historyKey, JSON.stringify(cleaned));
        }
      } catch {
        localStorage.removeItem(historyKey);
      }
    }

    const docsConfigKey = 'philledger_project_docs_config_v3';
    const rawDocsConfig = localStorage.getItem(docsConfigKey);
    if (rawDocsConfig) {
      try {
        const parsedDocs = JSON.parse(rawDocsConfig);
        if (isLegacySeedPayload(parsedDocs) || isStaleEntityName(parsedDocs?.entityName)) {
          localStorage.removeItem(docsConfigKey);
        }
      } catch {
        localStorage.removeItem(docsConfigKey);
      }
    }

    localStorage.setItem(RCI_2026_MIGRATION_FLAG, '1');
  } catch {
    // Ignore storage access restrictions
  }
}

export function getLocalCommittedRecords<T extends { id: string }>(table: string): T[] {
  try {
    const raw = localStorage.getItem(getArchiveKey(table));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((r: any) => !isLegacySeedPayload(r) && !isStaleEntityName(r?.entity_name))
      .map((r: any) => ({ ...r, is_locked: true })) as T[];
  } catch (e) {
    console.warn(`Error loading local immutable archive for ${table}:`, e);
    return [];
  }
}

function appendLocalCommittedRecord<T extends { id: string }>(table: string, record: T): T[] {
  const existing = getLocalCommittedRecords<T>(table);
  // Strict append-only: never overwrite an existing committed record with the same id
  if (existing.some((r) => r.id === record.id)) {
    return existing;
  }
  const updated = [{ ...record, is_locked: true }, ...existing];
  try {
    localStorage.setItem(getArchiveKey(table), JSON.stringify(updated));
  } catch (e) {
    console.error(`Error writing local immutable archive for ${table}:`, e);
  }
  return updated;
}

function mergeRemoteAndLocalRecords<T extends { id: string }>(
  remote: T[],
  local: T[]
): T[] {
  const byId = new Map<string, T>();
  for (const r of remote) {
    if (!isLegacySeedPayload(r) && !isStaleEntityName((r as any)?.entity_name)) {
      byId.set(r.id, { ...r, is_locked: true });
    }
  }
  for (const l of local) {
    if (!byId.has(l.id) && !isLegacySeedPayload(l) && !isStaleEntityName((l as any)?.entity_name)) {
      byId.set(l.id, { ...l, is_locked: true });
    }
  }
  return Array.from(byId.values());
}

export function hasLocalDraftData(table: string): boolean {
  try {
    return Boolean(localStorage.getItem(getDraftKey(table)));
  } catch {
    return false;
  }
}

export function clearLocalDraftData(table: string): void {
  try {
    localStorage.removeItem(getDraftKey(table));
  } catch {
    // ignore storage access issues
  }
}

const LEGACY_2024_SEED_IDS = new Set([
  'pr-001',
  'po-001',
  'dv-001',
  'jev-001',
  'gl-001',
  'sl-001',
  'slc-001',
  'sc-001',
  'lr-001',
  'rci-001'
]);

const LEGACY_2024_DOC_REFS = new Set([
  '2024-11-0142',
  '2024-11-0089',
  '2024-11-0428',
  '2024-11-0312',
  'SL-AP-2024-0089',
  'PAP-A4-80GSM',
  'LR-2024-11-0019'
]);

function isStaleLegacySeedDraft(parsed: Record<string, any>): boolean {
  if (isLegacySeedPayload(parsed)) return true;

  const id = typeof parsed.id === 'string' ? parsed.id : '';
  const docRefs = [
    parsed.pr_no,
    parsed.po_no,
    parsed.dv_no,
    parsed.jev_no,
    parsed.sl_account_code,
    parsed.item_code,
    parsed.stock_no,
    parsed.serial_no
  ].filter((v) => typeof v === 'string');

  const glIsLegacy =
    parsed.uacs_object_code === '1-04-04-010' &&
    Array.isArray(parsed.rows) &&
    parsed.rows[0]?.ref === 'BB-2024-11';

  const rciIsLegacy =
    id === 'rci-001' &&
    (parsed.report_no !== '2026-06-06' || !Array.isArray(parsed.rows) || parsed.rows.length !== 18);

  return (
    LEGACY_2024_SEED_IDS.has(id) ||
    glIsLegacy ||
    rciIsLegacy ||
    docRefs.some((ref) => LEGACY_2024_DOC_REFS.has(ref))
  );
}

export function loadLocalFormData<T>(table: string, fallback: T): T {
  ensureLegacyLocalCachePurged();
  try {
    const local = localStorage.getItem(getDraftKey(table));
    if (local) {
      const parsed = JSON.parse(local);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        if (isStaleLegacySeedDraft(parsed)) {
          localStorage.removeItem(getDraftKey(table));
          return { ...(fallback as any), is_locked: false };
        }
        const merged: Record<string, any> = {
          ...(fallback as Record<string, any>),
          ...parsed,
          is_locked: false
        };
        if (isStaleEntityName(merged.entity_name)) {
          merged.entity_name =
            (fallback as Record<string, any>)?.entity_name ||
            'Agusan del Sur State University';
        }
        // Ensure required array fields (line items, ledger rows, particulars, etc.) stay valid arrays
        if (fallback && typeof fallback === 'object') {
          for (const [key, defaultVal] of Object.entries(fallback as Record<string, any>)) {
            if (Array.isArray(defaultVal) && !Array.isArray(merged[key])) {
              merged[key] = defaultVal;
            }
          }
        }
        return merged as T;
      }
    }
  } catch (e) {
    console.error(`Error loading draft data for ${table}:`, e);
  }
  return { ...(fallback as any), is_locked: false };
}

export function saveLocalDraftData<T>(table: string, data: T): boolean {
  try {
    if ((data as any)?.is_locked) return false; // Never overwrite draft storage with a locked record
    localStorage.setItem(getDraftKey(table), JSON.stringify(data));
    return true;
  } catch (e) {
    console.warn(`Draft save skipped for ${table}:`, e);
    return false;
  }
}

function isDuplicateError(err: any): boolean {
  return (
    err?.code === '23505' ||
    (typeof err?.message === 'string' &&
      (err.message.includes('duplicate key') || err.message.includes('unique constraint')))
  );
}

function isNumericOverflowError(err: any): boolean {
  return (
    err?.code === '22003' ||
    (typeof err?.message === 'string' &&
      err.message.toLowerCase().includes('numeric field overflow'))
  );
}

const MAX_DB_QTY = 9_999_999_999.99; // Fits NUMERIC(12, 2)
const MAX_DB_AMOUNT = 9_999_999_999_999.99; // Fits NUMERIC(15, 2)

function sanitizeNumeric(value: unknown, fallback = 0): number {
  const num = typeof value === 'string' ? parseFloat(value) : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Number(num.toFixed(2));
}

function validateNumericBounds(
  checks: Array<{ label: string; value: number; maxAbs?: number }>
): string | null {
  for (const check of checks) {
    const limit = check.maxAbs ?? MAX_DB_AMOUNT;
    if (!Number.isFinite(check.value) || Math.abs(check.value) > limit) {
      return `Numeric field overflow: "${check.label}" (${check.value}) exceeds the maximum database limit (${limit.toLocaleString()}).`;
    }
  }
  return null;
}

const NUMERIC_OVERFLOW_MESSAGE =
  'A numeric value exceeds the Supabase column precision (numeric field overflow). Please verify quantities, unit costs, and amounts or update your Supabase NUMERIC column precision, then try Save & Lock again.';

// ---------------------------------------------------------------------
// STRICT APPEND-ONLY (INSERT-ONLY) SUPABASE COMMIT & FETCH LOGIC
// Committed records are immutable (Write-Once, Read-Many / WORM).
// Neither .upsert() nor .delete() is ever performed on accounting tables.
// ---------------------------------------------------------------------

// --- 1. PURCHASE ORDERS (App 61) ---
export async function savePurchaseOrderToSupabase(
  po: PurchaseOrder
): Promise<CommitResult<PurchaseOrder>> {
  if (po.is_locked) {
    return {
      success: false,
      syncedRemote: false,
      error: 'Record is already committed and immutable. Create a new Purchase Order instead.'
    };
  }

  const nowIso = new Date().toISOString();
  const poId = generateUuid();
  const committedItems = (po.items || []).map((it) => {
    const quantity = Math.max(0.01, sanitizeNumeric(it.quantity, 1));
    const unit_cost = sanitizeNumeric(it.unit_cost, 0);
    const amount = sanitizeNumeric(quantity * unit_cost, 0);
    return {
      ...it,
      id: generateUuid(),
      quantity,
      unit_cost,
      amount
    };
  });
  const totalAmount = sanitizeNumeric(
    committedItems.reduce((sum, it) => sum + it.amount, 0),
    0
  );
  const orsBursAmount = sanitizeNumeric(po.ors_burs_amount, 0) || totalAmount;

  const overflowErr = validateNumericBounds([
    { label: 'PO Total Amount', value: totalAmount },
    { label: 'ORS/BURS Amount', value: orsBursAmount },
    ...committedItems.flatMap((it, idx) => [
      { label: `Item #${idx + 1} Quantity`, value: it.quantity, maxAbs: MAX_DB_QTY },
      { label: `Item #${idx + 1} Unit Cost`, value: it.unit_cost },
      { label: `Item #${idx + 1} Line Amount`, value: it.amount }
    ])
  ]);
  if (overflowErr) {
    return {
      success: false,
      syncedRemote: false,
      numericOverflow: true,
      error: overflowErr
    };
  }

  const lockedRecord: PurchaseOrder = {
    ...po,
    id: poId,
    items: committedItems,
    ors_burs_amount: orsBursAmount,
    created_at: nowIso,
    committed_at: nowIso,
    is_locked: true
  };

  const client = getSupabaseClient();
  if (!client) {
    appendLocalCommittedRecord('purchase_orders', lockedRecord);
    return { success: true, syncedRemote: false, record: lockedRecord };
  }

  try {
    const poHeader = {
      id: poId,
      po_no: po.po_no.trim(),
      entity_name: po.entity_name,
      supplier_name: po.supplier_name,
      supplier_address: po.supplier_address,
      supplier_tin: po.supplier_tin,
      date: po.date,
      mode_of_procurement: po.mode_of_procurement,
      place_of_delivery: po.place_of_delivery,
      date_of_delivery: po.date_of_delivery || null,
      delivery_term: po.delivery_term,
      payment_term: po.payment_term,
      fund_cluster: po.fund_cluster,
      total_amount: totalAmount,
      total_amount_in_words: po.total_amount_in_words || numberToWordsPesos(totalAmount),
      conforme_name: po.conforme_name,
      conforme_date: po.conforme_date || null,
      authorized_official_name: po.authorized_official_name,
      authorized_official_designation: po.authorized_official_designation,
      funds_available_name: po.funds_available_name,
      funds_available_designation: po.funds_available_designation,
      ors_burs_no: po.ors_burs_no,
      ors_burs_date: po.ors_burs_date || null,
      ors_burs_amount: orsBursAmount
    };

    const { error: poErr } = await client.from('purchase_orders').insert(poHeader);
    if (poErr) throw poErr;

    if (committedItems.length > 0) {
      const itemsPayload = committedItems.map((it) => ({
        id: it.id,
        purchase_order_id: poId,
        stock_property_no: it.stock_property_no,
        unit: it.unit || 'pc',
        description: it.description || 'Item',
        quantity: it.quantity,
        unit_cost: it.unit_cost
      }));

      const { error: itemsErr } = await client.from('purchase_order_items').insert(itemsPayload);
      if (itemsErr) throw itemsErr;
    }

    appendLocalCommittedRecord('purchase_orders', lockedRecord);
    return { success: true, syncedRemote: true, record: lockedRecord };
  } catch (err: any) {
    console.error('Supabase PO Insert Error:', err);
    if (isDuplicateError(err)) {
      return {
        success: false,
        syncedRemote: false,
        duplicateKey: true,
        error: `PO No. "${po.po_no}" already exists in the immutable ledger. Use a unique PO No. or click "New Record".`
      };
    }
    if (isNumericOverflowError(err)) {
      return {
        success: false,
        syncedRemote: false,
        numericOverflow: true,
        error: NUMERIC_OVERFLOW_MESSAGE
      };
    }
    appendLocalCommittedRecord('purchase_orders', lockedRecord);
    return {
      success: true,
      syncedRemote: false,
      record: lockedRecord,
      error: err.message
    };
  }
}

export async function fetchPurchaseOrdersFromSupabase(): Promise<PurchaseOrder[]> {
  const localRecords = getLocalCommittedRecords<PurchaseOrder>('purchase_orders');
  const client = getSupabaseClient();
  if (!client) return localRecords;

  try {
    const { data: pos, error } = await client
      .from('purchase_orders')
      .select('*, items:purchase_order_items(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    const remoteRecords: PurchaseOrder[] = (pos || []).map((p: any) => ({
      id: p.id,
      entity_name: p.entity_name,
      supplier_id: p.supplier_id,
      supplier_name: p.supplier_name,
      supplier_address: p.supplier_address,
      supplier_tin: p.supplier_tin,
      po_no: p.po_no,
      date: p.date,
      mode_of_procurement: p.mode_of_procurement,
      place_of_delivery: p.place_of_delivery,
      date_of_delivery: p.date_of_delivery || '',
      delivery_term: p.delivery_term,
      payment_term: p.payment_term,
      fund_cluster: p.fund_cluster,
      items: (p.items || []).map((it: any) => ({
        id: it.id,
        stock_property_no: it.stock_property_no,
        unit: it.unit,
        description: it.description,
        quantity: Number(it.quantity),
        unit_cost: Number(it.unit_cost),
        amount: Number(it.amount || it.quantity * it.unit_cost)
      })),
      total_amount_in_words: p.total_amount_in_words,
      conforme_name: p.conforme_name || '',
      conforme_date: p.conforme_date || '',
      authorized_official_name: p.authorized_official_name,
      authorized_official_designation: p.authorized_official_designation,
      funds_available_name: p.funds_available_name,
      funds_available_designation: p.funds_available_designation,
      ors_burs_no: p.ors_burs_no || '',
      ors_burs_date: p.ors_burs_date || '',
      ors_burs_amount: Number(p.ors_burs_amount || 0),
      created_at: p.created_at,
      committed_at: p.created_at,
      is_locked: true
    }));

    return mergeRemoteAndLocalRecords(remoteRecords, localRecords);
  } catch (err) {
    console.warn('Failed to fetch POs from Supabase, using local archive:', err);
    return localRecords;
  }
}

// --- 2. DISBURSEMENT VOUCHERS (App 32) ---
export async function saveDisbursementVoucherToSupabase(
  dv: DisbursementVoucher
): Promise<CommitResult<DisbursementVoucher>> {
  if (dv.is_locked) {
    return {
      success: false,
      syncedRemote: false,
      error: 'Record is already committed and immutable. Create a new Disbursement Voucher instead.'
    };
  }

  const nowIso = new Date().toISOString();
  const dvId = generateUuid();
  const committedParticulars = (dv.particulars || []).map((p) => ({
    ...p,
    id: generateUuid(),
    amount: sanitizeNumeric(p.amount, 0)
  }));
  const committedEntries = (dv.accounting_entries || []).map((e) => ({
    ...e,
    id: generateUuid(),
    debit: sanitizeNumeric(e.debit, 0),
    credit: sanitizeNumeric(e.credit, 0)
  }));
  const amountDue = sanitizeNumeric(
    committedParticulars.reduce((s, p) => s + p.amount, 0),
    0
  );

  const overflowErr = validateNumericBounds([
    { label: 'DV Amount Due', value: amountDue },
    ...committedParticulars.map((p, idx) => ({
      label: `Particular #${idx + 1} Amount`,
      value: p.amount
    })),
    ...committedEntries.flatMap((e, idx) => [
      { label: `Entry #${idx + 1} Debit`, value: e.debit },
      { label: `Entry #${idx + 1} Credit`, value: e.credit }
    ])
  ]);
  if (overflowErr) {
    return {
      success: false,
      syncedRemote: false,
      numericOverflow: true,
      error: overflowErr
    };
  }

  const lockedRecord: DisbursementVoucher = {
    ...dv,
    id: dvId,
    amount_due: amountDue,
    particulars: committedParticulars,
    accounting_entries: committedEntries,
    created_at: nowIso,
    committed_at: nowIso,
    is_locked: true
  };

  const client = getSupabaseClient();
  if (!client) {
    appendLocalCommittedRecord('disbursement_vouchers', lockedRecord);
    return { success: true, syncedRemote: false, record: lockedRecord };
  }

  try {
    const dvHeader = {
      id: dvId,
      dv_no: dv.dv_no.trim(),
      entity_name: dv.entity_name,
      fund_cluster: dv.fund_cluster,
      date: dv.date,
      mode_of_payment: dv.mode_of_payment,
      mode_of_payment_other: dv.mode_of_payment_other || null,
      payee: dv.payee,
      tin_employee_no: dv.tin_employee_no,
      ors_burs_no: dv.ors_burs_no,
      address: dv.address,
      amount_due: amountDue,
      certified_supervisor_name: dv.certified_supervisor_name,
      certified_supervisor_designation: dv.certified_supervisor_designation,
      cert_cash_available: dv.cert_cash_available,
      cert_subject_ada: dv.cert_subject_ada,
      cert_docs_complete: dv.cert_docs_complete,
      accounting_officer_name: dv.accounting_officer_name,
      accounting_officer_position: dv.accounting_officer_position,
      accounting_date: dv.accounting_date || null,
      agency_head_name: dv.agency_head_name,
      agency_head_position: dv.agency_head_position,
      approval_date: dv.approval_date || null,
      check_ada_no: dv.check_ada_no || null,
      check_date: dv.check_date || null,
      bank_name_account_no: dv.bank_name_account_no || null,
      jev_no: dv.jev_no || null,
      recipient_name: dv.recipient_name || null,
      receipt_date: dv.receipt_date || null,
      official_receipt_no_date: dv.official_receipt_no_date || null
    };

    const { error: dvErr } = await client.from('disbursement_vouchers').insert(dvHeader);
    if (dvErr) throw dvErr;

    if (committedParticulars.length > 0) {
      const particularsPayload = committedParticulars.map((p) => ({
        id: p.id,
        disbursement_voucher_id: dvId,
        particulars: p.particulars || 'Disbursement Particular',
        responsibility_center: p.responsibility_center,
        mfo_pap: p.mfo_pap,
        amount: p.amount
      }));
      const { error: pErr } = await client.from('dv_particulars').insert(particularsPayload);
      if (pErr) throw pErr;
    }

    if (committedEntries.length > 0) {
      const entriesPayload = committedEntries.map((e) => ({
        id: e.id,
        disbursement_voucher_id: dvId,
        account_title: e.account_title || 'Account',
        uacs_code: e.uacs_code || '0-00-00-000',
        debit: e.debit,
        credit: e.credit
      }));
      const { error: eErr } = await client.from('dv_accounting_entries').insert(entriesPayload);
      if (eErr) throw eErr;
    }

    appendLocalCommittedRecord('disbursement_vouchers', lockedRecord);
    return { success: true, syncedRemote: true, record: lockedRecord };
  } catch (err: any) {
    console.error('Supabase DV Insert Error:', err);
    if (isDuplicateError(err)) {
      return {
        success: false,
        syncedRemote: false,
        duplicateKey: true,
        error: `DV No. "${dv.dv_no}" already exists in the immutable ledger. Use a unique DV No. or click "New Record".`
      };
    }
    if (isNumericOverflowError(err)) {
      return {
        success: false,
        syncedRemote: false,
        numericOverflow: true,
        error: NUMERIC_OVERFLOW_MESSAGE
      };
    }
    appendLocalCommittedRecord('disbursement_vouchers', lockedRecord);
    return {
      success: true,
      syncedRemote: false,
      record: lockedRecord,
      error: err.message
    };
  }
}

export async function fetchDisbursementVouchersFromSupabase(): Promise<DisbursementVoucher[]> {
  const localRecords = getLocalCommittedRecords<DisbursementVoucher>('disbursement_vouchers');
  const client = getSupabaseClient();
  if (!client) return localRecords;

  try {
    const { data: dvs, error } = await client
      .from('disbursement_vouchers')
      .select('*, particulars:dv_particulars(*), accounting_entries:dv_accounting_entries(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    const remoteRecords: DisbursementVoucher[] = (dvs || []).map((d: any) => ({
      id: d.id,
      entity_name: d.entity_name,
      fund_cluster: d.fund_cluster,
      date: d.date,
      dv_no: d.dv_no,
      mode_of_payment: d.mode_of_payment,
      mode_of_payment_other: d.mode_of_payment_other || '',
      payee: d.payee,
      tin_employee_no: d.tin_employee_no,
      ors_burs_no: d.ors_burs_no,
      address: d.address,
      particulars: (d.particulars || []).map((p: any) => ({
        id: p.id,
        particulars: p.particulars,
        responsibility_center: p.responsibility_center || '',
        mfo_pap: p.mfo_pap || '',
        amount: Number(p.amount)
      })),
      amount_due: Number(d.amount_due),
      certified_supervisor_name: d.certified_supervisor_name,
      certified_supervisor_designation: d.certified_supervisor_designation,
      accounting_entries: (d.accounting_entries || []).map((e: any) => ({
        id: e.id,
        account_title: e.account_title,
        uacs_code: e.uacs_code,
        debit: Number(e.debit),
        credit: Number(e.credit)
      })),
      cert_cash_available: d.cert_cash_available,
      cert_subject_ada: d.cert_subject_ada,
      cert_docs_complete: d.cert_docs_complete,
      accounting_officer_name: d.accounting_officer_name,
      accounting_officer_position: d.accounting_officer_position,
      accounting_date: d.accounting_date || '',
      agency_head_name: d.agency_head_name,
      agency_head_position: d.agency_head_position,
      approval_date: d.approval_date || '',
      check_ada_no: d.check_ada_no || '',
      check_date: d.check_date || '',
      bank_name_account_no: d.bank_name_account_no || '',
      jev_no: d.jev_no || '',
      recipient_name: d.recipient_name || '',
      receipt_date: d.receipt_date || '',
      official_receipt_no_date: d.official_receipt_no_date || '',
      created_at: d.created_at,
      committed_at: d.created_at,
      is_locked: true
    }));

    return mergeRemoteAndLocalRecords(remoteRecords, localRecords);
  } catch (err) {
    console.warn('Failed to fetch DVs from Supabase, using local archive:', err);
    return localRecords;
  }
}

// --- 3. PURCHASE REQUESTS (App 60) ---
export async function savePurchaseRequestToSupabase(
  pr: PurchaseRequest
): Promise<CommitResult<PurchaseRequest>> {
  if (pr.is_locked) {
    return {
      success: false,
      syncedRemote: false,
      error: 'Record is already committed and immutable. Create a new Purchase Request instead.'
    };
  }

  const nowIso = new Date().toISOString();
  const prId = generateUuid();
  const committedItems = (pr.items || []).map((it) => {
    const qty = Math.max(0.01, sanitizeNumeric(it.quantity, 1));
    const cost = sanitizeNumeric(it.unit_cost, 0);
    return {
      ...it,
      id: generateUuid(),
      quantity: qty,
      unit_cost: cost,
      total_cost: sanitizeNumeric(qty * cost, 0)
    };
  });
  const totalAmount = sanitizeNumeric(
    committedItems.reduce((s, it) => s + it.total_cost, 0),
    0
  );

  const overflowErr = validateNumericBounds([
    { label: 'PR Total Amount', value: totalAmount },
    ...committedItems.flatMap((it, idx) => [
      { label: `Item #${idx + 1} Quantity`, value: it.quantity, maxAbs: MAX_DB_QTY },
      { label: `Item #${idx + 1} Unit Cost`, value: it.unit_cost },
      { label: `Item #${idx + 1} Total Cost`, value: it.total_cost }
    ])
  ]);
  if (overflowErr) {
    return {
      success: false,
      syncedRemote: false,
      numericOverflow: true,
      error: overflowErr
    };
  }

  const lockedRecord: PurchaseRequest = {
    ...pr,
    id: prId,
    items: committedItems,
    created_at: nowIso,
    committed_at: nowIso,
    is_locked: true
  };

  const client = getSupabaseClient();
  if (!client) {
    appendLocalCommittedRecord('purchase_requests', lockedRecord);
    return { success: true, syncedRemote: false, record: lockedRecord };
  }

  try {
    const prHeader = {
      id: prId,
      pr_no: pr.pr_no.trim(),
      entity_name: pr.entity_name,
      fund_cluster: pr.fund_cluster,
      office_section: pr.office_section,
      date: pr.date,
      responsibility_center_code: pr.responsibility_center_code,
      purpose: pr.purpose,
      total_amount: totalAmount,
      requested_by_name: pr.requested_by_name,
      requested_by_designation: pr.requested_by_designation,
      approved_by_name: pr.approved_by_name,
      approved_by_designation: pr.approved_by_designation
    };

    const { error: prErr } = await client.from('purchase_requests').insert(prHeader);
    if (prErr) throw prErr;

    if (committedItems.length > 0) {
      const itemsPayload = committedItems.map((it) => ({
        id: it.id,
        purchase_request_id: prId,
        stock_property_no: it.stock_property_no,
        unit: it.unit || 'pc',
        item_description: it.item_description || 'Item',
        quantity: it.quantity,
        unit_cost: it.unit_cost
      }));
      const { error: itemsErr } = await client
        .from('purchase_request_items')
        .insert(itemsPayload);
      if (itemsErr) throw itemsErr;
    }

    appendLocalCommittedRecord('purchase_requests', lockedRecord);
    return { success: true, syncedRemote: true, record: lockedRecord };
  } catch (err: any) {
    console.error('Supabase PR Insert Error:', err);
    if (isDuplicateError(err)) {
      return {
        success: false,
        syncedRemote: false,
        duplicateKey: true,
        error: `PR No. "${pr.pr_no}" already exists in the immutable ledger. Use a unique PR No. or click "New Record".`
      };
    }
    if (isNumericOverflowError(err)) {
      return {
        success: false,
        syncedRemote: false,
        numericOverflow: true,
        error: NUMERIC_OVERFLOW_MESSAGE
      };
    }
    appendLocalCommittedRecord('purchase_requests', lockedRecord);
    return {
      success: true,
      syncedRemote: false,
      record: lockedRecord,
      error: err.message
    };
  }
}

export async function fetchPurchaseRequestsFromSupabase(): Promise<PurchaseRequest[]> {
  const localRecords = getLocalCommittedRecords<PurchaseRequest>('purchase_requests');
  const client = getSupabaseClient();
  if (!client) return localRecords;

  try {
    const { data: prs, error } = await client
      .from('purchase_requests')
      .select('*, items:purchase_request_items(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    const remoteRecords: PurchaseRequest[] = (prs || []).map((p: any) => ({
      id: p.id,
      entity_name: p.entity_name,
      fund_cluster: p.fund_cluster,
      office_section: p.office_section,
      pr_no: p.pr_no,
      date: p.date,
      responsibility_center_code: p.responsibility_center_code || '',
      purpose: p.purpose,
      requested_by_name: p.requested_by_name,
      requested_by_designation: p.requested_by_designation,
      approved_by_name: p.approved_by_name,
      approved_by_designation: p.approved_by_designation,
      items: (p.items || []).map((it: any) => ({
        id: it.id,
        stock_property_no: it.stock_property_no || '',
        unit: it.unit,
        item_description: it.item_description,
        quantity: Number(it.quantity),
        unit_cost: Number(it.unit_cost),
        total_cost: Number(it.total_cost || it.quantity * it.unit_cost)
      })),
      created_at: p.created_at,
      committed_at: p.created_at,
      is_locked: true
    }));

    return mergeRemoteAndLocalRecords(remoteRecords, localRecords);
  } catch (err) {
    console.warn('Failed to fetch PRs from Supabase, using local archive:', err);
    return localRecords;
  }
}

// --- 4. JOURNAL ENTRY VOUCHERS (App 36) ---
export async function saveJournalEntryVoucherToSupabase(
  jev: JournalEntryVoucher
): Promise<CommitResult<JournalEntryVoucher>> {
  if (jev.is_locked) {
    return {
      success: false,
      syncedRemote: false,
      error:
        'Record is already committed and immutable. Create a new adjusting/reversing JEV instead.'
    };
  }

  const nowIso = new Date().toISOString();
  const jevId = generateUuid();
  const committedEntries = (jev.entries || []).map((e) => ({
    ...e,
    id: generateUuid(),
    debit: sanitizeNumeric(e.debit, 0),
    credit: sanitizeNumeric(e.credit, 0)
  }));
  const totalDebit = sanitizeNumeric(
    committedEntries.reduce((s, e) => s + e.debit, 0),
    0
  );
  const totalCredit = sanitizeNumeric(
    committedEntries.reduce((s, e) => s + e.credit, 0),
    0
  );

  const overflowErr = validateNumericBounds([
    { label: 'JEV Total Debit', value: totalDebit },
    { label: 'JEV Total Credit', value: totalCredit },
    ...committedEntries.flatMap((e, idx) => [
      { label: `Entry #${idx + 1} Debit`, value: e.debit },
      { label: `Entry #${idx + 1} Credit`, value: e.credit }
    ])
  ]);
  if (overflowErr) {
    return {
      success: false,
      syncedRemote: false,
      numericOverflow: true,
      error: overflowErr
    };
  }

  const lockedRecord: JournalEntryVoucher = {
    ...jev,
    id: jevId,
    entries: committedEntries,
    created_at: nowIso,
    committed_at: nowIso,
    is_locked: true
  };

  const client = getSupabaseClient();
  if (!client) {
    appendLocalCommittedRecord('journal_entry_vouchers', lockedRecord);
    return { success: true, syncedRemote: false, record: lockedRecord };
  }

  try {
    const jevHeader = {
      id: jevId,
      jev_no: jev.jev_no.trim(),
      entity_name: jev.entity_name,
      fund_cluster: jev.fund_cluster,
      date: jev.date,
      total_debit: totalDebit,
      total_credit: totalCredit,
      prepared_by_name: jev.prepared_by_name,
      prepared_by_designation: jev.prepared_by_designation,
      certified_by_name: jev.certified_by_name,
      certified_by_designation: jev.certified_by_designation
    };

    const { error: jErr } = await client.from('journal_entry_vouchers').insert(jevHeader);
    if (jErr) throw jErr;

    if (committedEntries.length > 0) {
      const entriesPayload = committedEntries.map((e) => ({
        id: e.id,
        journal_entry_voucher_id: jevId,
        responsibility_center: e.responsibility_center,
        accounts_explanation: e.accounts_explanation || 'Journal entry',
        uacs_object_code: e.uacs_object_code || '0-00-00-000',
        debit: e.debit,
        credit: e.credit
      }));
      const { error: eErr } = await client.from('jev_accounting_entries').insert(entriesPayload);
      if (eErr) throw eErr;
    }

    appendLocalCommittedRecord('journal_entry_vouchers', lockedRecord);
    return { success: true, syncedRemote: true, record: lockedRecord };
  } catch (err: any) {
    console.error('Supabase JEV Insert Error:', err);
    if (isDuplicateError(err)) {
      return {
        success: false,
        syncedRemote: false,
        duplicateKey: true,
        error: `JEV No. "${jev.jev_no}" already exists in the immutable ledger. Use a unique JEV No. or click "New Record".`
      };
    }
    if (isNumericOverflowError(err)) {
      return {
        success: false,
        syncedRemote: false,
        numericOverflow: true,
        error: NUMERIC_OVERFLOW_MESSAGE
      };
    }
    appendLocalCommittedRecord('journal_entry_vouchers', lockedRecord);
    return {
      success: true,
      syncedRemote: false,
      record: lockedRecord,
      error: err.message
    };
  }
}

export async function fetchJournalEntryVouchersFromSupabase(): Promise<JournalEntryVoucher[]> {
  const localRecords = getLocalCommittedRecords<JournalEntryVoucher>('journal_entry_vouchers');
  const client = getSupabaseClient();
  if (!client) return localRecords;

  try {
    const { data: jevs, error } = await client
      .from('journal_entry_vouchers')
      .select('*, entries:jev_accounting_entries(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    const remoteRecords: JournalEntryVoucher[] = (jevs || []).map((j: any) => ({
      id: j.id,
      entity_name: j.entity_name,
      fund_cluster: j.fund_cluster,
      jev_no: j.jev_no,
      date: j.date,
      entries: (j.entries || []).map((e: any) => ({
        id: e.id,
        responsibility_center: e.responsibility_center || '',
        accounts_explanation: e.accounts_explanation,
        uacs_object_code: e.uacs_object_code,
        debit: Number(e.debit),
        credit: Number(e.credit)
      })),
      prepared_by_name: j.prepared_by_name,
      prepared_by_designation: j.prepared_by_designation,
      certified_by_name: j.certified_by_name,
      certified_by_designation: j.certified_by_designation,
      created_at: j.created_at,
      committed_at: j.created_at,
      is_locked: true
    }));

    return mergeRemoteAndLocalRecords(remoteRecords, localRecords);
  } catch (err) {
    console.warn('Failed to fetch JEVs from Supabase, using local archive:', err);
    return localRecords;
  }
}

// --- 5. GENERAL LEDGER (App 5) ---
export async function saveGeneralLedgerToSupabase(
  gl: GeneralLedger
): Promise<CommitResult<GeneralLedger>> {
  if (gl.is_locked) {
    return {
      success: false,
      syncedRemote: false,
      error: 'Record is already committed and immutable. Create a new General Ledger entry instead.'
    };
  }

  const nowIso = new Date().toISOString();
  const glId = generateUuid();
  const committedRows = (gl.rows || []).map((r) => ({
    ...r,
    id: generateUuid(),
    debit: sanitizeNumeric(r.debit, 0),
    credit: sanitizeNumeric(r.credit, 0),
    balance: sanitizeNumeric(r.balance, 0)
  }));

  const overflowErr = validateNumericBounds(
    committedRows.flatMap((r, idx) => [
      { label: `Row #${idx + 1} Debit`, value: r.debit },
      { label: `Row #${idx + 1} Credit`, value: r.credit },
      { label: `Row #${idx + 1} Balance`, value: r.balance }
    ])
  );
  if (overflowErr) {
    return {
      success: false,
      syncedRemote: false,
      numericOverflow: true,
      error: overflowErr
    };
  }

  const lockedRecord: GeneralLedger = {
    ...gl,
    id: glId,
    rows: committedRows,
    created_at: nowIso,
    committed_at: nowIso,
    is_locked: true
  };

  const client = getSupabaseClient();
  if (!client) {
    appendLocalCommittedRecord('general_ledgers', lockedRecord);
    return { success: true, syncedRemote: false, record: lockedRecord };
  }

  try {
    const glHeader = {
      id: glId,
      entity_name: gl.entity_name,
      fund_cluster: gl.fund_cluster,
      account_title: gl.account_title,
      uacs_object_code: gl.uacs_object_code
    };

    const { error: gErr } = await client.from('general_ledgers').insert(glHeader);
    if (gErr) throw gErr;

    if (committedRows.length > 0) {
      const rowsPayload = committedRows.map((r) => ({
        id: r.id,
        general_ledger_id: glId,
        date: r.date,
        particulars: r.particulars || 'Posting',
        ref: r.ref,
        debit: r.debit,
        credit: r.credit,
        balance: r.balance
      }));
      const { error: rErr } = await client.from('general_ledger_entries').insert(rowsPayload);
      if (rErr) throw rErr;
    }

    appendLocalCommittedRecord('general_ledgers', lockedRecord);
    return { success: true, syncedRemote: true, record: lockedRecord };
  } catch (err: any) {
    console.error('Supabase GL Insert Error:', err);
    if (isDuplicateError(err)) {
      return {
        success: false,
        syncedRemote: false,
        duplicateKey: true,
        error: 'Duplicate General Ledger key detected. Please click "New Record" to generate a new sheet.'
      };
    }
    if (isNumericOverflowError(err)) {
      return {
        success: false,
        syncedRemote: false,
        numericOverflow: true,
        error: NUMERIC_OVERFLOW_MESSAGE
      };
    }
    appendLocalCommittedRecord('general_ledgers', lockedRecord);
    return {
      success: true,
      syncedRemote: false,
      record: lockedRecord,
      error: err.message
    };
  }
}

export async function fetchGeneralLedgersFromSupabase(): Promise<GeneralLedger[]> {
  const localRecords = getLocalCommittedRecords<GeneralLedger>('general_ledgers');
  const client = getSupabaseClient();
  if (!client) return localRecords;

  try {
    const { data: gls, error } = await client
      .from('general_ledgers')
      .select('*, rows:general_ledger_entries(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    const remoteRecords: GeneralLedger[] = (gls || []).map((g: any) => ({
      id: g.id,
      entity_name: g.entity_name,
      fund_cluster: g.fund_cluster,
      account_title: g.account_title,
      uacs_object_code: g.uacs_object_code,
      rows: (g.rows || []).map((r: any) => ({
        id: r.id,
        date: r.date,
        particulars: r.particulars,
        ref: r.ref || '',
        debit: Number(r.debit),
        credit: Number(r.credit),
        balance: Number(r.balance)
      })),
      created_at: g.created_at,
      committed_at: g.created_at,
      is_locked: true
    }));

    return mergeRemoteAndLocalRecords(remoteRecords, localRecords);
  } catch (err) {
    console.warn('Failed to fetch GLs from Supabase, using local archive:', err);
    return localRecords;
  }
}

// --- 6. SUBSIDIARY LEDGER (App 6) ---
export async function saveSubsidiaryLedgerToSupabase(
  sl: SubsidiaryLedger
): Promise<CommitResult<SubsidiaryLedger>> {
  if (sl.is_locked) {
    return {
      success: false,
      syncedRemote: false,
      error:
        'Record is already committed and immutable. Create a new Subsidiary Ledger record instead.'
    };
  }

  const nowIso = new Date().toISOString();
  const slId = generateUuid();
  const committedRows = (sl.rows || []).map((r) => ({
    ...r,
    id: generateUuid(),
    debit: sanitizeNumeric(r.debit, 0),
    credit: sanitizeNumeric(r.credit, 0),
    balance: sanitizeNumeric(r.balance, 0)
  }));

  const overflowErr = validateNumericBounds(
    committedRows.flatMap((r, idx) => [
      { label: `Row #${idx + 1} Debit`, value: r.debit },
      { label: `Row #${idx + 1} Credit`, value: r.credit },
      { label: `Row #${idx + 1} Balance`, value: r.balance }
    ])
  );
  if (overflowErr) {
    return {
      success: false,
      syncedRemote: false,
      numericOverflow: true,
      error: overflowErr
    };
  }

  const lockedRecord: SubsidiaryLedger = {
    ...sl,
    id: slId,
    rows: committedRows,
    created_at: nowIso,
    committed_at: nowIso,
    is_locked: true
  };

  const client = getSupabaseClient();
  if (!client) {
    appendLocalCommittedRecord('subsidiary_ledgers', lockedRecord);
    return { success: true, syncedRemote: false, record: lockedRecord };
  }

  try {
    const slHeader = {
      id: slId,
      entity_name: sl.entity_name,
      fund_cluster: sl.fund_cluster,
      account_of: sl.account_of,
      office_address: sl.office_address,
      contact_person: sl.contact_person,
      contact_number_email: sl.contact_number_email,
      gl_account_code: sl.gl_account_code,
      sl_account_code: sl.sl_account_code
    };

    const { error: sErr } = await client.from('subsidiary_ledgers').insert(slHeader);
    if (sErr) throw sErr;

    if (committedRows.length > 0) {
      const rowsPayload = committedRows.map((r) => ({
        id: r.id,
        subsidiary_ledger_id: slId,
        date: r.date,
        particulars: r.particulars || 'Subsidiary posting',
        ref: r.ref,
        debit: r.debit,
        credit: r.credit,
        balance: r.balance
      }));
      const { error: rErr } = await client.from('subsidiary_ledger_entries').insert(rowsPayload);
      if (rErr) throw rErr;
    }

    appendLocalCommittedRecord('subsidiary_ledgers', lockedRecord);
    return { success: true, syncedRemote: true, record: lockedRecord };
  } catch (err: any) {
    console.error('Supabase SL Insert Error:', err);
    if (isDuplicateError(err)) {
      return {
        success: false,
        syncedRemote: false,
        duplicateKey: true,
        error: 'Duplicate Subsidiary Ledger key detected. Click "New Record" to create a new sheet.'
      };
    }
    if (isNumericOverflowError(err)) {
      return {
        success: false,
        syncedRemote: false,
        numericOverflow: true,
        error: NUMERIC_OVERFLOW_MESSAGE
      };
    }
    appendLocalCommittedRecord('subsidiary_ledgers', lockedRecord);
    return {
      success: true,
      syncedRemote: false,
      record: lockedRecord,
      error: err.message
    };
  }
}

export async function fetchSubsidiaryLedgersFromSupabase(): Promise<SubsidiaryLedger[]> {
  const localRecords = getLocalCommittedRecords<SubsidiaryLedger>('subsidiary_ledgers');
  const client = getSupabaseClient();
  if (!client) return localRecords;

  try {
    const { data: sls, error } = await client
      .from('subsidiary_ledgers')
      .select('*, rows:subsidiary_ledger_entries(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    const remoteRecords: SubsidiaryLedger[] = (sls || []).map((s: any) => ({
      id: s.id,
      entity_name: s.entity_name,
      fund_cluster: s.fund_cluster,
      account_of: s.account_of,
      office_address: s.office_address || '',
      contact_person: s.contact_person || '',
      contact_number_email: s.contact_number_email || '',
      gl_account_code: s.gl_account_code,
      sl_account_code: s.sl_account_code,
      rows: (s.rows || []).map((r: any) => ({
        id: r.id,
        date: r.date,
        particulars: r.particulars,
        ref: r.ref || '',
        debit: Number(r.debit),
        credit: Number(r.credit),
        balance: Number(r.balance)
      })),
      created_at: s.created_at,
      committed_at: s.created_at,
      is_locked: true
    }));

    return mergeRemoteAndLocalRecords(remoteRecords, localRecords);
  } catch (err) {
    console.warn('Failed to fetch SLs from Supabase, using local archive:', err);
    return localRecords;
  }
}

// --- 7. SUPPLIES LEDGER CARD (App 57) ---
export async function saveSuppliesLedgerCardToSupabase(
  slc: SuppliesLedgerCard
): Promise<CommitResult<SuppliesLedgerCard>> {
  if (slc.is_locked) {
    return {
      success: false,
      syncedRemote: false,
      error:
        'Record is already committed and immutable. Create a new Supplies Ledger Card instead.'
    };
  }

  const nowIso = new Date().toISOString();
  const slcId = generateUuid();
  const reorderPoint = sanitizeNumeric(slc.reorder_point, 10);
  const committedRows = (slc.rows || []).map((r) => {
    const receipt_qty = sanitizeNumeric(r.receipt_qty, 0);
    const receipt_unit_cost = sanitizeNumeric(r.receipt_unit_cost, 0);
    const issue_qty = sanitizeNumeric(r.issue_qty, 0);
    const issue_unit_cost = sanitizeNumeric(r.issue_unit_cost, 0);
    const balance_qty = sanitizeNumeric(r.balance_qty, 0);
    const balance_unit_cost = sanitizeNumeric(r.balance_unit_cost, 0) || receipt_unit_cost;
    return {
      ...r,
      id: generateUuid(),
      receipt_qty,
      receipt_unit_cost,
      receipt_total_cost: sanitizeNumeric(receipt_qty * receipt_unit_cost, 0),
      issue_qty,
      issue_unit_cost,
      issue_total_cost: sanitizeNumeric(issue_qty * issue_unit_cost, 0),
      balance_qty,
      balance_unit_cost,
      balance_total_cost: sanitizeNumeric(balance_qty * balance_unit_cost, 0)
    };
  });

  const overflowErr = validateNumericBounds([
    { label: 'Re-order Point', value: reorderPoint, maxAbs: MAX_DB_QTY },
    ...committedRows.flatMap((r, idx) => [
      { label: `Row #${idx + 1} Receipt Qty`, value: r.receipt_qty, maxAbs: MAX_DB_QTY },
      { label: `Row #${idx + 1} Receipt Unit Cost`, value: r.receipt_unit_cost },
      { label: `Row #${idx + 1} Receipt Total Cost`, value: r.receipt_total_cost },
      { label: `Row #${idx + 1} Issue Qty`, value: r.issue_qty, maxAbs: MAX_DB_QTY },
      { label: `Row #${idx + 1} Issue Unit Cost`, value: r.issue_unit_cost },
      { label: `Row #${idx + 1} Issue Total Cost`, value: r.issue_total_cost },
      { label: `Row #${idx + 1} Balance Qty`, value: r.balance_qty, maxAbs: MAX_DB_QTY },
      { label: `Row #${idx + 1} Balance Unit Cost`, value: r.balance_unit_cost },
      { label: `Row #${idx + 1} Balance Total Cost`, value: r.balance_total_cost }
    ])
  ]);
  if (overflowErr) {
    return {
      success: false,
      syncedRemote: false,
      numericOverflow: true,
      error: overflowErr
    };
  }

  const lockedRecord: SuppliesLedgerCard = {
    ...slc,
    id: slcId,
    reorder_point: reorderPoint,
    rows: committedRows,
    created_at: nowIso,
    committed_at: nowIso,
    is_locked: true
  };

  const client = getSupabaseClient();
  if (!client) {
    appendLocalCommittedRecord('supplies_ledger_cards', lockedRecord);
    return { success: true, syncedRemote: false, record: lockedRecord };
  }

  try {
    const slcHeader = {
      id: slcId,
      entity_name: slc.entity_name,
      fund_cluster: slc.fund_cluster,
      item: slc.item,
      item_code: slc.item_code.trim(),
      description: slc.description,
      reorder_point: reorderPoint,
      unit_of_measurement: slc.unit_of_measurement
    };

    const { error: sErr } = await client.from('supplies_ledger_cards').insert(slcHeader);
    if (sErr) throw sErr;

    if (committedRows.length > 0) {
      const rowsPayload = committedRows.map((r) => ({
        id: r.id,
        supplies_ledger_card_id: slcId,
        date: r.date,
        reference: r.reference,
        receipt_qty: r.receipt_qty,
        receipt_unit_cost: r.receipt_unit_cost,
        issue_qty: r.issue_qty,
        issue_unit_cost: r.issue_unit_cost,
        balance_qty: r.balance_qty,
        balance_unit_cost: r.balance_unit_cost,
        days_to_consume: r.days_to_consume
      }));
      const { error: rErr } = await client
        .from('supplies_ledger_card_entries')
        .insert(rowsPayload);
      if (rErr) throw rErr;
    }

    appendLocalCommittedRecord('supplies_ledger_cards', lockedRecord);
    return { success: true, syncedRemote: true, record: lockedRecord };
  } catch (err: any) {
    console.error('Supabase SLC Insert Error:', err);
    if (isDuplicateError(err)) {
      return {
        success: false,
        syncedRemote: false,
        duplicateKey: true,
        error: `Item Code "${slc.item_code}" already exists in the immutable ledger. Use a unique Item Code or click "New Record".`
      };
    }
    if (isNumericOverflowError(err)) {
      return {
        success: false,
        syncedRemote: false,
        numericOverflow: true,
        error: NUMERIC_OVERFLOW_MESSAGE
      };
    }
    appendLocalCommittedRecord('supplies_ledger_cards', lockedRecord);
    return {
      success: true,
      syncedRemote: false,
      record: lockedRecord,
      error: err.message
    };
  }
}

export async function fetchSuppliesLedgerCardsFromSupabase(): Promise<SuppliesLedgerCard[]> {
  const localRecords = getLocalCommittedRecords<SuppliesLedgerCard>('supplies_ledger_cards');
  const client = getSupabaseClient();
  if (!client) return localRecords;

  try {
    const { data: slcs, error } = await client
      .from('supplies_ledger_cards')
      .select('*, rows:supplies_ledger_card_entries(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    const remoteRecords: SuppliesLedgerCard[] = (slcs || []).map((s: any) => ({
      id: s.id,
      entity_name: s.entity_name,
      fund_cluster: s.fund_cluster,
      item: s.item,
      item_code: s.item_code,
      description: s.description || '',
      reorder_point: Number(s.reorder_point),
      unit_of_measurement: s.unit_of_measurement,
      rows: (s.rows || []).map((r: any) => ({
        id: r.id,
        date: r.date,
        reference: r.reference || '',
        receipt_qty: Number(r.receipt_qty),
        receipt_unit_cost: Number(r.receipt_unit_cost),
        receipt_total_cost: Number(r.receipt_total_cost || r.receipt_qty * r.receipt_unit_cost),
        issue_qty: Number(r.issue_qty),
        issue_unit_cost: Number(r.issue_unit_cost),
        issue_total_cost: Number(r.issue_total_cost || r.issue_qty * r.issue_unit_cost),
        balance_qty: Number(r.balance_qty),
        balance_unit_cost: Number(r.balance_unit_cost),
        balance_total_cost: Number(r.balance_total_cost || r.balance_qty * r.balance_unit_cost),
        days_to_consume: r.days_to_consume || ''
      })),
      created_at: s.created_at,
      committed_at: s.created_at,
      is_locked: true
    }));

    return mergeRemoteAndLocalRecords(remoteRecords, localRecords);
  } catch (err) {
    console.warn('Failed to fetch SLCs from Supabase, using local archive:', err);
    return localRecords;
  }
}

// --- 8. STOCK CARDS (App 58) ---
export async function saveStockCardToSupabase(
  sc: StockCard
): Promise<CommitResult<StockCard>> {
  if (sc.is_locked) {
    return {
      success: false,
      syncedRemote: false,
      error: 'Record is already committed and immutable. Create a new Stock Card instead.'
    };
  }

  const nowIso = new Date().toISOString();
  const scId = generateUuid();
  const reorderPoint = sanitizeNumeric(sc.reorder_point, 10);
  const committedRows = (sc.rows || []).map((r) => ({
    ...r,
    id: generateUuid(),
    receipt_qty: sanitizeNumeric(r.receipt_qty, 0),
    issue_qty: sanitizeNumeric(r.issue_qty, 0),
    balance_qty: sanitizeNumeric(r.balance_qty, 0)
  }));

  const overflowErr = validateNumericBounds([
    { label: 'Re-order Point', value: reorderPoint, maxAbs: MAX_DB_QTY },
    ...committedRows.flatMap((r, idx) => [
      { label: `Row #${idx + 1} Receipt Qty`, value: r.receipt_qty, maxAbs: MAX_DB_QTY },
      { label: `Row #${idx + 1} Issue Qty`, value: r.issue_qty, maxAbs: MAX_DB_QTY },
      { label: `Row #${idx + 1} Balance Qty`, value: r.balance_qty, maxAbs: MAX_DB_QTY }
    ])
  ]);
  if (overflowErr) {
    return {
      success: false,
      syncedRemote: false,
      numericOverflow: true,
      error: overflowErr
    };
  }

  const lockedRecord: StockCard = {
    ...sc,
    id: scId,
    reorder_point: reorderPoint,
    rows: committedRows,
    created_at: nowIso,
    committed_at: nowIso,
    is_locked: true
  };

  const client = getSupabaseClient();
  if (!client) {
    appendLocalCommittedRecord('stock_cards', lockedRecord);
    return { success: true, syncedRemote: false, record: lockedRecord };
  }

  try {
    const scHeader = {
      id: scId,
      entity_name: sc.entity_name,
      fund_cluster: sc.fund_cluster,
      item: sc.item,
      stock_no: sc.stock_no.trim(),
      description: sc.description,
      reorder_point: reorderPoint,
      unit_of_measurement: sc.unit_of_measurement
    };

    const { error: sErr } = await client.from('stock_cards').insert(scHeader);
    if (sErr) throw sErr;

    if (committedRows.length > 0) {
      const rowsPayload = committedRows.map((r) => ({
        id: r.id,
        stock_card_id: scId,
        date: r.date,
        reference: r.reference,
        receipt_qty: r.receipt_qty,
        issue_qty: r.issue_qty,
        issue_office: r.issue_office,
        balance_qty: r.balance_qty,
        days_to_consume: r.days_to_consume
      }));
      const { error: rErr } = await client.from('stock_card_entries').insert(rowsPayload);
      if (rErr) throw rErr;
    }

    appendLocalCommittedRecord('stock_cards', lockedRecord);
    return { success: true, syncedRemote: true, record: lockedRecord };
  } catch (err: any) {
    console.error('Supabase Stock Card Insert Error:', err);
    if (isDuplicateError(err)) {
      return {
        success: false,
        syncedRemote: false,
        duplicateKey: true,
        error: `Stock No. "${sc.stock_no}" already exists in the immutable ledger. Use a unique Stock No. or click "New Record".`
      };
    }
    if (isNumericOverflowError(err)) {
      return {
        success: false,
        syncedRemote: false,
        numericOverflow: true,
        error: NUMERIC_OVERFLOW_MESSAGE
      };
    }
    appendLocalCommittedRecord('stock_cards', lockedRecord);
    return {
      success: true,
      syncedRemote: false,
      record: lockedRecord,
      error: err.message
    };
  }
}

export async function fetchStockCardsFromSupabase(): Promise<StockCard[]> {
  const localRecords = getLocalCommittedRecords<StockCard>('stock_cards');
  const client = getSupabaseClient();
  if (!client) return localRecords;

  try {
    const { data: scs, error } = await client
      .from('stock_cards')
      .select('*, rows:stock_card_entries(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    const remoteRecords: StockCard[] = (scs || []).map((s: any) => ({
      id: s.id,
      entity_name: s.entity_name,
      fund_cluster: s.fund_cluster,
      item: s.item,
      stock_no: s.stock_no,
      description: s.description || '',
      reorder_point: Number(s.reorder_point),
      unit_of_measurement: s.unit_of_measurement,
      rows: (s.rows || []).map((r: any) => ({
        id: r.id,
        date: r.date,
        reference: r.reference || '',
        receipt_qty: Number(r.receipt_qty),
        issue_qty: Number(r.issue_qty),
        issue_office: r.issue_office || '',
        balance_qty: Number(r.balance_qty),
        days_to_consume: r.days_to_consume || ''
      })),
      created_at: s.created_at,
      committed_at: s.created_at,
      is_locked: true
    }));

    return mergeRemoteAndLocalRecords(remoteRecords, localRecords);
  } catch (err) {
    console.warn('Failed to fetch Stock Cards from Supabase, using local archive:', err);
    return localRecords;
  }
}

// --- 9. LIQUIDATION REPORTS (App 44) ---
export async function saveLiquidationReportToSupabase(
  lr: LiquidationReport
): Promise<CommitResult<LiquidationReport>> {
  if (lr.is_locked) {
    return {
      success: false,
      syncedRemote: false,
      error:
        'Record is already committed and immutable. Create a new Liquidation Report instead.'
    };
  }

  const nowIso = new Date().toISOString();
  const lrId = generateUuid();
  const committedParticulars = (lr.particulars || []).map((p) => ({
    ...p,
    id: generateUuid(),
    amount: sanitizeNumeric(p.amount, 0)
  }));
  const totalSpent = sanitizeNumeric(
    committedParticulars.reduce((s, p) => s + p.amount, 0),
    0
  );
  const cashAdvanceAmount = sanitizeNumeric(lr.cash_advance_amount, 0);
  const refundAmount = sanitizeNumeric(lr.refund_amount, 0);
  const amountReimbursed = sanitizeNumeric(lr.amount_reimbursed, 0);

  const overflowErr = validateNumericBounds([
    { label: 'Total Amount Spent', value: totalSpent },
    { label: 'Cash Advance Amount', value: cashAdvanceAmount },
    { label: 'Refund Amount', value: refundAmount },
    { label: 'Amount Reimbursed', value: amountReimbursed },
    ...committedParticulars.map((p, idx) => ({
      label: `Particular #${idx + 1} Amount`,
      value: p.amount
    }))
  ]);
  if (overflowErr) {
    return {
      success: false,
      syncedRemote: false,
      numericOverflow: true,
      error: overflowErr
    };
  }

  const lockedRecord: LiquidationReport = {
    ...lr,
    id: lrId,
    cash_advance_amount: cashAdvanceAmount,
    refund_amount: refundAmount,
    amount_reimbursed: amountReimbursed,
    particulars: committedParticulars,
    created_at: nowIso,
    committed_at: nowIso,
    is_locked: true
  };

  const client = getSupabaseClient();
  if (!client) {
    appendLocalCommittedRecord('liquidation_reports', lockedRecord);
    return { success: true, syncedRemote: false, record: lockedRecord };
  }

  try {
    const lrHeader = {
      id: lrId,
      serial_no: lr.serial_no.trim(),
      entity_name: lr.entity_name,
      fund_cluster: lr.fund_cluster,
      date: lr.date,
      period_covered: lr.period_covered,
      responsibility_center_code: lr.responsibility_center_code,
      total_amount_spent: totalSpent,
      cash_advance_dv_no: lr.cash_advance_dv_no,
      cash_advance_dv_date: lr.cash_advance_dv_date || null,
      cash_advance_amount: cashAdvanceAmount,
      refund_or_no: lr.refund_or_no,
      refund_or_date: lr.refund_or_date || null,
      refund_amount: refundAmount,
      amount_reimbursed: amountReimbursed,
      claimant_name: lr.claimant_name,
      claimant_date: lr.claimant_date || null,
      supervisor_name: lr.supervisor_name,
      supervisor_date: lr.supervisor_date || null,
      accounting_head_name: lr.accounting_head_name,
      accounting_date: lr.accounting_date || null,
      jev_no: lr.jev_no || null
    };

    const { error: lErr } = await client.from('liquidation_reports').insert(lrHeader);
    if (lErr) throw lErr;

    if (committedParticulars.length > 0) {
      const particularsPayload = committedParticulars.map((p) => ({
        id: p.id,
        liquidation_report_id: lrId,
        particulars: p.particulars || 'Travel / Expense item',
        amount: p.amount
      }));
      const { error: pErr } = await client
        .from('liquidation_particulars')
        .insert(particularsPayload);
      if (pErr) throw pErr;
    }

    appendLocalCommittedRecord('liquidation_reports', lockedRecord);
    return { success: true, syncedRemote: true, record: lockedRecord };
  } catch (err: any) {
    console.error('Supabase LR Insert Error:', err);
    if (isDuplicateError(err)) {
      return {
        success: false,
        syncedRemote: false,
        duplicateKey: true,
        error: `Serial No. "${lr.serial_no}" already exists in the immutable ledger. Use a unique Serial No. or click "New Record".`
      };
    }
    if (isNumericOverflowError(err)) {
      return {
        success: false,
        syncedRemote: false,
        numericOverflow: true,
        error: NUMERIC_OVERFLOW_MESSAGE
      };
    }
    appendLocalCommittedRecord('liquidation_reports', lockedRecord);
    return {
      success: true,
      syncedRemote: false,
      record: lockedRecord,
      error: err.message
    };
  }
}

export async function fetchLiquidationReportsFromSupabase(): Promise<LiquidationReport[]> {
  const localRecords = getLocalCommittedRecords<LiquidationReport>('liquidation_reports');
  const client = getSupabaseClient();
  if (!client) return localRecords;

  try {
    const { data: lrs, error } = await client
      .from('liquidation_reports')
      .select('*, particulars:liquidation_particulars(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    const remoteRecords: LiquidationReport[] = (lrs || []).map((l: any) => ({
      id: l.id,
      entity_name: l.entity_name,
      fund_cluster: l.fund_cluster,
      serial_no: l.serial_no,
      date: l.date,
      period_covered: l.period_covered || '',
      responsibility_center_code: l.responsibility_center_code || '',
      particulars: (l.particulars || []).map((p: any) => ({
        id: p.id,
        particulars: p.particulars,
        amount: Number(p.amount)
      })),
      cash_advance_dv_no: l.cash_advance_dv_no || '',
      cash_advance_dv_date: l.cash_advance_dv_date || '',
      cash_advance_amount: Number(l.cash_advance_amount),
      refund_or_no: l.refund_or_no || '',
      refund_or_date: l.refund_or_date || '',
      refund_amount: Number(l.refund_amount),
      amount_reimbursed: Number(l.amount_reimbursed),
      claimant_name: l.claimant_name,
      claimant_date: l.claimant_date || '',
      supervisor_name: l.supervisor_name,
      supervisor_date: l.supervisor_date || '',
      accounting_head_name: l.accounting_head_name,
      accounting_date: l.accounting_date || '',
      jev_no: l.jev_no || '',
      created_at: l.created_at,
      committed_at: l.created_at,
      is_locked: true
    }));

    return mergeRemoteAndLocalRecords(remoteRecords, localRecords);
  } catch (err) {
    console.warn('Failed to fetch LRs from Supabase, using local archive:', err);
    return localRecords;
  }
}

// --- 9b. REPORT OF CHECKS ISSUED (App 38) ---
export async function saveReportOfChecksIssuedToSupabase(
  rci: ReportOfChecksIssued
): Promise<CommitResult<ReportOfChecksIssued>> {
  if (rci.is_locked) {
    return {
      success: false,
      syncedRemote: false,
      error: 'Record is already committed and immutable. Create a new Report of Checks Issued instead.'
    };
  }

  const nowIso = new Date().toISOString();
  const rciId = generateUuid();
  const committedRows = (rci.rows || []).map((r) => ({
    ...r,
    id: generateUuid(),
    amount: sanitizeNumeric(r.amount, 0)
  }));

  const overflowErr = validateNumericBounds(
    committedRows.map((r, idx) => ({
      label: `Check #${idx + 1} Amount`,
      value: r.amount
    }))
  );
  if (overflowErr) {
    return {
      success: false,
      syncedRemote: false,
      numericOverflow: true,
      error: overflowErr
    };
  }

  const lockedRecord: ReportOfChecksIssued = {
    ...rci,
    id: rciId,
    rows: committedRows,
    created_at: nowIso,
    committed_at: nowIso,
    is_locked: true
  };

  const client = getSupabaseClient();
  if (!client) {
    appendLocalCommittedRecord('report_of_checks_issued', lockedRecord);
    return { success: true, syncedRemote: false, record: lockedRecord };
  }

  try {
    const header = {
      id: rciId,
      entity_name: rci.entity_name,
      fund_cluster: rci.fund_cluster,
      report_no: rci.report_no.trim(),
      period_covered: rci.period_covered,
      bank_name_account_no: rci.bank_name_account_no,
      sheet_no: rci.sheet_no,
      certifier_name: rci.certifier_name,
      certifier_position: rci.certifier_position
    };

    const { error: hdrErr } = await client.from('report_of_checks_issued').insert(header);
    if (hdrErr) throw hdrErr;

    if (committedRows.length > 0) {
      const rowsPayload = committedRows.map((r) => ({
        id: r.id,
        report_of_checks_issued_id: rciId,
        check_date: r.check_date,
        serial_no: r.serial_no,
        dv_payroll_no: r.dv_payroll_no,
        ors_burs_no: r.ors_burs_no,
        payee: r.payee,
        uacs_object_code: r.uacs_object_code,
        nature_of_payment: r.nature_of_payment,
        amount: r.amount
      }));
      const { error: rErr } = await client.from('report_of_checks_issued_entries').insert(rowsPayload);
      if (rErr) throw rErr;
    }

    appendLocalCommittedRecord('report_of_checks_issued', lockedRecord);
    return { success: true, syncedRemote: true, record: lockedRecord };
  } catch (err: any) {
    console.error('Supabase RCI Insert Error:', err);
    if (isDuplicateError(err)) {
      return {
        success: false,
        syncedRemote: false,
        duplicateKey: true,
        error: `Report No. "${rci.report_no}" already exists in the immutable ledger. Use a unique Report No. or click "New Record".`
      };
    }
    if (isNumericOverflowError(err)) {
      return {
        success: false,
        syncedRemote: false,
        numericOverflow: true,
        error: NUMERIC_OVERFLOW_MESSAGE
      };
    }
    appendLocalCommittedRecord('report_of_checks_issued', lockedRecord);
    return {
      success: true,
      syncedRemote: false,
      record: lockedRecord,
      error: err.message
    };
  }
}

export async function fetchReportOfChecksIssuedFromSupabase(): Promise<ReportOfChecksIssued[]> {
  const localRecords = getLocalCommittedRecords<ReportOfChecksIssued>('report_of_checks_issued');
  const client = getSupabaseClient();
  if (!client) return localRecords;

  try {
    const { data: rcis, error } = await client
      .from('report_of_checks_issued')
      .select('*, rows:report_of_checks_issued_entries(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    const remoteRecords: ReportOfChecksIssued[] = (rcis || []).map((rc: any) => ({
      id: rc.id,
      entity_name: rc.entity_name,
      fund_cluster: rc.fund_cluster,
      report_no: rc.report_no,
      period_covered: rc.period_covered || '',
      bank_name_account_no: rc.bank_name_account_no || '',
      sheet_no: rc.sheet_no || '1',
      rows: (rc.rows || []).map((r: any) => ({
        id: r.id,
        check_date: r.check_date,
        serial_no: r.serial_no,
        dv_payroll_no: r.dv_payroll_no || '',
        ors_burs_no: r.ors_burs_no || '',
        payee: r.payee,
        uacs_object_code: r.uacs_object_code || '',
        nature_of_payment: r.nature_of_payment || '',
        amount: Number(r.amount)
      })),
      certifier_name: rc.certifier_name || '',
      certifier_position: rc.certifier_position || '',
      created_at: rc.created_at,
      committed_at: rc.created_at,
      is_locked: true
    }));

    return mergeRemoteAndLocalRecords(remoteRecords, localRecords);
  } catch (err) {
    console.warn('Failed to fetch RCIs from Supabase, using local archive:', err);
    return localRecords;
  }
}

// ---------------------------------------------------------------------
// 10. COMPLIANCE AUDIT LOGS (IMMUTABLE APPEND-ONLY COMMIT TRAIL)
// ---------------------------------------------------------------------

const STORAGE_KEY_OPERATOR_USER_ID = 'philledger_operator_user_id';

export function getOrCreateOperatorUserId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEY_OPERATOR_USER_ID);
    if (existing && existing.trim()) {
      return existing.trim();
    }
    const generated = `USR-ACCT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    localStorage.setItem(STORAGE_KEY_OPERATOR_USER_ID, generated);
    return generated;
  } catch {
    return 'USR-ACCT-LOCAL';
  }
}

export function setOperatorUserId(userId: string): string {
  const cleaned = userId.trim() || getOrCreateOperatorUserId();
  try {
    localStorage.setItem(STORAGE_KEY_OPERATOR_USER_ID, cleaned);
  } catch {
    // ignore storage errors
  }
  return cleaned;
}

async function resolveAuditUserId(preferredUserId?: string): Promise<string> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data } = await client.auth.getUser();
      if (data?.user?.id) {
        return data.user.email ? `${data.user.email} (${data.user.id})` : data.user.id;
      }
    } catch {
      // No active Supabase auth session; fall back to operator ID
    }
  }
  const candidate = preferredUserId?.trim();
  if (candidate) {
    setOperatorUserId(candidate);
    return candidate;
  }
  return getOrCreateOperatorUserId();
}

export async function recordAuditLogToSupabase(params: {
  user_id?: string;
  appendix_code: string;
  table_name: string;
  record_id: string;
  document_reference_no: string;
  entity_name?: string;
  committed_at?: string;
  metadata?: Record<string, unknown>;
}): Promise<CommitResult<AuditLogEntry>> {
  const resolvedUserId = await resolveAuditUserId(params.user_id);
  const nowIso = params.committed_at || new Date().toISOString();
  const auditId = generateUuid();

  const auditRecord: AuditLogEntry = {
    id: auditId,
    user_id: resolvedUserId,
    action: 'COMMIT_LOCK',
    appendix_code: params.appendix_code,
    table_name: params.table_name,
    record_id: params.record_id,
    document_reference_no: params.document_reference_no.trim() || 'UNASSIGNED',
    entity_name: params.entity_name || '',
    committed_at: nowIso,
    metadata: params.metadata || {}
  };

  const client = getSupabaseClient();
  if (!client) {
    appendLocalCommittedRecord('audit_logs', auditRecord);
    return { success: true, syncedRemote: false, record: auditRecord };
  }

  try {
    const { error } = await client.from('audit_logs').insert({
      id: auditRecord.id,
      user_id: auditRecord.user_id,
      action: auditRecord.action,
      appendix_code: auditRecord.appendix_code,
      table_name: auditRecord.table_name,
      record_id: auditRecord.record_id,
      document_reference_no: auditRecord.document_reference_no,
      entity_name: auditRecord.entity_name || null,
      committed_at: auditRecord.committed_at,
      metadata: auditRecord.metadata
    });

    if (error) throw error;

    appendLocalCommittedRecord('audit_logs', auditRecord);
    return { success: true, syncedRemote: true, record: auditRecord };
  } catch (err: any) {
    console.error('Supabase Audit Log Insert Error:', err);
    appendLocalCommittedRecord('audit_logs', auditRecord);
    return {
      success: true,
      syncedRemote: false,
      record: auditRecord,
      error: err?.message || 'audit_logs table not yet created in Supabase'
    };
  }
}

export async function fetchAuditLogsFromSupabase(): Promise<AuditLogEntry[]> {
  const localRecords = getLocalCommittedRecords<AuditLogEntry>('audit_logs');
  const client = getSupabaseClient();
  if (!client) {
    return [...localRecords].sort(
      (a, b) => new Date(b.committed_at).getTime() - new Date(a.committed_at).getTime()
    );
  }

  try {
    const { data, error } = await client
      .from('audit_logs')
      .select('*')
      .order('committed_at', { ascending: false })
      .limit(200);

    if (error) throw error;

    const remoteRecords: AuditLogEntry[] = (data || []).map((row: any) => ({
      id: row.id,
      user_id: row.user_id,
      action: row.action || 'COMMIT_LOCK',
      appendix_code: row.appendix_code,
      table_name: row.table_name,
      record_id: row.record_id,
      document_reference_no: row.document_reference_no,
      entity_name: row.entity_name || '',
      committed_at: row.committed_at,
      metadata: row.metadata || {}
    }));

    return mergeRemoteAndLocalRecords(remoteRecords, localRecords).sort(
      (a, b) => new Date(b.committed_at).getTime() - new Date(a.committed_at).getTime()
    );
  } catch (err) {
    console.warn('Failed to fetch audit_logs from Supabase, using local archive:', err);
    return [...localRecords].sort(
      (a, b) => new Date(b.committed_at).getTime() - new Date(a.committed_at).getTime()
    );
  }
}

// ---------------------------------------------------------------------
// 11. USER ACCOUNTS (REGISTER, SIGN IN & LOCAL FALLBACK)
// ---------------------------------------------------------------------

const STORAGE_KEY_LOCAL_USERS = 'philledger_local_user_accounts_v1';

interface StoredUserAccountRecord {
  id: string;
  email: string;
  full_name: string;
  designation: string;
  role: string;
  password_hash: string;
  is_active: boolean;
  created_at: string;
  last_login_at?: string;
}

export interface AuthResult {
  success: boolean;
  syncedRemote: boolean;
  user?: UserAccount;
  error?: string;
  notice?: string;
}

function readLocalUserAccounts(): StoredUserAccountRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LOCAL_USERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalUserAccounts(records: StoredUserAccountRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_LOCAL_USERS, JSON.stringify(records));
  } catch {
    // Ignore storage limits
  }
}

function isMissingUserAccountsTableError(err: any): boolean {
  const code = String(err?.code || '').toUpperCase();
  const message = String(err?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    message.includes('user_accounts') && (message.includes('does not exist') || message.includes('schema cache'))
  );
}

export async function registerUserAccount(params: {
  email: string;
  password: string;
  full_name: string;
  designation?: string;
}): Promise<AuthResult> {
  const email = normalizeEmail(params.email || '');
  const fullName = (params.full_name || '').trim();
  const designation = (params.designation || '').trim();
  const password = params.password || '';

  if (!fullName) {
    return { success: false, syncedRemote: false, error: 'Please enter your full name.' };
  }
  if (!isValidEmail(email)) {
    return { success: false, syncedRemote: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return {
      success: false,
      syncedRemote: false,
      error: 'Password must be at least 6 characters long.'
    };
  }

  const passwordHash = await hashPassword(password);
  const nowIso = new Date().toISOString();
  const newRecord: StoredUserAccountRecord = {
    id: generateUuid(),
    email,
    full_name: fullName,
    designation: designation || 'Accounting & Procurement Staff',
    role: 'ACCOUNTING_STAFF',
    password_hash: passwordHash,
    is_active: true,
    created_at: nowIso,
    last_login_at: nowIso
  };

  const client = getSupabaseClient();
  if (client) {
    try {
      const { data: existing, error: lookupError } = await client
        .from('user_accounts')
        .select('id')
        .eq('email', email)
        .maybeSingle();

      if (lookupError) throw lookupError;

      if (existing) {
        return {
          success: false,
          syncedRemote: true,
          error: 'An account with this email is already registered. Please sign in instead.'
        };
      }

      const { data: inserted, error: insertError } = await client
        .from('user_accounts')
        .insert({
          id: newRecord.id,
          email: newRecord.email,
          full_name: newRecord.full_name,
          designation: newRecord.designation,
          role: newRecord.role,
          password_hash: newRecord.password_hash,
          is_active: true,
          created_at: newRecord.created_at,
          last_login_at: newRecord.last_login_at
        })
        .select('id, email, full_name, designation, role, created_at, last_login_at')
        .single();

      if (insertError) throw insertError;

      const localUsers = readLocalUserAccounts().filter((u) => normalizeEmail(u.email) !== email);
      writeLocalUserAccounts([newRecord, ...localUsers]);

      return {
        success: true,
        syncedRemote: true,
        user: sanitizeUserAccount(inserted)
      };
    } catch (err: any) {
      if (isDuplicateError(err)) {
        return {
          success: false,
          syncedRemote: true,
          error: 'An account with this email is already registered. Please sign in instead.'
        };
      }
      if (!isMissingUserAccountsTableError(err)) {
        console.warn('Supabase registration failed, using local account registry:', err);
      }
    }
  }

  const localUsers = readLocalUserAccounts();
  if (localUsers.some((u) => normalizeEmail(u.email) === email)) {
    return {
      success: false,
      syncedRemote: false,
      error: 'An account with this email already exists on this device. Please sign in instead.'
    };
  }

  writeLocalUserAccounts([newRecord, ...localUsers]);
  return {
    success: true,
    syncedRemote: false,
    user: sanitizeUserAccount(newRecord),
    notice:
      'Account registered locally. Run the updated SQL schema in Supabase to sync accounts across devices.'
  };
}

export async function loginUserAccount(params: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = normalizeEmail(params.email || '');
  const password = params.password || '';

  if (!isValidEmail(email) || !password) {
    return {
      success: false,
      syncedRemote: false,
      error: 'Enter both a valid email address and your password.'
    };
  }

  const client = getSupabaseClient();
  let remoteReachable = false;

  if (client) {
    try {
      const { data: row, error } = await client
        .from('user_accounts')
        .select('id, email, full_name, designation, role, password_hash, is_active, created_at, last_login_at')
        .eq('email', email)
        .maybeSingle();

      if (error) throw error;
      remoteReachable = true;

      if (row) {
        if (row.is_active === false) {
          return {
            success: false,
            syncedRemote: true,
            error: 'This account is inactive. Contact your administrator.'
          };
        }

        const isValid = await verifyPassword(password, String(row.password_hash || ''));
        if (!isValid) {
          return {
            success: false,
            syncedRemote: true,
            error: 'Invalid email or password.'
          };
        }

        const loginIso = new Date().toISOString();
        void client
          .from('user_accounts')
          .update({ last_login_at: loginIso })
          .eq('id', row.id);

        return {
          success: true,
          syncedRemote: true,
          user: sanitizeUserAccount({ ...row, last_login_at: loginIso })
        };
      }
    } catch (err: any) {
      if (!isMissingUserAccountsTableError(err)) {
        console.warn('Supabase login lookup failed, checking local account registry:', err);
      }
    }
  }

  const localUsers = readLocalUserAccounts();
  const localMatch = localUsers.find((u) => normalizeEmail(u.email) === email);
  if (!localMatch) {
    return {
      success: false,
      syncedRemote: remoteReachable,
      error: 'No account matches that email and password. Create an account first if you are new.'
    };
  }

  const isLocalValid = await verifyPassword(password, localMatch.password_hash);
  if (!isLocalValid) {
    return {
      success: false,
      syncedRemote: false,
      error: 'Invalid email or password.'
    };
  }

  const loginIso = new Date().toISOString();
  const updatedLocal = localUsers.map((u) =>
    u.id === localMatch.id ? { ...u, last_login_at: loginIso } : u
  );
  writeLocalUserAccounts(updatedLocal);

  return {
    success: true,
    syncedRemote: false,
    user: sanitizeUserAccount({ ...localMatch, last_login_at: loginIso }),
    notice: remoteReachable
      ? 'Signed in with your local device account.'
      : undefined
  };
}
