import React from 'react';
import {
  ShoppingCart,
  Receipt,
  CreditCard,
  BookOpen,
  Boxes,
  FileCheck
} from 'lucide-react';

export type AppendixKey =
  | 'app60'
  | 'app61'
  | 'app32'
  | 'app36'
  | 'app5'
  | 'app6'
  | 'app57'
  | 'app58'
  | 'app44'
  | 'app38';

export interface AppendixItem {
  key: AppendixKey;
  code: string;
  name: string;
  category: 'Procurement' | 'Disbursement' | 'Accounting' | 'Inventory';
  desc: string;
  icon: React.ElementType;
}

export const APPENDICES_LIST: AppendixItem[] = [
  {
    key: 'app60',
    code: 'Appendix 60',
    name: 'Purchase Request (PR)',
    category: 'Procurement',
    desc: 'End-user requisition of supplies and equipment with itemized specifications',
    icon: ShoppingCart
  },
  {
    key: 'app61',
    code: 'Appendix 61',
    name: 'Purchase Order (PO)',
    category: 'Procurement',
    desc: 'Official contract with awarded supplier containing delivery terms & ORS/BURS',
    icon: FileCheck
  },
  {
    key: 'app32',
    code: 'Appendix 32',
    name: 'Disbursement Voucher (DV)',
    category: 'Disbursement',
    desc: 'Payment processing authorization with accounting entries and check receipt',
    icon: CreditCard
  },
  {
    key: 'app44',
    code: 'Appendix 44',
    name: 'Liquidation Report (LR)',
    category: 'Disbursement',
    desc: 'Accountability report for travel and cash advance reimbursements / refunds',
    icon: Receipt
  },
  {
    key: 'app36',
    code: 'Appendix 36',
    name: 'Journal Entry Voucher (JEV)',
    category: 'Accounting',
    desc: 'Formal recording of transaction debits and credits using UACS object codes',
    icon: BookOpen
  },
  {
    key: 'app5',
    code: 'Appendix 5',
    name: 'General Ledger (GL)',
    category: 'Accounting',
    desc: 'Master ledger classifying transactions by UACS account title with running balance',
    icon: BookOpen
  },
  {
    key: 'app6',
    code: 'Appendix 6',
    name: 'Subsidiary Ledger (SL)',
    category: 'Accounting',
    desc: 'Sub-ledger tracking individual suppliers, creditors, or debtors balance',
    icon: BookOpen
  },
  {
    key: 'app57',
    code: 'Appendix 57',
    name: 'Supplies Ledger Card (SLC)',
    category: 'Inventory',
    desc: 'Accounting inventory record tracking quantities, unit costs, and total values',
    icon: Boxes
  },
  {
    key: 'app58',
    code: 'Appendix 58',
    name: 'Stock Card (SC)',
    category: 'Inventory',
    desc: 'Warehouse custodian supply card logging receipts, department issues & balances',
    icon: Boxes
  },
  {
    key: 'app38',
    code: 'Appendix 38',
    name: 'Report of Checks Issued (RCI)',
    category: 'Disbursement',
    desc: 'Summary report of checks issued for disbursement tracking and bank reconciliation',
    icon: Receipt
  }
];
