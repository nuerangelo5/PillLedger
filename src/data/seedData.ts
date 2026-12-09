import {
  Supplier,
  InventoryItem,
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
  CheckIssuedRow
} from '../types/gam';
import { numberToWordsPesos } from '../utils/numberToWords';

export const SEED_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-1',
    name: 'Suarez Sister Metal Arts',
    address: 'RCI Report No. 2026-06-06 · MDS Acct 2452-9000-00',
    tin: '502-039-900-000',
    contact_person: 'Authorized Representative',
    email: 'orders@suarezsistermetalarts.ph',
    phone: 'Check #1004 · PO#26-05-265A'
  },
  {
    id: 'sup-2',
    name: 'Bora bora Resort',
    address: 'RCI Report No. 2026-06-06 · MDS Acct 2452-9000-00',
    tin: '502-039-900-002',
    contact_person: 'Events & Catering Desk',
    email: 'bookings@boraboraresort.ph',
    phone: 'Check #1006 · PO#26-03-102'
  },
  {
    id: 'sup-3',
    name: 'Emcorrect, Inc.',
    address: 'RCI Report No. 2026-06-06 · MDS Acct 2452-9000-00',
    tin: '502-070-200-003',
    contact_person: 'Equipment Sales Division',
    email: 'sales@emcorrect.ph',
    phone: 'Check #1007 · PO#26-05-220'
  },
  {
    id: 'sup-4',
    name: 'U and I Catering Services',
    address: 'RCI Report No. 2026-06-06 · MDS Acct 2452-9000-00',
    tin: '502-039-900-004',
    contact_person: 'Catering Coordinator',
    email: 'catering@uandiservices.ph',
    phone: 'Checks #1008, #1009, #1014'
  },
  {
    id: 'sup-5',
    name: 'SK Auto Parts Trading',
    address: 'RCI Report No. 2026-06-06 · MDS Acct 2452-9000-00',
    tin: '502-130-600-005',
    contact_person: 'Parts & Service Desk',
    email: 'sales@skautoparts.ph',
    phone: 'Check #1013 · PO#26-04-151'
  }
];

export const SEED_INVENTORY_ITEMS: InventoryItem[] = [
  {
    id: 'item-1',
    stock_no: 'PO-26-05-265A',
    description: 'Service Ring for Retirees',
    unit: 'piece',
    unit_cost: 9100.00,
    reorder_point: 2,
    current_balance: 6
  },
  {
    id: 'item-2',
    stock_no: 'PO-26-05-220',
    description: 'Refrigerator Inverter',
    unit: 'unit',
    unit_cost: 41200.00,
    reorder_point: 1,
    current_balance: 1
  },
  {
    id: 'item-3',
    stock_no: 'PO-26-04-151',
    description: 'Engine Parts (Vehicle Maintenance & Repair)',
    unit: 'lot',
    unit_cost: 20100.00,
    reorder_point: 1,
    current_balance: 1
  },
  {
    id: 'item-4',
    stock_no: 'DV-26-06-0816',
    description: 'Solar Panel Mounting Structure Materials',
    unit: 'lot',
    unit_cost: 27600.00,
    reorder_point: 1,
    current_balance: 1
  }
];

export const INITIAL_PURCHASE_REQUEST: PurchaseRequest = {
  id: 'pr-2026-001',
  entity_name: 'Agusan del Sur State University',
  fund_cluster: 'MDS Current',
  office_section: 'Administrative & Finance Services',
  pr_no: '26-05-0265',
  date: '2026-05-12',
  responsibility_center_code: '50203990-00',
  purpose: 'Procurement of Service Ring for Retirees under PO#26-05-265A, ORS/BURS No. 2026-06-0644, DV No. 26-06-0782, and MDS Check #1004.',
  requested_by_name: 'ENGR. ROBERTO V. BAUTISTA, PECE',
  requested_by_designation: 'Department Head / Project Supervisor',
  approved_by_name: 'DR. MARIA CORAZON L. DELA CRUZ',
  approved_by_designation: 'University President / Head of Procuring Entity',
  items: [
    {
      id: 'pri-2026-1',
      stock_property_no: 'PO-26-05-265A',
      unit: 'piece',
      item_description: 'Service Ring for Retirees (Custom Commemorative Metal Arts · Suarez Sister Metal Arts)',
      quantity: 10,
      unit_cost: 9100.00,
      total_cost: 91000.00
    }
  ]
};

export const INITIAL_PURCHASE_ORDER: PurchaseOrder = {
  id: 'po-2026-001',
  entity_name: 'Agusan del Sur State University',
  supplier_id: 'sup-1',
  supplier_name: 'Suarez Sister Metal Arts',
  supplier_address: 'RCI Report No. 2026-06-06 · MDS Acct 2452-9000-00',
  supplier_tin: '502-039-900-000',
  po_no: '26-05-265A',
  date: '2026-05-22',
  mode_of_procurement: 'NP-53.9 - Small Value Procurement',
  place_of_delivery: 'Supply and Property Management Office (SPMO), Main Campus',
  date_of_delivery: '2026-06-03',
  delivery_term: 'Fifteen (15) Calendar Days upon receipt of NTP',
  payment_term: 'MDS Check upon inspection & acceptance',
  fund_cluster: 'MDS Current',
  items: [
    {
      id: 'poi-2026-1',
      stock_property_no: '50203990-00',
      unit: 'piece',
      description: 'Service Ring for Retirees',
      quantity: 10,
      unit_cost: 9100.00,
      amount: 91000.00
    }
  ],
  total_amount_in_words: 'NINETY-ONE THOUSAND PESOS ONLY',
  conforme_name: 'SUAREZ SISTER METAL ARTS (AUTHORIZED REPRESENTATIVE)',
  conforme_date: '2026-05-25',
  authorized_official_name: 'DR. MARIA CORAZON L. DELA CRUZ',
  authorized_official_designation: 'University President / Head of Procuring Entity',
  funds_available_name: 'ATTY. GERALDINE M. TAN, CPA',
  funds_available_designation: 'Chief Accountant / Head of Accounting Division',
  ors_burs_no: '2026-06-0644',
  ors_burs_date: '2026-06-05',
  ors_burs_amount: 91000.00
};

export const INITIAL_DISBURSEMENT_VOUCHER: DisbursementVoucher = {
  id: 'dv-2026-0765',
  entity_name: 'Agusan del Sur State University',
  fund_cluster: 'MDS Current',
  date: '2026-06-04',
  dv_no: '26-06-0765',
  mode_of_payment: 'MDS Check',
  mode_of_payment_other: '',
  payee: 'Jake Yacapin',
  tin_employee_no: '50207020-00',
  ors_burs_no: '2026-06-0614',
  address: 'Report of Checks Issued No. 2026-06-06 · Check Serial No. 1001',
  particulars: [
    {
      id: 'dvp-2026-1',
      particulars:
        'CA, Salary of Project Staff for May 16-31, 2026\n\nCheck Serial No.: 1001 | Check Date: 2026-06-04\nORS/BURS No.: 2026-06-0614 | UACS Object Code: 50207020-00',
      responsibility_center: 'ADM-FIN-2026',
      mfo_pap: '301001000',
      amount: 9900.00
    }
  ],
  amount_due: 9900.00,
  certified_supervisor_name: 'ENGR. ROBERTO V. BAUTISTA, PECE',
  certified_supervisor_designation: 'Department Head / Project Supervisor',
  accounting_entries: [
    {
      id: 'dva-2026-1',
      account_title: 'Research, Exploration and Development Expenses',
      uacs_code: '50207020-00',
      debit: 9900.00,
      credit: 0.00
    },
    {
      id: 'dva-2026-2',
      account_title: 'Cash - Modified Disbursement System (MDS), Regular',
      uacs_code: '1-01-04-040',
      debit: 0.00,
      credit: 9900.00
    }
  ],
  cert_cash_available: true,
  cert_subject_ada: false,
  cert_docs_complete: true,
  accounting_officer_name: 'ATTY. GERALDINE M. TAN, CPA',
  accounting_officer_position: 'Chief Accountant / Head of Accounting Division',
  accounting_date: '2026-06-04',
  agency_head_name: 'DR. MARIA CORAZON L. DELA CRUZ',
  agency_head_position: 'University President / Head of Procuring Entity',
  approval_date: '2026-06-04',
  check_ada_no: '1001',
  check_date: '2026-06-04',
  bank_name_account_no: 'MDS Account No. 2452-9000-00',
  jev_no: 'JEV-26-06-0765',
  recipient_name: 'Jake Yacapin',
  receipt_date: '2026-06-04',
  official_receipt_no_date: 'Check Serial No. 1001 (2026-06-04)'
};

export const INITIAL_JOURNAL_ENTRY_VOUCHER: JournalEntryVoucher = {
  id: 'jev-2026-0765',
  entity_name: 'Agusan del Sur State University',
  fund_cluster: 'MDS Current',
  jev_no: 'JEV-26-06-0765',
  date: '2026-06-04',
  entries: [
    {
      id: 'je-2026-1',
      responsibility_center: '50207020-00',
      accounts_explanation:
        'Research, Exploration and Development Expenses\n  (CA, Salary of Project Staff for May 16-31, 2026 — Jake Yacapin; DV No. 26-06-0765; ORS 2026-06-0614)',
      uacs_object_code: '50207020-00',
      debit: 9900.00,
      credit: 0.00
    },
    {
      id: 'je-2026-2',
      responsibility_center: 'ADM-FIN-2026',
      accounts_explanation:
        'Cash - Modified Disbursement System (MDS), Regular\n  Check Serial No. 1001 issued (MDS Account No. 2452-9000-00)',
      uacs_object_code: '1-01-04-040',
      debit: 0.00,
      credit: 9900.00
    }
  ],
  prepared_by_name: 'CATHERINE B. MENDOZA, CPA',
  prepared_by_designation: 'Senior Bookkeeper / Accounting Personnel',
  certified_by_name: 'ATTY. GERALDINE M. TAN, CPA',
  certified_by_designation: 'Chief Accountant / Head of Accounting Division'
};

export const INITIAL_GENERAL_LEDGER: GeneralLedger = {
  id: 'gl-2026-001',
  entity_name: 'Agusan del Sur State University',
  fund_cluster: 'MDS Current',
  account_title: 'Research, Exploration and Development Expenses',
  uacs_object_code: '50207020-00',
  rows: [
    {
      id: 'glr-2026-1',
      date: '2026-06-04',
      particulars: 'CA, Salary of Project Staff for May 16-31, 2026 — Jake Yacapin (Check #1001 / ORS 2026-06-0614)',
      ref: 'DV 26-06-0765',
      debit: 9900.00,
      credit: 0.00,
      balance: 9900.00
    },
    {
      id: 'glr-2026-2',
      date: '2026-06-13',
      particulars: 'CA, Payment for Farm Tractor Operator for Soybean Project — Jake Yacapin (Check #1005 / ORS 2026-06-0631)',
      ref: 'DV 26-06-0778',
      debit: 13500.00,
      credit: 0.00,
      balance: 23400.00
    },
    {
      id: 'glr-2026-3',
      date: '2026-06-13',
      particulars: 'Pymt. PO#26-05-220, Refrigerator Inverter — Emcorrect, Inc. (Check #1007 / ORS 2026-06-0652)',
      ref: 'DV 26-06-0793',
      debit: 41200.00,
      credit: 0.00,
      balance: 64600.00
    },
    {
      id: 'glr-2026-4',
      date: '2026-06-18',
      particulars: 'CA, Estrablishment of solar panel mounting structure — Jake Yacapin (Check #1010 / ORS 2026-06-0667)',
      ref: 'DV 26-06-0816',
      debit: 27600.00,
      credit: 0.00,
      balance: 92200.00
    },
    {
      id: 'glr-2026-5',
      date: '2026-06-20',
      particulars: 'CA, Salary of Project Staff for June 1 - 15, 2026 — Jake Yacapin (Check #1015 / ORS 2026-06-0695)',
      ref: 'DV 26-06-0864',
      debit: 10600.00,
      credit: 0.00,
      balance: 102800.00
    }
  ]
};

export const INITIAL_SUBSIDIARY_LEDGER: SubsidiaryLedger = {
  id: 'sl-2026-001',
  entity_name: 'Agusan del Sur State University',
  fund_cluster: 'MDS Current',
  account_of: 'Jake Yacapin',
  office_address: 'RCI Report No. 2026-06-06 · MDS Acct 2452-9000-00',
  contact_person: 'Jake Yacapin (Special Disbursing Officer / Claimant)',
  contact_number_email: 'Checks #1001, #1002, #1003, #1005, #1010, #1015, #1016, #1017',
  gl_account_code: '50207020-00 / Cash Advances & Project Operations',
  sl_account_code: 'SL-CA-2026-YACAPIN',
  rows: [
    {
      id: 'slr-2026-1',
      date: '2026-06-04',
      particulars: 'CA, Salary of Project Staff for May 16-31, 2026 (Check #1001 · ORS 2026-06-0614)',
      ref: 'DV 26-06-0765',
      debit: 0.00,
      credit: 9900.00,
      balance: 9900.00
    },
    {
      id: 'slr-2026-2',
      date: '2026-06-04',
      particulars: 'CA, Salary of JO Staff for May 16-31, 2026 (Check #1002 · ORS 2026-06-0615)',
      ref: 'DV 26-06-0770',
      debit: 0.00,
      credit: 16800.00,
      balance: 26700.00
    },
    {
      id: 'slr-2026-3',
      date: '2026-06-05',
      particulars: 'CA, Payroll for Student Prizes (Check #1003 · ORS 2026-04-0467)',
      ref: 'DV 26-04-0592',
      debit: 0.00,
      credit: 12800.00,
      balance: 39500.00
    },
    {
      id: 'slr-2026-4',
      date: '2026-06-13',
      particulars: 'CA, Payment for Farm Tractor Operator for Soybean Project (Check #1005 · ORS 2026-06-0631)',
      ref: 'DV 26-06-0778',
      debit: 0.00,
      credit: 13500.00,
      balance: 53000.00
    },
    {
      id: 'slr-2026-5',
      date: '2026-06-18',
      particulars: 'CA, Estrablishment of solar panel mounting structure (Check #1010 · ORS 2026-06-0667)',
      ref: 'DV 26-06-0816',
      debit: 0.00,
      credit: 27600.00,
      balance: 80600.00
    },
    {
      id: 'slr-2026-6',
      date: '2026-06-20',
      particulars: 'CA, Salary of Project Staff for June 1 - 15, 2026 (Check #1015 · ORS 2026-06-0695)',
      ref: 'DV 26-06-0864',
      debit: 0.00,
      credit: 10600.00,
      balance: 91200.00
    },
    {
      id: 'slr-2026-7',
      date: '2026-06-20',
      particulars: 'CA, Labor and wagees of Student Assistant (Check #1016 · ORS 2026-05-0604)',
      ref: 'DV 26-06-0876',
      debit: 0.00,
      credit: 3900.00,
      balance: 95100.00
    },
    {
      id: 'slr-2026-8',
      date: '2026-06-20',
      particulars: 'CA, Salary of JO Staff for June 1 - 15, 2026 (Check #1017 · ORS 2026-06-0700)',
      ref: 'DV 26-06-0867',
      debit: 0.00,
      credit: 5400.00,
      balance: 100500.00
    }
  ]
};

export const INITIAL_SUPPLIES_LEDGER_CARD: SuppliesLedgerCard = {
  id: 'slc-2026-001',
  entity_name: 'Agusan del Sur State University',
  fund_cluster: 'MDS Current',
  item: 'Service Ring for Retirees',
  item_code: 'PO-26-05-265A',
  description: 'Custom Commemorative Service Ring for Retirees (Suarez Sister Metal Arts · DV 26-06-0782)',
  reorder_point: 2,
  unit_of_measurement: 'piece',
  rows: [
    {
      id: 'slcr-2026-1',
      date: '2026-06-03',
      reference: 'PO#26-05-265A / DV 26-06-0782',
      receipt_qty: 10,
      receipt_unit_cost: 9100.00,
      receipt_total_cost: 91000.00,
      issue_qty: 0,
      issue_unit_cost: 0,
      issue_total_cost: 0,
      balance_qty: 10,
      balance_unit_cost: 9100.00,
      balance_total_cost: 91000.00,
      days_to_consume: '30 days'
    },
    {
      id: 'slcr-2026-2',
      date: '2026-06-05',
      reference: 'Check #1004 / DV 26-06-0782 Issuance',
      receipt_qty: 0,
      receipt_unit_cost: 0,
      receipt_total_cost: 0,
      issue_qty: 4,
      issue_unit_cost: 9100.00,
      issue_total_cost: 36400.00,
      balance_qty: 6,
      balance_unit_cost: 9100.00,
      balance_total_cost: 54600.00,
      days_to_consume: '45 days'
    }
  ]
};

export const INITIAL_STOCK_CARD: StockCard = {
  id: 'sc-2026-001',
  entity_name: 'Agusan del Sur State University',
  fund_cluster: 'MDS Current',
  item: 'Service Ring for Retirees',
  stock_no: 'PO-26-05-265A',
  description: 'Custom Commemorative Service Ring for Retirees (Suarez Sister Metal Arts · Check #1004)',
  reorder_point: 2,
  unit_of_measurement: 'piece',
  rows: [
    {
      id: 'scr-2026-1',
      date: '2026-06-03',
      reference: 'PO#26-05-265A / DV 26-06-0782',
      receipt_qty: 10,
      issue_qty: 0,
      issue_office: '-',
      balance_qty: 10,
      days_to_consume: '30 days'
    },
    {
      id: 'scr-2026-2',
      date: '2026-06-05',
      reference: 'Check #1004 / DV 26-06-0782 Release',
      receipt_qty: 0,
      issue_qty: 4,
      issue_office: 'Retirees Service Award Program (PO#26-05-265A)',
      balance_qty: 6,
      days_to_consume: '45 days'
    }
  ]
};

export const INITIAL_LIQUIDATION_REPORT: LiquidationReport = {
  id: 'lr-2026-001',
  entity_name: 'Agusan del Sur State University',
  fund_cluster: 'MDS Current',
  serial_no: 'LR-2026-06-0816',
  date: '2026-06-25',
  period_covered: 'June 18-25, 2026',
  responsibility_center_code: '50207020-00',
  particulars: [
    {
      id: 'lrp-2026-1',
      particulars: 'Structural steel & mounting hardware for establishment of solar panel mounting structure (CA per DV 26-06-0816 · Check #1010 · ORS 2026-06-0667)',
      amount: 19400.00
    },
    {
      id: 'lrp-2026-2',
      particulars: 'Welding, fabrication, and installation labor for solar panel mounting structure',
      amount: 6200.00
    },
    {
      id: 'lrp-2026-3',
      particulars: 'Site hauling, fasteners, and protective coating consumables',
      amount: 2000.00
    }
  ],
  cash_advance_dv_no: '26-06-0816',
  cash_advance_dv_date: '2026-06-18',
  cash_advance_amount: 27600.00,
  refund_or_no: '',
  refund_or_date: '',
  refund_amount: 0.00,
  amount_reimbursed: 0.00,
  claimant_name: 'JAKE YACAPIN',
  claimant_date: '2026-06-25',
  supervisor_name: 'ENGR. ROBERTO V. BAUTISTA, PECE',
  supervisor_date: '2026-06-26',
  accounting_head_name: 'ATTY. GERALDINE M. TAN, CPA',
  accounting_date: '2026-06-27',
  jev_no: 'JEV-26-06-0816'
};

export const INITIAL_REPORT_OF_CHECKS_ISSUED: ReportOfChecksIssued = {
  id: 'rci-2026-06-06',
  entity_name: 'Agusan del Sur State University',
  fund_cluster: 'MDS Current',
  report_no: '2026-06-06',
  period_covered: 'June 1-30, 2026',
  bank_name_account_no: '2452-9000-00',
  sheet_no: '1',
  rows: [
    { id: 'rcir-1', check_date: '2026-06-04', serial_no: '1001', dv_payroll_no: '26-06-0765', ors_burs_no: '2026-06-0614', payee: 'Jake Yacapin', uacs_object_code: '50207020-00', nature_of_payment: 'CA, Salary of Project Staff for May 16-31, 2026', amount: 9900.00 },
    { id: 'rcir-2', check_date: '2026-06-04', serial_no: '1002', dv_payroll_no: '26-06-0770', ors_burs_no: '2026-06-0615', payee: 'Jake Yacapin', uacs_object_code: '50212990-00', nature_of_payment: 'CA, Salary of JO Staff for May 16-31, 2026', amount: 16800.00 },
    { id: 'rcir-3', check_date: '2026-06-05', serial_no: '1003', dv_payroll_no: '26-04-0592', ors_burs_no: '2026-04-0467', payee: 'Jake Yacapin', uacs_object_code: '50206010-00', nature_of_payment: 'CA, Payroll for Student Prizes', amount: 12800.00 },
    { id: 'rcir-4', check_date: '2026-06-05', serial_no: '1004', dv_payroll_no: '26-06-0782', ors_burs_no: '2026-06-0644', payee: 'Suarez Sister Metal Arts', uacs_object_code: '50203990-00', nature_of_payment: 'Pymt., PO#26-05-265A, Service Ring for Retirees', amount: 91000.00 },
    { id: 'rcir-5', check_date: '2026-06-13', serial_no: '1005', dv_payroll_no: '26-06-0778', ors_burs_no: '2026-06-0631', payee: 'Jake Yacapin', uacs_object_code: '50207020-00', nature_of_payment: 'CA, Payment for Farm Tractor Operator for Soybean Project', amount: 13500.00 },
    { id: 'rcir-6', check_date: '2026-06-13', serial_no: '1006', dv_payroll_no: '26-06-0781', ors_burs_no: '2026-06-0623', payee: 'Bora bora Resort', uacs_object_code: '50203990-00', nature_of_payment: 'Pymt., PO#26-03-102, Catering Services', amount: 104400.00 },
    { id: 'rcir-7', check_date: '2026-06-13', serial_no: '1007', dv_payroll_no: '26-06-0793', ors_burs_no: '2026-06-0652', payee: 'Emcorrect, Inc.', uacs_object_code: '50207020-00', nature_of_payment: 'Pymt. PO#26-05-220, Refrigerator Inverter', amount: 41200.00 },
    { id: 'rcir-8', check_date: '2026-06-13', serial_no: '1008', dv_payroll_no: '26-06-0780', ors_burs_no: '2026-06-0622', payee: 'U and I Catering Services', uacs_object_code: '50203990-00', nature_of_payment: 'Pymt., PO#26-05-263, Catering Services for TESDA Visit', amount: 2000.00 },
    { id: 'rcir-9', check_date: '2026-06-13', serial_no: '1009', dv_payroll_no: '26-06-0783', ors_burs_no: '2026-06-0624', payee: 'U and I Catering Services', uacs_object_code: '50203990-00', nature_of_payment: "Pymt., PO#26-03-107, Catering Services for 2026 Women's Month", amount: 4300.00 },
    { id: 'rcir-10', check_date: '2026-06-18', serial_no: '1010', dv_payroll_no: '26-06-0816', ors_burs_no: '2026-06-0667', payee: 'Jake Yacapin', uacs_object_code: '50207020-00', nature_of_payment: 'CA, Estrablishment of solar panel mounting structure', amount: 27600.00 },
    { id: 'rcir-11', check_date: '2026-06-18', serial_no: '1011', dv_payroll_no: '26-06-0801', ors_burs_no: '2026-06-0669', payee: 'Landbank of the Philippines', uacs_object_code: '', nature_of_payment: 'Remitt., LBP Loan for June 2026', amount: 1207200.00 },
    { id: 'rcir-12', check_date: '2026-06-18', serial_no: '1012', dv_payroll_no: '26-06-0809', ors_burs_no: '2026-06-0641', payee: 'PHIC', uacs_object_code: '', nature_of_payment: 'Remitt., Newly Hired Personnel for Dec. 2024 - Apr. 2026', amount: 58500.00 },
    { id: 'rcir-13', check_date: '2026-06-18', serial_no: '1013', dv_payroll_no: '26-06-0834', ors_burs_no: '2026-06-0675', payee: 'SK Auto Parts Trading', uacs_object_code: '50213060-01', nature_of_payment: 'Pymt., PO#26-04-151, Engine Parts', amount: 20100.00 },
    { id: 'rcir-14', check_date: '2026-06-18', serial_no: '1014', dv_payroll_no: '26-06-0787', ors_burs_no: '2026-06-0606', payee: 'U and I Catering Services', uacs_object_code: '50203990-00', nature_of_payment: "Pymt., PO#26-03-106, Catering Services for 2026 Women's Month", amount: 42800.00 },
    { id: 'rcir-15', check_date: '2026-06-20', serial_no: '1015', dv_payroll_no: '26-06-0864', ors_burs_no: '2026-06-0695', payee: 'Jake Yacapin', uacs_object_code: '50207020-00', nature_of_payment: 'CA, Salary of Project Staff for June 1 - 15, 2026', amount: 10600.00 },
    { id: 'rcir-16', check_date: '2026-06-20', serial_no: '1016', dv_payroll_no: '26-06-0876', ors_burs_no: '2026-05-0604', payee: 'Jake Yacapin', uacs_object_code: '50216010-00', nature_of_payment: 'CA, Labor and wagees of Student Assistant', amount: 3900.00 },
    { id: 'rcir-17', check_date: '2026-06-20', serial_no: '1017', dv_payroll_no: '26-06-0867', ors_burs_no: '2026-06-0700', payee: 'Jake Yacapin', uacs_object_code: '50212990-00', nature_of_payment: 'CA, Salary of JO Staff for June 1 - 15, 2026', amount: 5400.00 },
    { id: 'rcir-18', check_date: '2026-06-20', serial_no: '1018', dv_payroll_no: '26-06-0838', ors_burs_no: '2026-06-0701', payee: 'HDMF', uacs_object_code: '', nature_of_payment: 'Remitt., Premiums and Loan Payment of JO Staff for April 2026', amount: 10700.00 }
  ],
  certifier_name: 'ATTY. GERALDINE M. TAN, CPA',
  certifier_position: 'Chief Accountant / Head of Accounting Division'
};

function resolveUacsAccountMeta(row: CheckIssuedRow): { accountTitle: string; uacsCode: string } {
  const code = (row.uacs_object_code || '').trim();
  const nature = (row.nature_of_payment || '').toLowerCase();
  const payee = (row.payee || '').toLowerCase();

  if (code === '50207020-00') {
    return {
      accountTitle: 'Research, Exploration and Development Expenses',
      uacsCode: '5-02-07-020'
    };
  }
  if (code === '50212990-00') {
    return { accountTitle: 'Other General Services', uacsCode: '5-02-12-990' };
  }
  if (code === '50206010-00') {
    return { accountTitle: 'Awards/Rewards Expenses', uacsCode: '5-02-06-010' };
  }
  if (code === '50203990-00') {
    return { accountTitle: 'Other Supplies and Materials Expenses', uacsCode: '5-02-03-990' };
  }
  if (code === '50213060-01') {
    return {
      accountTitle: 'Repairs and Maintenance - Transportation Equipment',
      uacsCode: '5-02-13-060'
    };
  }
  if (code === '50216010-00') {
    return { accountTitle: 'Labor and Wages', uacsCode: '5-02-16-010' };
  }
  if (payee.includes('phic')) {
    return { accountTitle: 'Due to PhilHealth', uacsCode: '2-02-01-040' };
  }
  if (payee.includes('hdmf')) {
    return { accountTitle: 'Due to Pag-IBIG', uacsCode: '2-02-01-030' };
  }
  if (payee.includes('landbank') || nature.includes('lbp loan')) {
    return { accountTitle: 'Other Payables (LBP Loan Remittance)', uacsCode: '2-99-99-990' };
  }

  return {
    accountTitle: nature.startsWith('ca,')
      ? 'Advances for Operating Expenses / Payroll'
      : 'Accounts Payable',
    uacsCode: code || '2-01-01-010'
  };
}

export function buildDisbursementVoucherFromRciRow(
  row: CheckIssuedRow,
  rciHeader?: Partial<ReportOfChecksIssued>,
  dvNoOverride?: string
): DisbursementVoucher {
  const amount = Number(row.amount) || 0;
  const { accountTitle, uacsCode } = resolveUacsAccountMeta(row);
  const entityName =
    (rciHeader?.entity_name || '').trim() ||
    INITIAL_REPORT_OF_CHECKS_ISSUED.entity_name ||
    'Agusan del Sur State University';
  const fundCluster =
    rciHeader?.fund_cluster || INITIAL_REPORT_OF_CHECKS_ISSUED.fund_cluster;
  const bankAcct =
    rciHeader?.bank_name_account_no ||
    INITIAL_REPORT_OF_CHECKS_ISSUED.bank_name_account_no;
  const reportNo =
    rciHeader?.report_no || INITIAL_REPORT_OF_CHECKS_ISSUED.report_no;
  const dvNo = dvNoOverride || row.dv_payroll_no || `DV-${row.serial_no || 'NEW'}`;

  return {
    id: crypto.randomUUID(),
    entity_name: entityName,
    fund_cluster: fundCluster,
    date: row.check_date || new Date().toISOString().split('T')[0],
    dv_no: dvNo,
    mode_of_payment: 'MDS Check',
    mode_of_payment_other: '',
    payee: row.payee || '',
    tin_employee_no: row.uacs_object_code || 'RCI-BATCH-2026',
    ors_burs_no: row.ors_burs_no || '',
    address: `Report of Checks Issued No. ${reportNo} · Check Serial No. ${row.serial_no}`,
    particulars: [
      {
        id: crypto.randomUUID(),
        particulars: `${row.nature_of_payment}\n\nCheck Serial No.: ${row.serial_no} | Check Date: ${row.check_date}\nORS/BURS No.: ${row.ors_burs_no || 'N/A'} | UACS Object Code: ${row.uacs_object_code || 'Remittance'}`,
        responsibility_center: 'ADM-FIN-2026',
        mfo_pap: '301001000',
        amount
      }
    ],
    amount_due: amount,
    certified_supervisor_name: 'ENGR. ROBERTO V. BAUTISTA, PECE',
    certified_supervisor_designation: 'Department Head / Project Supervisor',
    accounting_entries: [
      {
        id: crypto.randomUUID(),
        account_title: accountTitle,
        uacs_code: row.uacs_object_code || uacsCode,
        debit: amount,
        credit: 0
      },
      {
        id: crypto.randomUUID(),
        account_title: 'Cash - Modified Disbursement System (MDS), Regular',
        uacs_code: '1-01-04-040',
        debit: 0,
        credit: amount
      }
    ],
    cert_cash_available: true,
    cert_subject_ada: false,
    cert_docs_complete: true,
    accounting_officer_name:
      rciHeader?.certifier_name || 'ATTY. GERALDINE M. TAN, CPA',
    accounting_officer_position:
      rciHeader?.certifier_position || 'Chief Accountant / Head of Accounting Division',
    accounting_date: row.check_date || '',
    agency_head_name: 'DR. MARIA CORAZON L. DELA CRUZ',
    agency_head_position: 'University President / Head of Procuring Entity',
    approval_date: row.check_date || '',
    check_ada_no: row.serial_no || '',
    check_date: row.check_date || '',
    bank_name_account_no: `MDS Account No. ${bankAcct}`,
    jev_no: `JEV-${row.dv_payroll_no || row.serial_no}`,
    recipient_name: row.payee || '',
    receipt_date: row.check_date || '',
    official_receipt_no_date: `Check Serial No. ${row.serial_no} (${row.check_date})`,
    is_locked: false
  };
}

export const DV_RCI_EXAMPLE_ROWS: CheckIssuedRow[] =
  INITIAL_REPORT_OF_CHECKS_ISSUED.rows;

export const PO_RCI_EXAMPLE_ROWS: CheckIssuedRow[] =
  INITIAL_REPORT_OF_CHECKS_ISSUED.rows.filter((r) => /PO#/i.test(r.nature_of_payment));

export const CA_RCI_EXAMPLE_ROWS: CheckIssuedRow[] =
  INITIAL_REPORT_OF_CHECKS_ISSUED.rows.filter((r) => /^CA,/i.test(r.nature_of_payment.trim()));

function extractPoNumberFromNature(row: CheckIssuedRow): string {
  const match = row.nature_of_payment.match(/PO#([A-Za-z0-9-]+)/i);
  return match ? match[1] : `PO-${row.dv_payroll_no}`;
}

function extractCleanDescriptionFromNature(row: CheckIssuedRow): string {
  return row.nature_of_payment
    .replace(/^Pymt\.?,?\s*/i, '')
    .replace(/^CA,\s*/i, '')
    .replace(/PO#[A-Za-z0-9-]+,?\s*/i, '')
    .trim();
}

export function buildPurchaseRequestFromRciRow(row: CheckIssuedRow): PurchaseRequest {
  const poNo = extractPoNumberFromNature(row);
  const desc = extractCleanDescriptionFromNature(row) || row.nature_of_payment;
  const amount = Number(row.amount) || 0;
  return {
    ...INITIAL_PURCHASE_REQUEST,
    id: crypto.randomUUID(),
    entity_name: INITIAL_REPORT_OF_CHECKS_ISSUED.entity_name,
    fund_cluster: INITIAL_REPORT_OF_CHECKS_ISSUED.fund_cluster,
    pr_no: `PR-${poNo}`,
    date: row.check_date || INITIAL_PURCHASE_REQUEST.date,
    responsibility_center_code: row.uacs_object_code || '50203990-00',
    purpose: `${desc} for ${row.payee} under PO#${poNo}, ORS/BURS No. ${row.ors_burs_no}, DV No. ${row.dv_payroll_no}, and Check #${row.serial_no}.`,
    items: [
      {
        id: crypto.randomUUID(),
        stock_property_no: `PO#${poNo}`,
        unit: 'lot',
        item_description: `${desc} (${row.payee})`,
        quantity: 1,
        unit_cost: amount,
        total_cost: amount
      }
    ],
    is_locked: false
  };
}

export function buildPurchaseOrderFromRciRow(row: CheckIssuedRow): PurchaseOrder {
  const poNo = extractPoNumberFromNature(row);
  const desc = extractCleanDescriptionFromNature(row) || row.nature_of_payment;
  const amount = Number(row.amount) || 0;
  const matchedSupplier = SEED_SUPPLIERS.find(
    (s) => s.name.toLowerCase() === (row.payee || '').trim().toLowerCase()
  );
  return {
    ...INITIAL_PURCHASE_ORDER,
    id: crypto.randomUUID(),
    entity_name: INITIAL_REPORT_OF_CHECKS_ISSUED.entity_name,
    fund_cluster: INITIAL_REPORT_OF_CHECKS_ISSUED.fund_cluster,
    supplier_id: matchedSupplier?.id,
    supplier_name: row.payee || '',
    supplier_address:
      matchedSupplier?.address ||
      `RCI Report No. ${INITIAL_REPORT_OF_CHECKS_ISSUED.report_no} · MDS Acct ${INITIAL_REPORT_OF_CHECKS_ISSUED.bank_name_account_no}`,
    supplier_tin: matchedSupplier?.tin || row.uacs_object_code || '000-000-000-000',
    po_no: poNo,
    date: row.check_date || INITIAL_PURCHASE_ORDER.date,
    date_of_delivery: row.check_date || INITIAL_PURCHASE_ORDER.date_of_delivery,
    items: [
      {
        id: crypto.randomUUID(),
        stock_property_no: row.uacs_object_code || `PO#${poNo}`,
        unit: 'lot',
        description: desc,
        quantity: 1,
        unit_cost: amount,
        amount
      }
    ],
    total_amount_in_words: numberToWordsPesos(amount),
    conforme_name: `${(row.payee || 'SUPPLIER').toUpperCase()} (AUTHORIZED REPRESENTATIVE)`,
    conforme_date: row.check_date || INITIAL_PURCHASE_ORDER.conforme_date,
    ors_burs_no: row.ors_burs_no || '',
    ors_burs_date: row.check_date || INITIAL_PURCHASE_ORDER.ors_burs_date,
    ors_burs_amount: amount,
    is_locked: false
  };
}

export function buildJournalEntryVoucherFromRciRow(row: CheckIssuedRow): JournalEntryVoucher {
  const amount = Number(row.amount) || 0;
  const { accountTitle, uacsCode } = resolveUacsAccountMeta(row);
  return {
    ...INITIAL_JOURNAL_ENTRY_VOUCHER,
    id: crypto.randomUUID(),
    entity_name: INITIAL_REPORT_OF_CHECKS_ISSUED.entity_name,
    fund_cluster: INITIAL_REPORT_OF_CHECKS_ISSUED.fund_cluster,
    jev_no: `JEV-${row.dv_payroll_no || row.serial_no}`,
    date: row.check_date || INITIAL_JOURNAL_ENTRY_VOUCHER.date,
    entries: [
      {
        id: crypto.randomUUID(),
        responsibility_center: row.uacs_object_code || 'ADM-FIN-2026',
        accounts_explanation: `${accountTitle}\n  (${row.nature_of_payment} — ${row.payee}; DV No. ${row.dv_payroll_no}; ORS ${row.ors_burs_no})`,
        uacs_object_code: row.uacs_object_code || uacsCode,
        debit: amount,
        credit: 0
      },
      {
        id: crypto.randomUUID(),
        responsibility_center: 'ADM-FIN-2026',
        accounts_explanation: `Cash - Modified Disbursement System (MDS), Regular\n  Check Serial No. ${row.serial_no} issued (Bank Acct: ${INITIAL_REPORT_OF_CHECKS_ISSUED.bank_name_account_no})`,
        uacs_object_code: '1-01-04-040',
        debit: 0,
        credit: amount
      }
    ],
    is_locked: false
  };
}

export function buildLiquidationReportFromRciRow(row: CheckIssuedRow): LiquidationReport {
  const amount = Number(row.amount) || 0;
  const desc = extractCleanDescriptionFromNature(row) || row.nature_of_payment;
  return {
    ...INITIAL_LIQUIDATION_REPORT,
    id: crypto.randomUUID(),
    entity_name: INITIAL_REPORT_OF_CHECKS_ISSUED.entity_name,
    fund_cluster: INITIAL_REPORT_OF_CHECKS_ISSUED.fund_cluster,
    serial_no: `LR-${row.dv_payroll_no || row.serial_no}`,
    date: row.check_date || INITIAL_LIQUIDATION_REPORT.date,
    period_covered: INITIAL_REPORT_OF_CHECKS_ISSUED.period_covered,
    responsibility_center_code: row.uacs_object_code || '50207020-00',
    particulars: [
      {
        id: crypto.randomUUID(),
        particulars: `${desc} (Cash Advance per DV ${row.dv_payroll_no} · Check #${row.serial_no} · ORS ${row.ors_burs_no})`,
        amount
      }
    ],
    cash_advance_dv_no: row.dv_payroll_no || '',
    cash_advance_dv_date: row.check_date || '',
    cash_advance_amount: amount,
    refund_or_no: '',
    refund_or_date: '',
    refund_amount: 0,
    amount_reimbursed: 0,
    claimant_name: (row.payee || 'JAKE YACAPIN').toUpperCase(),
    claimant_date: row.check_date || '',
    jev_no: `JEV-${row.dv_payroll_no || row.serial_no}`,
    is_locked: false
  };
}

export interface GlRciPreset {
  id: string;
  label: string;
  accountTitle: string;
  uacsCode: string;
  mode: 'uacs' | 'remittances' | 'mds_cash';
}

export const GL_RCI_ACCOUNT_PRESETS: GlRciPreset[] = [
  {
    id: 'gl-50207020',
    label: '50207020-00 · Project Staff / Inverter / Solar / Tractor (5 Checks)',
    accountTitle: 'Research, Exploration and Development Expenses',
    uacsCode: '50207020-00',
    mode: 'uacs'
  },
  {
    id: 'gl-50203990',
    label: '50203990-00 · Service Ring & Catering Services (5 Checks)',
    accountTitle: 'Other Supplies and Materials Expenses',
    uacsCode: '50203990-00',
    mode: 'uacs'
  },
  {
    id: 'gl-50212990',
    label: '50212990-00 · Salary of JO Staff — Jake Yacapin (2 Checks)',
    accountTitle: 'Other General Services',
    uacsCode: '50212990-00',
    mode: 'uacs'
  },
  {
    id: 'gl-50206010',
    label: '50206010-00 · Payroll for Student Prizes — Jake Yacapin (1 Check)',
    accountTitle: 'Awards/Rewards Expenses',
    uacsCode: '50206010-00',
    mode: 'uacs'
  },
  {
    id: 'gl-50213060',
    label: '50213060-01 · Engine Parts — SK Auto Parts Trading (1 Check)',
    accountTitle: 'Repairs and Maintenance - Transportation Equipment',
    uacsCode: '50213060-01',
    mode: 'uacs'
  },
  {
    id: 'gl-50216010',
    label: '50216010-00 · Labor and Wages of Student Assistant — Jake Yacapin (1 Check)',
    accountTitle: 'Labor and Wages',
    uacsCode: '50216010-00',
    mode: 'uacs'
  },
  {
    id: 'gl-remitt',
    label: 'Remittances · Landbank Loan, PHIC & HDMF (3 Checks)',
    accountTitle: 'Loan & Mandatory Remittances (LBP, PHIC, HDMF)',
    uacsCode: '2-02-01 / 2-99-99',
    mode: 'remittances'
  },
  {
    id: 'gl-mds-cash',
    label: '1-01-04-040 · Cash - MDS Regular (All 18 Checks = ₱1,682,700.00)',
    accountTitle: 'Cash - Modified Disbursement System (MDS), Regular',
    uacsCode: '1-01-04-040',
    mode: 'mds_cash'
  }
];

export function buildGeneralLedgerFromRciPreset(presetId: string): GeneralLedger {
  const preset =
    GL_RCI_ACCOUNT_PRESETS.find((p) => p.id === presetId) || GL_RCI_ACCOUNT_PRESETS[0];
  const allRows = INITIAL_REPORT_OF_CHECKS_ISSUED.rows;

  const matchedRows = allRows.filter((r) => {
    if (preset.mode === 'mds_cash') return true;
    if (preset.mode === 'remittances') return !r.uacs_object_code.trim();
    return r.uacs_object_code.trim() === preset.uacsCode;
  });

  let running = 0;
  const rows = matchedRows.map((r) => {
    const amt = Number(r.amount) || 0;
    const isCashCredit = preset.mode === 'mds_cash';
    running = isCashCredit ? Number((running - amt).toFixed(2)) : Number((running + amt).toFixed(2));
    return {
      id: crypto.randomUUID(),
      date: r.check_date,
      particulars: `${r.nature_of_payment} — ${r.payee} (Check #${r.serial_no} / ORS ${r.ors_burs_no})`,
      ref: `DV ${r.dv_payroll_no}`,
      debit: isCashCredit ? 0 : amt,
      credit: isCashCredit ? amt : 0,
      balance: running
    };
  });

  return {
    ...INITIAL_GENERAL_LEDGER,
    id: crypto.randomUUID(),
    account_title: preset.accountTitle,
    uacs_object_code: preset.uacsCode,
    rows,
    is_locked: false
  };
}

export const SL_RCI_PAYEE_PRESETS: string[] = Array.from(
  new Set(INITIAL_REPORT_OF_CHECKS_ISSUED.rows.map((r) => r.payee))
);

export function buildSubsidiaryLedgerFromRciPayee(payeeName: string): SubsidiaryLedger {
  const matchedRows = INITIAL_REPORT_OF_CHECKS_ISSUED.rows.filter(
    (r) => r.payee.toLowerCase() === payeeName.toLowerCase()
  );
  const effectiveRows = matchedRows.length > 0 ? matchedRows : [INITIAL_REPORT_OF_CHECKS_ISSUED.rows[0]];
  const checkList = effectiveRows.map((r) => `#${r.serial_no}`).join(', ');
  const isCashAdvance = effectiveRows.every((r) => /^CA,/i.test(r.nature_of_payment.trim()));
  const cleanCodeSlug = payeeName
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 8);

  let running = 0;
  const rows = effectiveRows.map((r) => {
    const amt = Number(r.amount) || 0;
    running = Number((running + amt).toFixed(2));
    return {
      id: crypto.randomUUID(),
      date: r.check_date,
      particulars: `${r.nature_of_payment} (Check #${r.serial_no} · ORS ${r.ors_burs_no})`,
      ref: `DV ${r.dv_payroll_no}`,
      debit: 0,
      credit: amt,
      balance: running
    };
  });

  return {
    ...INITIAL_SUBSIDIARY_LEDGER,
    id: crypto.randomUUID(),
    account_of: payeeName,
    contact_person: isCashAdvance ? `${payeeName} (Special Disbursing Officer / Claimant)` : `${payeeName} (Authorized Payee)`,
    contact_number_email: `RCI Check${effectiveRows.length > 1 ? 's' : ''} ${checkList}`,
    gl_account_code: effectiveRows[0].uacs_object_code || 'Remittance / Payable',
    sl_account_code: `SL-2026-${cleanCodeSlug}`,
    rows,
    is_locked: false
  };
}


