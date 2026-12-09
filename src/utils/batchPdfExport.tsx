import React from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';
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
import { PurchaseRequestForm } from '../components/forms/PurchaseRequestForm';
import { PurchaseOrderForm } from '../components/forms/PurchaseOrderForm';
import { DisbursementVoucherForm } from '../components/forms/DisbursementVoucherForm';
import { JournalEntryVoucherForm } from '../components/forms/JournalEntryVoucherForm';
import { GeneralLedgerForm } from '../components/forms/GeneralLedgerForm';
import { SubsidiaryLedgerForm } from '../components/forms/SubsidiaryLedgerForm';
import { SuppliesLedgerCardForm } from '../components/forms/SuppliesLedgerCardForm';
import { StockCardForm } from '../components/forms/StockCardForm';
import { LiquidationReportForm } from '../components/forms/LiquidationReportForm';
import { ReportOfChecksIssuedForm } from '../components/forms/ReportOfChecksIssuedForm';
import {
  flattenFormControlsForExport,
  addCapturedCanvasToPdf,
  loadAssetAsDataUrl,
  waitForImagesInElement,
  expandSinglePageDocumentToFillA4
} from './printDocument';

export interface CommittedRecordsSnapshot {
  prs: PurchaseRequest[];
  pos: PurchaseOrder[];
  dvs: DisbursementVoucher[];
  jevs: JournalEntryVoucher[];
  gls: GeneralLedger[];
  sls: SubsidiaryLedger[];
  slcs: SuppliesLedgerCard[];
  scs: StockCard[];
  lrs: LiquidationReport[];
  rcis: ReportOfChecksIssued[];
}

export interface BatchPdfProgress {
  current: number;
  total: number;
  label: string;
}

export interface BatchPdfExportSummary {
  filename: string;
  totalRecords: number;
  totalPages: number;
  appendixCounts: {
    appendixCode: string;
    appendixName: string;
    count: number;
  }[];
}

interface FilingQueueItem {
  appendixCode: string;
  appendixName: string;
  refNo: string;
  dateStr: string;
  entityName: string;
  isWide: boolean;
  render: () => React.ReactElement;
}

interface RenderedIndexEntry {
  appendixCode: string;
  appendixName: string;
  refNo: string;
  dateStr: string;
  entityName: string;
  startPage: number;
  endPage: number;
}

const noop = () => {};

/**
 * Strips non-ASCII / non-WinAnsi characters (such as the Peso sign U+20B1)
 * for crisp Helvetica vector typography in the jsPDF cover sheet and footers.
 */
function toPdfAscii(value: string | undefined | null, fallback = '-'): string {
  const raw = (value || '').trim();
  if (!raw) return fallback;
  const cleaned = raw
    .replace(/\u20B1/g, 'PHP ')
    .replace(/[\u2013\u2014\u00B7]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

function truncatePdfText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(0, maxChars - 3)).trimEnd()}...`;
}

function formatDateCell(primary?: string, fallbackIso?: string): string {
  const candidate = (primary || fallbackIso || '').trim();
  if (!candidate) return '-';
  const isoMatch = candidate.match(/^(\d{4}-\d{2}-\d{2})/);
  return isoMatch ? isoMatch[1] : toPdfAscii(candidate);
}

function buildFilingQueue(snapshot: CommittedRecordsSnapshot): {
  queue: FilingQueueItem[];
  appendixCounts: BatchPdfExportSummary['appendixCounts'];
} {
  const queue: FilingQueueItem[] = [];
  const appendixCounts: BatchPdfExportSummary['appendixCounts'] = [];

  const pushGroup = <T,>(
    appendixCode: string,
    appendixName: string,
    records: T[],
    isWide: boolean,
    extract: (rec: T) => { refNo: string; dateStr: string; entityName: string },
    renderItem: (rec: T) => React.ReactElement
  ) => {
    appendixCounts.push({
      appendixCode,
      appendixName,
      count: records.length
    });
    for (const rec of records) {
      const meta = extract(rec);
      queue.push({
        appendixCode,
        appendixName,
        refNo: meta.refNo,
        dateStr: meta.dateStr,
        entityName: meta.entityName,
        isWide,
        render: () => renderItem(rec)
      });
    }
  };

  pushGroup(
    'Appendix 60',
    'Purchase Request (PR)',
    snapshot.prs,
    false,
    (r) => ({
      refNo: r.pr_no || 'PR',
      dateStr: formatDateCell(r.date, r.committed_at || r.created_at),
      entityName: r.entity_name || ''
    }),
    (r) => <PurchaseRequestForm data={r} onChange={noop} isLocked={true} />
  );

  pushGroup(
    'Appendix 61',
    'Purchase Order (PO)',
    snapshot.pos,
    false,
    (r) => ({
      refNo: r.po_no || 'PO',
      dateStr: formatDateCell(r.date, r.committed_at || r.created_at),
      entityName: r.entity_name || ''
    }),
    (r) => <PurchaseOrderForm data={r} onChange={noop} isLocked={true} />
  );

  pushGroup(
    'Appendix 32',
    'Disbursement Voucher (DV)',
    snapshot.dvs,
    false,
    (r) => ({
      refNo: r.dv_no || 'DV',
      dateStr: formatDateCell(r.date, r.committed_at || r.created_at),
      entityName: r.entity_name || ''
    }),
    (r) => <DisbursementVoucherForm data={r} onChange={noop} isLocked={true} />
  );

  pushGroup(
    'Appendix 38',
    'Report of Checks Issued (RCI)',
    snapshot.rcis,
    true,
    (r) => ({
      refNo: r.report_no || 'RCI',
      dateStr: formatDateCell(r.rows?.[0]?.check_date, r.committed_at || r.created_at),
      entityName: r.entity_name || ''
    }),
    (r) => <ReportOfChecksIssuedForm data={r} onChange={noop} isLocked={true} />
  );

  pushGroup(
    'Appendix 44',
    'Liquidation Report (LR)',
    snapshot.lrs,
    false,
    (r) => ({
      refNo: r.serial_no || 'LR',
      dateStr: formatDateCell(r.date, r.committed_at || r.created_at),
      entityName: r.entity_name || ''
    }),
    (r) => <LiquidationReportForm data={r} onChange={noop} isLocked={true} />
  );

  pushGroup(
    'Appendix 36',
    'Journal Entry Voucher (JEV)',
    snapshot.jevs,
    false,
    (r) => ({
      refNo: r.jev_no || 'JEV',
      dateStr: formatDateCell(r.date, r.committed_at || r.created_at),
      entityName: r.entity_name || ''
    }),
    (r) => <JournalEntryVoucherForm data={r} onChange={noop} isLocked={true} />
  );

  pushGroup(
    'Appendix 5',
    'General Ledger (GL)',
    snapshot.gls,
    true,
    (r) => ({
      refNo: r.uacs_object_code ? `${r.uacs_object_code} - ${r.account_title || 'GL'}` : r.account_title || 'GL',
      dateStr: formatDateCell(r.rows?.[0]?.date, r.committed_at || r.created_at),
      entityName: r.entity_name || ''
    }),
    (r) => <GeneralLedgerForm data={r} onChange={noop} isLocked={true} />
  );

  pushGroup(
    'Appendix 6',
    'Subsidiary Ledger (SL)',
    snapshot.sls,
    true,
    (r) => ({
      refNo: r.sl_account_code || r.account_of || 'SL',
      dateStr: formatDateCell(r.rows?.[0]?.date, r.committed_at || r.created_at),
      entityName: r.entity_name || ''
    }),
    (r) => <SubsidiaryLedgerForm data={r} onChange={noop} isLocked={true} />
  );

  pushGroup(
    'Appendix 57',
    'Supplies Ledger Card (SLC)',
    snapshot.slcs,
    true,
    (r) => ({
      refNo: r.item_code || r.item || 'SLC',
      dateStr: formatDateCell(r.rows?.[0]?.date, r.committed_at || r.created_at),
      entityName: r.entity_name || ''
    }),
    (r) => <SuppliesLedgerCardForm data={r} onChange={noop} isLocked={true} />
  );

  pushGroup(
    'Appendix 58',
    'Stock Card (SC)',
    snapshot.scs,
    true,
    (r) => ({
      refNo: r.stock_no || r.item || 'SC',
      dateStr: formatDateCell(r.rows?.[0]?.date, r.committed_at || r.created_at),
      entityName: r.entity_name || ''
    }),
    (r) => <StockCardForm data={r} onChange={noop} isLocked={true} />
  );

  return { queue, appendixCounts };
}

function drawCoverIndexPages(
  pdf: jsPDF,
  entries: RenderedIndexEntry[],
  appendixCounts: BatchPdfExportSummary['appendixCounts'],
  exportedIso: string,
  totalPages: number,
  coverPageCount: number,
  logoDataUrl: string | null
): void {
  const FIRST_PAGE_ROWS = 20;
  const CONTINUATION_PAGE_ROWS = 27;

  const drawTableHeader = (y: number) => {
    pdf.setFillColor(241, 245, 249);
    pdf.setDrawColor(15, 23, 42);
    pdf.setLineWidth(0.35);
    pdf.rect(14, y, 182, 7.5, 'FD');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(15, 23, 42);
    pdf.text('#', 16.5, y + 5);
    pdf.text('Appendix', 25, y + 5);
    pdf.text('Document Ref No.', 54, y + 5);
    pdf.text('Date', 104, y + 5);
    pdf.text('Entity', 128, y + 5);
    pdf.text('Pages', 193, y + 5, { align: 'right' });
    return y + 7.5;
  };

  let entryIdx = 0;

  for (let coverPage = 1; coverPage <= coverPageCount; coverPage++) {
    pdf.setPage(coverPage);
    let y = 16;

    if (coverPage === 1) {
      const textLeftX = logoDataUrl ? 29 : 14;
      if (logoDataUrl) {
        try {
          pdf.addImage(logoDataUrl, 'PNG', 14, 10.5, 12, 16, undefined, 'FAST');
        } catch {
          // Graceful fallback if logo raster could not be embedded
        }
      }

      // Top Title Banner
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text('PhilLedger - Committed COA GAM Filing Packet', textLeftX, y);

      y += 5.5;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(71, 85, 105);
      pdf.text(
        'Agusan del Sur State University - COA GAM Volume II Immutable Record Compilation',
        textLeftX,
        y
      );

      y += 5;
      pdf.setDrawColor(15, 23, 42);
      pdf.setLineWidth(0.5);
      pdf.line(14, y, 196, y);

      // Summary Metadata Box
      y += 5;
      pdf.setFillColor(248, 250, 252);
      pdf.setDrawColor(203, 213, 225);
      pdf.setLineWidth(0.3);
      pdf.rect(14, y, 182, 22, 'FD');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text('Export Timestamp (UTC):', 18, y + 6.5);
      pdf.text('Total Committed Records:', 18, y + 12.5);
      pdf.text('Total A4 Pages:', 114, y + 12.5);

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(51, 65, 85);
      pdf.text(toPdfAscii(exportedIso.replace('T', ' ').slice(0, 19)), 62, y + 6.5);
      pdf.text(String(entries.length), 62, y + 12.5);
      pdf.text(String(totalPages), 144, y + 12.5);

      const activeSummary = appendixCounts
        .filter((a) => a.count > 0)
        .map((a) => `${a.appendixCode.replace('Appendix ', 'App ')}: ${a.count}`)
        .join(' | ');
      pdf.setFontSize(7.5);
      pdf.text(
        `Included: ${truncatePdfText(toPdfAscii(activeSummary, 'None'), 112)}`,
        18,
        y + 18.5
      );

      y += 28;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(15, 23, 42);
      pdf.text('Document Filing Index', 14, y);
      y += 3.5;
    } else {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(15, 23, 42);
      pdf.text(`Document Filing Index (Continued - Sheet ${coverPage} of ${coverPageCount})`, 14, y);
      y += 5;
    }

    y = drawTableHeader(y);
    const maxRows = coverPage === 1 ? FIRST_PAGE_ROWS : CONTINUATION_PAGE_ROWS;
    const endSlice = Math.min(entries.length, entryIdx + maxRows);

    while (entryIdx < endSlice) {
      const item = entries[entryIdx];
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.8);
      const rawEntityLines = pdf.splitTextToSize(toPdfAscii(item.entityName), 53) as string[];
      const entityLines = rawEntityLines.slice(0, 2);
      if (rawEntityLines.length > 2) {
        entityLines[1] = truncatePdfText(entityLines[1], Math.max(8, entityLines[1].length - 3));
      }
      const rowHeight = entityLines.length > 1 ? 9.2 : 6.8;

      if (entryIdx % 2 === 1) {
        pdf.setFillColor(248, 250, 252);
        pdf.rect(14, y, 182, rowHeight, 'F');
      }
      pdf.setDrawColor(226, 232, 240);
      pdf.setLineWidth(0.2);
      pdf.line(14, y + rowHeight, 196, y + rowHeight);

      pdf.setTextColor(51, 65, 85);
      pdf.text(String(entryIdx + 1), 16.5, y + 4.6);

      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text(toPdfAscii(item.appendixCode), 25, y + 4.6);

      pdf.setFont('helvetica', 'normal');
      pdf.text(truncatePdfText(toPdfAscii(item.refNo), 28), 54, y + 4.6);
      pdf.text(toPdfAscii(item.dateStr), 104, y + 4.6);
      pdf.text(entityLines[0] || '-', 128, y + 4.6);
      if (entityLines[1]) {
        pdf.text(entityLines[1], 128, y + 8.0);
      }

      const pageLabel =
        item.startPage === item.endPage
          ? `${item.startPage}`
          : `${item.startPage}-${item.endPage}`;
      pdf.setFont('helvetica', 'bold');
      pdf.text(pageLabel, 193, y + 4.6, { align: 'right' });

      y += rowHeight;
      entryIdx += 1;
    }
  }
}

/**
 * Renders every currently loaded committed GAM record offscreen using its
 * authentic A4 form layout and compiles them into one multi-page A4 PDF
 * prefixed with a Filing Index cover sheet.
 */
export async function exportCommittedRecordsPdf(
  snapshot: CommittedRecordsSnapshot,
  onProgress?: (progress: BatchPdfProgress) => void
): Promise<BatchPdfExportSummary> {
  const { queue, appendixCounts } = buildFilingQueue(snapshot);

  if (queue.length === 0) {
    throw new Error(
      'No committed records are currently loaded. Commit and lock at least one GAM form first.'
    );
  }

  const FIRST_PAGE_ROWS = 20;
  const CONTINUATION_PAGE_ROWS = 27;
  const coverPageCount =
    queue.length <= FIRST_PAGE_ROWS
      ? 1
      : 1 + Math.ceil((queue.length - FIRST_PAGE_ROWS) / CONTINUATION_PAGE_ROWS);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  // Reserve additional cover pages if the filing index spans more than 1 sheet
  for (let c = 1; c < coverPageCount; c++) {
    pdf.addPage('a4', 'portrait');
  }

  // Off-screen React render host
  const offscreenHost = document.createElement('div');
  offscreenHost.setAttribute('aria-hidden', 'true');
  offscreenHost.style.position = 'fixed';
  offscreenHost.style.left = '-100000px';
  offscreenHost.style.top = '0';
  offscreenHost.style.pointerEvents = 'none';
  offscreenHost.style.zIndex = '-9999';
  offscreenHost.style.overflow = 'visible';
  offscreenHost.style.opacity = '1';
  offscreenHost.style.visibility = 'visible';

  const reactStage = document.createElement('div');
  reactStage.style.backgroundColor = '#ffffff';
  reactStage.style.color = '#000000';
  reactStage.style.padding = '0';
  reactStage.style.boxSizing = 'border-box';
  reactStage.style.overflow = 'visible';

  const mountNode = document.createElement('div');
  reactStage.appendChild(mountNode);
  offscreenHost.appendChild(reactStage);
  document.body.appendChild(offscreenHost);

  const root = createRoot(mountNode);
  const indexEntries: RenderedIndexEntry[] = [];
  const pageFooterLabels = new Map<number, string>();

  try {
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      onProgress?.({
        current: i + 1,
        total: queue.length,
        label: `${item.appendixCode} - ${item.refNo}`
      });

      const stageWidth = item.isWide ? 940 : 760;
      offscreenHost.style.width = `${stageWidth}px`;
      reactStage.style.width = `${stageWidth}px`;

      flushSync(() => {
        root.render(item.render());
      });

      // Allow DOM layout & textarea scrollHeights to settle
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });

      const sourceEl = mountNode.querySelector<HTMLElement>('.gam-document');
      if (!sourceEl) {
        continue;
      }

      // Expand textareas so multi-line text captures cleanly
      sourceEl.querySelectorAll<HTMLTextAreaElement>('textarea').forEach((ta) => {
        ta.style.height = 'auto';
        ta.style.overflow = 'visible';
        ta.style.height = `${Math.max(ta.scrollHeight, 24)}px`;
      });

      const captureStage = document.createElement('div');
      captureStage.style.position = 'relative';
      captureStage.style.left = '0';
      captureStage.style.top = '0';
      captureStage.style.width = `${stageWidth}px`;
      captureStage.style.padding = '2px';
      captureStage.style.backgroundColor = '#ffffff';
      captureStage.style.color = '#000000';
      captureStage.style.boxSizing = 'border-box';
      captureStage.style.overflow = 'visible';
      captureStage.style.opacity = '1';
      captureStage.style.visibility = 'visible';
      captureStage.style.transform = 'none';

      const clone = sourceEl.cloneNode(true) as HTMLElement;
      clone.style.position = 'static';
      clone.style.display = 'block';
      clone.style.minWidth = '0';
      clone.style.width = '100%';
      clone.style.maxWidth = '100%';
      clone.style.margin = '0';
      clone.style.transform = 'none';
      clone.style.boxShadow = 'none';
      clone.style.overflow = 'visible';
      clone.style.backgroundColor = '#ffffff';
      clone.style.color = '#000000';
      clone.style.opacity = '1';
      clone.style.visibility = 'visible';

      flattenFormControlsForExport(sourceEl, clone);
      clone.querySelectorAll('.no-print, .gam-delete-col').forEach((node) => node.remove());
      clone.querySelectorAll('fieldset').forEach((fs) => {
        fs.removeAttribute('disabled');
        (fs as HTMLElement).style.opacity = '1';
        (fs as HTMLElement).style.visibility = 'visible';
        (fs as HTMLElement).style.display = 'block';
      });

      captureStage.appendChild(clone);
      offscreenHost.appendChild(captureStage);

      let canvas: HTMLCanvasElement;
      let useLandscape = false;
      try {
        await waitForImagesInElement(captureStage);

        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });

        const stageRect = captureStage.getBoundingClientRect();
        const captureWidth = Math.max(stageWidth, Math.ceil(stageRect.width));
        const naturalHeight = Math.max(
          100,
          Math.ceil(captureStage.scrollHeight || stageRect.height)
        );
        useLandscape = item.isWide && captureWidth > naturalHeight * 1.08;
        const captureHeight = expandSinglePageDocumentToFillA4(
          clone,
          captureStage,
          captureWidth,
          useLandscape,
          7,
          11
        );

        canvas = await toCanvas(captureStage, {
          width: captureWidth,
          height: captureHeight,
          pixelRatio: 2,
          backgroundColor: '#ffffff',
          cacheBust: true,
          skipFonts: true,
          style: {
            position: 'relative',
            left: '0px',
            top: '0px',
            margin: '0px',
            transform: 'none',
            opacity: '1',
            visibility: 'visible'
          }
        });
      } finally {
        if (captureStage.parentNode) {
          captureStage.parentNode.removeChild(captureStage);
        }
      }

      if (canvas.width > 0 && canvas.height > 0) {
        const range = addCapturedCanvasToPdf(pdf, canvas, useLandscape, {
          useExistingCurrentPage: false,
          marginMm: 7,
          bottomMarginMm: 11
        });

        indexEntries.push({
          appendixCode: item.appendixCode,
          appendixName: item.appendixName,
          refNo: item.refNo,
          dateStr: item.dateStr,
          entityName: item.entityName,
          startPage: range.startPage,
          endPage: range.endPage
        });

        for (let p = range.startPage; p <= range.endPage; p++) {
          pageFooterLabels.set(
            p,
            `${toPdfAscii(item.appendixCode)} | ${truncatePdfText(toPdfAscii(item.refNo), 48)}`
          );
        }
      }

      // Yield briefly between documents so UI progress updates smoothly
      await new Promise((resolve) => window.setTimeout(resolve, 12));
    }
  } finally {
    root.unmount();
    if (offscreenHost.parentNode) {
      offscreenHost.parentNode.removeChild(offscreenHost);
    }
  }

  const exportedAt = new Date().toISOString();
  const totalPages = pdf.getNumberOfPages();
  const logoDataUrl = await loadAssetAsDataUrl(`${import.meta.env.BASE_URL}assets/adssu-logo.png`);

  // Populate Filing Index on the reserved initial pages
  drawCoverIndexPages(
    pdf,
    indexEntries,
    appendixCounts,
    exportedAt,
    totalPages,
    coverPageCount,
    logoDataUrl
  );

  // Stamp clean archival page footer across every page
  for (let p = 1; p <= totalPages; p++) {
    pdf.setPage(p);
    const pageWidthMm = pdf.internal.pageSize.getWidth();
    const pageHeightMm = pdf.internal.pageSize.getHeight();
    const label = p <= coverPageCount ? 'Filing Index' : pageFooterLabels.get(p) || 'GAM Record';

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(100, 116, 139);
    pdf.text(`PhilLedger Filing Packet | ${label}`, 10, pageHeightMm - 5.5);
    pdf.text(`Page ${p} of ${totalPages}`, pageWidthMm - 10, pageHeightMm - 5.5, { align: 'right' });
  }

  const dateStamp = exportedAt.slice(0, 10);
  const filename = `philledger_committed_records_${dateStamp}.pdf`;
  pdf.save(filename);

  return {
    filename,
    totalRecords: indexEntries.length,
    totalPages,
    appendixCounts
  };
}
