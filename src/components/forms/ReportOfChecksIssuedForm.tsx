import React from 'react';
import { ReportOfChecksIssued, CheckIssuedRow } from '../../types/gam';
import { INITIAL_REPORT_OF_CHECKS_ISSUED } from '../../data/seedData';
import { formatPhilippineCurrency } from '../../utils/numberToWords';
import { FormattedAmountInput } from './FormattedAmountInput';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { GamUniversityPrintHeader } from './GamUniversityPrintHeader';
import { Plus, Trash2, FileOutput, FileSpreadsheet } from 'lucide-react';

interface Props {
  data: ReportOfChecksIssued;
  onChange: (updated: ReportOfChecksIssued) => void;
  isLocked?: boolean;
  onCreateDvFromRow?: (row: CheckIssuedRow) => void;
}

export const ReportOfChecksIssuedForm: React.FC<Props> = ({
  data,
  onChange,
  isLocked = false,
  onCreateDvFromRow
}) => {
  const handleRowChange = (index: number, field: keyof CheckIssuedRow, value: any) => {
    if (isLocked) return;
    const updatedRows = [...data.rows];
    updatedRows[index] = { ...updatedRows[index], [field]: value };
    onChange({ ...data, rows: updatedRows });
  };

  const addRow = () => {
    if (isLocked) return;
    const newRow: CheckIssuedRow = {
      id: `rcir-${Date.now()}`,
      check_date: new Date().toISOString().split('T')[0],
      serial_no: '',
      dv_payroll_no: '',
      ors_burs_no: '',
      payee: '',
      uacs_object_code: '',
      nature_of_payment: '',
      amount: 0
    };
    onChange({ ...data, rows: [...data.rows, newRow] });
  };

  const removeRow = (index: number) => {
    if (isLocked || data.rows.length <= 1) return;
    const updatedRows = data.rows.filter((_, i) => i !== index);
    onChange({ ...data, rows: updatedRows });
  };

  const grandTotal = data.rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const handleLoadOfficialRci = () => {
    if (isLocked) return;
    onChange({
      ...INITIAL_REPORT_OF_CHECKS_ISSUED,
      id: data.id,
      entity_name: data.entity_name || INITIAL_REPORT_OF_CHECKS_ISSUED.entity_name,
      rows: INITIAL_REPORT_OF_CHECKS_ISSUED.rows.map((r) => ({ ...r })),
      is_locked: false
    });
  };

  return (
    <>
      {!isLocked && (
        <div className="no-print w-full max-w-[960px] mx-auto mb-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="font-semibold">
              Report No. 2026-06-06 · June 1-30, 2026 · MDS Current · Acct 2452-9000-00 (18 Checks)
            </span>
          </div>
          <button
            type="button"
            onClick={handleLoadOfficialRci}
            className="bg-white hover:bg-teal-50 text-teal-800 border border-teal-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer shrink-0"
          >
            Reload Official June 2026 RCI (₱1,682,700.00)
          </button>
        </div>
      )}

      <div
        className={`gam-document gam-document-sheet gam-wide-document border-2 border-black p-5 sm:p-6 bg-white text-black text-xs w-full max-w-[960px] min-w-0 mx-auto box-border ${
          isLocked ? 'gam-document-locked' : ''
        }`}
      >
        <fieldset disabled={isLocked} className="border-0 p-0 m-0 min-w-0 w-full">
        <GamUniversityPrintHeader
          appendixCode="Appendix 38"
          entityName={data.entity_name}
          onEntityNameChange={(entity_name) => onChange({ ...data, entity_name })}
          isLocked={isLocked}
        />

        {/* Main Title */}
        <div className="text-center font-bold text-base uppercase tracking-wider mb-1">
          REPORT OF CHECKS ISSUED
        </div>
        <div className="text-center text-xs font-medium mb-4">
          Period Covered :{' '}
          <input
            type="text"
            className="border-b border-black outline-none px-1 text-center font-semibold"
            value={data.period_covered}
            onChange={(e) => onChange({ ...data, period_covered: e.target.value })}
            placeholder="June 1-30, 2026"
          />
        </div>

        {/* Header Grid Info Box */}
        <div className="border border-black grid grid-cols-12 text-xs mb-0">
          <div className="col-span-8 p-2 border-r border-black flex flex-col justify-center space-y-2 min-w-0">
            <div className="flex items-baseline min-w-0">
              <span className="font-bold w-32 whitespace-nowrap shrink-0">Fund Cluster :</span>
              <input
                type="text"
                className="flex-1 min-w-0 border-b border-black outline-none px-1"
                value={data.fund_cluster}
                onChange={(e) => onChange({ ...data, fund_cluster: e.target.value })}
                placeholder="MDS Current"
              />
            </div>
            <div className="flex items-baseline min-w-0">
              <span className="font-bold w-32 whitespace-nowrap shrink-0">Bank Name / Acc No.:</span>
              <input
                type="text"
                className="flex-1 min-w-0 font-mono border-b border-black outline-none px-1"
                value={data.bank_name_account_no}
                onChange={(e) => onChange({ ...data, bank_name_account_no: e.target.value })}
                placeholder="2452-9000-00"
              />
            </div>
          </div>

          <div className="col-span-4 p-2 flex flex-col justify-center space-y-2 min-w-0">
            <div className="flex items-baseline min-w-0">
              <span className="font-bold w-24 whitespace-nowrap shrink-0">Report No. :</span>
              <input
                type="text"
                className={`flex-1 min-w-0 font-mono tabular-nums font-bold border-b border-dotted border-gray-400 outline-none px-1 break-words ${
                  !isLocked && !data.report_no.trim() ? 'bg-amber-50/70 print:bg-transparent' : ''
                }`}
                value={data.report_no}
                onChange={(e) => onChange({ ...data, report_no: e.target.value })}
              />
            </div>
            <div className="flex items-baseline min-w-0">
              <span className="font-bold w-24 whitespace-nowrap shrink-0">Sheet No. :</span>
              <input
                type="text"
                className="flex-1 min-w-0 font-mono border-b border-dotted border-gray-400 outline-none px-1 text-center"
                value={data.sheet_no}
                onChange={(e) => onChange({ ...data, sheet_no: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Checks Issued Table */}
        <table className="w-full table-fixed border-x border-b border-black border-collapse text-left text-xs">
          <colgroup>
            <col className="w-[11%]" />
            <col className="w-[6.5%]" />
            <col className="w-[11%]" />
            <col className="w-[12%]" />
            <col className="w-[15%]" />
            <col className="w-[11.5%]" />
            <col />
            <col className="w-[14%]" />
            <col className="gam-delete-col gam-wide-action-col w-[76px] no-print" />
          </colgroup>
          <thead>
            <tr className="border-b border-black text-center font-bold bg-gray-50 print:bg-transparent">
              <th colSpan={2} className="border-r border-black p-1">Check</th>
              <th rowSpan={2} className="border-r border-black p-1.5">DV / Payroll No.</th>
              <th rowSpan={2} className="border-r border-black p-1.5">ORS / BURS No.</th>
              <th rowSpan={2} className="border-r border-black p-1.5">Payee</th>
              <th rowSpan={2} className="border-r border-black p-1.5">UACS Object Code</th>
              <th rowSpan={2} className="border-r border-black p-1.5">Nature of Payment</th>
              <th rowSpan={2} className="border-r border-black p-1.5 text-right pr-2">Amount</th>
              <th rowSpan={2} className="gam-delete-col gam-wide-action-col w-[76px] p-1 no-print text-[10px]">
                DV / Row
              </th>
            </tr>
            <tr className="border-b border-black text-center font-bold text-[10px] bg-gray-50 print:bg-transparent">
              <th className="border-r border-black p-1">Date</th>
              <th className="border-r border-black p-1">Serial No.</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, idx) => (
              <tr key={row.id} className="border-b border-black/40 align-middle text-[11px]">
                <td className="border-r border-black px-1 py-1.5 text-center">
                  <input
                    type="date"
                    className="w-full outline-none text-center text-[10px] bg-transparent"
                    value={row.check_date}
                    onChange={(e) => handleRowChange(idx, 'check_date', e.target.value)}
                  />
                </td>
                <td className="border-r border-black p-1 text-center font-mono min-w-0">
                  <input
                    type="text"
                    className="w-full outline-none text-center font-mono tabular-nums text-[11px] font-bold bg-transparent"
                    value={row.serial_no}
                    onChange={(e) => handleRowChange(idx, 'serial_no', e.target.value)}
                  />
                </td>
                <td className="border-r border-black p-1 text-center font-mono text-[10.5px] min-w-0">
                  <input
                    type="text"
                    className="w-full outline-none text-center font-mono tabular-nums text-[10.5px] bg-transparent"
                    value={row.dv_payroll_no}
                    onChange={(e) => handleRowChange(idx, 'dv_payroll_no', e.target.value)}
                  />
                </td>
                <td className="border-r border-black p-1 text-center font-mono text-[10.5px] min-w-0">
                  <input
                    type="text"
                    className="w-full outline-none text-center font-mono tabular-nums text-[10.5px] bg-transparent"
                    value={row.ors_burs_no}
                    onChange={(e) => handleRowChange(idx, 'ors_burs_no', e.target.value)}
                  />
                </td>
                <td className="border-r border-black px-1.5 py-1 min-w-0 align-middle">
                  <AutoResizeTextarea
                    minRows={1}
                    className="w-full outline-none font-medium text-[11px] leading-snug bg-transparent"
                    value={row.payee}
                    placeholder="Payee name"
                    onChange={(e) => handleRowChange(idx, 'payee', e.target.value)}
                  />
                </td>
                <td className="border-r border-black p-1 text-center min-w-0">
                  <input
                    type="text"
                    className="w-full outline-none text-center font-mono tabular-nums text-[10.5px] bg-transparent"
                    value={row.uacs_object_code}
                    placeholder=""
                    onChange={(e) => handleRowChange(idx, 'uacs_object_code', e.target.value)}
                  />
                </td>
                <td className="border-r border-black px-1.5 py-1 min-w-0 align-middle">
                  <AutoResizeTextarea
                    minRows={1}
                    className="w-full outline-none text-[11px] leading-snug bg-transparent"
                    value={row.nature_of_payment}
                    placeholder="Nature of payment..."
                    onChange={(e) => handleRowChange(idx, 'nature_of_payment', e.target.value)}
                  />
                </td>
                <td className="border-r border-black px-1.5 py-1 text-right font-mono tabular-nums min-w-0">
                  <FormattedAmountInput
                    ariaLabel={`Check #${row.serial_no || idx + 1} Amount`}
                    className="w-full outline-none font-semibold text-[11px] bg-transparent"
                    value={row.amount}
                    placeholder="0.00"
                    disabled={isLocked}
                    onChange={(val) => handleRowChange(idx, 'amount', val)}
                  />
                </td>
                <td className="gam-delete-col gam-wide-action-col w-[84px] px-1 py-1 text-center no-print align-middle">
                  <div className="inline-flex items-center justify-center gap-1 whitespace-nowrap">
                    {onCreateDvFromRow && (
                      <button
                        type="button"
                        onClick={() => onCreateDvFromRow(row)}
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-teal-800 border border-emerald-300 text-[10px] font-sans font-semibold cursor-pointer shrink-0"
                        title={`Create Disbursement Voucher (App 32) for ${row.payee || row.dv_payroll_no}`}
                      >
                        <FileOutput className="w-3 h-3" />
                        <span>DV</span>
                      </button>
                    )}
                    {!isLocked && (
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        className="inline-flex items-center justify-center text-gray-400 hover:text-red-600 p-0.5 cursor-pointer shrink-0"
                        disabled={data.rows.length <= 1}
                        title="Remove Row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}

            {/* Add Row Button */}
            {!isLocked && (
              <tr className="no-print border-b border-black bg-gray-50/50">
                <td colSpan={9} className="p-1.5 text-center">
                  <button
                    type="button"
                    onClick={addRow}
                    className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-900 font-sans font-medium px-2 py-0.5 bg-white border border-blue-300 rounded shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Check Issued Row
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
              <td className="border-r border-black p-0">&nbsp;</td>
              <td className="border-r border-black p-0">&nbsp;</td>
              <td className="gam-delete-col gam-wide-action-col no-print"></td>
            </tr>

            {/* Grand Total Row */}
            <tr className="border-b border-black font-bold bg-gray-100/60 print:bg-transparent">
              <td colSpan={7} className="border-r border-black p-2 text-right uppercase tracking-wider">
                Grand Total :
              </td>
              <td className="border-r border-black px-1.5 py-2 text-right font-mono tabular-nums text-[12px] font-bold text-blue-950 whitespace-nowrap min-w-0">
                ₱{formatPhilippineCurrency(grandTotal)}
              </td>
              <td className="gam-delete-col gam-wide-action-col no-print"></td>
            </tr>
          </tbody>
        </table>

        {/* Certifier Section */}
        <div className="border-x border-b border-black p-4 page-break-inside-avoid">
          <div className="max-w-xs mx-auto text-center space-y-1">
            <div className="text-xs font-bold text-left mb-6">I hereby certify that the foregoing is a true report of checks issued...</div>
            <div className="h-8 border-b border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic no-print">(Signature over Printed Name)</span>
            </div>
            <input
              type="text"
              className="w-full font-bold uppercase text-center border-b border-dotted border-gray-400 outline-none"
              value={data.certifier_name}
              placeholder="NAME OF CERTIFIER"
              onChange={(e) => onChange({ ...data, certifier_name: e.target.value })}
            />
            <input
              type="text"
              className="w-full text-center text-gray-700 outline-none italic text-[11px]"
              value={data.certifier_position}
              placeholder="Position / Designation"
              onChange={(e) => onChange({ ...data, certifier_position: e.target.value })}
            />
          </div>
        </div>
      </fieldset>
      </div>
    </>
  );
};
