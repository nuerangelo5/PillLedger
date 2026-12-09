import React, { useState } from 'react';
import { SubsidiaryLedger, SubsidiaryLedgerRow } from '../../types/gam';
import { formatPhilippineCurrency } from '../../utils/numberToWords';
import { SL_RCI_PAYEE_PRESETS, buildSubsidiaryLedgerFromRciPayee } from '../../data/seedData';
import { FormattedAmountInput } from './FormattedAmountInput';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { GamUniversityPrintHeader } from './GamUniversityPrintHeader';
import { Plus, Trash2, FileSpreadsheet } from 'lucide-react';

interface Props {
  data: SubsidiaryLedger;
  onChange: (updated: SubsidiaryLedger) => void;
  isLocked?: boolean;
}

export const SubsidiaryLedgerForm: React.FC<Props> = ({ data, onChange, isLocked = false }) => {
  const [selectedPayeePreset, setSelectedPayeePreset] = useState<string>('');

  const handleLoadPayeePreset = (payee: string) => {
    setSelectedPayeePreset(payee);
    if (!payee || isLocked) return;
    const generated = buildSubsidiaryLedgerFromRciPayee(payee);
    onChange({
      ...generated,
      id: data.id,
      entity_name: data.entity_name || generated.entity_name,
      is_locked: false
    });
  };
  const recalculateBalances = (rows: SubsidiaryLedgerRow[]): SubsidiaryLedgerRow[] => {
    let currentBalance = 0;
    return rows.map((row, i) => {
      const d = Number(row.debit) || 0;
      const c = Number(row.credit) || 0;
      if (i === 0 && d === 0 && c === 0) {
        currentBalance = Number((Number(row.balance) || 0).toFixed(2));
      } else {
        // In subsidiary ledger, credit increases liability (like AP), debit decreases it
        currentBalance = Number((currentBalance + c - d).toFixed(2));
      }
      return { ...row, balance: currentBalance };
    });
  };

  const handleRowChange = (index: number, field: keyof SubsidiaryLedgerRow, value: any) => {
    if (isLocked) return;
    const updated = [...data.rows];
    updated[index] = { ...updated[index], [field]: value };
    onChange({ ...data, rows: recalculateBalances(updated) });
  };

  const addRow = () => {
    if (isLocked) return;
    const prevBalance = data.rows.length > 0 ? data.rows[data.rows.length - 1].balance : 0;
    const newRow: SubsidiaryLedgerRow = {
      id: `slr-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      particulars: '',
      ref: '',
      debit: 0,
      credit: 0,
      balance: prevBalance
    };
    onChange({ ...data, rows: [...data.rows, newRow] });
  };

  const removeRow = (index: number) => {
    if (isLocked || data.rows.length <= 1) return;
    const updated = data.rows.filter((_, i) => i !== index);
    onChange({ ...data, rows: recalculateBalances(updated) });
  };

  const totalDebit = data.rows.reduce((s, r) => s + (Number(r.debit) || 0), 0);
  const totalCredit = data.rows.reduce((s, r) => s + (Number(r.credit) || 0), 0);
  const finalBalance = data.rows.length > 0 ? data.rows[data.rows.length - 1].balance : 0;

  return (
    <>
      {!isLocked && (
        <div className="no-print w-full max-w-[960px] mx-auto mb-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="font-semibold whitespace-nowrap">
              SL Payee Presets (June 2026 RCI):
            </span>
          </div>
          <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[240px]">
            <select
              value={selectedPayeePreset}
              onChange={(e) => handleLoadPayeePreset(e.target.value)}
              className="w-full sm:w-96 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium outline-none focus:border-teal-500 cursor-pointer"
              aria-label="Load Subsidiary Ledger by June 2026 RCI payee"
            >
              <option value="">Select a payee from June 2026 RCI...</option>
              {SL_RCI_PAYEE_PRESETS.map((payee) => (
                <option key={payee} value={payee}>
                  {payee}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div
        className={`gam-document gam-document-sheet gam-wide-document border-2 border-black p-5 sm:p-6 bg-white text-black text-xs w-full max-w-[960px] min-w-0 mx-auto box-border ${
          isLocked ? 'gam-document-locked' : ''
        }`}
      >
        <fieldset disabled={isLocked} className="border-0 p-0 m-0 min-w-0 w-full">
      <GamUniversityPrintHeader
        appendixCode="Appendix 6"
        entityName={data.entity_name}
        onEntityNameChange={(entity_name) => onChange({ ...data, entity_name })}
        isLocked={isLocked}
      />

      {/* Main Title */}
      <div className="text-center font-bold text-base uppercase tracking-wider mb-4">
        SUBSIDIARY LEDGER
      </div>

      {/* Fund Cluster Header */}
      <div className="grid grid-cols-12 gap-y-2 gap-x-3 mb-3 text-xs">
        <div className="col-span-5 col-start-8 flex items-baseline min-w-0">
          <span className="font-bold w-28 whitespace-nowrap shrink-0">Fund Cluster :</span>
          <input
            type="text"
            className="flex-1 min-w-0 border-b border-black outline-none px-1"
            value={data.fund_cluster}
            onChange={(e) => onChange({ ...data, fund_cluster: e.target.value })}
          />
        </div>
      </div>

      {/* Account Info and Account Code Box */}
      <div className="border border-black grid grid-cols-12 text-xs mb-0">
        <div className="col-span-8 p-2.5 border-r border-black space-y-1.5 min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-24 whitespace-nowrap shrink-0">Account of:</span>
            <input
              type="text"
              className={`flex-1 min-w-0 font-bold border-b border-dotted border-gray-400 outline-none px-1 text-blue-950 break-words ${
                !isLocked && !data.account_of.trim() ? 'bg-amber-50/70 print:bg-transparent' : ''
              }`}
              value={data.account_of}
              placeholder="e.g. Jake Yacapin"
              onChange={(e) => onChange({ ...data, account_of: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-24 whitespace-nowrap shrink-0">Office/Address:</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.office_address}
              onChange={(e) => onChange({ ...data, office_address: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-24 whitespace-nowrap shrink-0">Contact Person:</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.contact_person}
              onChange={(e) => onChange({ ...data, contact_person: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold mr-2 whitespace-nowrap shrink-0">Contact No./Email:</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.contact_number_email}
              onChange={(e) => onChange({ ...data, contact_number_email: e.target.value })}
            />
          </div>
        </div>

        {/* Right Box: Account Code (GL and SL) */}
        <div className="col-span-4 p-2.5 flex flex-col justify-center space-y-2 min-w-0">
          <div className="font-bold text-center border-b border-black pb-1 uppercase tracking-wide text-[11px]">
            Account Code
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-10 whitespace-nowrap shrink-0">GL:</span>
            <input
              type="text"
              className={`flex-1 min-w-0 font-mono tabular-nums font-bold border-b border-dotted border-gray-400 outline-none px-1 break-words ${
                !isLocked && !data.gl_account_code.trim() ? 'bg-amber-50/70 print:bg-transparent' : ''
              }`}
              value={data.gl_account_code}
              placeholder="2-01-01-010"
              onChange={(e) => onChange({ ...data, gl_account_code: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-10 whitespace-nowrap shrink-0">SL:</span>
            <input
              type="text"
              className={`flex-1 min-w-0 font-mono tabular-nums font-bold border-b border-dotted border-gray-400 outline-none px-1 break-words ${
                !isLocked && !data.sl_account_code.trim() ? 'bg-amber-50/70 print:bg-transparent' : ''
              }`}
              value={data.sl_account_code}
              placeholder="SL-AP-2026-001"
              onChange={(e) => onChange({ ...data, sl_account_code: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Main Ledger Grid */}
      <table className="w-full table-fixed border-x border-b border-black border-collapse text-left text-xs">
        <colgroup>
          <col className="w-[12%]" />
          <col />
          <col className="w-[12%]" />
          <col className="w-[39%]" />
          <col className="gam-delete-col w-[36px] no-print" />
        </colgroup>
        <thead>
          <tr className="border-b border-black text-center font-bold bg-gray-50 print:bg-transparent">
            <th className="border-r border-black p-2">Date</th>
            <th className="border-r border-black p-2">Particulars</th>
            <th className="border-r border-black p-2">Ref.</th>
            <th className="border-r border-black p-0">
              <div className="p-1 font-bold">Amount</div>
              <div className="border-t border-black font-normal grid grid-cols-3">
                <span className="border-r border-black p-1">Debit</span>
                <span className="border-r border-black p-1">Credit</span>
                <span className="p-1">Balance</span>
              </div>
            </th>
            <th className="gam-delete-col w-[36px] p-1 no-print" aria-label="Row actions"></th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, idx) => (
            <tr key={row.id} className="border-b border-black/40 align-top">
              <td className="border-r border-black p-1.5 text-center">
                <input
                  type="date"
                  className="w-full outline-none text-center"
                  value={row.date}
                  onChange={(e) => handleRowChange(idx, 'date', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1.5 break-words">
                <AutoResizeTextarea
                  minRows={2}
                  className="w-full outline-none leading-relaxed bg-transparent"
                  value={row.particulars}
                  onChange={(e) => handleRowChange(idx, 'particulars', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1.5 text-center min-w-0">
                <input
                  type="text"
                  className="w-full outline-none text-center font-mono text-xs break-words"
                  value={row.ref}
                  onChange={(e) => handleRowChange(idx, 'ref', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-0 font-mono tabular-nums min-w-0">
                <div className="grid grid-cols-3 h-full min-h-[2.5rem]">
                  <div className="border-r border-black p-1 flex items-center min-w-0">
                    <FormattedAmountInput
                      ariaLabel={`SL row ${idx + 1} Debit`}
                      className="w-full outline-none bg-transparent"
                      value={row.debit}
                      disabled={isLocked}
                      onChange={(val) => handleRowChange(idx, 'debit', val)}
                    />
                  </div>
                  <div className="border-r border-black p-1 flex items-center min-w-0">
                    <FormattedAmountInput
                      ariaLabel={`SL row ${idx + 1} Credit`}
                      className="w-full outline-none bg-transparent"
                      value={row.credit}
                      disabled={isLocked}
                      onChange={(val) => handleRowChange(idx, 'credit', val)}
                    />
                  </div>
                  <div className="p-1 flex items-center justify-end font-semibold text-right pr-1.5 min-w-0 break-words tabular-nums">
                    ₱{formatPhilippineCurrency(row.balance)}
                  </div>
                </div>
              </td>
              <td className="gam-delete-col w-[36px] p-1 text-center no-print align-middle">
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => removeRow(idx)}
                    className="inline-flex items-center justify-center text-gray-400 hover:text-red-600 p-0.5 cursor-pointer"
                    disabled={data.rows.length <= 1}
                    title="Remove Row"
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
                  onClick={addRow}
                  className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-900 font-sans font-medium px-2 py-0.5 bg-white border border-blue-300 rounded shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Subsidiary Entry Row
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
              <div className="grid grid-cols-3 h-full">
                <div className="border-r border-black h-full">&nbsp;</div>
                <div className="border-r border-black h-full">&nbsp;</div>
                <div className="h-full">&nbsp;</div>
              </div>
            </td>
            <td className="gam-delete-col w-[36px] no-print"></td>
          </tr>

          {/* Totals Row */}
          <tr className="border-b border-black font-bold bg-gray-100/70 print:bg-transparent">
            <td colSpan={3} className="border-r border-black p-2 text-right uppercase tracking-wider">
              Totals :
            </td>
            <td className="border-r border-black p-0 font-mono tabular-nums text-xs min-w-0">
              <div className="grid grid-cols-3">
                <div className="border-r border-black p-2 text-right min-w-0 break-words">
                  ₱{formatPhilippineCurrency(totalDebit)}
                </div>
                <div className="border-r border-black p-2 text-right min-w-0 break-words">
                  ₱{formatPhilippineCurrency(totalCredit)}
                </div>
                <div className="p-2 text-right font-bold text-blue-950 min-w-0 break-words">
                  ₱{formatPhilippineCurrency(finalBalance)}
                </div>
              </div>
            </td>
            <td className="no-print"></td>
          </tr>
        </tbody>
      </table>
      </fieldset>
      </div>
    </>
  );
};
