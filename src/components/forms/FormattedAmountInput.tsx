import React, { useState, useEffect } from 'react';
import { formatPhilippineCurrency } from '../../utils/numberToWords';

interface Props {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  showZero?: boolean;
  ariaLabel?: string;
}

export const FormattedAmountInput: React.FC<Props> = ({
  value,
  onChange,
  className = '',
  placeholder = '',
  disabled = false,
  showZero = false,
  ariaLabel
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState('');

  const numericValue = Number.isFinite(Number(value)) ? Number(value) : 0;

  useEffect(() => {
    if (!isFocused) {
      setDraft(numericValue !== 0 || showZero ? formatPhilippineCurrency(numericValue) : '');
    }
  }, [numericValue, isFocused, showZero]);

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    setDraft(numericValue !== 0 ? String(numericValue) : '');
    const target = e.currentTarget;
    requestAnimationFrame(() => {
      target.select();
    });
  };

  const handleBlur = () => {
    setIsFocused(false);
    const cleaned = draft.replace(/,/g, '').trim();
    const parsed = cleaned === '' ? 0 : parseFloat(cleaned);
    const safeVal = Number.isFinite(parsed) && parsed >= 0 ? Number(parsed.toFixed(2)) : 0;
    if (safeVal !== numericValue) {
      onChange(safeVal);
    }
    setDraft(safeVal !== 0 || showZero ? formatPhilippineCurrency(safeVal) : '');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Allow digits, commas, and at most a single decimal point while typing
    const charsOnly = raw.replace(/[^0-9.,]/g, '');
    const firstDot = charsOnly.indexOf('.');
    const sanitized =
      firstDot === -1
        ? charsOnly
        : `${charsOnly.slice(0, firstDot + 1)}${charsOnly.slice(firstDot + 1).replace(/\./g, '')}`;
    setDraft(sanitized);

    const cleaned = sanitized.replace(/,/g, '');
    if (cleaned === '' || cleaned === '.') {
      onChange(0);
      return;
    }
    const parsed = parseFloat(cleaned);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onChange(Number(parsed.toFixed(2)));
    }
  };

  const displayValue = isFocused
    ? draft
    : numericValue !== 0 || showZero
    ? formatPhilippineCurrency(numericValue)
    : '';

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      disabled={disabled}
      placeholder={placeholder}
      className={`text-right font-mono tabular-nums ${className}`}
      value={displayValue}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onChange={handleChange}
    />
  );
};
