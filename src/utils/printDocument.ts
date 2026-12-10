import { toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';

export interface PrintOutcome {
  success: boolean;
  mode: 'native' | 'pdf-fallback' | 'pdf';
  filename?: string;
  downloadUrl?: string;
  error?: string;
}

const assetDataUrlCache = new Map<string, string>();

/**
 * Fetches a same-origin image asset and caches its base64 data URL so
 * jsPDF cover sheets and off-screen html-to-image captures always inline crisp logos.
 */
export async function loadAssetAsDataUrl(assetPath: string): Promise<string | null> {
  const cached = assetDataUrlCache.get(assetPath);
  if (cached) return cached;

  try {
    const response = await fetch(assetPath, { cache: 'force-cache' });
    if (!response.ok) return null;
    const blob = await response.blob();
    const dataUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
    if (dataUrl) {
      assetDataUrlCache.set(assetPath, dataUrl);
    }
    return dataUrl;
  } catch {
    return null;
  }
}

/**
 * Ensures all <img> nodes inside an offscreen/print capture element are fully loaded,
 * decoded, and inlined (when local) before html-to-image rasterizes the DOM.
 */
export async function waitForImagesInElement(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll<HTMLImageElement>('img'));
  if (imgs.length === 0) return;

  await Promise.all(
    imgs.map(async (img) => {
      const rawSrc = img.getAttribute('src') || '';
      if (rawSrc.startsWith('/')) {
        const dataUrl = await loadAssetAsDataUrl(rawSrc);
        if (dataUrl) {
          img.setAttribute('src', dataUrl);
        }
      }

      if (!img.complete || img.naturalWidth === 0) {
        await new Promise<void>((resolve) => {
          const done = () => {
            img.removeEventListener('load', done);
            img.removeEventListener('error', done);
            resolve();
          };
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          window.setTimeout(done, 1500);
        });
      }

      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          // Ignore decode errors on fallback images
        }
      }
    })
  );
}

export function sanitizeFilename(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 80);
}

/**
 * Replaces live form controls in a cloned GAM document with static crisp black
 * serif typography nodes so SVG/Canvas PDF capture preserves exact user values,
 * checkbox marks, select labels, and multi-line textarea heights with zero clipping.
 */
export function flattenFormControlsForExport(originalRoot: HTMLElement, cloneRoot: HTMLElement): void {
  const selector = 'input, textarea, select';
  const origControls = Array.from(originalRoot.querySelectorAll<HTMLElement>(selector));
  const cloneControls = Array.from(cloneRoot.querySelectorAll<HTMLElement>(selector));

  const count = Math.min(origControls.length, cloneControls.length);

  for (let i = 0; i < count; i++) {
    const orig = origControls[i];
    const clone = cloneControls[i];
    const computed = window.getComputedStyle(orig);
    const tag = orig.tagName.toLowerCase();

    if (tag === 'input') {
      const origInput = orig as HTMLInputElement;
      const inputType = (origInput.type || 'text').toLowerCase();

      if (inputType === 'checkbox' || inputType === 'radio') {
        const box = document.createElement('span');
        box.style.display = 'inline-flex';
        box.style.alignItems = 'center';
        box.style.justifyContent = 'center';
        box.style.width = '12px';
        box.style.height = '12px';
        box.style.minWidth = '12px';
        box.style.minHeight = '12px';
        box.style.border = '1.25px solid #000000';
        box.style.borderRadius = inputType === 'radio' ? '9999px' : '1px';
        box.style.backgroundColor = '#ffffff';
        box.style.color = '#000000';
        box.style.fontSize = '9.5px';
        box.style.fontWeight = '700';
        box.style.lineHeight = '1';
        box.style.verticalAlign = 'middle';
        box.style.marginRight = computed.marginRight;
        box.style.marginLeft = computed.marginLeft;
        box.style.marginTop = computed.marginTop;
        box.style.marginBottom = computed.marginBottom;
        box.style.flexShrink = '0';
        box.textContent = origInput.checked ? '✓' : '';
        clone.replaceWith(box);
        continue;
      }

      const isFlexGrow = clone.className.includes('flex-1');
      const isFullWidth = !isFlexGrow && clone.className.includes('w-full');
      const span = document.createElement(computed.display === 'block' ? 'div' : 'span');
      span.className = clone.className;
      span.style.fontFamily = computed.fontFamily || '"Times New Roman", Times, Georgia, serif';
      span.style.fontSize = computed.fontSize;
      span.style.fontWeight = computed.fontWeight;
      span.style.fontStyle = computed.fontStyle;
      span.style.lineHeight = computed.lineHeight;
      span.style.letterSpacing = computed.letterSpacing;
      span.style.textTransform = computed.textTransform;
      span.style.textAlign = computed.textAlign;
      span.style.color = '#000000';
      span.style.backgroundColor = 'transparent';
      span.style.paddingTop = computed.paddingTop;
      span.style.paddingRight = computed.paddingRight;
      span.style.paddingBottom = computed.paddingBottom;
      span.style.paddingLeft = computed.paddingLeft;
      span.style.minHeight = '1.25em';
      span.style.boxSizing = 'border-box';
      span.style.whiteSpace = 'pre-wrap';
      span.style.wordBreak = 'break-word';

      if (isFlexGrow) {
        span.style.display = 'block';
        span.style.flex = '1 1 0%';
        span.style.minWidth = '0';
      } else if (isFullWidth || computed.display === 'block') {
        span.style.display = 'block';
        span.style.width = '100%';
      } else {
        span.style.display = 'inline-block';
      }

      if (computed.borderBottomStyle && computed.borderBottomStyle !== 'none') {
        span.style.borderBottomColor = '#000000';
        span.style.borderBottomStyle = computed.borderBottomStyle;
        span.style.borderBottomWidth = computed.borderBottomWidth;
      }

      span.textContent = origInput.value || origInput.dataset.printFallback || '\u00A0';
      clone.replaceWith(span);
      continue;
    }

    if (tag === 'select') {
      const origSelect = orig as HTMLSelectElement;
      const selectedLabel =
        origSelect.options[origSelect.selectedIndex]?.text || origSelect.value || '\u00A0';

      const isFlexGrow = clone.className.includes('flex-1');
      const span = document.createElement(computed.display === 'block' ? 'div' : 'span');
      span.className = clone.className;
      span.style.fontFamily = computed.fontFamily || '"Times New Roman", Times, Georgia, serif';
      span.style.fontSize = computed.fontSize;
      span.style.fontWeight = computed.fontWeight;
      span.style.lineHeight = computed.lineHeight;
      span.style.textAlign = computed.textAlign;
      span.style.color = '#000000';
      span.style.backgroundColor = 'transparent';
      span.style.paddingTop = computed.paddingTop;
      span.style.paddingRight = computed.paddingRight;
      span.style.paddingBottom = computed.paddingBottom;
      span.style.paddingLeft = computed.paddingLeft;

      if (isFlexGrow) {
        span.style.display = 'block';
        span.style.flex = '1 1 0%';
        span.style.minWidth = '0';
      } else {
        span.style.display =
          computed.display === 'block' || clone.className.includes('w-full') ? 'block' : 'inline-block';
      }

      if (computed.borderBottomStyle && computed.borderBottomStyle !== 'none') {
        span.style.borderBottomColor = '#000000';
        span.style.borderBottomStyle = computed.borderBottomStyle;
        span.style.borderBottomWidth = computed.borderBottomWidth;
      }

      span.textContent = selectedLabel;
      clone.replaceWith(span);
      continue;
    }

    if (tag === 'textarea') {
      const origArea = orig as HTMLTextAreaElement;
      const div = document.createElement('div');
      div.className = clone.className;
      div.style.fontFamily = computed.fontFamily || '"Times New Roman", Times, Georgia, serif';
      div.style.fontSize = computed.fontSize;
      div.style.fontWeight = computed.fontWeight;
      div.style.lineHeight = computed.lineHeight;
      div.style.textAlign = computed.textAlign;
      div.style.color = '#000000';
      div.style.backgroundColor = 'transparent';
      div.style.paddingTop = computed.paddingTop;
      div.style.paddingRight = computed.paddingRight;
      div.style.paddingBottom = computed.paddingBottom;
      div.style.paddingLeft = computed.paddingLeft;
      div.style.whiteSpace = 'pre-wrap';
      div.style.wordBreak = 'break-word';
      div.style.minHeight = `${Math.max(origArea.scrollHeight, origArea.offsetHeight, 24)}px`;
      div.style.height = 'auto';
      div.style.overflow = 'visible';
      div.textContent = origArea.value || '\u00A0';
      clone.replaceWith(div);
    }
  }
}

export interface CanvasPdfOptions {
  useExistingCurrentPage?: boolean;
  marginMm?: number;
  bottomMarginMm?: number;
}

export interface CanvasPdfRange {
  startPage: number;
  endPage: number;
  pageCount: number;
}

/**
 * Scales or slices a high-DPI captured GAM document canvas onto one or more A4 pages
 * inside an existing jsPDF document, preserving pure white background and crisp borders.
 */
export function expandSinglePageDocumentToFillA4(
  clone: HTMLElement,
  stage: HTMLElement,
  captureWidth: number,
  useLandscape: boolean,
  marginMm = 7,
  bottomMarginMm = 7,
  safetyBufferPx = 0
): number {
  const spacerRows = Array.from(
    clone.querySelectorAll<HTMLTableRowElement>('tr[data-gam-spacer-row="true"]')
  );
  const pageWidthMm = useLandscape ? 297 : 210;
  const pageHeightMm = useLandscape ? 210 : 297;
  const printableWidthMm = pageWidthMm - marginMm * 2;
  const printableHeightMm = pageHeightMm - marginMm - bottomMarginMm;

  const naturalHeight = Math.max(
    100,
    Math.ceil(stage.scrollHeight || stage.getBoundingClientRect().height)
  );
  const targetPageHeightPx =
    Math.floor(captureWidth * (printableHeightMm / printableWidthMm)) - safetyBufferPx;

  // Only expand single-page documents so tall multi-page sheets paginate naturally
  const deficit = targetPageHeightPx - naturalHeight;
  if (deficit > 10 && spacerRows.length > 0) {
    const weights = spacerRows.map((row) => {
      const raw = Number(row.getAttribute('data-gam-spacer-weight'));
      return Number.isFinite(raw) && raw > 0 ? raw : 1;
    });
    const totalWeight = weights.reduce((s, w) => s + w, 0) || 1;

    let allocated = 0;
    spacerRows.forEach((row, idx) => {
      const share =
        idx === spacerRows.length - 1
          ? Math.max(0, deficit - allocated)
          : Math.round((deficit * weights[idx]) / totalWeight);
      allocated += share;

      if (share > 0) {
        row.classList.remove('hidden');
        row.style.display = 'table-row';
        row.style.height = `${share}px`;
        Array.from(row.cells).forEach((cell) => {
          cell.style.height = `${share}px`;
          cell.style.paddingTop = '0px';
          cell.style.paddingBottom = '0px';
          cell.style.fontSize = '1px';
          cell.style.lineHeight = '1px';
          cell.style.verticalAlign = 'top';
          const inner = cell.firstElementChild as HTMLElement | null;
          if (inner) {
            inner.style.height = `${share}px`;
            inner.style.minHeight = `${share}px`;
          }
        });
      }
    });

    const stagePaddingV =
      (parseFloat(stage.style.paddingTop || '0') || 0) +
      (parseFloat(stage.style.paddingBottom || '0') || 0);
    clone.style.minHeight = `${Math.max(0, targetPageHeightPx - stagePaddingV - 2)}px`;
  }

  return Math.max(
    100,
    Math.ceil(stage.scrollHeight || stage.getBoundingClientRect().height)
  );
}

export function addCapturedCanvasToPdf(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  useLandscape: boolean,
  options: CanvasPdfOptions = {}
): CanvasPdfRange {
  const orientation = useLandscape ? 'landscape' : 'portrait';
  const marginMm = options.marginMm ?? 7;
  const bottomMarginMm = options.bottomMarginMm ?? marginMm;

  const ensurePage = (isFirstSlice: boolean) => {
    if (!isFirstSlice || !options.useExistingCurrentPage) {
      pdf.addPage('a4', orientation);
    }
  };

  ensurePage(true);
  const startPage = pdf.getNumberOfPages();

  const pageWidthMm = pdf.internal.pageSize.getWidth();
  const pageHeightMm = pdf.internal.pageSize.getHeight();
  const printableWidthMm = pageWidthMm - marginMm * 2;
  const printableHeightMm = pageHeightMm - marginMm - bottomMarginMm;

  const scaledHeightMm = (canvas.height * printableWidthMm) / canvas.width;

  // If the sheet fits on 1 page (or slightly overflows by <= 12%), scale neatly to a single crisp A4 sheet
  if (scaledHeightMm <= printableHeightMm * 1.12) {
    const fitScale = Math.min(1, printableHeightMm / scaledHeightMm);
    const drawWidth = printableWidthMm * fitScale;
    const drawHeight = scaledHeightMm * fitScale;
    const offsetX = marginMm + (printableWidthMm - drawWidth) / 2;

    const imgData = canvas.toDataURL('image/png', 1.0);
    pdf.addImage(imgData, 'PNG', offsetX, marginMm, drawWidth, drawHeight, undefined, 'FAST');
  } else {
    // Multi-page clean slicing so tall vouchers/ledgers never get squished or cut off
    const pageHeightPx = Math.floor((printableHeightMm * canvas.width) / printableWidthMm);
    let renderedPx = 0;
    let pageIndex = 0;

    while (renderedPx < canvas.height) {
      const sliceHeightPx = Math.min(pageHeightPx, canvas.height - renderedPx);
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = sliceHeightPx;

      const ctx = pageCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          canvas,
          0,
          renderedPx,
          canvas.width,
          sliceHeightPx,
          0,
          0,
          canvas.width,
          sliceHeightPx
        );
      }

      const sliceHeightMm = (sliceHeightPx * printableWidthMm) / canvas.width;
      if (pageIndex > 0) {
        ensurePage(false);
      }
      pdf.addImage(
        pageCanvas.toDataURL('image/png', 1.0),
        'PNG',
        marginMm,
        marginMm,
        printableWidthMm,
        sliceHeightMm,
        undefined,
        'FAST'
      );

      renderedPx += sliceHeightPx;
      pageIndex += 1;
    }
  }

  const endPage = pdf.getNumberOfPages();
  return {
    startPage,
    endPage,
    pageCount: endPage - startPage + 1
  };
}

export type PdfOrientationPreference = 'auto' | 'portrait' | 'landscape';

export interface CapturedDocumentResult {
  canvas: HTMLCanvasElement;
  isWide: boolean;
  recommendedOrientation: 'portrait' | 'landscape';
}

export interface PreviewPageSlice {
  pageNumber: number;
  dataUrl: string;
  offsetXRatio: number;
  offsetYRatio: number;
  drawWidthRatio: number;
  drawHeightRatio: number;
}

export interface PaginatedPreviewResult {
  orientation: 'portrait' | 'landscape';
  pages: PreviewPageSlice[];
}

export function resolveOrientation(
  captured: Pick<CapturedDocumentResult, 'recommendedOrientation'>,
  preference: PdfOrientationPreference = 'auto'
): 'portrait' | 'landscape' {
  if (preference === 'portrait' || preference === 'landscape') {
    return preference;
  }
  return captured.recommendedOrientation;
}

/**
 * Captures the active `.gam-document` sheet into a crisp, pure-white high-DPI canvas
 * with interactive form controls flattened to static black serif typography and
 * `.no-print` / `.gam-delete-col` elements removed.
 */
export async function captureActiveGamDocumentCanvas(
  orientationPreference: PdfOrientationPreference = 'auto'
): Promise<CapturedDocumentResult> {
  const sourceEl = document.querySelector<HTMLElement>('.gam-document');
  if (!sourceEl) {
    throw new Error('Active GAM document sheet could not be located.');
  }

  const isWide = sourceEl.classList.contains('gam-wide-document');
  const stageWidth = isWide ? 940 : 760;

  // Off-screen host keeps the capture stage outside viewport without imparting
  // negative `left` coordinates onto the `stage` root passed to html-to-image.
  const offscreenHost = document.createElement('div');
  offscreenHost.setAttribute('aria-hidden', 'true');
  offscreenHost.style.position = 'fixed';
  offscreenHost.style.left = '-100000px';
  offscreenHost.style.top = '0';
  offscreenHost.style.width = `${stageWidth}px`;
  offscreenHost.style.pointerEvents = 'none';
  offscreenHost.style.zIndex = '-9999';
  offscreenHost.style.overflow = 'visible';
  offscreenHost.style.opacity = '1';
  offscreenHost.style.visibility = 'visible';

  const stage = document.createElement('div');
  stage.style.position = 'relative';
  stage.style.left = '0';
  stage.style.top = '0';
  stage.style.width = `${stageWidth}px`;
  stage.style.padding = '2px';
  stage.style.backgroundColor = '#ffffff';
  stage.style.color = '#000000';
  stage.style.boxSizing = 'border-box';
  stage.style.overflow = 'visible';
  stage.style.opacity = '1';
  stage.style.visibility = 'visible';
  stage.style.transform = 'none';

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

  // Convert live form values before removing .no-print nodes so control indices match 1:1
  flattenFormControlsForExport(sourceEl, clone);

  // Strip interactive-only controls (including delete columns & add-row buttons) and disabled fieldset styling
  clone.querySelectorAll('.no-print, .gam-delete-col').forEach((node) => node.remove());
  clone.querySelectorAll('fieldset').forEach((fs) => {
    fs.removeAttribute('disabled');
    (fs as HTMLElement).style.opacity = '1';
    (fs as HTMLElement).style.visibility = 'visible';
    (fs as HTMLElement).style.display = 'block';
  });

  stage.appendChild(clone);
  offscreenHost.appendChild(stage);
  document.body.appendChild(offscreenHost);

  try {
    await waitForImagesInElement(stage);

    // Allow two animation frames so cloned fonts and layout metrics settle cleanly
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    const stageRect = stage.getBoundingClientRect();
    const captureWidth = Math.max(stageWidth, Math.ceil(stageRect.width));
    const naturalHeight = Math.max(100, Math.ceil(stage.scrollHeight || stageRect.height));

    const recommendedOrientation: 'portrait' | 'landscape' =
      isWide && captureWidth > naturalHeight * 1.08 ? 'landscape' : 'portrait';
    const targetOrientation: 'portrait' | 'landscape' =
      orientationPreference === 'portrait' || orientationPreference === 'landscape'
        ? orientationPreference
        : recommendedOrientation;

    const captureHeight = expandSinglePageDocumentToFillA4(
      clone,
      stage,
      captureWidth,
      targetOrientation === 'landscape',
      7,
      7
    );

    const canvas = await toCanvas(stage, {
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

    if (!canvas.width || !canvas.height) {
      throw new Error('Captured document canvas has zero dimensions.');
    }

    return {
      canvas,
      isWide,
      recommendedOrientation
    };
  } finally {
    if (offscreenHost.parentNode) {
      offscreenHost.parentNode.removeChild(offscreenHost);
    }
  }
}

/**
 * Slices a captured document canvas into exact A4 page previews matching the
 * PDF export geometry (margins, scaling, and page breaks).
 */
export function buildPaginatedPreview(
  canvas: HTMLCanvasElement,
  orientation: 'portrait' | 'landscape'
): PaginatedPreviewResult {
  const marginMm = 7;
  const bottomMarginMm = 7;
  const pageWidthMm = orientation === 'landscape' ? 297 : 210;
  const pageHeightMm = orientation === 'landscape' ? 210 : 297;
  const printableWidthMm = pageWidthMm - marginMm * 2;
  const printableHeightMm = pageHeightMm - marginMm - bottomMarginMm;

  const scaledHeightMm = (canvas.height * printableWidthMm) / canvas.width;
  const pages: PreviewPageSlice[] = [];

  if (scaledHeightMm <= printableHeightMm * 1.12) {
    const fitScale = Math.min(1, printableHeightMm / scaledHeightMm);
    const drawWidthMm = printableWidthMm * fitScale;
    const drawHeightMm = scaledHeightMm * fitScale;
    const offsetXMm = marginMm + (printableWidthMm - drawWidthMm) / 2;

    pages.push({
      pageNumber: 1,
      dataUrl: canvas.toDataURL('image/png', 1.0),
      offsetXRatio: offsetXMm / pageWidthMm,
      offsetYRatio: marginMm / pageHeightMm,
      drawWidthRatio: drawWidthMm / pageWidthMm,
      drawHeightRatio: drawHeightMm / pageHeightMm
    });
  } else {
    const pageHeightPx = Math.floor((printableHeightMm * canvas.width) / printableWidthMm);
    let renderedPx = 0;
    let pageNumber = 1;

    while (renderedPx < canvas.height) {
      const sliceHeightPx = Math.min(pageHeightPx, canvas.height - renderedPx);
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = sliceHeightPx;

      const ctx = pageCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          canvas,
          0,
          renderedPx,
          canvas.width,
          sliceHeightPx,
          0,
          0,
          canvas.width,
          sliceHeightPx
        );
      }

      const sliceHeightMm = (sliceHeightPx * printableWidthMm) / canvas.width;
      pages.push({
        pageNumber,
        dataUrl: pageCanvas.toDataURL('image/png', 1.0),
        offsetXRatio: marginMm / pageWidthMm,
        offsetYRatio: marginMm / pageHeightMm,
        drawWidthRatio: printableWidthMm / pageWidthMm,
        drawHeightRatio: sliceHeightMm / pageHeightMm
      });

      renderedPx += sliceHeightPx;
      pageNumber += 1;
    }
  }

  return {
    orientation,
    pages
  };
}

function triggerBlobDownload(blob: Blob, filename: string): string {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  window.setTimeout(() => {
    if (anchor.parentNode) {
      anchor.parentNode.removeChild(anchor);
    }
  }, 1000);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 90_000);
  return url;
}

/**
 * Compiles and downloads an A4 PDF directly from an already-captured canvas.
 */
export function saveCapturedCanvasToPdf(
  canvas: HTMLCanvasElement,
  orientation: 'portrait' | 'landscape',
  filenameBase: string
): PrintOutcome {
  try {
    const useLandscape = orientation === 'landscape';
    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: 'a4',
      compress: true
    });

    addCapturedCanvasToPdf(pdf, canvas, useLandscape, {
      useExistingCurrentPage: true,
      marginMm: 7,
      bottomMarginMm: 7
    });

    const safeName = `${sanitizeFilename(filenameBase || 'PhilLedger_GAM_Document')}.pdf`;
    const pdfBlob = pdf.output('blob');
    const downloadUrl = triggerBlobDownload(pdfBlob, safeName);

    return {
      success: true,
      mode: 'pdf',
      filename: safeName,
      downloadUrl
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'PDF generation failed.';
    return {
      success: false,
      mode: 'pdf',
      error: msg
    };
  }
}

/**
 * Generates and downloads a pristine official A4 PDF directly from the active
 * `.gam-document` sheet, preserving sharp 1px black borders and pure white paper.
 */
export async function downloadGamDocumentPdf(
  filenameBase: string,
  orientationPreference: PdfOrientationPreference = 'auto'
): Promise<PrintOutcome> {
  try {
    const captured = await captureActiveGamDocumentCanvas(orientationPreference);
    const orientation = resolveOrientation(captured, orientationPreference);
    return saveCapturedCanvasToPdf(captured.canvas, orientation, filenameBase);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'PDF generation failed.';
    return {
      success: false,
      mode: 'pdf',
      error: msg
    };
  }
}

/**
 * Triggers native browser A4 print on the live styled page (expanding textareas
 * cleanly so multi-line entries never clip). When running inside a sandboxed
 * preview iframe where `window.print()` is silently blocked without `beforeprint`,
 * automatically falls back to generating and downloading a crisp A4 PDF.
 */
export async function printGamDocument(
  filenameBase: string,
  orientationPreference: PdfOrientationPreference = 'auto'
): Promise<PrintOutcome> {
  const sourceEl = document.querySelector<HTMLElement>('.gam-document');
  if (!sourceEl) {
    return {
      success: false,
      mode: 'native',
      error: 'Active GAM document sheet could not be located.'
    };
  }

  const textareas = Array.from(sourceEl.querySelectorAll<HTMLTextAreaElement>('textarea'));
  const savedHeights = textareas.map((ta) => ({
    el: ta,
    height: ta.style.height,
    overflow: ta.style.overflow
  }));
  const spacerRows = Array.from(
    sourceEl.querySelectorAll<HTMLTableRowElement>('tr[data-gam-spacer-row="true"]')
  );
  const savedSpacers = spacerRows.map((row) => ({
    row,
    hadHidden: row.classList.contains('hidden'),
    display: row.style.display,
    height: row.style.height,
    cells: Array.from(row.cells).map((cell) => {
      const inner = cell.firstElementChild as HTMLElement | null;
      return {
        cell,
        height: cell.style.height,
        paddingTop: cell.style.paddingTop,
        paddingBottom: cell.style.paddingBottom,
        fontSize: cell.style.fontSize,
        lineHeight: cell.style.lineHeight,
        verticalAlign: cell.style.verticalAlign,
        inner,
        innerHeight: inner ? inner.style.height : '',
        innerMinHeight: inner ? inner.style.minHeight : ''
      };
    })
  }));
  const noPrintNodes = Array.from(
    sourceEl.querySelectorAll<HTMLElement>('.no-print, .gam-delete-col')
  );
  const savedNoPrint = noPrintNodes.map((el) => ({
    el,
    display: el.style.display
  }));
  const fallbackInputs = Array.from(
    sourceEl.querySelectorAll<HTMLInputElement>('input[data-print-fallback]')
  );
  const savedFallbackValues = fallbackInputs
    .filter((input) => !input.value.trim())
    .map((input) => ({
      input,
      value: input.value
    }));
  const emptyDateInputs = Array.from(
    sourceEl.querySelectorAll<HTMLInputElement>('input[type="date"]')
  ).filter((input) => !input.value);
  const previousMinHeight = sourceEl.style.minHeight;
  const previousWidth = sourceEl.style.width;
  const previousMaxWidth = sourceEl.style.maxWidth;
  const previousTitle = document.title;

  let pageOrientationStyle: HTMLStyleElement | null = null;
  if (orientationPreference === 'landscape' || orientationPreference === 'portrait') {
    pageOrientationStyle = document.createElement('style');
    pageOrientationStyle.setAttribute('data-philledger-page-orientation', orientationPreference);
    pageOrientationStyle.textContent = `@media print { @page { size: A4 ${orientationPreference}; margin: 7mm; } }`;
    document.head.appendChild(pageOrientationStyle);
  }

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    document.title = previousTitle;
    sourceEl.style.minHeight = previousMinHeight;
    sourceEl.style.width = previousWidth;
    sourceEl.style.maxWidth = previousMaxWidth;
    emptyDateInputs.forEach((input) => {
      input.classList.remove('gam-print-empty-date');
    });
    savedFallbackValues.forEach(({ input, value }) => {
      input.value = value;
    });
    savedNoPrint.forEach(({ el, display }) => {
      el.style.display = display;
    });
    savedSpacers.forEach(({ row, hadHidden, display, height, cells }) => {
      if (hadHidden) row.classList.add('hidden');
      row.style.display = display;
      row.style.height = height;
      cells.forEach(
        ({
          cell,
          height: ch,
          paddingTop,
          paddingBottom,
          fontSize,
          lineHeight,
          verticalAlign,
          inner,
          innerHeight,
          innerMinHeight
        }) => {
          cell.style.height = ch;
          cell.style.paddingTop = paddingTop;
          cell.style.paddingBottom = paddingBottom;
          cell.style.fontSize = fontSize;
          cell.style.lineHeight = lineHeight;
          cell.style.verticalAlign = verticalAlign;
          if (inner) {
            inner.style.height = innerHeight;
            inner.style.minHeight = innerMinHeight;
          }
        }
      );
    });
    if (pageOrientationStyle && pageOrientationStyle.parentNode) {
      pageOrientationStyle.parentNode.removeChild(pageOrientationStyle);
    }
    savedHeights.forEach(({ el, height, overflow }) => {
      el.style.height = height;
      el.style.overflow = overflow;
    });
  };

  try {
    savedFallbackValues.forEach(({ input }) => {
      const fallback = input.dataset.printFallback;
      if (fallback) input.value = fallback;
    });
    emptyDateInputs.forEach((input) => {
      input.classList.add('gam-print-empty-date');
    });

    noPrintNodes.forEach((el) => {
      el.style.display = 'none';
    });

    const isWide = sourceEl.classList.contains('gam-wide-document');
    const stageWidth = isWide ? 940 : 760;
    sourceEl.style.width = `${stageWidth}px`;
    sourceEl.style.maxWidth = `${stageWidth}px`;

    textareas.forEach((ta) => {
      ta.style.height = 'auto';
      ta.style.overflow = 'visible';
      ta.style.height = `${Math.max(ta.scrollHeight, 24)}px`;
    });

    const unscaledHeight = Math.max(
      100,
      Math.ceil(sourceEl.scrollHeight || sourceEl.offsetHeight)
    );
    const useLandscape =
      orientationPreference === 'landscape'
        ? true
        : orientationPreference === 'portrait'
        ? false
        : isWide && stageWidth > unscaledHeight * 1.08;

    // Expand spacers at actual A4 printable CSS pixel width (~740px portrait / ~1068px landscape)
    const printableCssWidth = useLandscape ? 1068 : 740;
    sourceEl.style.width = `${printableCssWidth}px`;
    sourceEl.style.maxWidth = `${printableCssWidth}px`;

    textareas.forEach((ta) => {
      ta.style.height = 'auto';
      ta.style.height = `${Math.max(ta.scrollHeight, 24)}px`;
    });

    expandSinglePageDocumentToFillA4(
      sourceEl,
      sourceEl,
      printableCssWidth,
      useLandscape,
      7,
      7,
      14
    );

    if (filenameBase) {
      document.title = sanitizeFilename(filenameBase);
    }

    let beforePrintFired = false;
    let safetyTimerId: number | null = null;
    let focusArmTimerId: number | null = null;

    const onBeforePrint = () => {
      beforePrintFired = true;
    };
    const onAfterPrint = () => {
      teardownAndCleanup();
    };
    const onWindowFocus = () => {
      teardownAndCleanup();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        teardownAndCleanup();
      }
    };

    const teardownAndCleanup = () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
      window.removeEventListener('focus', onWindowFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (safetyTimerId !== null) {
        window.clearTimeout(safetyTimerId);
        safetyTimerId = null;
      }
      if (focusArmTimerId !== null) {
        window.clearTimeout(focusArmTimerId);
        focusArmTimerId = null;
      }
      cleanup();
    };

    window.addEventListener('beforeprint', onBeforePrint, { once: true });
    window.addEventListener('afterprint', onAfterPrint, { once: true });

    const isEmbeddedIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    // Trigger window.print() synchronously inside the user gesture to preserve Transient User Activation
    const start = performance.now();
    window.print();
    const elapsed = performance.now() - start;

    // Only inside an embedded iframe where sandbox rules may silently suppress window.print(),
    // wait briefly for an async beforeprint event before falling back to A4 PDF download.
    if (isEmbeddedIframe && !beforePrintFired && elapsed < 120) {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 140);
      });
      if (!beforePrintFired) {
        teardownAndCleanup();
        const pdfOutcome = await downloadGamDocumentPdf(filenameBase, orientationPreference);
        if (!pdfOutcome.success) {
          return pdfOutcome;
        }
        return {
          success: true,
          mode: 'pdf-fallback',
          filename: pdfOutcome.filename,
          downloadUrl: pdfOutcome.downloadUrl
        };
      }
    }

    // Arm focus/visibility recovery slightly after print returns so browsers that omit afterprint
    // restore the form once the print dialog closes, with a 45s safety fallback.
    focusArmTimerId = window.setTimeout(() => {
      if (!cleanedUp) {
        window.addEventListener('focus', onWindowFocus, { once: true });
        document.addEventListener('visibilitychange', onVisibilityChange);
      }
    }, 450);

    safetyTimerId = window.setTimeout(() => {
      teardownAndCleanup();
    }, 45_000);

    return {
      success: true,
      mode: 'native'
    };
  } catch {
    cleanup();
    const pdfOutcome = await downloadGamDocumentPdf(filenameBase, orientationPreference);
    if (!pdfOutcome.success) {
      return pdfOutcome;
    }
    return {
      success: true,
      mode: 'pdf-fallback',
      filename: pdfOutcome.filename,
      downloadUrl: pdfOutcome.downloadUrl
    };
  }
}
