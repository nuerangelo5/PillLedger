import React from 'react';
import { StockCard, StockCardRow } from '../../types/gam';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { GamUniversityPrintHeader } from './GamUniversityPrintHeader';
import { Plus, Trash2 } from 'lucide-react';

interface Props {
  data: StockCard;
  onChange: (updated: StockCard) => void;
  isLocked?: boolean;
}

export const StockCardForm: React.FC<Props> = ({ data, onChange, isLocked = false }) => {
  const recalculateBalances = (rows: StockCardRow[]): StockCardRow[] => {
    let runningQty = 0;
    return rows.map((row, i) => {
      const rQty = Number(row.receipt_qty) || 0;
      const iQty = Number(row.issue_qty) || 0;
      let nextBalanceQty: number;
      if (i === 0 && rQty === 0 && iQty === 0) {
        runningQty = Number(row.balance_qty) || 0;
        nextBalanceQty = Number(runningQty.toFixed(2));
      } else {
        runningQty = runningQty + rQty - iQty;
        nextBalanceQty = Number(runningQty.toFixed(2));
      }
      return { ...row, balance_qty: nextBalanceQty };
    });
  };

  const handleRowChange = (index: number, field: keyof StockCardRow, value: any) => {
    if (isLocked) return;
    const updated = [...data.rows];
    updated[index] = { ...updated[index], [field]: value };
    onChange({ ...data, rows: recalculateBalances(updated) });
  };

  const addRow = () => {
    if (isLocked) return;
    const prevRow = data.rows[data.rows.length - 1];
    const newRow: StockCardRow = {
      id: `scr-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      reference: '',
      receipt_qty: 0,
      issue_qty: 0,
      issue_office: '',
      balance_qty: prevRow ? prevRow.balance_qty : 0,
      days_to_consume: '30 days'
    };
    onChange({ ...data, rows: [...data.rows, newRow] });
  };

  const removeRow = (index: number) => {
    if (isLocked || data.rows.length <= 1) return;
    const updated = data.rows.filter((_, i) => i !== index);
    onChange({ ...data, rows: recalculateBalances(updated) });
  };

  return (
    <div
      className={`gam-document gam-document-sheet gam-wide-document border-2 border-black p-5 sm:p-6 bg-white text-black text-xs w-full max-w-[960px] min-w-0 mx-auto box-border ${
        isLocked ? 'gam-document-locked' : ''
      }`}
    >
      <fieldset disabled={isLocked} className="border-0 p-0 m-0 min-w-0 w-full">
      <GamUniversityPrintHeader
        appendixCode="Appendix 58"
        entityName={data.entity_name}
        onEntityNameChange={(entity_name) => onChange({ ...data, entity_name })}
        isLocked={isLocked}
      />

      {/* Main Title */}
      <div className="text-center font-bold text-base uppercase tracking-wider mb-4">
        STOCK CARD
      </div>

      {/* Header Fields */}
      <div className="grid grid-cols-12 gap-y-2 gap-x-3 mb-3 text-xs">
        <div className="col-span-5 col-start-8 flex items-baseline min-w-0">
          <span className="font-bold w-28 whitespace-nowrap shrink-0">Fund Cluster:</span>
          <input
            type="text"
            className="flex-1 min-w-0 border-b border-black outline-none px-1"
            value={data.fund_cluster}
            onChange={(e) => onChange({ ...data, fund_cluster: e.target.value })}
          />
        </div>
      </div>

      {/* Item Information Grid Box */}
      <div className="border border-black grid grid-cols-12 text-xs mb-0">
        <div className="col-span-8 p-2 border-r border-black space-y-1.5 min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-24 whitespace-nowrap shrink-0">Item :</span>
            <input
              type="text"
              className={`flex-1 min-w-0 font-bold border-b border-dotted border-gray-400 outline-none px-1 text-blue-950 break-words ${
                !isLocked && !data.item.trim() ? 'bg-amber-50/70 print:bg-transparent' : ''
              }`}
              value={data.item}
              onChange={(e) => onChange({ ...data, item: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-24 whitespace-nowrap shrink-0">Description :</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.description}
              onChange={(e) => onChange({ ...data, description: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-36 whitespace-nowrap shrink-0">Unit of Measure :</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.unit_of_measurement}
              onChange={(e) => onChange({ ...data, unit_of_measurement: e.target.value })}
            />
          </div>
        </div>

        <div className="col-span-4 p-2 flex flex-col justify-center space-y-2 min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-28 whitespace-nowrap shrink-0">Stock No. :</span>
            <input
              type="text"
              className={`flex-1 min-w-0 font-mono tabular-nums font-bold border-b border-dotted border-gray-400 outline-none px-1 break-words ${
                !isLocked && !data.stock_no.trim() ? 'bg-amber-50/70 print:bg-transparent' : ''
              }`}
              value={data.stock_no}
              onChange={(e) => onChange({ ...data, stock_no: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-28 whitespace-nowrap shrink-0">Re-order Point :</span>
            <input
              type="number"
              min="0"
              className="flex-1 min-w-0 font-mono tabular-nums border-b border-dotted border-gray-400 outline-none px-1 text-right"
              value={data.reorder_point}
              onChange={(e) => onChange({ ...data, reorder_point: parseFloat(e.target.value) || 0 })}
            />
          </div>
        </div>
      </div>

      {/* Multi-tier Table */}
      <table className="w-full table-fixed border-x border-b border-black border-collapse text-left text-xs">
        <colgroup>
          <col className="w-[13%]" />
          <col className="w-[16%]" />
          <col className="w-[9%]" />
          <col className="w-[9%]" />
          <col />
          <col className="w-[10%]" />
          <col className="w-[13%]" />
          <col className="gam-delete-col w-[36px] no-print" />
        </colgroup>
        <thead>
          <tr className="border-b border-black text-center font-bold bg-gray-50 print:bg-transparent">
            <th rowSpan={2} className="border-r border-black p-2">Date</th>
            <th rowSpan={2} className="border-r border-black p-2">Reference</th>
            <th className="border-r border-black p-1">Receipt</th>
            <th colSpan={2} className="border-r border-black p-1">Issue</th>
            <th className="border-r border-black p-1">Balance</th>
            <th rowSpan={2} className="border-r border-black p-1.5 leading-tight">No. of Days to Consume</th>
            <th rowSpan={2} className="gam-delete-col w-[36px] p-1 no-print" aria-label="Row actions"></th>
          </tr>
          <tr className="border-b border-black text-center font-bold text-[11px] bg-gray-50 print:bg-transparent">
            <th className="border-r border-black p-1">Qty.</th>
            <th className="border-r border-black p-1">Qty.</th>
            <th className="border-r border-black p-1">Office</th>
            <th className="border-r border-black p-1">Qty.</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, idx) => (
            <tr key={row.id} className="border-b border-black/40 align-middle">
              <td className="border-r border-black p-1 text-center">
                <input
                  type="date"
                  className="w-full outline-none text-center"
                  value={row.date}
                  onChange={(e) => handleRowChange(idx, 'date', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1 min-w-0">
                <input
                  type="text"
                  className="w-full outline-none font-mono text-xs break-words"
                  value={row.reference}
                  placeholder="IAR / RIS No."
                  onChange={(e) => handleRowChange(idx, 'reference', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1 min-w-0">
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="w-full outline-none text-center font-semibold tabular-nums"
                  value={row.receipt_qty || ''}
                  onChange={(e) => handleRowChange(idx, 'receipt_qty', parseFloat(e.target.value) || 0)}
                />
              </td>
              <td className="border-r border-black p-1 min-w-0">
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="w-full outline-none text-center font-semibold text-rose-700 tabular-nums"
                  value={row.issue_qty || ''}
                  onChange={(e) => handleRowChange(idx, 'issue_qty', parseFloat(e.target.value) || 0)}
                />
              </td>
              <td className="border-r border-black p-1 min-w-0">
                <AutoResizeTextarea
                  minRows={1}
                  className="w-full outline-none text-xs leading-snug bg-transparent"
                  value={row.issue_office}
                  placeholder="Department/Office"
                  onChange={(e) => handleRowChange(idx, 'issue_office', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1 text-center font-bold font-mono tabular-nums text-blue-950 text-xs break-words min-w-0">
                {row.balance_qty}
              </td>
              <td className="border-r border-black p-1 text-center min-w-0">
                <input
                  type="text"
                  className="w-full outline-none text-center text-xs break-words"
                  value={row.days_to_consume}
                  onChange={(e) => handleRowChange(idx, 'days_to_consume', e.target.value)}
                />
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
              <td colSpan={8} className="p-1.5 text-center">
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-900 font-sans font-medium px-2 py-0.5 bg-white border border-blue-300 rounded shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Stock Movement Row
                </button>
              </td>
            </tr>
          )}
          {/* Single-page A4 Vertical Fill Spacer */}
          <tr
            data-gam-spacer-row="true"
            className="hidden border-b border-black"
            aria-hidden="true"
          >
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="gam-delete-col w-[36px] no-print"></td>
          </tr>
        </tbody>
      </table>
      </fieldset>
    </div>
  );
};
