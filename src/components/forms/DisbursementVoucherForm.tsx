import React, { useState } from 'react';
import { DisbursementVoucher, DVParticularItem, DVAccountingEntry } from '../../types/gam';
import { formatPhilippineCurrency } from '../../utils/numberToWords';
import { DV_RCI_EXAMPLE_ROWS, buildDisbursementVoucherFromRciRow } from '../../data/seedData';
import { FormattedAmountInput } from './FormattedAmountInput';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { GamUniversityPrintHeader } from './GamUniversityPrintHeader';
import { Plus, Trash2, CheckCircle2, AlertCircle, FileSpreadsheet } from 'lucide-react';

interface Props {
  data: DisbursementVoucher;
  onChange: (updated: DisbursementVoucher) => void;
  isLocked?: boolean;
}

export const DisbursementVoucherForm: React.FC<Props> = ({ data, onChange, isLocked = false }) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');

  const handleLoadRciPreset = (rowId: string) => {
    setSelectedPresetId(rowId);
    const row = DV_RCI_EXAMPLE_ROWS.find((r) => r.id === rowId);
    if (!row || isLocked) return;
    const generated = buildDisbursementVoucherFromRciRow(row);
    onChange({
      ...generated,
      id: data.id,
      entity_name: data.entity_name || generated.entity_name,
      is_locked: false
    });
  };

  // Particulars handlers
  const handleParticularChange = (index: number, field: keyof DVParticularItem, value: any) => {
    if (isLocked) return;
    const updated = [...data.particulars];
    updated[index] = { ...updated[index], [field]: value };
    const newAmountDue = updated.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    onChange({ ...data, particulars: updated, amount_due: newAmountDue });
  };

  const addParticular = () => {
    if (isLocked) return;
    const newItem: DVParticularItem = {
      id: `dvp-${Date.now()}`,
      particulars: '',
      responsibility_center: '',
      mfo_pap: '',
      amount: 0
    };
    onChange({ ...data, particulars: [...data.particulars, newItem] });
  };

  const removeParticular = (index: number) => {
    if (isLocked || data.particulars.length <= 1) return;
    const updated = data.particulars.filter((_, i) => i !== index);
    const newAmountDue = updated.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    onChange({ ...data, particulars: updated, amount_due: newAmountDue });
  };

  // Accounting entries handlers
  const handleEntryChange = (index: number, field: keyof DVAccountingEntry, value: any) => {
    if (isLocked) return;
    const updated = [...data.accounting_entries];
    updated[index] = { ...updated[index], [field]: value };
    onChange({ ...data, accounting_entries: updated });
  };

  const addEntry = () => {
    if (isLocked) return;
    const newEntry: DVAccountingEntry = {
      id: `dva-${Date.now()}`,
      account_title: '',
      uacs_code: '',
      debit: 0,
      credit: 0
    };
    onChange({ ...data, accounting_entries: [...data.accounting_entries, newEntry] });
  };

  const removeEntry = (index: number) => {
    if (isLocked || data.accounting_entries.length <= 1) return;
    onChange({ ...data, accounting_entries: data.accounting_entries.filter((_, i) => i !== index) });
  };

  const totalDebit = data.accounting_entries.reduce((s, e) => s + (Number(e.debit) || 0), 0);
  const totalCredit = data.accounting_entries.reduce((s, e) => s + (Number(e.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;
  const isPaid = Boolean(data.check_ada_no?.trim() && data.check_date?.trim());

  return (
    <>
      {!isLocked && (
        <div className="no-print w-full max-w-[960px] mx-auto mb-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="font-semibold whitespace-nowrap">
              DV Example Presets (June 2026 RCI Transactions):
            </span>
          </div>
          <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[240px]">
            <select
              value={selectedPresetId}
              onChange={(e) => handleLoadRciPreset(e.target.value)}
              className="w-full sm:w-96 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium outline-none focus:border-teal-500 cursor-pointer"
              aria-label="Load Disbursement Voucher example from June 2026 RCI transactions"
            >
              <option value="">Select a June 2026 RCI transaction to load DV...</option>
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
        className={`gam-document gam-document-sheet relative overflow-hidden border-2 border-black p-5 sm:p-6 bg-white text-black text-xs w-full max-w-[820px] min-w-0 mx-auto box-border ${
          isLocked ? 'gam-document-locked' : ''
        }`}
      >
        {isPaid && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-10 top-1/3 z-10 -rotate-12 border-4 border-emerald-700/30 rounded-md px-5 py-2 text-center bg-white/10"
          >
            <div className="text-3xl font-black tracking-[0.25em] text-emerald-700/35 leading-none">
              PAID
            </div>
            <div className="text-[10px] font-mono font-bold tracking-wider text-emerald-800/45 mt-1">
              {data.mode_of_payment} #{data.check_ada_no} · {data.check_date}
            </div>
          </div>
        )}
        <fieldset disabled={isLocked} className="relative z-20 border-0 p-0 m-0 min-w-0 w-full">
        <GamUniversityPrintHeader
          appendixCode="Appendix 32"
          entityName={data.entity_name}
          onEntityNameChange={(entity_name) => onChange({ ...data, entity_name })}
          isLocked={isLocked}
        />

      {/* Main Header Container */}
      <div className="border border-black grid grid-cols-12">
        <div className="col-span-8 p-3 flex flex-col justify-center items-center border-r border-black min-w-0">
          <span className="font-bold text-base tracking-wider uppercase text-center">
            DISBURSEMENT VOUCHER
          </span>
        </div>

        <div className="col-span-4 p-2 space-y-1.5 text-xs min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-24 whitespace-nowrap shrink-0">Fund Cluster :</span>
            <input
              type="text"
              className="flex-1 min-w-0 font-mono border-b border-dotted border-gray-400 outline-none px-1"
              value={data.fund_cluster}
              onChange={(e) => onChange({ ...data, fund_cluster: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-24 whitespace-nowrap shrink-0">Date :</span>
            <input
              type="date"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.date}
              onChange={(e) => onChange({ ...data, date: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-24 whitespace-nowrap shrink-0">DV No. :</span>
            <input
              type="text"
              className={`flex-1 min-w-0 font-bold font-mono tabular-nums border-b border-dotted border-gray-400 outline-none px-1 break-words ${
                !isLocked && !data.dv_no.trim() ? 'bg-amber-50/70 print:bg-transparent' : ''
              }`}
              value={data.dv_no}
              placeholder="Required DV No."
              onChange={(e) => onChange({ ...data, dv_no: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Mode of Payment */}
      <div className="border-x border-b border-black p-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs bg-gray-50/50 print:bg-transparent">
        <span className="font-bold">Mode of Payment :</span>
        {(['MDS Check', 'Commercial Check', 'ADA', 'Others'] as const).map((mode) => (
          <label key={mode} className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              className="accent-black w-4 h-4"
              checked={data.mode_of_payment === mode}
              onChange={() => onChange({ ...data, mode_of_payment: mode })}
            />
            <span>{mode === 'Others' ? 'Others (Please specify)' : mode}</span>
          </label>
        ))}
        {data.mode_of_payment === 'Others' && (
          <input
            type="text"
            className="border-b border-black outline-none px-1 text-xs min-w-0"
            placeholder="Specify payment mode..."
            value={data.mode_of_payment_other || ''}
            onChange={(e) => onChange({ ...data, mode_of_payment_other: e.target.value })}
          />
        )}
      </div>

      {/* Payee Details Grid */}
      <div className="border-x border-b border-black grid grid-cols-12 text-xs">
        <div className="col-span-6 border-r border-black p-2 flex items-baseline min-w-0">
          <span className="font-bold w-16 whitespace-nowrap shrink-0">Payee :</span>
          <input
            type="text"
            className="flex-1 min-w-0 font-bold border-b border-dotted border-gray-400 outline-none px-1"
            value={data.payee}
            onChange={(e) => onChange({ ...data, payee: e.target.value })}
          />
        </div>
        <div className="col-span-3 border-r border-black p-2 flex items-baseline min-w-0">
          <span className="font-bold mr-1 whitespace-nowrap shrink-0">TIN/Emp No:</span>
          <input
            type="text"
            className="flex-1 min-w-0 font-mono border-b border-dotted border-gray-400 outline-none px-1 text-xs"
            value={data.tin_employee_no}
            onChange={(e) => onChange({ ...data, tin_employee_no: e.target.value })}
          />
        </div>
        <div className="col-span-3 p-2 flex items-baseline min-w-0">
          <span className="font-bold mr-1 whitespace-nowrap shrink-0">ORS/BURS:</span>
          <input
            type="text"
            className="flex-1 min-w-0 font-mono border-b border-dotted border-gray-400 outline-none px-1 text-xs"
            value={data.ors_burs_no}
            onChange={(e) => onChange({ ...data, ors_burs_no: e.target.value })}
          />
        </div>

        <div className="col-span-12 border-t border-black p-2 flex items-baseline min-w-0">
          <span className="font-bold w-16 whitespace-nowrap shrink-0">Address :</span>
          <input
            type="text"
            className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
            value={data.address}
            onChange={(e) => onChange({ ...data, address: e.target.value })}
          />
        </div>
      </div>

      {/* Particulars Table */}
      <table className="w-full table-fixed border-x border-b border-black border-collapse text-left text-xs">
        <colgroup>
          <col />
          <col className="w-[16%]" />
          <col className="w-[14%]" />
          <col className="w-[18%]" />
          <col className="gam-delete-col w-[36px] no-print" />
        </colgroup>
        <thead>
          <tr className="border-b border-black text-center font-bold bg-gray-50 print:bg-transparent">
            <th className="border-r border-black p-2">Particulars</th>
            <th className="border-r border-black p-2">Responsibility Center</th>
            <th className="border-r border-black p-2">MFO/PAP</th>
            <th className="border-r border-black p-2">Amount</th>
            <th className="gam-delete-col w-[36px] p-1 no-print" aria-label="Row actions"></th>
          </tr>
        </thead>
        <tbody>
          {data.particulars.map((item, idx) => (
            <tr key={item.id} className="border-b border-black/40 align-top">
              <td className="border-r border-black p-1.5 break-words">
                <AutoResizeTextarea
                  minRows={4}
                  className="w-full outline-none leading-relaxed break-words bg-transparent"
                  value={item.particulars}
                  placeholder="Enter details of claims, vouchers, deductions..."
                  onChange={(e) => handleParticularChange(idx, 'particulars', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1.5 min-w-0">
                <input
                  type="text"
                  className="w-full outline-none font-mono text-center text-xs break-words"
                  value={item.responsibility_center}
                  onChange={(e) => handleParticularChange(idx, 'responsibility_center', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1.5 min-w-0">
                <input
                  type="text"
                  className="w-full outline-none font-mono text-center text-xs break-words"
                  value={item.mfo_pap}
                  onChange={(e) => handleParticularChange(idx, 'mfo_pap', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1.5 min-w-0">
                <FormattedAmountInput
                  ariaLabel={`Particulars row ${idx + 1} Amount`}
                  className="w-full outline-none font-semibold bg-transparent"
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
                    title="Remove Particular"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </td>
            </tr>
          ))}

          {/* Add Line in Screen */}
          {!isLocked && (
            <tr className="no-print border-b border-black bg-gray-50/50">
              <td colSpan={5} className="p-1.5 text-center">
                <button
                  type="button"
                  onClick={addParticular}
                  className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-900 font-sans font-medium px-2 py-0.5 bg-white border border-blue-300 rounded shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Particular Line
                </button>
              </td>
            </tr>
          )}

          {/* Single-page A4 Vertical Fill Spacer */}
          <tr
            data-gam-spacer-row="true"
            data-gam-spacer-weight="0.65"
            className="hidden border-b border-black/40"
            aria-hidden="true"
          >
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="gam-delete-col w-[36px] no-print"></td>
          </tr>

          {/* Amount Due Row */}
          <tr className="border-b border-black font-bold bg-gray-100/60 print:bg-transparent">
            <td colSpan={3} className="border-r border-black p-2 text-right uppercase tracking-wider">
              Amount Due :
            </td>
            <td className="border-r border-black p-2 text-right font-mono tabular-nums text-sm font-bold text-blue-950 break-words">
              ₱{formatPhilippineCurrency(data.amount_due)}
            </td>
            <td className="no-print"></td>
          </tr>
        </tbody>
      </table>

      {/* SECTION A: Supervisor Certification */}
      <div className="border-x border-b border-black p-2.5 page-break-inside-avoid">
        <div className="font-bold mb-1">
          A. Certified: Expenses/Cash Advance necessary, lawful and incurred under my direct supervision.
        </div>
        <div className="text-center w-80 mx-auto mt-6">
          <input
            type="text"
            className="w-full font-bold uppercase text-center border-b border-black outline-none pb-0.5 text-xs"
            value={data.certified_supervisor_name}
            placeholder="SUPERVISOR NAME"
            onChange={(e) => onChange({ ...data, certified_supervisor_name: e.target.value })}
          />
          <div className="text-[11px] text-gray-800 italic mt-0.5">
            Printed Name, Designation and Signature of Supervisor
          </div>
          <input
            type="text"
            className="w-full text-center text-gray-700 outline-none italic text-[11px]"
            value={data.certified_supervisor_designation}
            placeholder="Supervisor Designation"
            onChange={(e) => onChange({ ...data, certified_supervisor_designation: e.target.value })}
          />
        </div>
      </div>

      {/* SECTION B: Accounting Entry */}
      <div className="border-x border-b border-black page-break-inside-avoid">
        <div className="p-1.5 font-bold border-b border-black bg-gray-50 print:bg-transparent flex items-center justify-between">
          <span>B. Accounting Entry:</span>
          <span className="no-print text-[11px] flex items-center gap-1 font-sans">
            {isBalanced ? (
              <span className="text-emerald-700 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Balanced
              </span>
            ) : (
              <span className="text-amber-700 font-medium flex items-center gap-1 tabular-nums">
                <AlertCircle className="w-3.5 h-3.5" /> Difference: ₱{formatPhilippineCurrency(Math.abs(totalDebit - totalCredit))}
              </span>
            )}
          </span>
        </div>

        <table className="w-full table-fixed border-collapse text-xs">
          <colgroup>
            <col />
            <col className="w-[18%]" />
            <col className="w-[16%]" />
            <col className="w-[16%]" />
            <col className="gam-delete-col w-[36px] no-print" />
          </colgroup>
          <thead>
            <tr className="border-b border-black text-center font-bold">
              <th className="border-r border-black p-1.5">Account Title</th>
              <th className="border-r border-black p-1.5">UACS Code</th>
              <th className="border-r border-black p-1.5">Debit</th>
              <th className="border-r border-black p-1.5">Credit</th>
              <th className="gam-delete-col w-[36px] p-1 no-print" aria-label="Row actions"></th>
            </tr>
          </thead>
          <tbody>
            {data.accounting_entries.map((entry, idx) => (
              <tr key={entry.id} className="border-b border-black/30">
                <td className="border-r border-black p-1 min-w-0 align-middle">
                  <AutoResizeTextarea
                    minRows={1}
                    className="w-full outline-none px-1 leading-snug bg-transparent"
                    value={entry.account_title}
                    placeholder="Account Title (e.g. Accounts Payable)"
                    onChange={(e) => handleEntryChange(idx, 'account_title', e.target.value)}
                  />
                </td>
                <td className="border-r border-black p-1 min-w-0">
                  <input
                    type="text"
                    className="w-full outline-none font-mono text-center text-xs break-words"
                    value={entry.uacs_code}
                    placeholder="0-00-00-000"
                    onChange={(e) => handleEntryChange(idx, 'uacs_code', e.target.value)}
                  />
                </td>
                <td className="border-r border-black p-1 min-w-0">
                  <FormattedAmountInput
                    ariaLabel={`Accounting entry ${idx + 1} Debit`}
                    className="w-full outline-none bg-transparent"
                    value={entry.debit}
                    disabled={isLocked}
                    onChange={(val) => handleEntryChange(idx, 'debit', val)}
                  />
                </td>
                <td className="border-r border-black p-1 min-w-0">
                  <FormattedAmountInput
                    ariaLabel={`Accounting entry ${idx + 1} Credit`}
                    className="w-full outline-none bg-transparent"
                    value={entry.credit}
                    disabled={isLocked}
                    onChange={(val) => handleEntryChange(idx, 'credit', val)}
                  />
                </td>
                <td className="gam-delete-col w-[36px] p-1 text-center no-print align-middle">
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => removeEntry(idx)}
                      className="inline-flex items-center justify-center text-gray-400 hover:text-red-600 p-0.5 cursor-pointer"
                      disabled={data.accounting_entries.length <= 1}
                      title="Remove Entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}

            {!isLocked && (
              <tr className="no-print border-b border-black bg-gray-50/50">
                <td colSpan={5} className="p-1 text-center">
                  <button
                    type="button"
                    onClick={addEntry}
                    className="inline-flex items-center gap-1 text-[11px] text-blue-700 hover:text-blue-900 font-sans font-medium px-2 py-0.5 bg-white border border-blue-300 rounded shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Account Entry Line
                  </button>
                </td>
              </tr>
            )}

            <tr
              data-gam-spacer-row="true"
              data-gam-spacer-weight="0.35"
              className="hidden border-b border-black/30"
              aria-hidden="true"
            >
              <td className="border-r border-black p-0">&nbsp;</td>
              <td className="border-r border-black p-0">&nbsp;</td>
              <td className="border-r border-black p-0">&nbsp;</td>
              <td className="border-r border-black p-0">&nbsp;</td>
              <td className="gam-delete-col w-[36px] no-print"></td>
            </tr>

            <tr className="font-bold border-b border-black bg-gray-50 print:bg-transparent">
              <td colSpan={2} className="border-r border-black p-1.5 text-right uppercase">
                Totals :
              </td>
              <td className="border-r border-black p-1.5 text-right font-mono tabular-nums break-words">
                ₱{formatPhilippineCurrency(totalDebit)}
              </td>
              <td className="border-r border-black p-1.5 text-right font-mono tabular-nums break-words">
                ₱{formatPhilippineCurrency(totalCredit)}
              </td>
              <td className="no-print"></td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* SECTIONS C & D: Certified & Approved Grid */}
      <div className="border-x border-b border-black grid grid-cols-2 text-xs page-break-inside-avoid">
        {/* Section C: Accounting Certification */}
        <div className="border-r border-black p-2 flex flex-col justify-between min-h-48 min-w-0">
          <div>
            <div className="font-bold mb-1">C. Certified:</div>
            <div className="space-y-1 pl-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-black"
                  checked={data.cert_cash_available}
                  onChange={(e) => onChange({ ...data, cert_cash_available: e.target.checked })}
                />
                <span>Cash available</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-black"
                  checked={data.cert_subject_ada}
                  onChange={(e) => onChange({ ...data, cert_subject_ada: e.target.checked })}
                />
                <span>Subject to Authority to Debit Account (when applicable)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-black"
                  checked={data.cert_docs_complete}
                  onChange={(e) => onChange({ ...data, cert_docs_complete: e.target.checked })}
                />
                <span>Supporting documents complete and amount claimed proper</span>
              </label>
            </div>
          </div>

          <div className="border-t border-black/40 pt-1 text-[11px] space-y-1">
            <div className="flex items-baseline">
              <span className="w-20 font-semibold">Signature:</span>
              <span className="flex-1 border-b border-black h-4"></span>
            </div>
            <div className="flex items-baseline">
              <span className="w-20 font-semibold">Printed Name:</span>
              <input
                type="text"
                className="flex-1 font-bold uppercase border-b border-dotted border-gray-400 outline-none"
                value={data.accounting_officer_name}
                onChange={(e) => onChange({ ...data, accounting_officer_name: e.target.value })}
              />
            </div>
            <div className="flex items-baseline">
              <span className="w-20 font-semibold">Position:</span>
              <input
                type="text"
                className="flex-1 border-b border-dotted border-gray-400 outline-none italic"
                value={data.accounting_officer_position}
                onChange={(e) => onChange({ ...data, accounting_officer_position: e.target.value })}
              />
            </div>
            <div className="flex items-baseline">
              <span className="w-20 font-semibold">Date:</span>
              <input
                type="date"
                className="border-b border-dotted border-gray-400 outline-none"
                value={data.accounting_date}
                onChange={(e) => onChange({ ...data, accounting_date: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Section D: Approved for Payment */}
        <div className="p-2 flex flex-col justify-between min-h-48 min-w-0">
          <div>
            <div className="font-bold mb-1">D. Approved for Payment</div>
            <p className="text-[11px] text-gray-600 italic">
              Approval of expenditure and authority to issue payment warrant/check.
            </p>
          </div>

          <div className="border-t border-black/40 pt-1 text-[11px] space-y-1">
            <div className="flex items-baseline">
              <span className="w-20 font-semibold">Signature:</span>
              <span className="flex-1 border-b border-black h-4"></span>
            </div>
            <div className="flex items-baseline">
              <span className="w-20 font-semibold">Printed Name:</span>
              <input
                type="text"
                className="flex-1 font-bold uppercase border-b border-dotted border-gray-400 outline-none"
                value={data.agency_head_name}
                onChange={(e) => onChange({ ...data, agency_head_name: e.target.value })}
              />
            </div>
            <div className="flex items-baseline">
              <span className="w-20 font-semibold">Position:</span>
              <input
                type="text"
                className="flex-1 border-b border-dotted border-gray-400 outline-none italic"
                value={data.agency_head_position}
                onChange={(e) => onChange({ ...data, agency_head_position: e.target.value })}
              />
            </div>
            <div className="flex items-baseline">
              <span className="w-20 font-semibold">Date:</span>
              <input
                type="date"
                className="border-b border-dotted border-gray-400 outline-none"
                value={data.approval_date}
                onChange={(e) => onChange({ ...data, approval_date: e.target.value })}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION E: Receipt of Payment */}
      <div className="border-x border-b border-black p-2 text-xs page-break-inside-avoid">
        <div className="font-bold mb-1">E. Receipt of Payment</div>
        <div className="grid grid-cols-12 gap-y-1.5 gap-x-2 text-[11px]">
          <div className="col-span-4 flex items-baseline min-w-0">
            <span className="font-semibold mr-1.5 whitespace-nowrap shrink-0">Check/ADA No.:</span>
            <input
              type="text"
              className="flex-1 min-w-0 font-mono border-b border-dotted border-gray-400 outline-none"
              value={data.check_ada_no}
              onChange={(e) => onChange({ ...data, check_ada_no: e.target.value })}
            />
          </div>
          <div className="col-span-3 flex items-baseline min-w-0">
            <span className="font-semibold mr-1.5 whitespace-nowrap shrink-0">Date:</span>
            <input
              type="date"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none"
              value={data.check_date}
              onChange={(e) => onChange({ ...data, check_date: e.target.value })}
            />
          </div>
          <div className="col-span-5 flex items-baseline min-w-0">
            <span className="font-semibold mr-1.5 whitespace-nowrap shrink-0">Bank &amp; Acct No.:</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none"
              value={data.bank_name_account_no}
              onChange={(e) => onChange({ ...data, bank_name_account_no: e.target.value })}
            />
          </div>

          <div className="col-span-6 flex items-baseline min-w-0">
            <span className="font-semibold mr-1.5 whitespace-nowrap shrink-0">Signature:</span>
            <span className="flex-1 min-w-0 border-b border-black h-4"></span>
          </div>
          <div className="col-span-6 flex items-baseline min-w-0">
            <span className="font-semibold mr-1.5 whitespace-nowrap shrink-0">Printed Name:</span>
            <input
              type="text"
              className="flex-1 min-w-0 font-bold uppercase border-b border-dotted border-gray-400 outline-none"
              value={data.recipient_name}
              onChange={(e) => onChange({ ...data, recipient_name: e.target.value })}
            />
          </div>

          <div className="col-span-4 flex items-baseline min-w-0">
            <span className="font-semibold mr-1.5 whitespace-nowrap shrink-0">JEV No.:</span>
            <input
              type="text"
              className="flex-1 min-w-0 font-mono border-b border-dotted border-gray-400 outline-none"
              value={data.jev_no}
              onChange={(e) => onChange({ ...data, jev_no: e.target.value })}
            />
          </div>
          <div className="col-span-3 flex items-baseline min-w-0">
            <span className="font-semibold mr-1.5 whitespace-nowrap shrink-0">Date:</span>
            <input
              type="date"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none"
              value={data.receipt_date}
              onChange={(e) => onChange({ ...data, receipt_date: e.target.value })}
            />
          </div>
          <div className="col-span-5 flex items-baseline min-w-0">
            <span className="font-semibold mr-1.5 whitespace-nowrap shrink-0">OR No. &amp; Date:</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none"
              value={data.official_receipt_no_date}
              onChange={(e) => onChange({ ...data, official_receipt_no_date: e.target.value })}
            />
          </div>
        </div>
      </div>
      </fieldset>
    </div>
    </>
  );
};
