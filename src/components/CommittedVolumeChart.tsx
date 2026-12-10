import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import {
  PurchaseRequest,
  PurchaseOrder,
  DisbursementVoucher,
  JournalEntryVoucher
} from '../types/gam';

interface Props {
  prs: PurchaseRequest[];
  pos: PurchaseOrder[];
  dvs: DisbursementVoucher[];
  jevs: JournalEntryVoucher[];
}

interface MonthlyVolumeDatum {
  monthKey: string;
  label: string;
  PR: number;
  PO: number;
  DV: number;
  JEV: number;
  total: number;
}

function extractMonthKey(dateStr?: string, committedAt?: string, createdAt?: string): string | null {
  const candidates = [dateStr, committedAt, createdAt];
  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})/);
    if (isoMatch) {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]);
      if (year >= 2000 && year <= 2100 && month >= 1 && month <= 12) {
        return `${isoMatch[1]}-${isoMatch[2]}`;
      }
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      return `${y}-${m}`;
    }
  }
  return null;
}

function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const dt = new Date(y, m - 1, 1);
  if (Number.isNaN(dt.getTime())) return monthKey;
  return dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

function addMonths(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const dt = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  label?: string;
}

const AeroChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  const total = payload.reduce((acc, item) => acc + (Number(item.value) || 0), 0);

  return (
    <div className="bg-white/90 backdrop-blur-md border border-white/95 ring-1 ring-sky-900/10 rounded-xl px-3.5 py-2.5 shadow-xl text-xs text-[#0F172A] min-w-[150px]">
      <div className="flex items-center justify-between gap-4 pb-1.5 mb-1.5 border-b border-sky-950/10">
        <span className="font-bold tracking-tight">{label}</span>
        <span className="font-mono text-[11px] font-semibold text-teal-800 tabular-nums">
          {total} {total === 1 ? 'doc' : 'docs'}
        </span>
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[#334155]">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const CommittedVolumeChart: React.FC<Props> = ({ prs, pos, dvs, jevs }) => {
  const { chartData, totals } = useMemo(() => {
    const buckets = new Map<string, { PR: number; PO: number; DV: number; JEV: number }>();

    const increment = (monthKey: string | null, type: 'PR' | 'PO' | 'DV' | 'JEV') => {
      if (!monthKey) return;
      const existing = buckets.get(monthKey) || { PR: 0, PO: 0, DV: 0, JEV: 0 };
      existing[type] += 1;
      buckets.set(monthKey, existing);
    };

    prs.forEach((r) => increment(extractMonthKey(r.date, r.committed_at, r.created_at), 'PR'));
    pos.forEach((r) => increment(extractMonthKey(r.date, r.committed_at, r.created_at), 'PO'));
    dvs.forEach((r) => increment(extractMonthKey(r.date, r.committed_at, r.created_at), 'DV'));
    jevs.forEach((r) => increment(extractMonthKey(r.date, r.committed_at, r.created_at), 'JEV'));

    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const observedKeys = Array.from(buckets.keys()).sort();
    const anchorEnd =
      observedKeys.length > 0 && observedKeys[observedKeys.length - 1] > currentMonthKey
        ? observedKeys[observedKeys.length - 1]
        : currentMonthKey;

    // Build a clean 6-month rolling timeline plus any earlier observed months within last 8 months
    const monthKeysSet = new Set<string>();
    for (let i = 5; i >= 0; i--) {
      monthKeysSet.add(addMonths(anchorEnd, -i));
    }
    observedKeys.forEach((k) => monthKeysSet.add(k));

    const sortedKeys = Array.from(monthKeysSet).sort().slice(-8);

    const data: MonthlyVolumeDatum[] = sortedKeys.map((key) => {
      const counts = buckets.get(key) || { PR: 0, PO: 0, DV: 0, JEV: 0 };
      return {
        monthKey: key,
        label: formatMonthLabel(key),
        PR: counts.PR,
        PO: counts.PO,
        DV: counts.DV,
        JEV: counts.JEV,
        total: counts.PR + counts.PO + counts.DV + counts.JEV
      };
    });

    return {
      chartData: data,
      totals: {
        PR: prs.length,
        PO: pos.length,
        DV: dvs.length,
        JEV: jevs.length,
        all: prs.length + pos.length + dvs.length + jevs.length
      }
    };
  }, [prs, pos, dvs, jevs]);

  const seriesMeta: { key: 'PR' | 'PO' | 'DV' | 'JEV'; label: string; color: string }[] = [
    { key: 'PR', label: 'PR (App 60)', color: '#6366F1' },
    { key: 'PO', label: 'PO (App 61)', color: '#0EA5E9' },
    { key: 'DV', label: 'DV (App 32)', color: '#10B981' },
    { key: 'JEV', label: 'JEV (App 36)', color: '#F59E0B' }
  ];

  return (
    <section
      className="no-print bg-white/[0.42] backdrop-blur-md border border-white/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_8px_24px_-6px_rgba(14,116,144,0.12)] rounded-2xl p-4 sm:p-6 space-y-3.5 sm:space-y-4 text-[#0F172A]"
      aria-label="Monthly committed document volume"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 sm:gap-3">
          <div className="relative overflow-hidden p-2 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-sm shadow-teal-600/20 shrink-0 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none">
            <BarChart3 className="w-4 h-4 relative z-10" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold tracking-tight text-[#0F172A]">
              Monthly Committed Document Volume
            </h2>
            <p className="text-xs text-[#334155] mt-0.5">
              {totals.all > 0
                ? 'Committed procurement and accounting filings grouped by month (PR, PO, DV, JEV).'
                : 'Showing 6-month baseline — commit and lock any PR, PO, DV, or JEV form to plot live monthly activity.'}
            </p>
          </div>
        </div>

        {/* Series Legend & Totals */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
          {seriesMeta.map((s) => (
            <span
              key={s.key}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/60 backdrop-blur-md border border-white/85 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] text-[11px] font-medium text-[#0F172A] tabular-nums"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.key}</span>
              <span className="font-mono font-bold text-[#334155]">{totals[s.key]}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="w-full h-52 sm:h-64 pt-1 tabular-nums">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 8, right: 8, left: -20, bottom: 2 }}
            barCategoryGap="20%"
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="rgba(14, 116, 144, 0.12)"
            />
            <XAxis
              dataKey="label"
              interval="preserveStartEnd"
              minTickGap={18}
              tick={{ fill: '#334155', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: 'rgba(14, 116, 144, 0.18)' }}
              tickLine={false}
            />
            <YAxis
              width={36}
              allowDecimals={false}
              tick={{ fill: '#334155', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={<AeroChartTooltip />}
              cursor={{ fill: 'rgba(255, 255, 255, 0.35)' }}
            />
            <Bar dataKey="PR" name="PR (App 60)" fill="#6366F1" radius={[5, 5, 0, 0]} maxBarSize={24} />
            <Bar dataKey="PO" name="PO (App 61)" fill="#0EA5E9" radius={[5, 5, 0, 0]} maxBarSize={24} />
            <Bar dataKey="DV" name="DV (App 32)" fill="#10B981" radius={[5, 5, 0, 0]} maxBarSize={24} />
            <Bar dataKey="JEV" name="JEV (App 36)" fill="#F59E0B" radius={[5, 5, 0, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
