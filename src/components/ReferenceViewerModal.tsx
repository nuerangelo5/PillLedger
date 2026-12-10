import React, { useEffect } from 'react';
import { X, Image as ImageIcon } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  activeAppendix: string;
}

const ASSET_BASE = import.meta.env.BASE_URL;

const APPENDIX_IMAGES: Record<
  string,
  { title: string; imagePath?: string; pdfPath?: string; desc: string }
> = {
  'app60': {
    title: 'Appendix 60 - Purchase Request (PR)',
    imagePath: `${ASSET_BASE}assets/aistudio/2_7c05244e.jpg`,
    desc: 'Original COA/GAM Appendix 60 spreadsheet layout showing Office, PR No, Responsibility Center, items table, Purpose, and requester/approver blocks.'
  },
  'app61': {
    title: 'Appendix 61 - Purchase Order (PO)',
    imagePath: `${ASSET_BASE}assets/aistudio/1_1feee929.jpg`,
    desc: 'Original COA/GAM Appendix 61 spreadsheet layout showing Supplier info, PO No, terms, items, amount in words, delay penalty clause, and ORS/BURS section.'
  },
  'app32': {
    title: 'Appendix 32 - Disbursement Voucher (DV)',
    imagePath: `${ASSET_BASE}assets/aistudio/8_0e443afd.jpg`,
    desc: 'Original COA/GAM Appendix 32 spreadsheet layout showing Sections A through E, payment modes, UACS accounting entries, and signature certifications.'
  },
  'app36': {
    title: 'Appendix 36 - Journal Entry Voucher (JEV)',
    imagePath: `${ASSET_BASE}assets/aistudio/7_45a757f5.jpg`,
    desc: 'Original COA/GAM Appendix 36 spreadsheet layout showing JEV header, Responsibility Center, Accounts explanation, UACS code, Debit, Credit, and approvals.'
  },
  'app5': {
    title: 'Appendix 5 - General Ledger',
    imagePath: `${ASSET_BASE}assets/aistudio/6_7df0be04.jpg`,
    desc: 'Original COA/GAM Appendix 5 spreadsheet layout with Date, Particulars, Ref, Debit, Credit, and Balance columns.'
  },
  'app6': {
    title: 'Appendix 6 - Subsidiary Ledger',
    imagePath: `${ASSET_BASE}assets/aistudio/9_5ac99794.jpg`,
    desc: 'Original COA/GAM Appendix 6 spreadsheet layout with Account of details, GL/SL codes, and running balance.'
  },
  'app57': {
    title: 'Appendix 57 - Supplies Ledger Card',
    imagePath: `${ASSET_BASE}assets/aistudio/3_91715ba0.jpg`,
    desc: 'Original COA/GAM Appendix 57 spreadsheet layout with Receipt (Qty, Cost, Total), Issue, and Balance breakdowns.'
  },
  'app58': {
    title: 'Appendix 58 - Stock Card',
    imagePath: `${ASSET_BASE}assets/aistudio/4_385673bb.jpg`,
    desc: 'Original COA/GAM Appendix 58 spreadsheet layout for warehouse inventory with Receipt, Issue Office, and Balance quantity.'
  },
  'app44': {
    title: 'Appendix 44 - Liquidation Report',
    imagePath: `${ASSET_BASE}assets/aistudio/5_d3c9409c.jpg`,
    desc: 'Original COA/GAM Appendix 44 spreadsheet layout for official cash advances, refunds, and reimbursement claims.'
  },
  'app38': {
    title: 'Appendix 38 - Report of Checks Issued (RCI)',
    pdfPath: `${ASSET_BASE}assets/aistudio/for_DV_a8fadad5.pdf`,
    desc: 'Official June 2026 Report of Checks Issued (Report No. 2026-06-06, 18 transactions totaling ₱1,682,700.00) used as the DV & Check Transaction Source.'
  }
};

export const ReferenceViewerModal: React.FC<Props> = ({ isOpen, onClose, activeAppendix }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentRef = APPENDIX_IMAGES[activeAppendix] || APPENDIX_IMAGES['app60'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-2.5 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={currentRef.title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FAF8F5] rounded-xl shadow-2xl w-full max-w-4xl max-h-[94dvh] sm:max-h-[92vh] flex flex-col border border-[#E2DDD5] overflow-hidden">
        {/* Header */}
        <div className="p-3.5 sm:p-4 border-b border-[#363330] flex items-center justify-between gap-2.5 bg-[#211F1D] text-[#F5F2EC] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-[#3D3A37] text-[#C85A32] rounded-lg shrink-0">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#F9F7F2] truncate">{currentRef.title}</h2>
              <p className="text-[11px] sm:text-xs text-[#A89F95] truncate">
                Official Government Accounting Manual (GAM) Sheet Reference
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#A89F95] hover:text-white rounded-lg hover:bg-[#383532] transition cursor-pointer shrink-0"
            aria-label="Close reference viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-[#F4F0EA] flex flex-col items-center justify-center">
          {currentRef.imagePath ? (
            <div className="bg-white p-1.5 sm:p-2 rounded-lg shadow-xs border border-[#DDD7CD] max-h-[65dvh] sm:max-h-[70vh] overflow-auto w-full">
              <img
                src={currentRef.imagePath}
                alt={currentRef.title}
                className="max-w-full h-auto object-contain mx-auto rounded"
              />
            </div>
          ) : currentRef.pdfPath ? (
            <div className="bg-white p-2 rounded-lg shadow-xs border border-[#DDD7CD] w-full h-[55dvh] sm:h-[68vh] flex flex-col gap-2">
              <iframe
                src={currentRef.pdfPath}
                title={currentRef.title}
                className="w-full flex-1 rounded border border-[#E5DFD5]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 sm:px-2 py-1 text-[11px] text-[#5C5650]">
                <span className="min-w-0">
                  Source PDF: for_DV (Report No. 2026-06-06 · 18 Check Transactions)
                </span>
                <a
                  href={currentRef.pdfPath}
                  download="for_DV_RCI_2026-06-06.pdf"
                  className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#0F6B4E] text-white font-semibold hover:bg-[#0B533C] transition shrink-0"
                >
                  Download Reference PDF
                </a>
              </div>
            </div>
          ) : (
            <div className="bg-white p-6 sm:p-8 rounded-lg shadow-xs border border-[#DDD7CD] text-center max-w-lg space-y-2">
              <ImageIcon className="w-8 h-8 text-[#A89F95] mx-auto" />
              <p className="text-sm font-bold text-[#2C2A29]">{currentRef.title}</p>
              <p className="text-xs text-[#5C5650]">
                No scanned COA spreadsheet reference image was uploaded for this appendix; the digitized A4 sheet follows GAM Volume II specifications directly.
              </p>
            </div>
          )}
          <p className="mt-3 text-xs text-[#5C5650] text-center max-w-xl">
            {currentRef.desc}
          </p>
        </div>

        {/* Footer */}
        <div className="p-3 sm:px-4 bg-[#FAF8F5] border-t border-[#E5DFD5] flex flex-wrap items-center justify-between gap-2.5 text-xs text-[#6E675F] shrink-0">
          <span className="min-w-0">
            Compare the PhilLedger digitized form against the official COA GAM layout.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 min-h-[34px] bg-[#2C2A29] hover:bg-[#1C1B1A] text-white rounded-lg text-xs font-semibold cursor-pointer shrink-0 ml-auto"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
};
