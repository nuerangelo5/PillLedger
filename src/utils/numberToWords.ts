/**
 * Converts numeric currency amount into Philippine Pesos in words
 * Standard Philippine Government Accounting Manual (GAM) format:
 * e.g., 145000.75 -> "ONE HUNDRED FORTY-FIVE THOUSAND PESOS AND 75/100 ONLY"
 */

const ONES = [
  '', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE',
  'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN',
  'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'
];

const TENS = [
  '', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'
];

function convertThreeDigits(num: number): string {
  let result = '';
  const hundreds = Math.floor(num / 100);
  const remainder = num % 100;

  if (hundreds > 0) {
    result += ONES[hundreds] + ' HUNDRED';
    if (remainder > 0) result += ' ';
  }

  if (remainder > 0) {
    if (remainder < 20) {
      result += ONES[remainder];
    } else {
      const tens = Math.floor(remainder / 10);
      const units = remainder % 10;
      result += TENS[tens];
      if (units > 0) {
        result += '-' + ONES[units];
      }
    }
  }

  return result;
}

export function numberToWordsPesos(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null) return '';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num) || num === 0) return 'ZERO PESOS ONLY';

  const isNegative = num < 0;
  const absNum = Math.abs(num);

  const totalCents = Math.round(absNum * 100);
  const integerPart = Math.floor(totalCents / 100);
  const decimalPart = totalCents % 100;

  if (totalCents === 0) {
    return 'ZERO PESOS ONLY';
  }

  const scales = [
    { value: 1_000_000_000_000, name: 'TRILLION' },
    { value: 1_000_000_000, name: 'BILLION' },
    { value: 1_000_000, name: 'MILLION' },
    { value: 1_000, name: 'THOUSAND' },
    { value: 1, name: '' }
  ];

  let currentVal = integerPart;
  const parts: string[] = [];

  for (const scale of scales) {
    if (currentVal >= scale.value) {
      const chunk = Math.floor(currentVal / scale.value);
      currentVal %= scale.value;
      if (chunk > 0) {
        const chunkWords = convertThreeDigits(chunk);
        if (scale.name) {
          parts.push(`${chunkWords} ${scale.name}`);
        } else {
          parts.push(chunkWords);
        }
      }
    }
  }

  const pesoWord = integerPart === 1 ? 'PESO' : 'PESOS';
  let words = parts.length > 0 ? `${parts.join(' ')} ${pesoWord}` : `ZERO ${pesoWord}`;

  if (decimalPart > 0) {
    const formattedCents = decimalPart.toString().padStart(2, '0');
    words += ` AND ${formattedCents}/100`;
  }

  words += ' ONLY';

  return isNegative ? `NEGATIVE ${words}` : words;
}

export function formatPhilippineCurrency(val: number | string | undefined | null): string {
  if (val === undefined || val === null || val === '') return '0.00';
  const num = typeof val === 'string' ? parseFloat(val) : val;
  if (isNaN(num)) return '0.00';
  return num.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
