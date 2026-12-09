import React, { useState } from 'react';
import { JournalEntryVoucher, JEVAccountingEntry } from '../../types/gam';
import { formatPhilippineCurrency } from '../../utils/numberToWords';
import { DV_RCI_EXAMPLE_ROWS, buildJournalEntryVoucherFromRciRow } from '../../data/seedData';
import { FormattedAmountInput } from './FormattedAmountInput';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { GamUniversityPrintHeader } from './GamUniversityPrintHeader';
import { Plus, Trash2, CheckCircle2, AlertTriangle, FileSpreadsheet } from 'lucide-react';

interface Props {
  data: JournalEntryVoucher;
  onChange: (updated: JournalEntryVoucher) => void;
  isLocked?: boolean;
}

export const JournalEntryVoucherForm: React.FC<Props> = ({ data, onChange, isLocked = false }) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');

  const handleLoadRciPreset = (rowId: string) => {
    setSelectedPresetId(rowId);
    const row = DV_RCI_EXAMPLE_ROWS.find((r) => r.id === rowId);
    if (!row || isLocked) return;
    const generated = buildJournalEntryVoucherFromRciRow(row);
    onChange({
      ...generated,
      id: data.id,
      entity_name: data.entity_name || generated.entity_name,
      is_locked: false
    });
  };

  const handleEntryChange = (index: number, field: keyof JEVAccountingEntry, value: any) => {
    if (isLocked) return;
    const updated = [...data.entries];
    updated[index] = { ...updated[index], [field]: value };
    onChange({ ...data, entries: updated });
  };

  const addEntry = () => {
    if (isLocked) return;
    const newEntry: JEVAccountingEntry = {
      id: `je-${Date.now()}`,
      responsibility_center: '',
      accounts_explanation: '',
      uacs_object_code: '',
      debit: 0,
      credit: 0
    };
    onChange({ ...data, entries: [...data.entries, newEntry] });
  };

  const removeEntry = (index: number) => {
    if (isLocked || data.entries.length <= 1) return;
    onChange({ ...data, entries: data.entries.filter((_, i) => i !== index) });
  };

  const totalDebit = data.entries.reduce((sum, item) => sum + (Number(item.debit) || 0), 0);
  const totalCredit = data.entries.reduce((sum, item) => sum + (Number(item.credit) || 0), 0);
  const diff = Math.abs(totalDebit - totalCredit);
  const isBalanced = diff < 0.01;

  return (
    <>
      {!isLocked && (
        <div className="no-print w-full max-w-[960px] mx-auto mb-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="font-semibold whitespace-nowrap">
              JEV Examples (June 2026 RCI Transactions):
            </span>
          </div>
          <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[240px]">
            <select
              value={selectedPresetId}
              onChange={(e) => handleLoadRciPreset(e.target.value)}
              className="w-full sm:w-96 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium outline-none focus:border-teal-500 cursor-pointer"
              aria-label="Load Journal Entry Voucher example from June 2026 RCI transactions"
            >
              <option value="">Select a June 2026 RCI transaction to load JEV...</option>
              {DV_RCI_EXAMPLE_ROWS.map((row) => (
                <option key={row.id} value={row.id}>
                  DV {row.dv_payroll_no} · Check #{row.serial_no} · {row.payee} · ₱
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
        appendixCode="Appendix 36"
        entityName={data.entity_name}
        onEntityNameChange={(entity_name) => onChange({ ...data, entity_name })}
        isLocked={isLocked}
      />

      {/* Main Top Header Grid */}
      <div className="border border-black grid grid-cols-12">
        {/* Left Side: Title & Fund Cluster */}
        <div className="col-span-8 p-3 border-r border-black flex flex-col justify-between min-w-0">
          <div className="text-center font-bold text-base uppercase tracking-wider mb-3">
            JOURNAL ENTRY VOUCHER
          </div>
          <div className="space-y-1.5">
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

        {/* Right Side: JEV No. & Date */}
        <div className="col-span-4 p-3 flex flex-col justify-center space-y-2 min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-20 whitespace-nowrap shrink-0">JEV No. :</span>
            <input
              type="text"
              className={`flex-1 min-w-0 font-bold font-mono tabular-nums border-b border-dotted border-gray-400 outline-none px-1 break-words ${
                !isLocked && !data.jev_no.trim() ? 'bg-amber-50/70 print:bg-transparent' : ''
              }`}
              value={data.jev_no}
              placeholder="Required JEV No."
              onChange={(e) => onChange({ ...data, jev_no: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-20 whitespace-nowrap shrink-0">Date :</span>
            <input
              type="date"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.date}
              onChange={(e) => onChange({ ...data, date: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Accounting Entries Sub-Banner */}
      <div className="border-x border-b border-black text-center font-bold uppercase py-1 bg-gray-100/70 print:bg-transparent tracking-wide text-xs">
        ACCOUNTING ENTRIES
      </div>

      {/* Table */}
      <table className="w-full table-fixed border-x border-b border-black border-collapse text-left text-xs">
        <colgroup>
          <col className="w-[14%]" />
          <col />
          <col className="w-[14%]" />
          <col className="w-[28%]" />
          <col className="gam-delete-col w-[36px] no-print" />
        </colgroup>
        <thead>
          <tr className="border-b border-black text-center font-bold bg-gray-50 print:bg-transparent">
            <th className="border-r border-black p-2">Responsibility Center</th>
            <th className="border-r border-black p-2">Accounts and Explanation</th>
            <th className="border-r border-black p-2">UACS Object Code</th>
            <th className="border-r border-black p-0">
              <div className="p-1 font-bold">Amount</div>
              <div className="border-t border-black font-normal grid grid-cols-2">
                <span className="border-r border-black py-1 px-0.5">Debit (₱)</span>
                <span className="py-1 px-0.5">Credit (₱)</span>
              </div>
            </th>
            <th className="gam-delete-col w-[36px] p-1 no-print" aria-label="Row actions"></th>
          </tr>
        </thead>
        <tbody>
          {data.entries.map((item, idx) => (
            <tr key={item.id} className="border-b border-black/40 align-top">
              <td className="border-r border-black p-1.5 text-center min-w-0">
                <input
                  type="text"
                  className="w-full outline-none text-center font-mono text-xs break-words"
                  value={item.responsibility_center}
                  placeholder="ADM-01"
                  onChange={(e) => handleEntryChange(idx, 'responsibility_center', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1.5 break-words min-w-0">
                <AutoResizeTextarea
                  minRows={3}
                  className="w-full outline-none leading-relaxed break-words bg-transparent"
                  value={item.accounts_explanation}
                  placeholder="Account title & audit explanation..."
                  onChange={(e) => handleEntryChange(idx, 'accounts_explanation', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1.5 text-center min-w-0">
                <input
                  type="text"
                  className="w-full outline-none text-center font-mono text-xs break-words"
                  value={item.uacs_object_code}
                  placeholder="0-00-00-000"
                  onChange={(e) => handleEntryChange(idx, 'uacs_object_code', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-0 min-w-0">
                <div className="grid grid-cols-2 h-full min-h-[3rem]">
                  <div className="border-r border-black p-1 flex items-center min-w-0">
                    <FormattedAmountInput
                      ariaLabel={`JEV entry ${idx + 1} Debit`}
                      className="w-full outline-none bg-transparent"
                      value={item.debit}
                      disabled={isLocked}
                      onChange={(val) => handleEntryChange(idx, 'debit', val)}
                    />
                  </div>
                  <div className="p-1 flex items-center min-w-0">
                    <FormattedAmountInput
                      ariaLabel={`JEV entry ${idx + 1} Credit`}
                      className="w-full outline-none bg-transparent"
                      value={item.credit}
                      disabled={isLocked}
                      onChange={(val) => handleEntryChange(idx, 'credit', val)}
                    />
                  </div>
                </div>
              </td>
              <td className="gam-delete-col w-[36px] p-1 text-center no-print align-middle">
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => removeEntry(idx)}
                    className="inline-flex items-center justify-center text-gray-400 hover:text-red-600 p-0.5 cursor-pointer"
                    disabled={data.entries.length <= 1}
                    title="Remove Entry"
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
              <td colSpan={5} className="p-1.5 text-center">
                <button
                  type="button"
                  onClick={addEntry}
                  className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-900 font-sans font-medium px-2 py-0.5 bg-white border border-blue-300 rounded shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Accounting Entry Line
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
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">
              <div className="grid grid-cols-2 h-full">
                <div className="border-r border-black h-full">&nbsp;</div>
                <div className="h-full">&nbsp;</div>
              </div>
            </td>
            <td className="gam-delete-col w-[36px] no-print"></td>
          </tr>

          {/* Total Row */}
          <tr className="border-b border-black font-bold bg-gray-100/70 print:bg-transparent">
            <td colSpan={3} className="border-r border-black p-2 text-right uppercase tracking-wider">
              TOTAL :
            </td>
            <td className="border-r border-black p-0 font-mono tabular-nums text-xs min-w-0">
              <div className="grid grid-cols-2">
                <div className="border-r border-black p-2 text-right min-w-0 break-words">
                  ₱{formatPhilippineCurrency(totalDebit)}
                </div>
                <div className="p-2 text-right min-w-0 break-words">
                  ₱{formatPhilippineCurrency(totalCredit)}
                </div>
              </div>
            </td>
            <td className="no-print"></td>
          </tr>
        </tbody>
      </table>

      {/* Balance Verification Banner (No Print) */}
      <div className="no-print my-2 p-2 rounded flex items-center justify-between text-xs font-sans">
        {isBalanced ? (
          <div className="flex items-center gap-1.5 text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded w-full">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">Journals are balanced!</span>
            <span className="text-gray-600 ml-2 tabular-nums">Total Debits equal Total Credits (₱{formatPhilippineCurrency(totalDebit)}).</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-amber-900 bg-amber-50 border border-amber-300 px-3 py-1.5 rounded w-full">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-bold">Journal Imbalance:</span>
            <span className="tabular-nums">Difference of ₱{formatPhilippineCurrency(diff)}. Total Debits (₱{formatPhilippineCurrency(totalDebit)}) ≠ Total Credits (₱{formatPhilippineCurrency(totalCredit)}).</span>
          </div>
        )}
      </div>

      {/* Signatures Section */}
      <div className="border-x border-b border-black grid grid-cols-2 text-xs page-break-inside-avoid">
        {/* Prepared By */}
        <div className="border-r border-black p-3 flex flex-col justify-between h-36">
          <div className="font-bold">Prepared by:</div>
          <div className="text-center space-y-1">
            <div className="h-6 border-b border-black flex items-end justify-center">
              <span className="text-[10px] text-gray-400 italic no-print">(Signature)</span>
            </div>
            <input
              type="text"
              className="w-full font-bold uppercase text-center border-b border-dotted border-gray-400 outline-none"
              value={data.prepared_by_name}
              placeholder="ACCOUNTING PERSONNEL NAME"
              onChange={(e) => onChange({ ...data, prepared_by_name: e.target.value })}
            />
            <input
              type="text"
              className="w-full text-center text-[11px] text-gray-800 outline-none italic"
              value={data.prepared_by_designation}
              placeholder="Accounting Personnel"
              onChange={(e) => onChange({ ...data, prepared_by_designation: e.target.value })}
            />
          </div>
        </div>

        {/* Certified Correct */}
        <div className="p-3 flex flex-col justify-between h-36">
          <div className="font-bold">Certified Correct:</div>
          <div className="text-center space-y-1">
            <div className="h-6 border-b border-black flex items-end justify-center">
              <span className="text-[10px] text-gray-400 italic no-print">(Signature)</span>
            </div>
            <input
              type="text"
              className="w-full font-bold uppercase text-center border-b border-dotted border-gray-400 outline-none"
              value={data.certified_by_name}
              placeholder="HEAD OF ACCOUNTING DIVISION"
              onChange={(e) => onChange({ ...data, certified_by_name: e.target.value })}
            />
            <input
              type="text"
              className="w-full text-center text-[11px] text-gray-800 outline-none italic"
              value={data.certified_by_designation}
              placeholder="Head, Accounting Division/Unit"
              onChange={(e) => onChange({ ...data, certified_by_designation: e.target.value })}
            />
          </div>
        </div>
      </div>
      </fieldset>
    </div>
    </>
  );
};
