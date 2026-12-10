import React, { useState, useEffect } from 'react';
import { AppendixKey, APPENDICES_LIST, AppendixItem } from './HeaderNav';
import { AppendixStat } from './DashboardView';
import { LayoutDashboard, Check, X, Search, ArrowLeft, Lock, FileEdit, LogOut } from 'lucide-react';
import { UserAccount } from '../types/gam';

interface Props {
  activeAppendix: AppendixKey;
  onSelectAppendix: (key: AppendixKey) => void;
  onReturnToDashboard: () => void;
  isOpen: boolean;
  onClose: () => void;
  appendixStats?: Record<AppendixKey, AppendixStat>;
  currentUser?: UserAccount | null;
  onLogout?: () => void;
}

const CATEGORY_DOT_COLORS: Record<string, string> = {
  Procurement: 'bg-indigo-500',
  Disbursement: 'bg-emerald-600',
  Accounting: 'bg-amber-500',
  Inventory: 'bg-sky-500'
};

export const SidebarNav: React.FC<Props> = ({
  activeAppendix,
  onSelectAppendix,
  onReturnToDashboard,
  isOpen,
  onClose,
  appendixStats,
  currentUser,
  onLogout
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  const normalizedQuery = query.trim().toLowerCase();
  const matchesQuery = (item: AppendixItem) =>
    !normalizedQuery ||
    item.code.toLowerCase().includes(normalizedQuery) ||
    item.name.toLowerCase().includes(normalizedQuery) ||
    item.category.toLowerCase().includes(normalizedQuery);

  const categories: { name: string; rawCategory: string; items: AppendixItem[] }[] = [
    {
      name: 'Procurement',
      rawCategory: 'Procurement',
      items: APPENDICES_LIST.filter((a) => a.category === 'Procurement' && matchesQuery(a))
    },
    {
      name: 'Disbursement',
      rawCategory: 'Disbursement',
      items: APPENDICES_LIST.filter((a) => a.category === 'Disbursement' && matchesQuery(a))
    },
    {
      name: 'Accounting & Ledgers',
      rawCategory: 'Accounting',
      items: APPENDICES_LIST.filter((a) => a.category === 'Accounting' && matchesQuery(a))
    },
    {
      name: 'Inventory & Stocks',
      rawCategory: 'Inventory',
      items: APPENDICES_LIST.filter((a) => a.category === 'Inventory' && matchesQuery(a))
    }
  ].filter((cat) => cat.items.length > 0);

  const handleSelect = (key: AppendixKey) => {
    onSelectAppendix(key);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Switch GAM Form"
    >
      {/* Keep workspace backdrop blur untouched */}
      <div
        className="fixed inset-0 bg-sky-950/25 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <aside className="relative w-[88vw] max-w-xs sm:w-80 h-full bg-white/70 backdrop-blur-xl text-[#0F172A] border-l border-white/90 shadow-[inset_1.5px_0_1px_rgba(255,255,255,0.95),-12px_0_40px_-8px_rgba(2,132,199,0.22)] z-10 flex flex-col select-none">
        {/* Drawer Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/75 flex items-center justify-between shrink-0 bg-gradient-to-r from-sky-100/75 via-emerald-50/75 to-cyan-100/75 shadow-[inset_0_-1px_0_rgba(14,116,144,0.08)]">
          <div className="min-w-0">
            <h2 className="font-bold text-base tracking-tight text-[#0F172A]">
              Switch Form
            </h2>
            <p className="text-[11px] font-mono text-teal-900 mt-0.5 tabular-nums">
              10 COA GAM Appendices
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#334155] hover:text-[#0F172A] rounded-xl hover:bg-white/80 border border-transparent hover:border-white/90 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600"
            aria-label="Close form switcher"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Return to Dashboard + Quick Filter */}
        <div className="p-4 border-b border-white/75 bg-white/40 space-y-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onReturnToDashboard();
              onClose();
            }}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/65 hover:bg-white/85 text-[#0F172A] border border-white/80 hover:border-teal-400/80 text-xs font-semibold flex items-center justify-between transition-all cursor-pointer group shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_6px_16px_-4px_rgba(2,132,199,0.12)]"
          >
            <span className="flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4 text-teal-700" />
              <span>Welcome Dashboard</span>
            </span>
            <ArrowLeft className="w-3.5 h-3.5 text-[#334155] group-hover:text-teal-700 group-hover:-translate-x-0.5 transition" />
          </button>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-sky-700 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter forms (e.g. DV, Check, PO)..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white/70 border border-white/85 focus:border-teal-400 focus:bg-white/95 outline-none text-xs text-[#0F172A] placeholder:text-[#334155]/70 transition shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)]"
            />
          </div>
        </div>

        {/* Categorized Appendices List with extra bottom scroll comfort */}
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-8 space-y-5 scrollbar-thin">
          {categories.length === 0 ? (
            <div className="text-center py-10 px-4 text-xs text-[#334155]">
              No matching appendix found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            categories.map((cat) => (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex items-center justify-between px-2 pb-1 border-b border-sky-900/10">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#334155]">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        CATEGORY_DOT_COLORS[cat.rawCategory] || 'bg-slate-400'
                      }`}
                    />
                    <span>{cat.name}</span>
                  </span>
                  <span className="font-mono text-[10px] font-medium text-[#334155] tabular-nums">
                    {cat.items.length}
                  </span>
                </div>

                <div className="space-y-1.5 pt-0.5">
                  {cat.items.map((item) => {
                    const isActive = activeAppendix === item.key;
                    const IconComp = item.icon;
                    const stat = appendixStats?.[item.key];
                    const isLocked = Boolean(stat?.isLocked);

                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelect(item.key)}
                        className={`w-full text-left px-2.5 py-2.5 rounded-xl transition-all duration-150 flex items-center gap-3 cursor-pointer group ${
                          isActive
                            ? 'bg-gradient-to-r from-emerald-500/15 to-cyan-500/10 text-[#0F172A] border border-teal-400/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_6px_16px_-4px_rgba(13,148,136,0.2)]'
                            : 'text-[#0F172A] border border-transparent hover:-translate-y-[1px] hover:bg-white/60 hover:border-white/90 hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_6px_14px_-4px_rgba(2,132,199,0.12)]'
                        }`}
                      >
                        <div
                          className={`relative overflow-hidden p-2 rounded-lg shrink-0 transition-all duration-150 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/30 after:pointer-events-none ${
                            isActive
                              ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-sm shadow-teal-600/25 ring-1 ring-white/50'
                              : 'bg-gradient-to-br from-sky-400/20 to-emerald-400/20 border border-white/85 text-teal-800 group-hover:from-emerald-500 group-hover:via-teal-500 group-hover:to-cyan-600 group-hover:text-white group-hover:shadow-sm'
                          }`}
                        >
                          <IconComp className="w-3.5 h-3.5 relative z-10" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-mono text-[10px] font-semibold tracking-tight px-1.5 py-0.5 rounded-md border ${
                                isActive
                                  ? 'bg-white/75 text-teal-900 border-teal-300/80'
                                  : 'bg-white/55 text-[#334155] border-white/80 group-hover:bg-white/80'
                              }`}
                            >
                              {item.code}
                            </span>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {stat && (
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-semibold ${
                                    isLocked
                                      ? 'bg-emerald-50/90 text-teal-900 border-emerald-300/85'
                                      : 'bg-amber-50/90 text-amber-900 border-amber-300/85'
                                  }`}
                                  title={
                                    isLocked
                                      ? 'Locked immutable record'
                                      : 'Editable local draft'
                                  }
                                >
                                  {isLocked ? (
                                    <Lock className="w-2.5 h-2.5 text-teal-700 shrink-0" />
                                  ) : (
                                    <FileEdit className="w-2.5 h-2.5 text-amber-700 shrink-0" />
                                  )}
                                  <span>{isLocked ? 'Locked' : 'Draft'}</span>
                                </span>
                              )}

                              {isActive && (
                                <Check className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                              )}
                            </div>
                          </div>

                          <div
                            className={`text-xs truncate mt-1 ${
                              isActive
                                ? 'font-bold text-[#0F172A]'
                                : 'font-semibold text-[#0F172A] group-hover:text-teal-950'
                            }`}
                          >
                            {item.name.split(' (')[0]}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Frosted Footer */}
        <div className="px-4 py-3 border-t border-white/80 bg-white/55 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] text-[11px] text-[#334155] space-y-2.5 shrink-0">
          {currentUser && (
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-sky-950/10">
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#0F172A] truncate">
                  {currentUser.full_name}
                </div>
                <div className="text-[10px] text-[#334155] truncate">{currentUser.email}</div>
              </div>
              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogout();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/80 hover:bg-rose-50 text-[#0F172A] hover:text-rose-800 border border-white/90 hover:border-rose-200 text-[11px] font-semibold transition cursor-pointer shrink-0"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Log Out</span>
                </button>
              )}
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium truncate">Active draft auto-saved</span>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-white/70 border border-white/90 text-[#334155] shrink-0">
              ESC to close
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
};

