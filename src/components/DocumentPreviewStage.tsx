import React, { useLayoutEffect, useRef, useState } from 'react';

export type ZoomSetting = 'auto' | 100 | 90 | 80 | 70;

interface Props {
  /** Canonical layout width for this form in CSS pixels (<= 960) */
  designWidth: number;
  /** 'auto' scales down smoothly on narrow/split panes; numeric values set explicit zoom */
  zoomSetting: ZoomSetting;
  /** Notifies parent of the live computed zoom percentage (useful for toolbar display) */
  onEffectiveScaleChange?: (percent: number) => void;
  /** Re-measures natural height cleanly whenever active form switches */
  contentKey: string;
  children: React.ReactNode;
}

export const DocumentPreviewStage: React.FC<Props> = ({
  designWidth,
  zoomSetting,
  onEffectiveScaleChange,
  contentKey,
  children
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const scalerRef = useRef<HTMLDivElement | null>(null);

  const [viewportWidth, setViewportWidth] = useState<number>(0);
  const [naturalHeight, setNaturalHeight] = useState<number>(0);

  // Track available inner container width with ResizeObserver
  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const measure = () => {
      const nextWidth = Math.floor(el.getBoundingClientRect().width);
      setViewportWidth((prev) => (prev !== nextWidth ? nextWidth : prev));
    };

    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(() => measure());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Track unscaled natural sheet height so scaled wrapper leaves zero phantom vertical space
  useLayoutEffect(() => {
    const el = scalerRef.current;
    if (!el) return;

    const measureHeight = () => {
      const nextHeight = Math.ceil(el.offsetHeight);
      setNaturalHeight((prev) => (prev !== nextHeight ? nextHeight : prev));
    };

    measureHeight();

    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => measureHeight());
    observer.observe(el);
    return () => observer.disconnect();
  }, [contentKey, designWidth]);

  // Compute effective scale factor
  const rawScale =
    zoomSetting === 'auto'
      ? viewportWidth > 0 && viewportWidth < designWidth
        ? Math.max(0.28, viewportWidth / designWidth)
        : 1
      : zoomSetting / 100;

  // Clamp tiny floating-point jitter near 100%
  const effectiveScale = Math.abs(rawScale - 1) < 0.005 ? 1 : rawScale;
  const isScaled = effectiveScale !== 1;

  // Notify parent when rounded effective percentage changes
  const effectivePercent = Math.round(effectiveScale * 100);
  useLayoutEffect(() => {
    onEffectiveScaleChange?.(effectivePercent);
  }, [effectivePercent, onEffectiveScaleChange]);

  const rawScaledWidth = Math.floor(designWidth * effectiveScale);
  const scaledWidth =
    zoomSetting === 'auto' && viewportWidth > 0
      ? Math.min(viewportWidth, rawScaledWidth)
      : rawScaledWidth;
  const scaledHeight = naturalHeight > 0 ? Math.ceil(naturalHeight * effectiveScale) : undefined;

  return (
    <div
      className="gam-document-container relative z-10 rounded-2xl border border-white/60 border-t-white/95 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.95),0_12px_28px_-6px_rgba(2,132,199,0.16)] max-w-full scrollbar-thin overflow-x-auto"
    >
      <div className="gam-document-wrapper">
        <div ref={viewportRef} className="gam-preview-viewport w-full min-w-0">
          <div
            className="gam-preview-stage"
            style={
              isScaled
                ? {
                    width: `${scaledWidth}px`,
                    height: scaledHeight ? `${scaledHeight}px` : undefined,
                    position: 'relative',
                    overflow: 'hidden'
                  }
                : {
                    width: '100%',
                    maxWidth: `${designWidth}px`
                  }
            }
          >
            <div
              ref={scalerRef}
              className="gam-preview-scaler"
              style={
                isScaled
                  ? {
                      position: scaledHeight ? 'absolute' : 'relative',
                      top: 0,
                      left: 0,
                      width: `${designWidth}px`,
                      transform: `scale(${effectiveScale})`,
                      transformOrigin: 'top left'
                    }
                  : {
                      width: '100%'
                    }
              }
            >
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
