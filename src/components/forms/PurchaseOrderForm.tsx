import React, { useState } from 'react';
import { PurchaseOrder, PurchaseOrderItem, Supplier } from '../../types/gam';
import { formatPhilippineCurrency, numberToWordsPesos } from '../../utils/numberToWords';
import { PO_RCI_EXAMPLE_ROWS, buildPurchaseOrderFromRciRow } from '../../data/seedData';
import { FormattedAmountInput } from './FormattedAmountInput';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { GamUniversityPrintHeader } from './GamUniversityPrintHeader';
import { Plus, Trash2, FileSpreadsheet } from 'lucide-react';

interface Props {
  data: PurchaseOrder;
  onChange: (updated: PurchaseOrder) => void;
  availableSuppliers?: Supplier[];
  isLocked?: boolean;
}

export const PurchaseOrderForm: React.FC<Props> = ({
  data,
  onChange,
  availableSuppliers = [],
  isLocked = false
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');

  const handleLoadRciPreset = (rowId: string) => {
    setSelectedPresetId(rowId);
    const row = PO_RCI_EXAMPLE_ROWS.find((r) => r.id === rowId);
    if (!row || isLocked) return;
    const generated = buildPurchaseOrderFromRciRow(row);
    onChange({
      ...generated,
      id: data.id,
      entity_name: data.entity_name || generated.entity_name,
      is_locked: false
    });
  };

  const computeItemsTotal = (items: PurchaseOrderItem[]) =>
    items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);

  const totalAmount = computeItemsTotal(data.items);

  const resolveSyncedOrsAmount = (prevTotal: number, nextTotal: number): number => {
    const currentOrs = Number(data.ors_burs_amount) || 0;
    if (currentOrs === 0 || Math.abs(currentOrs - prevTotal) < 0.01) {
      return Number(nextTotal.toFixed(2));
    }
    return data.ors_burs_amount;
  };

  const handleItemChange = (index: number, field: keyof PurchaseOrderItem, value: any) => {
    if (isLocked) return;
    const prevTotal = computeItemsTotal(data.items);
    const updatedItems = [...data.items];
    const currentItem = { ...updatedItems[index], [field]: value };

    if (field === 'quantity' || field === 'unit_cost') {
      const qty = field === 'quantity' ? parseFloat(value) || 0 : currentItem.quantity || 0;
      const cost = field === 'unit_cost' ? parseFloat(value) || 0 : currentItem.unit_cost || 0;
      currentItem.amount = Number((qty * cost).toFixed(2));
    }

    updatedItems[index] = currentItem;
    const nextTotal = computeItemsTotal(updatedItems);
    onChange({
      ...data,
      items: updatedItems,
      total_amount_in_words: numberToWordsPesos(nextTotal),
      ors_burs_amount: resolveSyncedOrsAmount(prevTotal, nextTotal)
    });
  };

  const addItem = () => {
    if (isLocked) return;
    const prevTotal = computeItemsTotal(data.items);
    const newItem: PurchaseOrderItem = {
      id: `poi-${Date.now()}`,
      stock_property_no: '',
      unit: 'pc',
      description: '',
      quantity: 1,
      unit_cost: 0,
      amount: 0
    };
    const updatedItems = [...data.items, newItem];
    const nextTotal = computeItemsTotal(updatedItems);
    onChange({
      ...data,
      items: updatedItems,
      total_amount_in_words: numberToWordsPesos(nextTotal),
      ors_burs_amount: resolveSyncedOrsAmount(prevTotal, nextTotal)
    });
  };

  const removeItem = (index: number) => {
    if (isLocked || data.items.length <= 1) return;
    const prevTotal = computeItemsTotal(data.items);
    const updatedItems = data.items.filter((_, i) => i !== index);
    const nextTotal = computeItemsTotal(updatedItems);
    onChange({
      ...data,
      items: updatedItems,
      total_amount_in_words: numberToWordsPesos(nextTotal),
      ors_burs_amount: resolveSyncedOrsAmount(prevTotal, nextTotal)
    });
  };

  const handleSupplierSelect = (supplierId: string) => {
    if (isLocked) return;
    const selected = availableSuppliers.find((s) => s.id === supplierId);
    if (selected) {
      onChange({
        ...data,
        supplier_id: selected.id,
        supplier_name: selected.name,
        supplier_address: selected.address,
        supplier_tin: selected.tin
      });
    }
  };

  return (
    <>
      {!isLocked && (
        <div className="no-print w-full max-w-[960px] mx-auto mb-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="font-semibold whitespace-nowrap">
              PO Examples (June 2026 RCI PO Transactions):
            </span>
          </div>
          <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[240px]">
            <select
              value={selectedPresetId}
              onChange={(e) => handleLoadRciPreset(e.target.value)}
              className="w-full sm:w-96 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium outline-none focus:border-teal-500 cursor-pointer"
              aria-label="Load Purchase Order example from June 2026 RCI transactions"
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
      className={`gam-document gam-document-sheet border-2 border-black p-5 sm:p-6 bg-white text-black text-xs w-full max-w-[960px] min-w-0 mx-auto box-border ${
        isLocked ? 'gam-document-locked' : ''
      }`}
    >
      <fieldset disabled={isLocked} className="border-0 p-0 m-0 min-w-0 w-full">
      <GamUniversityPrintHeader
        appendixCode="Appendix 61"
        entityName={data.entity_name}
        onEntityNameChange={(entity_name) => onChange({ ...data, entity_name })}
        isLocked={isLocked}
      />

      {/* Title */}
      <div className="text-center font-bold text-base uppercase tracking-wider mb-4">
        PURCHASE ORDER
      </div>

      {/* Supplier & Order Details Box */}
      <div className="border border-black grid grid-cols-12 text-xs">
        {/* Left Side: Supplier Details */}
        <div className="col-span-7 border-r border-black p-2.5 space-y-1.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-bold w-16 whitespace-nowrap shrink-0">Supplier :</span>
            <input
              type="text"
              className="flex-1 min-w-0 font-bold border-b border-dotted border-gray-400 outline-none px-1"
              value={data.supplier_name}
              onChange={(e) =>
                onChange({ ...data, supplier_name: e.target.value, supplier_id: undefined })
              }
              placeholder="Supplier Corporate / Business Name"
            />
            {!isLocked && availableSuppliers.length > 0 && (
              <select
                className="no-print text-[11px] border border-gray-300 rounded px-1 py-0.5 bg-gray-50 text-gray-700 font-sans max-w-[130px] shrink-0"
                onChange={(e) => handleSupplierSelect(e.target.value)}
                value={data.supplier_id || ''}
                title="Select registered supplier"
              >
                <option value="">Choose Supplier...</option>
                {availableSuppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-16 whitespace-nowrap shrink-0">Address :</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.supplier_address}
              onChange={(e) => onChange({ ...data, supplier_address: e.target.value })}
              placeholder="Business Address"
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-16 whitespace-nowrap shrink-0">TIN :</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1 font-mono"
              value={data.supplier_tin}
              onChange={(e) => onChange({ ...data, supplier_tin: e.target.value })}
              placeholder="000-000-000-000"
            />
          </div>
        </div>

        {/* Right Side: PO Number & Date */}
        <div className="col-span-5 p-2.5 space-y-1.5 min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-32 whitespace-nowrap shrink-0">P.O. No. :</span>
            <input
              type="text"
              className={`flex-1 min-w-0 font-bold font-mono tabular-nums border-b border-dotted border-gray-400 outline-none px-1 break-words ${
                !isLocked && !data.po_no.trim() ? 'bg-amber-50/70 print:bg-transparent' : ''
              }`}
              value={data.po_no}
              placeholder="Required P.O. No."
              onChange={(e) => onChange({ ...data, po_no: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-32 whitespace-nowrap shrink-0">Date :</span>
            <input
              type="date"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1 tabular-nums"
              value={data.date}
              onChange={(e) => onChange({ ...data, date: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold w-32 whitespace-nowrap shrink-0">Mode of Proc. :</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1 break-words"
              value={data.mode_of_procurement}
              onChange={(e) => onChange({ ...data, mode_of_procurement: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Official Opening Salutation */}
      <div className="border-x border-b border-black p-2 bg-gray-50/50 print:bg-transparent">
        <p className="font-serif">
          Gentlemen:
          <br />
          &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Please furnish this Office the following articles subject to the terms and conditions contained herein:
        </p>
      </div>

      {/* Delivery and Payment Terms Grid */}
      <div className="border-x border-b border-black grid grid-cols-12 text-xs">
        <div className="col-span-7 border-r border-black p-2 space-y-1 min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold mr-2 whitespace-nowrap shrink-0">Place of Delivery :</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.place_of_delivery}
              onChange={(e) => onChange({ ...data, place_of_delivery: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold mr-2 whitespace-nowrap shrink-0">Date of Delivery :</span>
            <input
              type="date"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.date_of_delivery}
              onChange={(e) => onChange({ ...data, date_of_delivery: e.target.value })}
            />
          </div>
        </div>

        <div className="col-span-5 p-2 space-y-1 min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold mr-2 whitespace-nowrap shrink-0">Delivery Term :</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.delivery_term}
              onChange={(e) => onChange({ ...data, delivery_term: e.target.value })}
            />
          </div>
          <div className="flex items-baseline min-w-0">
            <span className="font-bold mr-2 whitespace-nowrap shrink-0">Payment Term :</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1"
              value={data.payment_term}
              onChange={(e) => onChange({ ...data, payment_term: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Articles / Line Items Table */}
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
            <th className="border-r border-black p-2">Stock/ Property No.</th>
            <th className="border-r border-black p-2">Unit</th>
            <th className="border-r border-black p-2">Description</th>
            <th className="border-r border-black p-2">Qty.</th>
            <th className="border-r border-black p-2">Unit Cost</th>
            <th className="border-r border-black p-2">Amount</th>
            <th className="gam-delete-col w-[36px] p-1 no-print" aria-label="Row actions"></th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item, idx) => (
            <tr key={item.id} className="border-b border-black/40 align-top">
              <td className="border-r border-black p-1 text-center font-mono min-w-0">
                <input
                  type="text"
                  className="w-full outline-none text-center break-words"
                  value={item.stock_property_no}
                  onChange={(e) => handleItemChange(idx, 'stock_property_no', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1 text-center min-w-0">
                <input
                  type="text"
                  className="w-full outline-none text-center break-words"
                  value={item.unit}
                  onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                />
              </td>
              <td className="border-r border-black p-1 break-words min-w-0">
                <AutoResizeTextarea
                  minRows={3}
                  className="w-full outline-none leading-tight break-words bg-transparent"
                  value={item.description}
                  onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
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
                  ariaLabel={`PO item ${idx + 1} Unit Cost`}
                  className="w-full outline-none bg-transparent"
                  value={item.unit_cost}
                  placeholder="0.00"
                  disabled={isLocked}
                  onChange={(val) => handleItemChange(idx, 'unit_cost', val)}
                />
              </td>
              <td className="border-r border-black p-1 text-right font-mono tabular-nums font-semibold pt-2 break-words">
                ₱{formatPhilippineCurrency(item.amount)}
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

          {/* Total Amount in Words Row (Official GAM Requirement) */}
          <tr className="border-b border-black bg-gray-100/60 print:bg-transparent">
            <td colSpan={5} className="border-r border-black p-2.5 break-words min-w-0">
              <div className="font-bold mb-1">(Total Amount in Words)</div>
              <div className="font-serif italic font-bold tracking-wide uppercase text-blue-950 break-words">
                {data.total_amount_in_words || numberToWordsPesos(totalAmount)}
              </div>
            </td>
            <td className="border-r border-black p-2.5 text-right font-mono tabular-nums text-sm font-bold text-blue-950 align-middle break-words">
              ₱{formatPhilippineCurrency(totalAmount)}
            </td>
            <td className="no-print"></td>
          </tr>
        </tbody>
      </table>

      {/* Penalty Legal Clause */}
      <div className="border-x border-b border-black p-2.5 text-[11px] leading-snug italic text-justify">
        In case of failure to make the full delivery within the time specified above, a penalty of one-tenth (1/10) of one percent for every day of delay shall be imposed on the undelivered item/s.
      </div>

      {/* Conforme & Very Truly Yours Signatures */}
      <div className="border-x border-b border-black grid grid-cols-2 text-xs page-break-inside-avoid">
        {/* Conforme */}
        <div className="border-r border-black p-3 flex flex-col justify-between h-40">
          <div>
            <span className="font-bold">Conforme:</span>
          </div>
          <div className="text-center space-y-1">
            <div className="h-6 border-b border-black flex items-end justify-center">
              <span className="text-[10px] text-gray-400 italic no-print">(Signature of Supplier)</span>
            </div>
            <input
              type="text"
              className="w-full font-bold uppercase text-center border-b border-dotted border-gray-400 outline-none"
              value={data.conforme_name}
              placeholder="Signature over Printed Name of Supplier"
              onChange={(e) => onChange({ ...data, conforme_name: e.target.value })}
            />
            <div className="flex justify-center items-center gap-2 pt-1">
              <span className="font-semibold">Date:</span>
              <input
                type="date"
                className="border-b border-dotted border-gray-400 outline-none px-1"
                value={data.conforme_date}
                onChange={(e) => onChange({ ...data, conforme_date: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Authorized Official */}
        <div className="p-3 flex flex-col justify-between h-40">
          <div>
            <span className="font-bold">Very truly yours,</span>
          </div>
          <div className="text-center space-y-1">
            <div className="h-6 border-b border-black flex items-end justify-center">
              <span className="text-[10px] text-gray-400 italic no-print">(Signature of Authorized Official)</span>
            </div>
            <input
              type="text"
              className="w-full font-bold uppercase text-center border-b border-dotted border-gray-400 outline-none"
              value={data.authorized_official_name}
              placeholder="Signature over Printed Name of Authorized Official"
              onChange={(e) => onChange({ ...data, authorized_official_name: e.target.value })}
            />
            <input
              type="text"
              className="w-full text-center text-gray-700 outline-none italic"
              value={data.authorized_official_designation}
              placeholder="Designation"
              onChange={(e) => onChange({ ...data, authorized_official_designation: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Accounting Fund Cluster and BURS / ORS Bottom Box */}
      <div className="border-x border-b border-black grid grid-cols-12 text-xs page-break-inside-avoid">
        {/* Left: Fund Cluster & Funds Available */}
        <div className="col-span-7 border-r border-black p-2.5 space-y-2 min-w-0">
          <div className="flex items-baseline min-w-0">
            <span className="font-bold mr-2 whitespace-nowrap shrink-0">Fund Cluster :</span>
            <input
              type="text"
              className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1 break-words"
              value={data.fund_cluster}
              onChange={(e) => onChange({ ...data, fund_cluster: e.target.value })}
            />
          </div>

          <div className="pt-2">
            <span className="font-bold block mb-1">Funds Available :</span>
            <div className="text-center mt-6">
              <input
                type="text"
                className="w-full font-bold uppercase text-center border-b border-black outline-none pb-0.5"
                value={data.funds_available_name}
                placeholder="NAME OF CHIEF ACCOUNTANT"
                onChange={(e) => onChange({ ...data, funds_available_name: e.target.value })}
              />
              <div className="text-[11px] text-gray-800 italic mt-0.5">
                Signature over Printed Name of Chief Accountant/Head of Accounting Division/Unit
              </div>
            </div>
          </div>
        </div>

        {/* Right: ORS / BURS Information */}
        <div className="col-span-5 p-2.5 space-y-1.5 flex flex-col justify-between min-w-0">
          <div className="space-y-1.5">
            <div className="flex items-baseline min-w-0">
              <span className="font-bold w-28 whitespace-nowrap shrink-0">ORS/BURS No. :</span>
              <input
                type="text"
                className="flex-1 min-w-0 font-mono border-b border-dotted border-gray-400 outline-none px-1 break-words"
                value={data.ors_burs_no}
                onChange={(e) => onChange({ ...data, ors_burs_no: e.target.value })}
                placeholder="00-000000-0000-00"
              />
            </div>
            <div className="flex items-baseline min-w-0">
              <span className="font-bold w-28 whitespace-nowrap shrink-0">Date :</span>
              <input
                type="date"
                className="flex-1 min-w-0 border-b border-dotted border-gray-400 outline-none px-1 tabular-nums"
                value={data.ors_burs_date}
                onChange={(e) => onChange({ ...data, ors_burs_date: e.target.value })}
              />
            </div>
            <div className="flex items-baseline min-w-0">
              <span className="font-bold w-28 whitespace-nowrap shrink-0">Amount :</span>
              <FormattedAmountInput
                ariaLabel="ORS/BURS Amount"
                placeholder="0.00"
                className="flex-1 min-w-0 font-bold border-b border-dotted border-gray-400 outline-none px-1 bg-transparent"
                value={data.ors_burs_amount}
                disabled={isLocked}
                onChange={(val) => onChange({ ...data, ors_burs_amount: val })}
              />
            </div>
          </div>

          <div className="text-[10px] text-gray-500 italic text-right pt-2">
            Obligation Request & Status
          </div>
        </div>
      </div>
      </fieldset>
    </div>
    </>
  );
};
