import React, { useEffect } from 'react';
import { X, ArrowRight, BookOpen } from 'lucide-react';
import { AppendixKey } from './HeaderNav';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelectAppendix: (key: AppendixKey) => void;
}

export const ProcurementWorkflowModal: React.FC<Props> = ({ isOpen, onClose, onSelectAppendix }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const steps: {
    number: string;
    stage: string;
    appendixKey: AppendixKey;
    appendixName: string;
    description: string;
    borderColor: string;
    badgeColor: string;
  }[] = [
    {
      number: '01',
      stage: 'Requisition & Needs Identification',
      appendixKey: 'app60',
      appendixName: 'Appendix 60: Purchase Request (PR)',
      description: 'End-user department (e.g., College of Engineering) identifies needed supplies, estimates unit costs, and secures dean approval.',
      borderColor: 'border-[#4A6FA5]',
      badgeColor: 'bg-[#EEF3F9] text-[#2C4875]'
    },
    {
      number: '02',
      stage: 'Procurement & Obligation of Funds',
      appendixKey: 'app61',
      appendixName: 'Appendix 61: Purchase Order (PO)',
      description: 'Bids and Awards Committee / Procurement unit awards contract to winning supplier. Accounting certifies funds availability via ORS/BURS.',
      borderColor: 'border-[#C85A32]',
      badgeColor: 'bg-[#FDF1EC] text-[#9A3815]'
    },
    {
      number: '03',
      stage: 'Receipt, Custody & Stock Logging',
      appendixKey: 'app58',
      appendixName: 'Appendix 58: Stock Card & App 57: Supplies Ledger Card',
      description: 'Upon SPMO inspection and acceptance (IAR), warehouse officer logs quantities on Stock Card, and accounting tracks cost on Supplies Ledger Card.',
      borderColor: 'border-[#4E8765]',
      badgeColor: 'bg-[#EFF7F2] text-[#2D5A3F]'
    },
    {
      number: '04',
      stage: 'Disbursement & Payment Processing',
      appendixKey: 'app32',
      appendixName: 'Appendix 32: Disbursement Voucher & App 38: Report of Checks Issued',
      description: 'Accounting prepares voucher deducting 5% VAT and 1% EWT. Supervisor, Chief Accountant, and University President approve payment check/ADA, logged in RCI.',
      borderColor: 'border-[#B8860B]',
      badgeColor: 'bg-[#FCF9EE] text-[#7A5800]'
    },
    {
      number: '05',
      stage: 'Cash Advance Accountability',
      appendixKey: 'app44',
      appendixName: 'Appendix 44: Liquidation Report (LR)',
      description: 'For official faculty travel or field operating advances, liquidation is submitted with receipts to settle the advance and compute refund/reimbursement.',
      borderColor: 'border-[#8A5A8C]',
      badgeColor: 'bg-[#F9F2F9] text-[#5C345E]'
    },
    {
      number: '06',
      stage: 'Journalizing & Posting',
      appendixKey: 'app36',
      appendixName: 'Appendix 36: Journal Entry Voucher (JEV)',
      description: 'Accountant formalizes debit/credit entries with UACS codes to record payment and inventory recognition.',
      borderColor: 'border-[#A84A5C]',
      badgeColor: 'bg-[#FAF0F2] text-[#702936]'
    },
    {
      number: '07',
      stage: 'Master & Subsidiary Ledger Posting',
      appendixKey: 'app5',
      appendixName: 'Appendix 5: General Ledger & App 6: Subsidiary Ledger',
      description:
        'Entries flow into master accounts (50207020-00 / 50203990-00) and individual payee subsidiary ledgers (Jake Yacapin, Suarez Sister Metal Arts, U and I Catering Services).',
      borderColor: 'border-[#2D6A4F]',
      badgeColor: 'bg-[#EBF5F0] text-[#1B4332]'
    }
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-sky-950/30 backdrop-blur-xs p-2.5 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="PhilLedger Procurement and Accounting Cycle"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white/75 backdrop-blur-xl rounded-2xl w-full max-w-3xl max-h-[94dvh] sm:max-h-[90vh] flex flex-col border border-white/90 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.95),0_20px_50px_-12px_rgba(2,132,199,0.28)] text-[#0F172A] overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/80 flex items-center justify-between gap-2.5 bg-gradient-to-r from-sky-100/75 via-emerald-50/75 to-cyan-100/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative overflow-hidden p-2 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-sm shadow-teal-600/25 shrink-0 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none">
              <BookOpen className="w-5 h-5 relative z-10" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold tracking-tight text-[#0F172A] truncate">
                PhilLedger Procurement &amp; Accounting Cycle
              </h2>
              <p className="text-[11px] sm:text-xs text-[#334155] truncate">
                End-to-End Workflow under Commission on Audit (COA) GAM Rules
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#334155] hover:text-[#0F172A] rounded-xl hover:bg-white/80 border border-transparent hover:border-white/90 transition cursor-pointer shrink-0"
            aria-label="Close workflow modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Steps List */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3 bg-white/30 scrollbar-thin">
          {steps.map((step) => (
            <div
              key={step.number}
              className={`p-4 rounded-2xl bg-white/55 backdrop-blur-md border border-white/80 border-l-4 ${step.borderColor} shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_6px_18px_-6px_rgba(14,116,144,0.12)] hover:bg-white/75 hover:-translate-y-0.5 hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_12px_24px_-6px_rgba(13,148,136,0.18)] transition-all duration-150 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`font-mono font-bold text-xs px-2.5 py-1 rounded-lg border border-white/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] ${step.badgeColor}`}
                >
                  {step.number}
                </span>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-teal-800">
                    {step.stage}
                  </div>
                  <h3 className="text-xs sm:text-[13px] font-bold text-[#0F172A] mt-0.5">
                    {step.appendixName}
                  </h3>
                  <p className="text-xs text-[#334155] mt-1 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectAppendix(step.appendixKey);
                  onClose();
                }}
                className="relative overflow-hidden inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-500 text-white border border-teal-400/80 shadow-md shadow-teal-600/20 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none transition shrink-0 ml-auto cursor-pointer"
              >
                <span className="relative z-10">Open Form</span>
                <ArrowRight className="w-3.5 h-3.5 relative z-10" />
              </button>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 bg-white/65 backdrop-blur-md border-t border-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] flex flex-wrap items-center justify-between gap-2.5 text-xs shrink-0">
          <span className="text-[#334155] font-medium min-w-0">
            Click any step to open its official digitized form template.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 min-h-[34px] bg-white/80 hover:bg-white text-[#0F172A] border border-white/90 hover:border-teal-400/80 rounded-xl font-semibold shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_4px_12px_-4px_rgba(2,132,199,0.12)] transition cursor-pointer shrink-0 ml-auto"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
