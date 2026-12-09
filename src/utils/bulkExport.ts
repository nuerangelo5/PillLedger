import JSZip from 'jszip';
import {
  isSupabaseConfigured,
  fetchPurchaseRequestsFromSupabase,
  fetchPurchaseOrdersFromSupabase,
  fetchDisbursementVouchersFromSupabase,
  fetchJournalEntryVouchersFromSupabase,
  fetchGeneralLedgersFromSupabase,
  fetchSubsidiaryLedgersFromSupabase,
  fetchSuppliesLedgerCardsFromSupabase,
  fetchStockCardsFromSupabase,
  fetchLiquidationReportsFromSupabase,
  fetchReportOfChecksIssuedFromSupabase,
  fetchAuditLogsFromSupabase
} from './supabaseClient';

export interface BulkExportSummary {
  filename: string;
  totalRecords: number;
  totalAuditLogs: number;
  appendixCounts: {
    appendixCode: string;
    appendixName: string;
    tableName: string;
    count: number;
  }[];
}

function sanitizeFilename(value: string, fallback: string): string {
  const cleaned = (value || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}

export async function exportCommittedGamArchiveZip(): Promise<BulkExportSummary> {
  const [
    prs,
    pos,
    dvs,
    jevs,
    gls,
    sls,
    slcs,
    scs,
    lrs,
    rcis,
    auditLogs
  ] = await Promise.all([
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

  const collections: {
    appendixCode: string;
    appendixName: string;
    tableName: string;
    folderName: string;
    records: any[];
    getRefNo: (rec: any) => string;
  }[] = [
    {
      appendixCode: 'Appendix 60',
      appendixName: 'Purchase Request (PR)',
      tableName: 'purchase_requests',
      folderName: 'appendix-60_purchase_requests',
      records: prs,
      getRefNo: (r) => r.pr_no || 'PR'
    },
    {
      appendixCode: 'Appendix 61',
      appendixName: 'Purchase Order (PO)',
      tableName: 'purchase_orders',
      folderName: 'appendix-61_purchase_orders',
      records: pos,
      getRefNo: (r) => r.po_no || 'PO'
    },
    {
      appendixCode: 'Appendix 32',
      appendixName: 'Disbursement Voucher (DV)',
      tableName: 'disbursement_vouchers',
      folderName: 'appendix-32_disbursement_vouchers',
      records: dvs,
      getRefNo: (r) => r.dv_no || 'DV'
    },
    {
      appendixCode: 'Appendix 38',
      appendixName: 'Report of Checks Issued (RCI)',
      tableName: 'report_of_checks_issued',
      folderName: 'appendix-38_report_of_checks_issued',
      records: rcis,
      getRefNo: (r) => r.report_no || 'RCI'
    },
    {
      appendixCode: 'Appendix 44',
      appendixName: 'Liquidation Report (LR)',
      tableName: 'liquidation_reports',
      folderName: 'appendix-44_liquidation_reports',
      records: lrs,
      getRefNo: (r) => r.serial_no || 'LR'
    },
    {
      appendixCode: 'Appendix 36',
      appendixName: 'Journal Entry Voucher (JEV)',
      tableName: 'journal_entry_vouchers',
      folderName: 'appendix-36_journal_entry_vouchers',
      records: jevs,
      getRefNo: (r) => r.jev_no || 'JEV'
    },
    {
      appendixCode: 'Appendix 5',
      appendixName: 'General Ledger (GL)',
      tableName: 'general_ledgers',
      folderName: 'appendix-05_general_ledgers',
      records: gls,
      getRefNo: (r) => r.uacs_object_code || r.account_title || 'GL'
    },
    {
      appendixCode: 'Appendix 6',
      appendixName: 'Subsidiary Ledger (SL)',
      tableName: 'subsidiary_ledgers',
      folderName: 'appendix-06_subsidiary_ledgers',
      records: sls,
      getRefNo: (r) => r.sl_account_code || r.account_of || 'SL'
    },
    {
      appendixCode: 'Appendix 57',
      appendixName: 'Supplies Ledger Card (SLC)',
      tableName: 'supplies_ledger_cards',
      folderName: 'appendix-57_supplies_ledger_cards',
      records: slcs,
      getRefNo: (r) => r.item_code || r.item || 'SLC'
    },
    {
      appendixCode: 'Appendix 58',
      appendixName: 'Stock Card (SC)',
      tableName: 'stock_cards',
      folderName: 'appendix-58_stock_cards',
      records: scs,
      getRefNo: (r) => r.stock_no || r.item || 'SC'
    }
  ];

  const zip = new JSZip();
  const recordsRoot = zip.folder('records');
  const exportedAt = new Date().toISOString();

  let totalRecords = 0;
  const appendixCounts: BulkExportSummary['appendixCounts'] = [];

  for (const col of collections) {
    const count = col.records.length;
    totalRecords += count;
    appendixCounts.push({
      appendixCode: col.appendixCode,
      appendixName: col.appendixName,
      tableName: col.tableName,
      count
    });

    if (recordsRoot) {
      // Combined JSON array for this appendix/table
      recordsRoot.file(`${col.tableName}.json`, JSON.stringify(col.records, null, 2));

      // Individual JSON file per committed document for direct offline inspection
      if (count > 0) {
        const subFolder = recordsRoot.folder(col.folderName);
        if (subFolder) {
          col.records.forEach((record, index) => {
            const safeRef = sanitizeFilename(col.getRefNo(record), `${col.tableName}_${index + 1}`);
            const shortId = typeof record.id === 'string' && record.id ? record.id.slice(0, 8) : String(index + 1);
            subFolder.file(`${safeRef}_${shortId}.json`, JSON.stringify(record, null, 2));
          });
        }
      }
    }
  }

  // Include immutable compliance audit logs
  zip.file('audit_logs.json', JSON.stringify(auditLogs, null, 2));

  // Include manifest summary for external compliance reporting
  const manifest = {
    system: 'PhilLedger — COA GAM Volume II Accounting & Procurement System',
    export_type: 'immutable_committed_archive',
    exported_at: exportedAt,
    supabase_configured: isSupabaseConfigured(),
    total_committed_records: totalRecords,
    total_audit_logs: auditLogs.length,
    appendices: appendixCounts.map((a) => ({
      appendix_code: a.appendixCode,
      appendix_name: a.appendixName,
      table_name: a.tableName,
      record_count: a.count,
      combined_json_path: `records/${a.tableName}.json`
    })),
    audit_logs_path: 'audit_logs.json'
  };
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 }
  });

  const dateStamp = exportedAt.slice(0, 10);
  const filename = `philledger_gam_archive_${dateStamp}.zip`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return {
    filename,
    totalRecords,
    totalAuditLogs: auditLogs.length,
    appendixCounts
  };
}
