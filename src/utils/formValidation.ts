import { AppendixKey } from '../components/HeaderNav';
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

export const MAX_DB_QTY = 9_999_999_999.99; // Fits NUMERIC(12, 2) / NUMERIC(15, 2)
export const MAX_DB_AMOUNT = 9_999_999_999_999.99; // Fits NUMERIC(15, 2)

export interface ValidationIssue {
  severity: 'error' | 'warning';
  field: string;
  message: string;
}

export interface ValidationSummary {
  issues: ValidationIssue[];
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  isValid: boolean;
}

export interface AppendixFormRecords {
  prData: PurchaseRequest;
  poData: PurchaseOrder;
  dvData: DisbursementVoucher;
  jevData: JournalEntryVoucher;
  glData: GeneralLedger;
  slData: SubsidiaryLedger;
  slcData: SuppliesLedgerCard;
  scData: StockCard;
  lrData: LiquidationReport;
  rciData: ReportOfChecksIssued;
}

function isBlank(val?: string | null): boolean {
  return !val || val.trim().length === 0;
}

function toSafeNum(val: unknown): number {
  const n = typeof val === 'string' ? parseFloat(val) : Number(val);
  return Number.isFinite(n) ? n : NaN;
}

function checkNonNegativeNumber(
  issues: ValidationIssue[],
  label: string,
  raw: unknown,
  maxAbs = MAX_DB_AMOUNT,
  allowZero = true
): number {
  const n = toSafeNum(raw);
  if (!Number.isFinite(n)) {
    issues.push({
      severity: 'error',
      field: label,
      message: `${label} must be a valid number.`
    });
    return 0;
  }
  if (allowZero ? n < 0 : n <= 0) {
    issues.push({
      severity: 'error',
      field: label,
      message: allowZero
        ? `${label} cannot be negative.`
        : `${label} must be greater than 0.`
    });
  } else if (Math.abs(n) > maxAbs) {
    issues.push({
      severity: 'error',
      field: label,
      message: `${label} exceeds maximum precision (${maxAbs.toLocaleString()}).`
    });
  }
  return n;
}

function checkSignedNumber(
  issues: ValidationIssue[],
  label: string,
  raw: unknown,
  maxAbs = MAX_DB_AMOUNT
): number {
  const n = toSafeNum(raw);
  if (!Number.isFinite(n)) {
    issues.push({
      severity: 'error',
      field: label,
      message: `${label} must be a valid number.`
    });
    return 0;
  }
  if (Math.abs(n) > maxAbs) {
    issues.push({
      severity: 'error',
      field: label,
      message: `${label} exceeds maximum precision (${maxAbs.toLocaleString()}).`
    });
  }
  return n;
}

export function validateActiveAppendixDraft(
  appendix: AppendixKey,
  records: AppendixFormRecords
): ValidationSummary {
  const issues: ValidationIssue[] = [];

  switch (appendix) {
    case 'app60': {
      const pr = records.prData;
      if (isBlank(pr.entity_name)) {
        issues.push({ severity: 'error', field: 'Entity Name', message: 'Entity Name is required.' });
      }
      if (isBlank(pr.pr_no)) {
        issues.push({ severity: 'error', field: 'PR No.', message: 'PR No. is required before locking.' });
      }
      if (isBlank(pr.date)) {
        issues.push({ severity: 'error', field: 'Date', message: 'Request Date is required.' });
      }
      if (isBlank(pr.office_section)) {
        issues.push({ severity: 'error', field: 'Office/Section', message: 'Office/Section is required.' });
      }
      if (isBlank(pr.purpose)) {
        issues.push({ severity: 'error', field: 'Purpose', message: 'Purpose of request is required.' });
      }
      if (!pr.items || pr.items.length === 0) {
        issues.push({ severity: 'error', field: 'Items', message: 'At least one item line is required.' });
      } else {
        let total = 0;
        pr.items.forEach((it, idx) => {
          const n = idx + 1;
          if (isBlank(it.item_description)) {
            issues.push({
              severity: 'error',
              field: `Item #${n}`,
              message: `Item #${n} description cannot be empty.`
            });
          }
          const qty = checkNonNegativeNumber(issues, `Item #${n} Qty`, it.quantity, MAX_DB_QTY, false);
          const cost = checkNonNegativeNumber(issues, `Item #${n} Unit Cost`, it.unit_cost, MAX_DB_AMOUNT, true);
          const lineTotal = qty * cost;
          if (Math.abs(lineTotal) > MAX_DB_AMOUNT) {
            issues.push({
              severity: 'error',
              field: `Item #${n} Total`,
              message: `Item #${n} Total Cost exceeds maximum database limit.`
            });
          }
          total += lineTotal;
        });
        if (Math.abs(total) > MAX_DB_AMOUNT) {
          issues.push({
            severity: 'error',
            field: 'PR Total Cost',
            message: 'PR Total Estimated Cost exceeds maximum database limit.'
          });
        } else if (total === 0) {
          issues.push({
            severity: 'warning',
            field: 'PR Total Cost',
            message: 'Total Estimated Cost is ₱0.00 — verify unit costs if applicable.'
          });
        }
      }
      if (isBlank(pr.requested_by_name) || isBlank(pr.approved_by_name)) {
        issues.push({
          severity: 'warning',
          field: 'Signatories',
          message: 'Requested by / Approved by signatory names are still blank.'
        });
      }
      break;
    }

    case 'app61': {
      const po = records.poData;
      if (isBlank(po.entity_name)) {
        issues.push({ severity: 'error', field: 'Entity Name', message: 'Entity Name is required.' });
      }
      if (isBlank(po.po_no)) {
        issues.push({ severity: 'error', field: 'PO No.', message: 'P.O. No. is required before locking.' });
      }
      if (isBlank(po.date)) {
        issues.push({ severity: 'error', field: 'Date', message: 'P.O. Date is required.' });
      }
      if (isBlank(po.supplier_name)) {
        issues.push({ severity: 'error', field: 'Supplier', message: 'Supplier Name is required.' });
      }
      if (!po.items || po.items.length === 0) {
        issues.push({ severity: 'error', field: 'Items', message: 'At least one PO item line is required.' });
      } else {
        let total = 0;
        po.items.forEach((it, idx) => {
          const n = idx + 1;
          if (isBlank(it.description)) {
            issues.push({
              severity: 'error',
              field: `Item #${n}`,
              message: `Item #${n} description cannot be empty.`
            });
          }
          const qty = checkNonNegativeNumber(issues, `Item #${n} Qty`, it.quantity, MAX_DB_QTY, false);
          const cost = checkNonNegativeNumber(issues, `Item #${n} Unit Cost`, it.unit_cost, MAX_DB_AMOUNT, true);
          const lineTotal = qty * cost;
          if (Math.abs(lineTotal) > MAX_DB_AMOUNT) {
            issues.push({
              severity: 'error',
              field: `Item #${n} Amount`,
              message: `Item #${n} Amount exceeds maximum database limit.`
            });
          }
          total += lineTotal;
        });
        if (Math.abs(total) > MAX_DB_AMOUNT) {
          issues.push({
            severity: 'error',
            field: 'PO Total Amount',
            message: 'PO Total Amount exceeds maximum database limit.'
          });
        }
      }
      checkNonNegativeNumber(issues, 'ORS/BURS Amount', po.ors_burs_amount || 0, MAX_DB_AMOUNT, true);
      if (isBlank(po.authorized_official_name) || isBlank(po.funds_available_name)) {
        issues.push({
          severity: 'warning',
          field: 'Signatories',
          message: 'Authorized Official or Chief Accountant name is blank.'
        });
      }
      break;
    }

    case 'app32': {
      const dv = records.dvData;
      if (isBlank(dv.entity_name)) {
        issues.push({ severity: 'error', field: 'Entity Name', message: 'Entity Name is required.' });
      }
      if (isBlank(dv.dv_no)) {
        issues.push({ severity: 'error', field: 'DV No.', message: 'DV No. is required before locking.' });
      }
      if (isBlank(dv.date)) {
        issues.push({ severity: 'error', field: 'Date', message: 'DV Date is required.' });
      }
      if (isBlank(dv.payee)) {
        issues.push({ severity: 'error', field: 'Payee', message: 'Payee name is required.' });
      }
      if (!dv.particulars || dv.particulars.length === 0) {
        issues.push({ severity: 'error', field: 'Particulars', message: 'At least one particular line is required.' });
      } else {
        let total = 0;
        dv.particulars.forEach((p, idx) => {
          const n = idx + 1;
          if (isBlank(p.particulars)) {
            issues.push({
              severity: 'error',
              field: `Particular #${n}`,
              message: `Particular #${n} description cannot be empty.`
            });
          }
          total += checkNonNegativeNumber(issues, `Particular #${n} Amount`, p.amount, MAX_DB_AMOUNT, true);
        });
        if (Math.abs(total) > MAX_DB_AMOUNT) {
          issues.push({
            severity: 'error',
            field: 'Amount Due',
            message: 'Total Amount Due exceeds maximum database limit.'
          });
        } else if (total === 0) {
          issues.push({
            severity: 'warning',
            field: 'Amount Due',
            message: 'Total Amount Due is ₱0.00.'
          });
        }
      }
      let totalDebit = 0;
      let totalCredit = 0;
      (dv.accounting_entries || []).forEach((e, idx) => {
        const n = idx + 1;
        totalDebit += checkNonNegativeNumber(issues, `Entry #${n} Debit`, e.debit, MAX_DB_AMOUNT, true);
        totalCredit += checkNonNegativeNumber(issues, `Entry #${n} Credit`, e.credit, MAX_DB_AMOUNT, true);
      });
      if ((totalDebit > 0 || totalCredit > 0) && Math.abs(totalDebit - totalCredit) >= 0.01) {
        issues.push({
          severity: 'warning',
          field: 'Accounting Entry',
          message: 'Section B Debit and Credit totals are currently unbalanced.'
        });
      }
      break;
    }

    case 'app36': {
      const jev = records.jevData;
      if (isBlank(jev.entity_name)) {
        issues.push({ severity: 'error', field: 'Entity Name', message: 'Entity Name is required.' });
      }
      if (isBlank(jev.jev_no)) {
        issues.push({ severity: 'error', field: 'JEV No.', message: 'JEV No. is required before locking.' });
      }
      if (isBlank(jev.date)) {
        issues.push({ severity: 'error', field: 'Date', message: 'JEV Date is required.' });
      }
      if (!jev.entries || jev.entries.length === 0) {
        issues.push({ severity: 'error', field: 'Entries', message: 'At least one accounting entry is required.' });
      } else {
        let totalDebit = 0;
        let totalCredit = 0;
        jev.entries.forEach((e, idx) => {
          const n = idx + 1;
          if (isBlank(e.accounts_explanation)) {
            issues.push({
              severity: 'error',
              field: `Entry #${n}`,
              message: `Entry #${n} Accounts & Explanation cannot be empty.`
            });
          }
          totalDebit += checkNonNegativeNumber(issues, `Entry #${n} Debit`, e.debit, MAX_DB_AMOUNT, true);
          totalCredit += checkNonNegativeNumber(issues, `Entry #${n} Credit`, e.credit, MAX_DB_AMOUNT, true);
        });
        if (Math.abs(totalDebit) > MAX_DB_AMOUNT || Math.abs(totalCredit) > MAX_DB_AMOUNT) {
          issues.push({
            severity: 'error',
            field: 'JEV Totals',
            message: 'Total Debit or Credit exceeds maximum database limit.'
          });
        } else if (Math.abs(totalDebit - totalCredit) >= 0.01) {
          issues.push({
            severity: 'error',
            field: 'Journal Balance',
            message: 'JEV Total Debits must equal Total Credits before locking.'
          });
        } else if (totalDebit === 0) {
          issues.push({
            severity: 'warning',
            field: 'JEV Totals',
            message: 'Total Debit and Credit are ₱0.00.'
          });
        }
      }
      break;
    }

    case 'app5': {
      const gl = records.glData;
      if (isBlank(gl.entity_name)) {
        issues.push({ severity: 'error', field: 'Entity Name', message: 'Entity Name is required.' });
      }
      if (isBlank(gl.account_title)) {
        issues.push({ severity: 'error', field: 'Account Title', message: 'Account Title is required.' });
      }
      if (isBlank(gl.uacs_object_code)) {
        issues.push({ severity: 'error', field: 'UACS Code', message: 'UACS Code is required.' });
      }
      if (!gl.rows || gl.rows.length === 0) {
        issues.push({ severity: 'error', field: 'Ledger Rows', message: 'At least one posting row is required.' });
      } else {
        gl.rows.forEach((r, idx) => {
          const n = idx + 1;
          if (isBlank(r.date)) {
            issues.push({ severity: 'error', field: `Row #${n} Date`, message: `Row #${n} date is required.` });
          }
          if (isBlank(r.particulars)) {
            issues.push({ severity: 'error', field: `Row #${n} Particulars`, message: `Row #${n} particulars cannot be empty.` });
          }
          checkNonNegativeNumber(issues, `Row #${n} Debit`, r.debit, MAX_DB_AMOUNT, true);
          checkNonNegativeNumber(issues, `Row #${n} Credit`, r.credit, MAX_DB_AMOUNT, true);
          checkSignedNumber(issues, `Row #${n} Balance`, r.balance, MAX_DB_AMOUNT);
        });
      }
      break;
    }

    case 'app6': {
      const sl = records.slData;
      if (isBlank(sl.entity_name)) {
        issues.push({ severity: 'error', field: 'Entity Name', message: 'Entity Name is required.' });
      }
      if (isBlank(sl.account_of)) {
        issues.push({ severity: 'error', field: 'Account of', message: 'Account Name (Account of) is required.' });
      }
      if (isBlank(sl.gl_account_code) || isBlank(sl.sl_account_code)) {
        issues.push({
          severity: 'error',
          field: 'Account Codes',
          message: 'Both GL and SL Account Codes are required.'
        });
      }
      if (!sl.rows || sl.rows.length === 0) {
        issues.push({ severity: 'error', field: 'Ledger Rows', message: 'At least one subsidiary row is required.' });
      } else {
        sl.rows.forEach((r, idx) => {
          const n = idx + 1;
          if (isBlank(r.date)) {
            issues.push({ severity: 'error', field: `Row #${n} Date`, message: `Row #${n} date is required.` });
          }
          if (isBlank(r.particulars)) {
            issues.push({ severity: 'error', field: `Row #${n} Particulars`, message: `Row #${n} particulars cannot be empty.` });
          }
          checkNonNegativeNumber(issues, `Row #${n} Debit`, r.debit, MAX_DB_AMOUNT, true);
          checkNonNegativeNumber(issues, `Row #${n} Credit`, r.credit, MAX_DB_AMOUNT, true);
          checkSignedNumber(issues, `Row #${n} Balance`, r.balance, MAX_DB_AMOUNT);
        });
      }
      break;
    }

    case 'app57': {
      const slc = records.slcData;
      if (isBlank(slc.entity_name)) {
        issues.push({ severity: 'error', field: 'Entity Name', message: 'Entity Name is required.' });
      }
      if (isBlank(slc.item)) {
        issues.push({ severity: 'error', field: 'Item', message: 'Item name is required.' });
      }
      if (isBlank(slc.item_code)) {
        issues.push({ severity: 'error', field: 'Item Code', message: 'Item Code is required.' });
      }
      if (isBlank(slc.unit_of_measurement)) {
        issues.push({ severity: 'error', field: 'Unit of Measure', message: 'Unit of Measurement is required.' });
      }
      checkNonNegativeNumber(issues, 'Re-order Point', slc.reorder_point, MAX_DB_QTY, true);
      if (!slc.rows || slc.rows.length === 0) {
        issues.push({ severity: 'error', field: 'Ledger Rows', message: 'At least one transaction row is required.' });
      } else {
        slc.rows.forEach((r, idx) => {
          const n = idx + 1;
          if (isBlank(r.date)) {
            issues.push({ severity: 'error', field: `Row #${n} Date`, message: `Row #${n} date is required.` });
          }
          const rQty = checkNonNegativeNumber(issues, `Row #${n} Receipt Qty`, r.receipt_qty, MAX_DB_QTY, true);
          const rCost = checkNonNegativeNumber(issues, `Row #${n} Receipt Unit Cost`, r.receipt_unit_cost, MAX_DB_AMOUNT, true);
          const iQty = checkNonNegativeNumber(issues, `Row #${n} Issue Qty`, r.issue_qty, MAX_DB_QTY, true);
          const iCost = checkNonNegativeNumber(issues, `Row #${n} Issue Unit Cost`, r.issue_unit_cost, MAX_DB_AMOUNT, true);
          const bQty = checkSignedNumber(issues, `Row #${n} Balance Qty`, r.balance_qty, MAX_DB_QTY);
          const bCost = checkNonNegativeNumber(issues, `Row #${n} Balance Unit Cost`, r.balance_unit_cost, MAX_DB_AMOUNT, true);
          if (Math.abs(rQty * rCost) > MAX_DB_AMOUNT || Math.abs(iQty * iCost) > MAX_DB_AMOUNT || Math.abs(bQty * bCost) > MAX_DB_AMOUNT) {
            issues.push({
              severity: 'error',
              field: `Row #${n} Total Cost`,
              message: `Row #${n} computed total cost exceeds maximum database limit.`
            });
          }
        });
      }
      break;
    }

    case 'app58': {
      const sc = records.scData;
      if (isBlank(sc.entity_name)) {
        issues.push({ severity: 'error', field: 'Entity Name', message: 'Entity Name is required.' });
      }
      if (isBlank(sc.item)) {
        issues.push({ severity: 'error', field: 'Item', message: 'Item name is required.' });
      }
      if (isBlank(sc.stock_no)) {
        issues.push({ severity: 'error', field: 'Stock No.', message: 'Stock No. is required.' });
      }
      if (isBlank(sc.unit_of_measurement)) {
        issues.push({ severity: 'error', field: 'Unit of Measure', message: 'Unit of Measurement is required.' });
      }
      checkNonNegativeNumber(issues, 'Re-order Point', sc.reorder_point, MAX_DB_QTY, true);
      if (!sc.rows || sc.rows.length === 0) {
        issues.push({ severity: 'error', field: 'Stock Rows', message: 'At least one stock movement row is required.' });
      } else {
        sc.rows.forEach((r, idx) => {
          const n = idx + 1;
          if (isBlank(r.date)) {
            issues.push({ severity: 'error', field: `Row #${n} Date`, message: `Row #${n} date is required.` });
          }
          checkNonNegativeNumber(issues, `Row #${n} Receipt Qty`, r.receipt_qty, MAX_DB_QTY, true);
          checkNonNegativeNumber(issues, `Row #${n} Issue Qty`, r.issue_qty, MAX_DB_QTY, true);
          checkSignedNumber(issues, `Row #${n} Balance Qty`, r.balance_qty, MAX_DB_QTY);
        });
      }
      break;
    }

    case 'app44': {
      const lr = records.lrData;
      if (isBlank(lr.entity_name)) {
        issues.push({ severity: 'error', field: 'Entity Name', message: 'Entity Name is required.' });
      }
      if (isBlank(lr.serial_no)) {
        issues.push({ severity: 'error', field: 'Serial No.', message: 'Serial No. is required before locking.' });
      }
      if (isBlank(lr.date)) {
        issues.push({ severity: 'error', field: 'Date', message: 'Report Date is required.' });
      }
      if (isBlank(lr.claimant_name)) {
        issues.push({ severity: 'error', field: 'Claimant', message: 'Claimant Name is required.' });
      }
      if (!lr.particulars || lr.particulars.length === 0) {
        issues.push({ severity: 'error', field: 'Particulars', message: 'At least one expense particular is required.' });
      } else {
        let totalSpent = 0;
        lr.particulars.forEach((p, idx) => {
          const n = idx + 1;
          if (isBlank(p.particulars)) {
            issues.push({
              severity: 'error',
              field: `Particular #${n}`,
              message: `Particular #${n} description cannot be empty.`
            });
          }
          totalSpent += checkNonNegativeNumber(issues, `Particular #${n} Amount`, p.amount, MAX_DB_AMOUNT, true);
        });
        if (Math.abs(totalSpent) > MAX_DB_AMOUNT) {
          issues.push({
            severity: 'error',
            field: 'Total Amount Spent',
            message: 'Total Amount Spent exceeds maximum database limit.'
          });
        }
      }
      checkNonNegativeNumber(issues, 'Cash Advance Amount', lr.cash_advance_amount, MAX_DB_AMOUNT, true);
      checkNonNegativeNumber(issues, 'Refund Amount', lr.refund_amount, MAX_DB_AMOUNT, true);
      checkNonNegativeNumber(issues, 'Amount Reimbursed', lr.amount_reimbursed, MAX_DB_AMOUNT, true);
      break;
    }

    case 'app38': {
      const rci = records.rciData;
      if (isBlank(rci.entity_name)) {
        issues.push({ severity: 'error', field: 'Entity Name', message: 'Entity Name is required.' });
      }
      if (isBlank(rci.report_no)) {
        issues.push({ severity: 'error', field: 'Report No.', message: 'Report No. is required before locking.' });
      }
      if (!rci.rows || rci.rows.length === 0) {
        issues.push({ severity: 'error', field: 'Check Rows', message: 'At least one check entry is required.' });
      } else {
        rci.rows.forEach((r, idx) => {
          const n = idx + 1;
          if (isBlank(r.check_date)) {
            issues.push({ severity: 'error', field: `Check #${n} Date`, message: `Check #${n} date is required.` });
          }
          if (isBlank(r.serial_no)) {
            issues.push({ severity: 'error', field: `Check #${n} Serial No.`, message: `Check #${n} Serial No. is required.` });
          }
          if (isBlank(r.payee)) {
            issues.push({ severity: 'error', field: `Check #${n} Payee`, message: `Check #${n} Payee is required.` });
          }
          checkNonNegativeNumber(issues, `Check #${n} Amount`, r.amount, MAX_DB_AMOUNT, false);
        });
      }
      if (isBlank(rci.certifier_name)) {
        issues.push({
          severity: 'warning',
          field: 'Certifier',
          message: 'Certifier name is blank.'
        });
      }
      break;
    }
  }

  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');

  return {
    issues,
    errors,
    warnings,
    isValid: errors.length === 0
  };
}

/**
 * Validates a single record for a specific appendix using the same compliance
 * rules as the active form workspace (used by Draft History & pre-commit checks).
 */
export function validateSingleAppendixRecord(
  appendix: AppendixKey,
  record: unknown
): ValidationSummary {
  const placeholder = record as any;
  const bundle: AppendixFormRecords = {
    prData: placeholder,
    poData: placeholder,
    dvData: placeholder,
    jevData: placeholder,
    glData: placeholder,
    slData: placeholder,
    slcData: placeholder,
    scData: placeholder,
    lrData: placeholder,
    rciData: placeholder
  };
  return validateActiveAppendixDraft(appendix, bundle);
}
