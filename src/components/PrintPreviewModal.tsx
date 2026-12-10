import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import {
  Printer,
  FileDown,
  X,
  Loader2,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import {
  captureActiveGamDocumentCanvas,
  buildPaginatedPreview,
  resolveOrientation,
  CapturedDocumentResult,
  PdfOrientationPreference
} from '../utils/printDocument';

type PreviewZoomSetting = 'fit' | 75 | 100 | 125;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  appendixCode: string;
  appendixName: string;
  documentNo: string;
  isLocked: boolean;
  filenameBase: string;
  isPrinting: boolean;
  onPrint: (orientation: 'portrait' | 'landscape') => Promise<void>;
  onDownloadFromPreview: (
    canvas: HTMLCanvasElement,
    orientation: 'portrait' | 'landscape'
  ) => Promise<void>;
}

const ORIENTATION_OPTIONS: { value: PdfOrientationPreference; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'portrait', label: 'Portrait' },
  { value: 'landscape', label: 'Landscape' }
];

const ZOOM_OPTIONS: { value: PreviewZoomSetting; label: string }[] = [
  { value: 'fit', label: 'Fit' },
  { value: 75, label: '75%' },
  { value: 100, label: '100%' },
  { value: 125, label: '125%' }
];

export const PrintPreviewModal: React.FC<Props> = ({
  isOpen,
  onClose,
  appendixCode,
  appendixName,
  documentNo,
  isLocked,
  filenameBase,
  isPrinting,
  onPrint,
  onDownloadFromPreview
}) => {
  const [captured, setCaptured] = useState<CapturedDocumentResult | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [orientationPref, setOrientationPref] = useState<PdfOrientationPreference>('auto');
  const [previewZoom, setPreviewZoom] = useState<PreviewZoomSetting>('fit');
  const [deskSize, setDeskSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0
  });
  const deskRef = useRef<HTMLDivElement | null>(null);

  const runCapture = useCallback(async (pref: PdfOrientationPreference = 'auto') => {
    setIsCapturing(true);
    setCaptureError(null);
    try {
      const result = await captureActiveGamDocumentCanvas(pref);
      setCaptured(result);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to generate A4 print preview.';
      setCaptureError(msg);
      setCaptured(null);
    } finally {
      setIsCapturing(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setCaptured(null);
      setCaptureError(null);
      setOrientationPref('auto');
      setPreviewZoom('fit');
      return;
    }

    runCapture('auto');
  }, [isOpen, runCapture]);

  useEffect(() => {
    if (!isOpen) return;
    const el = deskRef.current;
    if (!el) return;

    const measure = () => {
      setDeskSize({
        width: Math.floor(el.clientWidth),
        height: Math.floor(el.clientHeight)
      });
    };
    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPrinting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPrinting, onClose]);

  const resolvedOrientation: 'portrait' | 'landscape' = useMemo(() => {
    if (!captured) return 'portrait';
    return resolveOrientation(captured, orientationPref);
  }, [captured, orientationPref]);

  const paginated = useMemo(() => {
    if (!captured) return null;
    return buildPaginatedPreview(captured.canvas, resolvedOrientation);
  }, [captured, resolvedOrientation]);

  if (!isOpen) return null;

  const isLandscape = resolvedOrientation === 'landscape';
  const totalPages = paginated?.pages.length ?? 0;

  const getPaperWidthStyle = (): React.CSSProperties => {
    if (previewZoom === 'fit') {
      const aspectRatio = isLandscape ? 297 / 210 : 210 / 297;
      if (deskSize.width > 0 && deskSize.height > 0) {
        const horizPad = deskSize.width < 480 ? 20 : 48;
        const availW = Math.max(200, deskSize.width - horizPad);
        const availH = Math.max(220, deskSize.height - 68);
        const fitW = Math.floor(Math.min(availW, availH * aspectRatio, isLandscape ? 820 : 580));
        const clampedW = Math.min(availW, Math.max(200, fitW));
        return {
          width: `${clampedW}px`
        };
      }
      return {
        width: '100%',
        maxWidth: isLandscape ? '760px' : '520px'
      };
    }
    const basePx = isLandscape ? 880 : 620;
    const scaledPx = Math.round((basePx * previewZoom) / 100);
    return {
      width: `${scaledPx}px`,
      minWidth: `${scaledPx}px`
    };
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-sky-950/35 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-preview-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isPrinting) {
          onClose();
        }
      }}
    >
      <div className="bg-white/85 backdrop-blur-xl border border-white/90 rounded-2xl shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.95),0_24px_56px_-12px_rgba(2,132,199,0.3)] w-full max-w-5xl max-h-[94dvh] sm:max-h-[92vh] flex flex-col overflow-hidden text-[#0F172A]">
        {/* Frosted Header */}
        <div className="bg-white/60 backdrop-blur-md px-3.5 sm:px-5 py-3 sm:py-3.5 flex items-center justify-between border-b border-white/75 shrink-0 gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative overflow-hidden w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 via-sky-500 to-cyan-600 text-white shadow-sm shadow-sky-600/25 flex items-center justify-center shrink-0 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none">
              <Printer className="w-4 h-4 relative z-10" />
            </div>
            <div className="min-w-0">
              <h2
                id="print-preview-title"
                className="text-sm font-bold tracking-tight text-[#0F172A] truncate"
              >
                Print &amp; PDF Preview
              </h2>
              <p className="text-[11px] text-[#334155] truncate tabular-nums">
                {appendixCode} · {appendixName} · {documentNo || 'Unassigned'} ·{' '}
                {isLocked ? 'Committed (Locked)' : 'Draft Copy'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isPrinting}
            className="text-[#334155] hover:text-[#0F172A] hover:bg-white/80 p-1.5 rounded-lg transition cursor-pointer disabled:opacity-40 shrink-0"
            aria-label="Close print preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preview Controls Bar */}
        <div className="bg-white/55 border-b border-white/75 px-3.5 sm:px-5 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0 text-xs">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Orientation Segmented Control */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="text-[11px] font-semibold text-[#334155] whitespace-nowrap">
                Layout
              </span>
              <div className="inline-flex items-center gap-0.5 p-0.5 bg-sky-950/5 border border-white/85 rounded-lg">
                {ORIENTATION_OPTIONS.map((opt) => {
                  const active = orientationPref === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isCapturing || !captured}
                      onClick={() => {
                        setOrientationPref(opt.value);
                        void runCapture(opt.value);
                      }}
                      className={`px-2 sm:px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 ${
                        active
                          ? 'bg-white text-[#0F172A] shadow-2xs font-semibold'
                          : 'text-[#334155] hover:text-[#0F172A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {paginated && (
              <span className="text-[11px] text-[#334155] font-medium tabular-nums whitespace-nowrap">
                {isLandscape ? 'A4 Landscape' : 'A4 Portrait'} · {totalPages}{' '}
                {totalPages === 1 ? 'Page' : 'Pages'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Zoom Segmented Control */}
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-sky-950/5 border border-white/85 rounded-lg">
              {ZOOM_OPTIONS.map((opt) => {
                const active = previewZoom === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    disabled={isCapturing || !captured}
                    onClick={() => setPreviewZoom(opt.value)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums disabled:opacity-50 ${
                      active
                        ? 'bg-white text-[#0F172A] shadow-2xs font-semibold'
                        : 'text-[#334155] hover:text-[#0F172A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => runCapture(orientationPref)}
              disabled={isCapturing || isPrinting}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white/75 hover:bg-white text-[#334155] hover:text-[#0F172A] border border-white/90 ring-1 ring-sky-900/10 rounded-lg text-[11px] font-medium transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              title="Refresh print preview snapshot"
            >
              <RefreshCw className={`w-3 h-3 ${isCapturing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Scrollable Pure-White A4 Paper Preview Desk */}
        <div
          ref={deskRef}
          className="flex-1 overflow-auto bg-slate-200/75 p-2.5 sm:p-6 flex flex-col items-center gap-4 sm:gap-6 scrollbar-thin"
        >
          {isCapturing ? (
            <div
              className="aspect-[210/297] bg-white rounded-sm shadow-[0_10px_28px_rgba(15,23,42,0.14)] border border-slate-300/70 flex flex-col items-center justify-center gap-3 p-6 text-center"
              style={getPaperWidthStyle()}
            >
              <Loader2 className="w-7 h-7 animate-spin text-sky-600" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#0F172A]">
                  Rendering A4 Print Preview...
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Flattening form fields, stripping screen controls, and sizing to A4 margins
                </p>
              </div>
            </div>
          ) : captureError ? (
            <div className="w-full max-w-md bg-white/90 border border-rose-200 rounded-xl p-5 text-center space-y-3 my-8 shadow-sm">
              <AlertTriangle className="w-7 h-7 text-rose-600 mx-auto" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#0F172A]">
                  Could not render visual preview
                </p>
                <p className="text-[11px] text-[#334155]">{captureError}</p>
              </div>
              <button
                type="button"
                onClick={() => runCapture(orientationPref)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-[#0F172A] cursor-pointer transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Preview</span>
              </button>
            </div>
          ) : paginated ? (
            paginated.pages.map((page) => (
              <div key={page.pageNumber} className="flex flex-col items-center gap-2 max-w-full">
                <div
                  className={`bg-white text-black relative overflow-hidden shadow-[0_12px_32px_rgba(15,23,42,0.2)] border border-slate-300/80 shrink-0 ${
                    isLandscape ? 'aspect-[297/210]' : 'aspect-[210/297]'
                  }`}
                  style={getPaperWidthStyle()}
                >
                  <img
                    src={page.dataUrl}
                    alt={`${appendixCode} A4 preview page ${page.pageNumber}`}
                    className="absolute block select-none pointer-events-none"
                    style={{
                      left: `${page.offsetXRatio * 100}%`,
                      top: `${page.offsetYRatio * 100}%`,
                      width: `${page.drawWidthRatio * 100}%`,
                      height: `${page.drawHeightRatio * 100}%`
                    }}
                  />
                </div>
                <p className="text-[11px] font-medium text-[#334155] tabular-nums">
                  Page {page.pageNumber} of {totalPages} ·{' '}
                  {isLandscape ? 'A4 Landscape' : 'A4 Portrait'}
                </p>
              </div>
            ))
          ) : null}
        </div>

        {/* Frosted Footer Actions */}
        <div className="px-3.5 sm:px-5 py-3 sm:py-3.5 bg-white/65 backdrop-blur-md border-t border-white/75 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 shrink-0">
          <div className="text-[11px] text-[#334155] min-w-0 truncate">
            <span>Pure #FFFFFF A4 output · File: </span>
            <span className="font-mono font-semibold text-[#0F172A]">{filenameBase}.pdf</span>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto shrink-0 sm:ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isPrinting}
              className="px-3 sm:px-4 py-2 min-h-[38px] bg-white/80 hover:bg-white text-[#334155] hover:text-[#0F172A] border border-white/90 ring-1 ring-sky-900/10 rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Back to Form
            </button>

            <button
              type="button"
              disabled={isCapturing || isPrinting || !captured}
              onClick={() => {
                if (!captured) return;
                onDownloadFromPreview(captured.canvas, resolvedOrientation);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 min-h-[38px] bg-emerald-50/90 hover:bg-emerald-100/95 text-teal-900 border border-emerald-300/85 rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <FileDown className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span>Download PDF</span>
            </button>

            <button
              type="button"
              disabled={isPrinting}
              onClick={() => onPrint(resolvedOrientation)}
              className="col-span-2 sm:col-span-1 relative overflow-hidden inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] bg-gradient-to-b from-sky-400 via-sky-500 to-cyan-600 hover:from-sky-300 hover:to-cyan-500 text-white border border-sky-400/80 rounded-xl text-xs font-semibold shadow-md shadow-sky-600/25 transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none"
            >
              {isPrinting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin relative z-10" />
                  <span className="relative z-10">Preparing...</span>
                </>
              ) : (
                <>
                  <Printer className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">Print Document (A4)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
