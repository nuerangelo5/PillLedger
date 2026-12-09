import React, { useState } from 'react';
import { PurchaseRequest, PurchaseRequestItem } from '../../types/gam';
import { formatPhilippineCurrency } from '../../utils/numberToWords';
import { PO_RCI_EXAMPLE_ROWS, buildPurchaseRequestFromRciRow } from '../../data/seedData';
import { FormattedAmountInput } from './FormattedAmountInput';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { GamUniversityPrintHeader } from './GamUniversityPrintHeader';
import { Plus, Trash2, FileSpreadsheet } from 'lucide-react';

interface Props {
  data: PurchaseRequest;
  onChange: (updated: PurchaseRequest) => void;
  isLocked?: boolean;
}

export const PurchaseRequestForm: React.FC<Props> = ({ data, onChange, isLocked = false }) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');

  const handleLoadRciPreset = (rowId: string) => {
    setSelectedPresetId(rowId);
    const row = PO_RCI_EXAMPLE_ROWS.find((r) => r.id === rowId);
    if (!row || isLocked) return;
    const generated = buildPurchaseRequestFromRciRow(row);
    onChange({
      ...generated,
      id: data.id,
      entity_name: data.entity_name || generated.entity_name,
      is_locked: false
    });
  };

  const handleItemChange = (index: number, field: keyof PurchaseRequestItem, value: any) => {
    if (isLocked) return;
    const updatedItems = [...data.items];
    const currentItem = { ...updatedItems[index], [field]: value };

    // Auto-calculate total cost: Quantity * Unit Cost
    if (field === 'quantity' || field === 'unit_cost') {
      const qty = field === 'quantity' ? parseFloat(value) || 0 : currentItem.quantity || 0;
      const cost = field === 'unit_cost' ? parseFloat(value) || 0 : currentItem.unit_cost || 0;
      currentItem.total_cost = Number((qty * cost).toFixed(2));
    }

    updatedItems[index] = currentItem;
    onChange({ ...data, items: updatedItems });
  };

  const addItem = () => {
    if (isLocked) return;
    const newItem: PurchaseRequestItem = {
      id: `pri-${Date.now()}`,
      stock_property_no: '',
      unit: 'pc',
      item_description: '',
      quantity: 1,
      unit_cost: 0,
      total_cost: 0
    };
    onChange({ ...data, items: [...data.items, newItem] });
  };

  const removeItem = (index: number) => {
    if (isLocked || data.items.length <= 1) return;
    const updatedItems = data.items.filter((_, i) => i !== index);
    onChange({ ...data, items: updatedItems });
  };

  const totalSum = data.items.reduce((sum, item) => sum + (Number(item.total_cost) || 0), 0);

  return (
    <>
      {!isLocked && (
        <div className="no-print w-full max-w-[960px] mx-auto mb-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="font-semibold whitespace-nowrap">
              PR Examples (June 2026 RCI PO Transactions):
            </span>
          </div>
          <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[240px]">
            <select
              value={selectedPresetId}
              onChange={(e) => handleLoadRciPreset(e.target.value)}
              className="w-full sm:w-96 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium outline-none focus:border-teal-500 cursor-pointer"
              aria-label="Load Purchase Request example from June 2026 RCI transactions"
            >
              <option value="">Select a June 2026 RCI PO transaction...</option>
              {PO_RCI_EXAMPLE_ROWS.map((row) => (
                <option key={row.id} value={row.id}>
                  Check #{row.serial_no} · {row.payee} · ₱{formatPhilippineCurrency(row.amount)}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    <div
      className={`gam-document gam-document-sheet border-2 border-black p-5 sm:p-6 bg-white text-black text-sm w-full max-w-[960px] min-w-0 mx-auto box-border ${
        isLocked ? 'gam-document-locked' : ''
      }`}
    >
      <fieldset disabled={isLocked} className="border-0 p-0 m-0 min-w-0 w-full">
      <GamUniversityPrintHeader
        appendixCode="Appendix 60"
        entityName={data.entity_name}
        onEntityNameChange={(entity_name) => onChange({ ...data, entity_name })}
        isLocked={isLocked}
      />

      {/* Main Title */}
      <div className="text-center font-bold text-lg uppercase tracking-wider mb-4">
        PURCHASE REQUEST
      </div>

      {/* Header Fields */}
      <div className="grid grid-cols-12 gap-y-2 gap-x-3 mb-3 text-sm">
        <div className="col-span-5 col-start-8 flex items-baseline min-w-0">
          <span className="font-semibold whitespace-nowrap mr-2 shrink-0">Fund Cluster :</span>
          <input
            type="text"
            className="flex-1 min-w-0 border-b border-black outline-none px-1 py-0.5"
            value={data.fund_cluster}
            onChange={(e) => onChange({ ...data, fund_cluster: e.target.value })}
            placeholder="MDS Current"
          />
        </div>
      </div>

      {/* Sub Header Table Section */}
      <div className="border border-black grid grid-cols-12">
        <div className="col-span-6 p-2 border-r border-black flex flex-col justify-between min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold mr-2 whitespace-nowrap shrink-0">Office/Section :</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-600 outline-none px-1"
              value={data.office_section}
              onChange={(e) => onChange({ ...data, office_section: e.target.value })}
            />
          </div>
        </div>

        <div className="col-span-6 p-2 space-y-1 min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold mr-2 w-28 whitespace-nowrap shrink-0">PR No. :</span>
            <input
              type="text"
              className={`flex-1 min-w-0 border-b border-dotted border-gray-600 outline-none px-1 font-mono tabular-nums break-words ${
                !isLocked && !data.pr_no.trim() ? 'bg-amber-50/70 print:bg-transparent' : ''
              }`}
              value={data.pr_no}
              placeholder="Required PR No."
              onChange={(e) => onChange({ ...data, pr_no: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold mr-2 w-28 whitespace-nowrap shrink-0">Date :</span>
            <input
              type="date"
              className="flex-1 min-w-0 border-b border-dotted border-gray-600 outline-none px-1 tabular-nums"
              value={data.date}
              onChange={(e) => onChange({ ...data, date: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold mr-2 whitespace-nowrap shrink-0">Resp. Center Code :</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-600 outline-none px-1 font-mono text-xs break-words"
              value={data.responsibility_center_code}
              onChange={(e) => onChange({ ...data, responsibility_center_code: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Items Table */}
      <table className="w-full table-fixed border-x border-b border-black border-collapse text-left text-xs">
        <colgroup>
          <col className="w-[13%]" />
          <col className="w-[8%]" />
          <col />
          <col className="w-[9%]" />
          <col className="w-[14%]" />
          <col className="w-[16%]" />
          <col className="gam-delete-col w-[36px] no-print" />
        </colgroup>
        <thead>
          <tr className="border-b border-black text-center font-bold bg-gray-50 print:bg-transparent">
            <th className="border-r border-black p-2">Stock / Property No.</th>
            <th className="border-r border-black p-2">Unit</th>
            <th className="border-r border-black p-2">Item Description</th>
            <th className="border-r border-black p-2">Qty.</th>
            <th className="border-r border-black p-2">Unit Cost</th>
            <th className="border-r border-black p-2">Total Cost</th>
            <th className="gam-delete-col w-[36px] p-1 no-print" aria-label="Row actions"></th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item, idx) => (
            <tr key={item.id} className="border-b border-black/40 align-top">
              <td className="border-r border-black p-1 min-w-0">
                <input
                  type="text"
                  className="w-full outline-none font-mono text-center break-words"
                  value={item.stock_property_no}
                  placeholder="e.g. PO-26-05-265A"
                  onChange={(e) => handleItemChange(idx, 'stock_property_no', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1 min-w-0">
                <input
                  type="text"
                  className="w-full outline-none text-center break-words"
                  value={item.unit}
                  placeholder="piece"
                  onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1 break-words min-w-0">
                <AutoResizeTextarea
                  minRows={3}
                  className="w-full outline-none leading-tight break-words bg-transparent"
                  value={item.item_description}
                  placeholder="Item details / specifications"
                  onChange={(e) => handleItemChange(idx, 'item_description', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1 min-w-0">
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  className="w-full outline-none text-center font-semibold font-mono tabular-nums"
                  value={item.quantity}
                  onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1 min-w-0">
                <FormattedAmountInput
                  ariaLabel={`PR item ${idx + 1} Unit Cost`}
                  className="w-full outline-none bg-transparent"
                  value={item.unit_cost}
                  placeholder="0.00"
                  disabled={isLocked}
                  onChange={(val) => handleItemChange(idx, 'unit_cost', val)}
                />
              </td>
              <td className="border-r border-black p-1 text-right font-mono tabular-nums font-semibold pt-2 break-words">
                ₱{formatPhilippineCurrency(item.total_cost)}
              </td>
              <td className="gam-delete-col w-[36px] p-1 text-center no-print align-middle">
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="inline-flex items-center justify-center text-gray-400 hover:text-red-600 p-0.5 rounded transition cursor-pointer"
                    title="Remove Item"
                    disabled={data.items.length <= 1}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </td>
            </tr>
          ))}

          {/* Add Row Button in Non-Print Mode */}
          {!isLocked && (
            <tr className="no-print border-b border-black bg-gray-50/50">
              <td colSpan={7} className="p-2 text-center">
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-900 font-sans font-medium px-2 py-1 bg-white border border-blue-300 rounded shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add New Item Line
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
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="border-r border-black p-0">&nbsp;</td>
            <td className="gam-delete-col w-[36px] no-print"></td>
          </tr>

          {/* Table Total Summary Row */}
          <tr className="border-b border-black font-bold bg-gray-50 print:bg-transparent">
            <td colSpan={4} className="border-r border-black p-2 text-right uppercase tracking-wider">
              TOTAL ESTIMATED COST:
            </td>
            <td colSpan={2} className="border-r border-black p-2 text-right font-mono tabular-nums text-sm text-blue-950 font-bold break-words">
              ₱{formatPhilippineCurrency(totalSum)}
            </td>
            <td className="no-print"></td>
          </tr>
        </tbody>
      </table>

      {/* Purpose Section */}
      <div className="border-x border-b border-black p-3">
        <span className="font-bold block mb-1">Purpose:</span>
        <AutoResizeTextarea
          minRows={3}
          className="w-full border-b border-dotted border-gray-400 outline-none text-xs leading-relaxed bg-transparent"
          value={data.purpose}
          placeholder="State the purpose of this request..."
          onChange={(e) => onChange({ ...data, purpose: e.target.value })}
        />
      </div>

      {/* Signatures Section */}
      <div className="border-x border-b border-black grid grid-cols-2 text-xs page-break-inside-avoid">
        {/* Requested By */}
        <div className="border-r border-black p-4 flex flex-col justify-between h-40">
          <div className="font-bold">Requested by:</div>
          <div className="text-center space-y-1">
            <div className="h-8 border-b border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic no-print">(Signature over Printed Name)</span>
            </div>
            <input
              type="text"
              className="w-full font-bold uppercase text-center border-b border-dotted border-gray-400 outline-none"
              value={data.requested_by_name}
              placeholder="NAME OF REQUESTER"
              onChange={(e) => onChange({ ...data, requested_by_name: e.target.value })}
            />
            <input
              type="text"
              className="w-full text-center text-gray-700 outline-none italic"
              value={data.requested_by_designation}
              placeholder="Designation / Position"
              onChange={(e) => onChange({ ...data, requested_by_designation: e.target.value })}
            />
          </div>
        </div>

        {/* Approved By */}
        <div className="p-4 flex flex-col justify-between h-40">
          <div className="font-bold">Approved by:</div>
          <div className="text-center space-y-1">
            <div className="h-8 border-b border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic no-print">(Signature over Printed Name)</span>
            </div>
            <input
              type="text"
              className="w-full font-bold uppercase text-center border-b border-dotted border-gray-400 outline-none"
              value={data.approved_by_name}
              placeholder="NAME OF APPROVING OFFICIAL"
              onChange={(e) => onChange({ ...data, approved_by_name: e.target.value })}
            />
            <input
              type="text"
              className="w-full text-center text-gray-700 outline-none italic"
              value={data.approved_by_designation}
              placeholder="Designation / Position"
              onChange={(e) => onChange({ ...data, approved_by_designation: e.target.value })}
            />
          </div>
        </div>
      </div>
      </fieldset>
    </div>
    </>
  );
};
