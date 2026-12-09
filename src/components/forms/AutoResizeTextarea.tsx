import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

interface Props extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  minRows?: number;
}

export const AutoResizeTextarea: React.FC<Props> = ({
  value,
  onChange,
  minRows = 1,
  className = '',
  ...rest
}) => {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const syncHeight = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    if (el.scrollHeight > 0) {
      el.style.height = `${el.scrollHeight}px`;
    }
  }, []);

  useLayoutEffect(() => {
    syncHeight();
    const rafId = requestAnimationFrame(syncHeight);
    return () => cancelAnimationFrame(rafId);
  }, [value, syncHeight]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let active = true;

    const handleSync = () => {
      if (active) syncHeight();
    };

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleSync);
      observer.observe(el);
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(handleSync).catch(() => {});
    }

    return () => {
      active = false;
      observer?.disconnect();
    };
  }, [syncHeight]);

  return (
    <textarea
      ref={ref}
      rows={minRows}
      value={value}
      onChange={(e) => {
        onChange(e);
        syncHeight();
      }}
      className={`resize-none overflow-hidden ${className}`}
      {...rest}
    />
  );
};
