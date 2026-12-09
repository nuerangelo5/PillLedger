import React from 'react';

interface Props {
  appendixCode: string;
  entityName?: string;
  onEntityNameChange?: (value: string) => void;
  isLocked?: boolean;
}

export const ADSSU_LOGO_SRC = `${import.meta.env.BASE_URL}assets/adssu-logo.png`;

export const GamUniversityPrintHeader: React.FC<Props> = ({
  appendixCode,
  entityName,
  onEntityNameChange,
  isLocked = false
}) => {
  const displayEntity = (entityName || '').trim() || 'Agusan del Sur State University';

  return (
    <div className="flex items-center justify-between gap-3 border-b border-black pb-2 mb-2.5">
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <img
          src={ADSSU_LOGO_SRC}
          alt="Agusan del Sur State University Logo"
          className="h-14 w-auto object-contain shrink-0 select-none"
          referrerPolicy="no-referrer"
        />
        <div className="min-w-0 flex-1 leading-tight font-serif text-black">
          <div className="text-[10px] tracking-wide uppercase">
            Republic of the Philippines
          </div>
          {!isLocked && onEntityNameChange ? (
            <input
              type="text"
              aria-label="Entity Name"
              data-print-fallback="Agusan del Sur State University"
              className="w-full min-w-0 bg-transparent text-xs sm:text-[13px] font-bold uppercase tracking-wide outline-none border-b border-transparent focus:border-gray-400 p-0 m-0 leading-tight"
              value={entityName ?? ''}
              placeholder="Agusan del Sur State University"
              onChange={(e) => onEntityNameChange(e.target.value)}
            />
          ) : (
            <div className="text-xs sm:text-[13px] font-bold uppercase tracking-wide truncate">
              {displayEntity}
            </div>
          )}
          <div className="text-[10px] italic">
            Agusan del Sur, Philippines
          </div>
        </div>
      </div>

      <div className="shrink-0 self-start text-right">
        <span className="italic font-serif text-sm font-semibold tracking-wide whitespace-nowrap">
          {appendixCode}
        </span>
      </div>
    </div>
  );
};
