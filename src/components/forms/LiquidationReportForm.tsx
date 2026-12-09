import React, { useState } from 'react';
import { LiquidationReport, LiquidationParticularItem } from '../../types/gam';
import { formatPhilippineCurrency } from '../../utils/numberToWords';
import { CA_RCI_EXAMPLE_ROWS, buildLiquidationReportFromRciRow } from '../../data/seedData';
import { FormattedAmountInput } from './FormattedAmountInput';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { GamUniversityPrintHeader } from './GamUniversityPrintHeader';
import { Plus, Trash2, FileSpreadsheet } from 'lucide-react';

interface Props {
  data: LiquidationReport;
  onChange: (updated: LiquidationReport) => void;
  isLocked?: boolean;
}

export const LiquidationReportForm: React.FC<Props> = ({ data, onChange, isLocked = false }) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');

  const handleLoadCaPreset = (rowId: string) => {
    setSelectedPresetId(rowId);
    const row = CA_RCI_EXAMPLE_ROWS.find((r) => r.id === rowId);
    if (!row || isLocked) return;
    const generated = buildLiquidationReportFromRciRow(row);
    onChange({
      ...generated,
      id: data.id,
      entity_name: data.entity_name || generated.entity_name,
      is_locked: false
    });
  };

  const sumParticulars = (items: LiquidationParticularItem[]) =>
    Number(items.reduce((s, p) => s + (Number(p.amount) || 0), 0).toFixed(2));

  const computeBalances = (advanceRaw: number, totalSpent: number) => {
    const advance = Number((Number.isFinite(advanceRaw) ? advanceRaw : 0).toFixed(2));
    const spent = Number(totalSpent.toFixed(2));
    const refund = advance > spent ? Number((advance - spent).toFixed(2)) : 0;
    const reimburse = spent > advance ? Number((spent - advance).toFixed(2)) : 0;
    return { advance, refund, reimburse };
  };

  const handleParticularChange = (index: number, field: keyof LiquidationParticularItem, value: any) => {
    if (isLocked) return;
    const updated = [...data.particulars];
    updated[index] = { ...updated[index], [field]: value };
    const totalSpent = sumParticulars(updated);
    const { refund, reimburse } = computeBalances(Number(data.cash_advance_amount) || 0, totalSpent);

    onChange({
      ...data,
      particulars: updated,
      refund_amount: refund,
      amount_reimbursed: reimburse
    });
  };

  const handleAdvanceChange = (advanceInput: number) => {
    if (isLocked) return;
    const totalSpent = sumParticulars(data.particulars);
    const { advance, refund, reimburse } = computeBalances(advanceInput, totalSpent);

    onChange({
      ...data,
      cash_advance_amount: advance,
      refund_amount: refund,
      amount_reimbursed: reimburse
    });
  };

  const addParticular = () => {
    if (isLocked) return;
    const newItem: LiquidationParticularItem = {
      id: `lrp-${Date.now()}`,
      particulars: '',
      amount: 0
    };
    onChange({ ...data, particulars: [...data.particulars, newItem] });
  };

  const removeParticular = (index: number) => {
    if (isLocked || data.particulars.length <= 1) return;
    const updated = data.particulars.filter((_, i) => i !== index);
    const totalSpent = sumParticulars(updated);
    const { refund, reimburse } = computeBalances(Number(data.cash_advance_amount) || 0, totalSpent);

    onChange({
      ...data,
      particulars: updated,
      refund_amount: refund,
      amount_reimbursed: reimburse
    });
  };

  const totalSpent = sumParticulars(data.particulars);

  return (
    <>
      {!isLocked && (
        <div className="no-print w-full max-w-[960px] mx-auto mb-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="font-semibold whitespace-nowrap">
              CA Examples (June 2026 RCI Cash Advances):
            </span>
          </div>
          <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[240px]">
            <select
              value={selectedPresetId}
              onChange={(e) => handleLoadCaPreset(e.target.value)}
              className="w-full sm:w-96 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium outline-none focus:border-teal-500 cursor-pointer"
              aria-label="Load Liquidation Report example from June 2026 RCI Cash Advances"
            >
              <option value="">Select a June 2026 Cash Advance transaction...</option>
              {CA_RCI_EXAMPLE_ROWS.map((row) => (
                <option key={row.id} value={row.id}>
                  Check #{row.serial_no} · DV {row.dv_payroll_no} · {row.payee} · ₱
                  {formatPhilippineCurrency(row.amount)}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    <div
      className={`gam-document gam-document-sheet border-2 border-black p-5 sm:p-6 bg-white text-black text-xs w-full max-w-[960px] min-w-0 mx-auto box-border ${
        isLocked ? 'gam-document-locked' : ''
      }`}
    >
      <fieldset disabled={isLocked} className="border-0 p-0 m-0 min-w-0 w-full">
      <GamUniversityPrintHeader
        appendixCode="Appendix 44"
        entityName={data.entity_name}
        onEntityNameChange={(entity_name) => onChange({ ...data, entity_name })}
        isLocked={isLocked}
      />

      {/* Top Header Grid */}
      <div className="border border-black grid grid-cols-12">
        <div className="col-span-8 p-3 border-r border-black flex flex-col justify-between min-w-0">
          <div className="text-center font-bold text-base uppercase tracking-wider mb-1">
            LIQUIDATION REPORT
          </div>
          <div className="flex flex-wrap items-baseline justify-center mb-3 gap-1">
            <span className="font-semibold whitespace-nowrap">Period Covered :</span>
            <input
              type="text"
              className="border-b border-dotted border-gray-400 outline-none px-1 text-center w-56 max-w-full"
              value={data.period_covered}
              placeholder="e.g. June 18-25, 2026"
              onChange={(e) => onChange({ ...data, period_covered: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline min-w-0">
              <span className="font-bold w-28 whitespace-nowrap shrink-0">Fund Cluster :</span>
              <input
                type="text"
                className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
                value={data.fund_cluster}
                onChange={(e) => onChange({ ...data, fund_cluster: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Right Header Box */}
        <div className="col-span-4 p-2.5 flex flex-col justify-center space-y-1.5 min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-22 whitespace-nowrap shrink-0">Serial No. :</span>
            <input
              type="text"
              className={`flex-1 min-w-0 font-mono tabular-nums font-bold border-b border-dotted border-gray-400 outline-none px-1 break-words ${
                !isLocked && !data.serial_no.trim() ? 'bg-amber-50/70 print:bg-transparent' : ''
              }`}
              value={data.serial_no}
              onChange={(e) => onChange({ ...data, serial_no: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-22 whitespace-nowrap shrink-0">Date :</span>
            <input
              type="date"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.date}
              onChange={(e) => onChange({ ...data, date: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-22 whitespace-nowrap shrink-0">Resp. Code :</span>
            <input
              type="text"
              className="flex-1 min-w-0 font-mono border-b border-dotted border-gray-400 outline-none px-1 text-xs"
              value={data.responsibility_center_code}
              onChange={(e) => onChange({ ...data, responsibility_center_code: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Particulars Table */}
      <table className="w-full table-fixed border-x border-b border-black border-collapse text-left text-xs">
        <colgroup>
          <col />
          <col className="w-[24%]" />
          <col className="gam-delete-col w-[36px] no-print" />
        </colgroup>
        <thead>
          <tr className="border-b border-black text-center font-bold bg-gray-50 print:bg-transparent">
            <th className="border-r border-black p-2">PARTICULARS</th>
            <th className="border-r border-black p-2 text-right pr-3">AMOUNT</th>
            <th className="gam-delete-col w-[36px] p-1 no-print" aria-label="Row actions"></th>
          </tr>
        </thead>
        <tbody>
          {data.particulars.map((item, idx) => (
            <tr key={item.id} className="border-b border-black/40 align-top">
              <td className="border-r border-black p-1.5 break-words">
                <AutoResizeTextarea
                  minRows={3}
                  className="w-full outline-none leading-relaxed break-words bg-transparent"
                  value={item.particulars}
                  placeholder="Official travel itinerary, fares, lodging, official registration, CERR..."
                  onChange={(e) => handleParticularChange(idx, 'particulars', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1.5 align-middle min-w-0">
                <FormattedAmountInput
                  ariaLabel={`Liquidation line ${idx + 1} Amount`}
                  className="w-full outline-none font-semibold text-xs bg-transparent"
                  value={item.amount}
                  placeholder="0.00"
                  disabled={isLocked}
                  onChange={(val) => handleParticularChange(idx, 'amount', val)}
                />
              </td>
              <td className="gam-delete-col w-[36px] p-1 text-center no-print align-middle">
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => removeParticular(idx)}
                    className="inline-flex items-center justify-center text-gray-400 hover:text-red-600 p-0.5 cursor-pointer"
                    disabled={data.particulars.length <= 1}
                    title="Remove Expense Line"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </td>
            </tr>
          ))}

          {/* Add Row Button */}
          {!isLocked && (
            <tr className="no-print border-b border-black bg-gray-50/50">
              <td colSpan={3} className="p-1.5 text-center">
                <button
                  type="button"
                  onClick={addParticular}
                  className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-900 font-sans font-medium px-2 py-0.5 bg-white border border-blue-300 rounded shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Expense Particular Line
                </button>
              </td>
            </tr>
          )}

          {/* Single-page A4 Vertical Fill Spacer */}
          <tr
            data-gam-spacer-row="true"
            className="hidden border-b border-black/40"
            aria-hidden="true"
          >
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="gam-delete-col w-[36px] no-print"></td>
          </tr>

          {/* TOTAL AMOUNT SPENT */}
          <tr className="border-b border-black font-bold bg-gray-100/60 print:bg-transparent">
            <td className="border-r border-black p-2 text-left uppercase tracking-wider">
              TOTAL AMOUNT SPENT
            </td>
            <td className="border-r border-black p-2 text-right font-mono tabular-nums text-sm font-bold text-blue-950 break-words min-w-0">
              ₱{formatPhilippineCurrency(totalSpent)}
            </td>
            <td className="no-print"></td>
          </tr>

          {/* CASH ADVANCE DETAILS */}
          <tr className="border-b border-black">
            <td className="border-r border-black p-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>AMOUNT OF CASH ADVANCE PER DV NO.</span>
                <input
                  type="text"
                  className="font-mono tabular-nums border-b border-black outline-none px-1 w-28 font-bold"
                  value={data.cash_advance_dv_no}
                  onChange={(e) => onChange({ ...data, cash_advance_dv_no: e.target.value })}
                />
                <span>DTD.</span>
                <input
                  type="date"
                  className="border-b border-black outline-none px-1"
                  value={data.cash_advance_dv_date}
                  onChange={(e) => onChange({ ...data, cash_advance_dv_date: e.target.value })}
                />
              </div>
            </td>
            <td className="border-r border-black p-2 text-right font-mono tabular-nums min-w-0">
              <FormattedAmountInput
                ariaLabel="Amount of Cash Advance"
                className="w-full outline-none font-bold bg-transparent"
                value={data.cash_advance_amount}
                placeholder="0.00"
                disabled={isLocked}
                onChange={(val) => handleAdvanceChange(val)}
              />
            </td>
            <td className="no-print"></td>
          </tr>

          {/* AMOUNT REFUNDED */}
          <tr className="border-b border-black">
            <td className="border-r border-black p-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>AMOUNT REFUNDED PER OR NO.</span>
                <input
                  type="text"
                  className="font-mono tabular-nums border-b border-black outline-none px-1 w-28"
                  value={data.refund_or_no}
                  onChange={(e) => onChange({ ...data, refund_or_no: e.target.value })}
                />
                <span>DTD.</span>
                <input
                  type="date"
                  className="border-b border-black outline-none px-1"
                  value={data.refund_or_date}
                  onChange={(e) => onChange({ ...data, refund_or_date: e.target.value })}
                />
              </div>
            </td>
            <td className="border-r border-black p-2 text-right font-mono tabular-nums text-emerald-800 font-bold break-words min-w-0">
              ₱{formatPhilippineCurrency(data.refund_amount)}
            </td>
            <td className="no-print"></td>
          </tr>

          {/* AMOUNT TO BE REIMBURSED */}
          <tr className="border-b border-black font-bold bg-gray-50 print:bg-transparent">
            <td className="border-r border-black p-2 text-left uppercase tracking-wider">
              AMOUNT TO BE REIMBURSED
            </td>
            <td className="border-r border-black p-2 text-right font-mono tabular-nums text-sm font-bold text-indigo-900 break-words min-w-0">
              ₱{formatPhilippineCurrency(data.amount_reimbursed)}
            </td>
            <td className="no-print"></td>
          </tr>
        </tbody>
      </table>

      {/* Signatures Grid A, B, C */}
      <div className="border-x border-b border-black grid grid-cols-3 text-xs page-break-inside-avoid">
        {/* A: Claimant */}
        <div className="border-r border-black p-2.5 flex flex-col justify-between min-h-44 min-w-0">
          <div className="font-bold">
            A. Certified: Correctness of the above data
          </div>
          <div className="text-center space-y-1">
            <div className="h-6 border-b border-black flex items-end justify-center">
              <span className="text-[10px] text-gray-400 italic no-print">(Signature of Claimant)</span>
            </div>
            <input
              type="text"
              className="w-full font-bold uppercase text-center border-b border-dotted border-gray-400 outline-none text-[11px]"
              value={data.claimant_name}
              placeholder="NAME OF CLAIMANT"
              onChange={(e) => onChange({ ...data, claimant_name: e.target.value })}
            />
            <div className="text-[10px] text-gray-700 italic">Signature over Printed Name<br />Claimant</div>
            <div className="flex justify-center items-center gap-1 pt-1">
              <span className="font-semibold text-[10px]">Date:</span>
              <input
                type="date"
                className="border-b border-dotted border-gray-400 outline-none text-[10px]"
                value={data.claimant_date}
                onChange={(e) => onChange({ ...data, claimant_date: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* B: Supervisor */}
        <div className="border-r border-black p-2.5 flex flex-col justify-between min-h-44 min-w-0">
          <div className="font-bold">
            B. Certified: Purpose of travel / cash advance duly accomplished
          </div>
          <div className="text-center space-y-1">
            <div className="h-6 border-b border-black flex items-end justify-center">
              <span className="text-[10px] text-gray-400 italic no-print">(Signature of Supervisor)</span>
            </div>
            <input
              type="text"
              className="w-full font-bold uppercase text-center border-b border-dotted border-gray-400 outline-none text-[11px]"
              value={data.supervisor_name}
              placeholder="IMMEDIATE SUPERVISOR"
              onChange={(e) => onChange({ ...data, supervisor_name: e.target.value })}
            />
            <div className="text-[10px] text-gray-700 italic">Signature over Printed Name<br />Immediate Supervisor</div>
            <div className="flex justify-center items-center gap-1 pt-1">
              <span className="font-semibold text-[10px]">Date:</span>
              <input
                type="date"
                className="border-b border-dotted border-gray-400 outline-none text-[10px]"
                value={data.supervisor_date}
                onChange={(e) => onChange({ ...data, supervisor_date: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* C: Accounting Division */}
        <div className="p-2.5 flex flex-col justify-between min-h-44 min-w-0">
          <div className="font-bold">
            C. Certified: Supporting documents complete and proper
          </div>
          <div className="text-center space-y-1">
            <div className="h-6 border-b border-black flex items-end justify-center">
              <span className="text-[10px] text-gray-400 italic no-print">(Signature of Accounting Head)</span>
            </div>
            <input
              type="text"
              className="w-full font-bold uppercase text-center border-b border-dotted border-gray-400 outline-none text-[11px]"
              value={data.accounting_head_name}
              placeholder="HEAD OF ACCOUNTING UNIT"
              onChange={(e) => onChange({ ...data, accounting_head_name: e.target.value })}
            />
            <div className="text-[10px] text-gray-700 italic">Signature over Printed Name<br />Head, Accounting Division Unit</div>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-1 text-[10px] min-w-0">
              <div className="flex items-center gap-1 min-w-0 flex-1">
                <span className="font-semibold shrink-0">JEV No.:</span>
                <input
                  type="text"
                  className="flex-1 min-w-0 font-mono border-b border-dotted border-gray-400 outline-none"
                  value={data.jev_no}
                  onChange={(e) => onChange({ ...data, jev_no: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-1 min-w-0">
                <span className="font-semibold shrink-0">Date:</span>
                <input
                  type="date"
                  className="min-w-0 max-w-[105px] border-b border-dotted border-gray-400 outline-none"
                  value={data.accounting_date}
                  onChange={(e) => onChange({ ...data, accounting_date: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      </fieldset>
    </div>
    </>
  );
};
