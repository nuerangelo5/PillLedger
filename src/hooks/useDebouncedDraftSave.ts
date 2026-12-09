import { useEffect, useRef, useCallback } from 'react';
import {
  saveLocalDraftData,
  clearLocalDraftData,
  hasLocalDraftData
} from '../utils/supabaseClient';
import { AppendixKey, APPENDICES_LIST } from '../components/HeaderNav';

const ACTIVE_APPENDIX_STORAGE_KEY = 'philledger_active_appendix';
const DEFAULT_DEBOUNCE_MS = 450;
const DEFAULT_MAX_WAIT_MS = 2000;

export function loadPersistedActiveAppendix(fallback: AppendixKey = 'app60'): AppendixKey {
  try {
    const stored = localStorage.getItem(ACTIVE_APPENDIX_STORAGE_KEY);
    if (stored && APPENDICES_LIST.some((a) => a.key === stored)) {
      return stored as AppendixKey;
    }
  } catch {
    // ignore storage access issues
  }
  return fallback;
}

export function savePersistedActiveAppendix(key: AppendixKey): void {
  try {
    localStorage.setItem(ACTIVE_APPENDIX_STORAGE_KEY, key);
  } catch {
    // ignore storage access issues
  }
}

interface PendingDraft {
  tableKey: string;
  data: unknown;
}

export interface UseDebouncedDraftSaveOptions<T> {
  /** Storage table key for the active document form (e.g., 'purchase_requests'). */
  tableKey: string;
  /** Current state object for the active document form. */
  data: T;
  /** Whether the currently displayed document is a committed immutable record. */
  isLocked: boolean;
  /** Monotonically increasing counter bumped on user edits for the active table. */
  revision: number;
  /** Trailing debounce delay in milliseconds (default: 450ms). */
  delayMs?: number;
  /** Maximum wait before forcing a flush during continuous typing (default: 2000ms). */
  maxWaitMs?: number;
}

export interface DebouncedDraftSaveController {
  /** Synchronously flushes any pending debounced draft write to localStorage. */
  flushPendingSave: () => void;
  /** Immediately persists a draft for a table, canceling any stale pending timer for it. */
  saveDraftImmediately: <D>(tableKey: string, data: D) => void;
  /** Cancels any pending debounced write for the specified table (or any table if omitted). */
  cancelPendingSave: (tableKey?: string) => void;
  /** Cancels pending writes and deletes the persisted draft key (used after immutable commit). */
  clearDraft: (tableKey: string) => void;
  /** Returns true if the table has either a persisted draft or an unsaved pending edit. */
  hasDraftOrPending: (tableKey: string) => boolean;
}

/**
 * Debounced localStorage auto-save hook for the active GAM document form.
 *
 * - Coalesces rapid input and table cell edits via a trailing debounce timer.
 * - Enforces a maxWait ceiling so long uninterrupted editing sessions still checkpoint periodically.
 * - Synchronously flushes pending edits on page refresh/close (`beforeunload`, `pagehide`),
 *   tab hide (`visibilitychange`), active form switches, and unmount to prevent data loss.
 * - Strictly refuses to write committed immutable (`isLocked`) records into draft storage.
 */
export function useDebouncedDraftSave<T>({
  tableKey,
  data,
  isLocked,
  revision,
  delayMs = DEFAULT_DEBOUNCE_MS,
  maxWaitMs = DEFAULT_MAX_WAIT_MS
}: UseDebouncedDraftSaveOptions<T>): DebouncedDraftSaveController {
  const pendingRef = useRef<PendingDraft | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const maxWaitTimerRef = useRef<number | null>(null);
  const activeTableRef = useRef<string>(tableKey);
  const lastScheduledRevisionRef = useRef<Record<string, number>>({});

  const clearTimers = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (maxWaitTimerRef.current !== null) {
      window.clearTimeout(maxWaitTimerRef.current);
      maxWaitTimerRef.current = null;
    }
  }, []);

  const flushPendingSave = useCallback(() => {
    clearTimers();
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    saveLocalDraftData(pending.tableKey, pending.data);
  }, [clearTimers]);

  const cancelPendingSave = useCallback(
    (targetTableKey?: string) => {
      if (!targetTableKey || pendingRef.current?.tableKey === targetTableKey) {
        clearTimers();
        pendingRef.current = null;
      }
    },
    [clearTimers]
  );

  const saveDraftImmediately = useCallback(
    <D,>(targetTableKey: string, draftData: D) => {
      if (pendingRef.current && pendingRef.current.tableKey !== targetTableKey) {
        flushPendingSave();
      } else if (pendingRef.current?.tableKey === targetTableKey) {
        clearTimers();
        pendingRef.current = null;
      }
      saveLocalDraftData(targetTableKey, draftData);
    },
    [clearTimers, flushPendingSave]
  );

  const clearDraft = useCallback(
    (targetTableKey: string) => {
      cancelPendingSave(targetTableKey);
      clearLocalDraftData(targetTableKey);
    },
    [cancelPendingSave]
  );

  const hasDraftOrPending = useCallback((targetTableKey: string): boolean => {
    if (pendingRef.current?.tableKey === targetTableKey) {
      return true;
    }
    return hasLocalDraftData(targetTableKey);
  }, []);

  // Schedule debounced persistence whenever the active unlocked document's revision advances
  useEffect(() => {
    if (activeTableRef.current !== tableKey) {
      if (pendingRef.current && pendingRef.current.tableKey === activeTableRef.current) {
        flushPendingSave();
      }
      activeTableRef.current = tableKey;
    }

    if (isLocked) {
      return;
    }

    const prevRevision = lastScheduledRevisionRef.current[tableKey] ?? 0;
    if (revision <= 0 || revision === prevRevision) {
      return;
    }
    lastScheduledRevisionRef.current[tableKey] = revision;

    pendingRef.current = { tableKey, data };

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      flushPendingSave();
    }, delayMs);

    if (maxWaitMs > delayMs && maxWaitTimerRef.current === null) {
      maxWaitTimerRef.current = window.setTimeout(() => {
        flushPendingSave();
      }, maxWaitMs);
    }
  }, [tableKey, data, isLocked, revision, delayMs, maxWaitMs, flushPendingSave]);

  // Flush any buffered debounced edits before accidental page refresh, tab close, or backgrounding
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSave();
      }
    };

    window.addEventListener('beforeunload', flushPendingSave);
    window.addEventListener('pagehide', flushPendingSave);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', flushPendingSave);
      window.removeEventListener('pagehide', flushPendingSave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  return {
    flushPendingSave,
    saveDraftImmediately,
    cancelPendingSave,
    clearDraft,
    hasDraftOrPending
  };
}
