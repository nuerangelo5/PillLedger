export interface Supplier {
  id: string;
  name: string;
  address: string;
  tin: string;
  contact_person?: string;
  email?: string;
  phone?: string;
}

export interface InventoryItem {
  id: string;
  stock_no: string;
  description: string;
  unit: string;
  unit_cost: number;
  reorder_point: number;
  current_balance: number;
}

export interface PurchaseRequestItem {
  id: string;
  stock_property_no: string;
  unit: string;
  item_description: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
}

export interface PurchaseRequest {
  id: string;
  entity_name: string;
  fund_cluster: string;
  office_section: string;
  pr_no: string;
  date: string;
  responsibility_center_code: string;
  purpose: string;
  requested_by_name: string;
  requested_by_designation: string;
  approved_by_name: string;
  approved_by_designation: string;
  items: PurchaseRequestItem[];
  created_at?: string;
  is_locked?: boolean;
  committed_at?: string;
}

export interface PurchaseOrderItem {
  id: string;
  stock_property_no: string;
  unit: string;
  description: string;
  quantity: number;
  unit_cost: number;
  amount: number;
}

export interface PurchaseOrder {
  id: string;
  entity_name: string;
  supplier_id?: string;
  supplier_name: string;
  supplier_address: string;
  supplier_tin: string;
  po_no: string;
  date: string;
  mode_of_procurement: string;
  place_of_delivery: string;
  date_of_delivery: string;
  delivery_term: string;
  payment_term: string;
  items: PurchaseOrderItem[];
  total_amount_in_words?: string;
  conforme_name: string;
  conforme_date: string;
  authorized_official_name: string;
  authorized_official_designation: string;
  fund_cluster: string;
  funds_available_name: string;
  funds_available_designation: string;
  ors_burs_no: string;
  ors_burs_date: string;
  ors_burs_amount: number;
  created_at?: string;
  is_locked?: boolean;
  committed_at?: string;
}

export interface DVParticularItem {
  id: string;
  particulars: string;
  responsibility_center: string;
  mfo_pap: string;
  amount: number;
}

export interface DVAccountingEntry {
  id: string;
  account_title: string;
  uacs_code: string;
  debit: number;
  credit: number;
}

export interface DisbursementVoucher {
  id: string;
  entity_name: string;
  fund_cluster: string;
  date: string;
  dv_no: string;
  mode_of_payment: 'MDS Check' | 'Commercial Check' | 'ADA' | 'Others';
  mode_of_payment_other?: string;
  payee: string;
  tin_employee_no: string;
  ors_burs_no: string;
  address: string;
  particulars: DVParticularItem[];
  amount_due: number;
  
  // Section A
  certified_supervisor_name: string;
  certified_supervisor_designation: string;
  
  // Section B - Entries
  accounting_entries: DVAccountingEntry[];
  
  // Section C - Accounting Cert
  cert_cash_available: boolean;
  cert_subject_ada: boolean;
  cert_docs_complete: boolean;
  accounting_officer_name: string;
  accounting_officer_position: string;
  accounting_date: string;
  
  // Section D - Agency Head
  agency_head_name: string;
  agency_head_position: string;
  approval_date: string;
  
  // Section E - Receipt
  check_ada_no: string;
  check_date: string;
  bank_name_account_no: string;
  jev_no: string;
  recipient_name: string;
  receipt_date: string;
  official_receipt_no_date: string;
  created_at?: string;
  is_locked?: boolean;
  committed_at?: string;
}

export interface JEVAccountingEntry {
  id: string;
  responsibility_center: string;
  accounts_explanation: string;
  uacs_object_code: string;
  debit: number;
  credit: number;
}

export interface JournalEntryVoucher {
  id: string;
  entity_name: string;
  fund_cluster: string;
  jev_no: string;
  date: string;
  entries: JEVAccountingEntry[];
  prepared_by_name: string;
  prepared_by_designation: string;
  certified_by_name: string;
  certified_by_designation: string;
  created_at?: string;
  is_locked?: boolean;
  committed_at?: string;
}

export interface GeneralLedgerRow {
  id: string;
  date: string;
  particulars: string;
  ref: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface GeneralLedger {
  id: string;
  entity_name: string;
  fund_cluster: string;
  account_title: string;
  uacs_object_code: string;
  rows: GeneralLedgerRow[];
  created_at?: string;
  is_locked?: boolean;
  committed_at?: string;
}

export interface SubsidiaryLedgerRow {
  id: string;
  date: string;
  particulars: string;
  ref: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface SubsidiaryLedger {
  id: string;
  entity_name: string;
  fund_cluster: string;
  account_of: string;
  office_address: string;
  contact_person: string;
  contact_number_email: string;
  gl_account_code: string;
  sl_account_code: string;
  rows: SubsidiaryLedgerRow[];
  created_at?: string;
  is_locked?: boolean;
  committed_at?: string;
}

export interface SuppliesLedgerCardRow {
  id: string;
  date: string;
  reference: string;
  receipt_qty: number;
  receipt_unit_cost: number;
  receipt_total_cost: number;
  issue_qty: number;
  issue_unit_cost: number;
  issue_total_cost: number;
  balance_qty: number;
  balance_unit_cost: number;
  balance_total_cost: number;
  days_to_consume: string;
}

export interface SuppliesLedgerCard {
  id: string;
  entity_name: string;
  fund_cluster: string;
  item: string;
  item_code: string;
  description: string;
  reorder_point: number;
  unit_of_measurement: string;
  rows: SuppliesLedgerCardRow[];
  created_at?: string;
  is_locked?: boolean;
  committed_at?: string;
}

export interface StockCardRow {
  id: string;
  date: string;
  reference: string;
  receipt_qty: number;
  issue_qty: number;
  issue_office: string;
  balance_qty: number;
  days_to_consume: string;
}

export interface StockCard {
  id: string;
  entity_name: string;
  fund_cluster: string;
  item: string;
  stock_no: string;
  description: string;
  reorder_point: number;
  unit_of_measurement: string;
  rows: StockCardRow[];
  created_at?: string;
  is_locked?: boolean;
  committed_at?: string;
}

export interface LiquidationParticularItem {
  id: string;
  particulars: string;
  amount: number;
}

export interface LiquidationReport {
  id: string;
  entity_name: string;
  fund_cluster: string;
  serial_no: string;
  date: string;
  period_covered: string;
  responsibility_center_code: string;
  particulars: LiquidationParticularItem[];
  cash_advance_dv_no: string;
  cash_advance_dv_date: string;
  cash_advance_amount: number;
  refund_or_no: string;
  refund_or_date: string;
  refund_amount: number;
  amount_reimbursed: number;
  claimant_name: string;
  claimant_date: string;
  supervisor_name: string;
  supervisor_date: string;
  accounting_head_name: string;
  accounting_date: string;
  jev_no: string;
  created_at?: string;
  is_locked?: boolean;
  committed_at?: string;
}

export interface AuditLogEntry {
  id: string;
  user_id: string;
  action: 'COMMIT_LOCK';
  appendix_code: string;
  table_name: string;
  record_id: string;
  document_reference_no: string;
  entity_name?: string;
  committed_at: string;
  metadata?: Record<string, unknown>;
}

export interface CheckIssuedRow {
  id: string;
  check_date: string;
  serial_no: string;
  dv_payroll_no: string;
  ors_burs_no: string;
  payee: string;
  uacs_object_code: string;
  nature_of_payment: string;
  amount: number;
}

export interface ReportOfChecksIssued {
  id: string;
  entity_name: string;
  fund_cluster: string;
  report_no: string;
  period_covered: string;
  bank_name_account_no: string;
  sheet_no: string;
  rows: CheckIssuedRow[];
  certifier_name: string;
  certifier_position: string;
  created_at?: string;
  is_locked?: boolean;
  committed_at?: string;
}

export interface UserAccount {
  id: string;
  email: string;
  full_name: string;
  designation: string;
  role: string;
  created_at?: string;
  last_login_at?: string;
}


