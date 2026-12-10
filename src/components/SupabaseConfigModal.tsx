import React, { useEffect, useState } from 'react';
import {
  getSupabaseCredentials,
  setSupabaseCredentials,
  testSupabaseConnection
} from '../utils/supabaseClient';
import {
  SUPABASE_SQL_SCHEMA,
  SUPABASE_USER_ACCOUNTS_SQL
} from '../data/supabaseSchema';
import {
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  KeyRound,
  Database,
  Globe,
  Copy,
  Check,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfigUpdated: () => void;
}

export const SupabaseConfigModal: React.FC<Props> = ({ isOpen, onClose, onConfigUpdated }) => {
  const initialCreds = getSupabaseCredentials();
  const [url, setUrl] = useState(initialCreds.url);
  const [anonKey, setAnonKey] = useState(initialCreds.anonKey);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showSql, setShowSql] = useState(false);
  const [sqlTab, setSqlTab] = useState<'accounts' | 'full'>('accounts');
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const creds = getSupabaseCredentials();
    setUrl(creds.url);
    setAnonKey(creds.anonKey);
    setTestResult(null);
    setCopiedSql(false);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !testing) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, testing, onClose]);

  if (!isOpen) return null;

  const handleSave = () => {
    setSupabaseCredentials(url, anonKey);
    onConfigUpdated();
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    setSupabaseCredentials(url, anonKey);
    const result = await testSupabaseConnection();
    setTestResult(result);
    setTesting(false);
    onConfigUpdated();
  };

  const activeSql = sqlTab === 'accounts' ? SUPABASE_USER_ACCOUNTS_SQL : SUPABASE_SQL_SCHEMA;

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(activeSql);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-sky-950/30 backdrop-blur-xs p-2.5 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="PhilLedger Supabase Database Integration"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !testing) {
          onClose();
        }
      }}
    >
      <div className="bg-white/80 backdrop-blur-xl rounded-2xl w-full max-w-lg max-h-[94dvh] sm:max-h-[92vh] flex flex-col border border-white/90 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.95),0_20px_50px_-12px_rgba(2,132,199,0.28)] text-[#0F172A] overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/80 flex items-center justify-between gap-2.5 bg-gradient-to-r from-sky-100/75 via-emerald-50/75 to-cyan-100/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative overflow-hidden p-2 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-sm shadow-teal-600/25 shrink-0 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none">
              <Database className="w-5 h-5 relative z-10" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold tracking-tight text-[#0F172A] truncate">
                PhilLedger Supabase Database Integration
              </h2>
              <p className="text-[11px] sm:text-xs text-[#334155] truncate">
                Configure live PostgreSQL remote database or offline local storage
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#334155] hover:text-[#0F172A] rounded-xl hover:bg-white/80 border border-transparent hover:border-white/90 transition cursor-pointer shrink-0"
            aria-label="Close Supabase configuration modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto scrollbar-thin">
          <div className="p-3.5 bg-white/65 backdrop-blur-md border border-white/85 rounded-xl text-xs text-[#334155] leading-relaxed shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
            <strong className="text-[#0F172A]">Live Sync &amp; Accounts:</strong> All 10 GAM forms and registered <span className="font-mono text-[#0F172A]">user_accounts</span> sync automatically with Supabase (no email confirmation needed), with seamless local storage fallback when offline.
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-[#0F172A] mb-1.5 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-teal-700" /> Supabase Project URL
              </label>
              <input
                type="text"
                placeholder="https://your-project-ref.supabase.co"
                className="w-full bg-white/80 backdrop-blur-md border border-white/90 ring-1 ring-sky-900/10 rounded-xl p-2.5 font-mono text-xs text-[#0F172A] placeholder:text-[#334155]/60 focus:border-teal-400 focus:ring-2 focus:ring-teal-500/30 focus:bg-white focus:outline-none shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)] transition"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0F172A] mb-1.5 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-teal-700" /> Supabase Anon / Public API Key
              </label>
              <textarea
                rows={3}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="w-full bg-white/80 backdrop-blur-md border border-white/90 ring-1 ring-sky-900/10 rounded-xl p-2.5 font-mono text-xs text-[#0F172A] placeholder:text-[#334155]/60 focus:border-teal-400 focus:ring-2 focus:ring-teal-500/30 focus:bg-white focus:outline-none resize-none shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)] transition"
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
              />
            </div>
          </div>

          {/* SQL Migration / user_accounts Setup */}
          <div className="bg-white/60 border border-white/85 rounded-xl overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
            <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowSql((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] hover:text-teal-800 cursor-pointer text-left"
              >
                {showSql ? (
                  <ChevronUp className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                )}
                <span>SQL Editor Setup (user_accounts &amp; Schema)</span>
              </button>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/85 hover:bg-white border border-white/90 hover:border-teal-400/80 rounded-lg text-[11px] font-semibold text-teal-800 cursor-pointer transition shrink-0 ml-auto"
              >
                {copiedSql ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Copied SQL</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>{sqlTab === 'accounts' ? 'Copy Accounts SQL' : 'Copy Full SQL'}</span>
                  </>
                )}
              </button>
            </div>
            {showSql && (
              <div className="px-3.5 pb-3 pt-2 border-t border-sky-950/10 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSqlTab('accounts');
                      setCopiedSql(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition ${
                      sqlTab === 'accounts'
                        ? 'bg-teal-600 text-white'
                        : 'bg-white/80 text-[#334155] hover:text-[#0F172A]'
                    }`}
                  >
                    User Accounts Only (Recommended)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSqlTab('full');
                      setCopiedSql(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition ${
                      sqlTab === 'full'
                        ? 'bg-teal-600 text-white'
                        : 'bg-white/80 text-[#334155] hover:text-[#0F172A]'
                    }`}
                  >
                    Full GAM Schema (All Tables)
                  </button>
                </div>
                <p className="text-[11px] text-[#334155]">
                  {sqlTab === 'accounts'
                    ? 'Run this in Supabase SQL Editor if your GAM tables already exist. Adds user_accounts with instant email + password sign-in.'
                    : 'Run this on a fresh or existing Supabase project to create all 10 GAM tables, audit_logs, and user_accounts.'}
                </p>
                <pre className="max-h-36 overflow-auto p-2.5 rounded-lg bg-slate-900 text-slate-100 font-mono text-[10px] leading-relaxed scrollbar-thin">
                  {activeSql}
                </pre>
              </div>
            )}
          </div>

          {/* Test connection result display */}
          {testResult && (
            <div
              className={`p-3 rounded-xl text-xs flex items-start gap-2 border backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] ${
                testResult.success
                  ? 'bg-emerald-50/85 border-emerald-200/90 text-emerald-950'
                  : 'bg-rose-50/85 border-rose-200/90 text-rose-950'
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold">{testResult.success ? 'Connection Successful' : 'Connection Failed'}</p>
                <p className="mt-0.5 text-[11px]">{testResult.message}</p>
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleTest}
              disabled={testing || !url}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-white/85 bg-white/75 hover:bg-white hover:border-teal-400/80 rounded-xl text-xs font-medium text-[#0F172A] shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_4px_12px_-4px_rgba(2,132,199,0.12)] cursor-pointer disabled:opacity-50 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-teal-700 ${testing ? 'animate-spin' : ''}`} />
              <span>{testing ? 'Testing...' : 'Test Connection'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 border border-white/85 bg-white/75 hover:bg-white rounded-xl text-xs font-medium text-[#334155] hover:text-[#0F172A] shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSave();
                  onClose();
                }}
                className="relative overflow-hidden px-4 py-2 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-500 text-white border border-teal-400/80 rounded-xl text-xs font-semibold shadow-md shadow-teal-600/25 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none cursor-pointer transition"
              >
                <span className="relative z-10">Save Settings</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

