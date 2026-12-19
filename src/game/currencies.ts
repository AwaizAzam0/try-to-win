export interface CurrencyInfo {
  code: string;
  country: string;
  symbol: string;
  /** Approximate units per 1 USD (used to convert 1k / 3k / 6k PKR presets) */
  perUsd: number;
}

export const PKR_PER_USD = 278;

/**
 * Comprehensive world currencies list (excluding Israel).
 * Featured currencies appear first, followed by world currencies alphabetically by country.
 */
export const CURRENCIES: CurrencyInfo[] = [
  // Featured quick currencies
  { code: 'PKR', country: 'Pakistan', symbol: 'Rs', perUsd: 278 },
  { code: 'USD', country: 'USA', symbol: '$', perUsd: 1 },
  { code: 'EUR', country: 'Eurozone', symbol: '€', perUsd: 0.92 },
  { code: 'CNY', country: 'China', symbol: '¥', perUsd: 7.25 },
  { code: 'RUB', country: 'Russia', symbol: '₽', perUsd: 92 },
  { code: 'TRY', country: 'Turkey', symbol: '₺', perUsd: 34.5 },

  // World currencies (A–Z by country)
  { code: 'AFN', country: 'Afghanistan', symbol: '؋', perUsd: 70 },
  { code: 'ALL', country: 'Albania', symbol: 'L', perUsd: 92 },
  { code: 'DZD', country: 'Algeria', symbol: 'دج', perUsd: 134 },
  { code: 'AOA', country: 'Angola', symbol: 'Kz', perUsd: 910 },
  { code: 'ARS', country: 'Argentina', symbol: '$', perUsd: 980 },
  { code: 'AMD', country: 'Armenia', symbol: '֏', perUsd: 387 },
  { code: 'AUD', country: 'Australia', symbol: 'A$', perUsd: 1.53 },
  { code: 'AZN', country: 'Azerbaijan', symbol: '₼', perUsd: 1.7 },
  { code: 'BSD', country: 'Bahamas', symbol: 'B$', perUsd: 1 },
  { code: 'BHD', country: 'Bahrain', symbol: 'BD', perUsd: 0.376 },
  { code: 'BDT', country: 'Bangladesh', symbol: '৳', perUsd: 119 },
  { code: 'BBD', country: 'Barbados', symbol: 'Bds$', perUsd: 2 },
  { code: 'BYN', country: 'Belarus', symbol: 'Br', perUsd: 3.28 },
  { code: 'BZD', country: 'Belize', symbol: 'BZ$', perUsd: 2 },
  { code: 'BOB', country: 'Bolivia', symbol: 'Bs', perUsd: 6.91 },
  { code: 'BAM', country: 'Bosnia & Herzegovina', symbol: 'KM', perUsd: 1.8 },
  { code: 'BWP', country: 'Botswana', symbol: 'P', perUsd: 13.5 },
  { code: 'BRL', country: 'Brazil', symbol: 'R$', perUsd: 5.7 },
  { code: 'BND', country: 'Brunei', symbol: 'B$', perUsd: 1.33 },
  { code: 'BGN', country: 'Bulgaria', symbol: 'лв', perUsd: 1.8 },
  { code: 'KHR', country: 'Cambodia', symbol: '៛', perUsd: 4060 },
  { code: 'CAD', country: 'Canada', symbol: 'C$', perUsd: 1.39 },
  { code: 'CLP', country: 'Chile', symbol: 'CLP$', perUsd: 950 },
  { code: 'COP', country: 'Colombia', symbol: 'COL$', perUsd: 4300 },
  { code: 'CRC', country: 'Costa Rica', symbol: '₡', perUsd: 515 },
  { code: 'CUP', country: 'Cuba', symbol: '$', perUsd: 24 },
  { code: 'CZK', country: 'Czechia', symbol: 'Kč', perUsd: 23.4 },
  { code: 'DKK', country: 'Denmark', symbol: 'kr', perUsd: 6.86 },
  { code: 'DOP', country: 'Dominican Republic', symbol: 'RD$', perUsd: 60 },
  { code: 'EGP', country: 'Egypt', symbol: 'E£', perUsd: 49 },
  { code: 'ETB', country: 'Ethiopia', symbol: 'Br', perUsd: 120 },
  { code: 'FJD', country: 'Fiji', symbol: 'FJ$', perUsd: 2.25 },
  { code: 'GEL', country: 'Georgia', symbol: '₾', perUsd: 2.72 },
  { code: 'GHS', country: 'Ghana', symbol: '₵', perUsd: 16 },
  { code: 'GTQ', country: 'Guatemala', symbol: 'Q', perUsd: 7.72 },
  { code: 'HNL', country: 'Honduras', symbol: 'L', perUsd: 25 },
  { code: 'HKD', country: 'Hong Kong', symbol: 'HK$', perUsd: 7.78 },
  { code: 'HUF', country: 'Hungary', symbol: 'Ft', perUsd: 375 },
  { code: 'ISK', country: 'Iceland', symbol: 'kr', perUsd: 138 },
  { code: 'INR', country: 'India', symbol: '₹', perUsd: 84.4 },
  { code: 'IDR', country: 'Indonesia', symbol: 'Rp', perUsd: 15800 },
  { code: 'IRR', country: 'Iran', symbol: '﷼', perUsd: 42000 },
  { code: 'IQD', country: 'Iraq', symbol: 'ع.د', perUsd: 1310 },
  { code: 'JMD', country: 'Jamaica', symbol: 'J$', perUsd: 158 },
  { code: 'JPY', country: 'Japan', symbol: '¥', perUsd: 154 },
  { code: 'JOD', country: 'Jordan', symbol: 'JD', perUsd: 0.709 },
  { code: 'KZT', country: 'Kazakhstan', symbol: '₸', perUsd: 495 },
  { code: 'KES', country: 'Kenya', symbol: 'KSh', perUsd: 129 },
  { code: 'KWD', country: 'Kuwait', symbol: 'KD', perUsd: 0.307 },
  { code: 'KGS', country: 'Kyrgyzstan', symbol: 'с', perUsd: 86 },
  { code: 'LAK', country: 'Laos', symbol: '₭', perUsd: 21900 },
  { code: 'LBP', country: 'Lebanon', symbol: 'L£', perUsd: 89500 },
  { code: 'LYD', country: 'Libya', symbol: 'LD', perUsd: 4.85 },
  { code: 'MYR', country: 'Malaysia', symbol: 'RM', perUsd: 4.45 },
  { code: 'MVR', country: 'Maldives', symbol: 'Rf', perUsd: 15.4 },
  { code: 'MUR', country: 'Mauritius', symbol: '₨', perUsd: 46.5 },
  { code: 'MXN', country: 'Mexico', symbol: 'Mex$', perUsd: 20.2 },
  { code: 'MDL', country: 'Moldova', symbol: 'L', perUsd: 18 },
  { code: 'MNT', country: 'Mongolia', symbol: '₮', perUsd: 3400 },
  { code: 'MAD', country: 'Morocco', symbol: 'MAD', perUsd: 9.9 },
  { code: 'MZN', country: 'Mozambique', symbol: 'MT', perUsd: 63.9 },
  { code: 'MMK', country: 'Myanmar', symbol: 'K', perUsd: 2100 },
  { code: 'NAD', country: 'Namibia', symbol: 'N$', perUsd: 17.9 },
  { code: 'NPR', country: 'Nepal', symbol: '₨', perUsd: 135 },
  { code: 'NZD', country: 'New Zealand', symbol: 'NZ$', perUsd: 1.68 },
  { code: 'NIO', country: 'Nicaragua', symbol: 'C$', perUsd: 36.8 },
  { code: 'NGN', country: 'Nigeria', symbol: '₦', perUsd: 1650 },
  { code: 'MKD', country: 'North Macedonia', symbol: 'ден', perUsd: 57 },
  { code: 'NOK', country: 'Norway', symbol: 'kr', perUsd: 11 },
  { code: 'OMR', country: 'Oman', symbol: 'OMR', perUsd: 0.385 },
  { code: 'PAB', country: 'Panama', symbol: 'B/.', perUsd: 1 },
  { code: 'PYG', country: 'Paraguay', symbol: '₲', perUsd: 7800 },
  { code: 'PEN', country: 'Peru', symbol: 'S/', perUsd: 3.77 },
  { code: 'PHP', country: 'Philippines', symbol: '₱', perUsd: 58.6 },
  { code: 'PLN', country: 'Poland', symbol: 'zł', perUsd: 4.08 },
  { code: 'QAR', country: 'Qatar', symbol: 'QR', perUsd: 3.64 },
  { code: 'RON', country: 'Romania', symbol: 'lei', perUsd: 4.58 },
  { code: 'RWF', country: 'Rwanda', symbol: 'FRw', perUsd: 1360 },
  { code: 'SAR', country: 'Saudi Arabia', symbol: 'SAR', perUsd: 3.75 },
  { code: 'RSD', country: 'Serbia', symbol: 'дин', perUsd: 108 },
  { code: 'SCR', country: 'Seychelles', symbol: '₨', perUsd: 14.3 },
  { code: 'SGD', country: 'Singapore', symbol: 'S$', perUsd: 1.34 },
  { code: 'SOS', country: 'Somalia', symbol: 'Sh', perUsd: 571 },
  { code: 'ZAR', country: 'South Africa', symbol: 'R', perUsd: 17.9 },
  { code: 'KRW', country: 'South Korea', symbol: '₩', perUsd: 1395 },
  { code: 'LKR', country: 'Sri Lanka', symbol: 'Rs', perUsd: 293 },
  { code: 'SDG', country: 'Sudan', symbol: 'SDG', perUsd: 601 },
  { code: 'SEK', country: 'Sweden', symbol: 'kr', perUsd: 10.9 },
  { code: 'CHF', country: 'Switzerland', symbol: 'CHF', perUsd: 0.88 },
  { code: 'SYP', country: 'Syria', symbol: '£S', perUsd: 13000 },
  { code: 'TWD', country: 'Taiwan', symbol: 'NT$', perUsd: 32.4 },
  { code: 'TJS', country: 'Tajikistan', symbol: 'SM', perUsd: 10.7 },
  { code: 'TZS', country: 'Tanzania', symbol: 'TSh', perUsd: 2660 },
  { code: 'THB', country: 'Thailand', symbol: '฿', perUsd: 34.5 },
  { code: 'TTD', country: 'Trinidad & Tobago', symbol: 'TT$', perUsd: 6.78 },
  { code: 'TND', country: 'Tunisia', symbol: 'DT', perUsd: 3.12 },
  { code: 'TMT', country: 'Turkmenistan', symbol: 'm', perUsd: 3.5 },
  { code: 'UGX', country: 'Uganda', symbol: 'USh', perUsd: 3670 },
  { code: 'UAH', country: 'Ukraine', symbol: '₴', perUsd: 41.3 },
  { code: 'AED', country: 'United Arab Emirates', symbol: 'AED', perUsd: 3.67 },
  { code: 'GBP', country: 'United Kingdom', symbol: '£', perUsd: 0.79 },
  { code: 'UYU', country: 'Uruguay', symbol: '$U', perUsd: 42 },
  { code: 'UZS', country: 'Uzbekistan', symbol: "so'm", perUsd: 12800 },
  { code: 'VES', country: 'Venezuela', symbol: 'Bs', perUsd: 45 },
  { code: 'VND', country: 'Vietnam', symbol: '₫', perUsd: 25300 },
  { code: 'XAF', country: 'Central Africa', symbol: 'FCFA', perUsd: 603 },
  { code: 'XOF', country: 'West Africa', symbol: 'CFA', perUsd: 603 },
  { code: 'YER', country: 'Yemen', symbol: '﷼', perUsd: 250 },
  { code: 'ZMW', country: 'Zambia', symbol: 'ZK', perUsd: 27 },
];

export function convertFromPkr(pkrAmount: number, target: CurrencyInfo): string {
  if (target.code === 'PKR') {
    if (pkrAmount === 1000) return '1k PKR';
    if (pkrAmount === 3000) return '3k PKR';
    if (pkrAmount === 6000) return '6k PKR';
    return `${pkrAmount.toLocaleString()} PKR`;
  }
  const raw = (pkrAmount / PKR_PER_USD) * target.perUsd;
  if (raw >= 1000) {
    return `${Math.round(raw).toLocaleString()} ${target.code}`;
  }
  if (raw >= 10) {
    return `${Math.round(raw)} ${target.code}`;
  }
  if (raw >= 1) {
    return `${raw.toFixed(1).replace(/\.0$/, '')} ${target.code}`;
  }
  return `${raw.toFixed(2)} ${target.code}`;
}
