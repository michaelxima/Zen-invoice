import type { InvoiceLanguage } from "./invoice-i18n";

export interface CurrencyInfo { code: string; name: string; symbol: string; locale: string; }
export interface CountryInfo { code: string; name: string; currency: string; language: InvoiceLanguage; locale: string; taxLabel: string; }

// Major world currencies plus Scandinavian. Locale is the currency home locale,
// so SEK/NOK/DKK/ISK automatically use Scandinavian formatting.
export const CURRENCIES: CurrencyInfo[] = [
  { code: "USD", name: "US Dollar", symbol: "$", locale: "en-US" },
  { code: "EUR", name: "Euro", symbol: "\u20ac", locale: "de-DE" },
  { code: "GBP", name: "British Pound", symbol: "\u00a3", locale: "en-GB" },
  { code: "JPY", name: "Japanese Yen", symbol: "\u00a5", locale: "ja-JP" },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF", locale: "de-CH" },
  { code: "CAD", name: "Canadian Dollar", symbol: "$", locale: "en-CA" },
  { code: "AUD", name: "Australian Dollar", symbol: "$", locale: "en-AU" },
  { code: "NZD", name: "New Zealand Dollar", symbol: "$", locale: "en-NZ" },
  { code: "CNY", name: "Chinese Yuan", symbol: "\u00a5", locale: "zh-CN" },
  { code: "INR", name: "Indian Rupee", symbol: "\u20b9", locale: "en-IN" },
  { code: "SEK", name: "Swedish Krona", symbol: "kr", locale: "sv-SE" },
  { code: "NOK", name: "Norwegian Krone", symbol: "kr", locale: "nb-NO" },
  { code: "DKK", name: "Danish Krone", symbol: "kr.", locale: "da-DK" },
  { code: "ISK", name: "Icelandic Krona", symbol: "kr.", locale: "is-IS" },
  { code: "PLN", name: "Polish Zloty", symbol: "zl", locale: "pl-PL" },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "$", locale: "en-HK" },
  { code: "SGD", name: "Singapore Dollar", symbol: "$", locale: "en-SG" },
  { code: "KRW", name: "South Korean Won", symbol: "\u20a9", locale: "ko-KR" },
  { code: "MXN", name: "Mexican Peso", symbol: "$", locale: "es-MX" },
  { code: "BRL", name: "Brazilian Real", symbol: "R$", locale: "pt-BR" },
  { code: "ZAR", name: "South African Rand", symbol: "R", locale: "en-ZA" },
  { code: "AED", name: "UAE Dirham", symbol: "AED", locale: "en-AE" },
  { code: "TRY", name: "Turkish Lira", symbol: "\u20ba", locale: "tr-TR" },
  { code: "CZK", name: "Czech Koruna", symbol: "Kc", locale: "cs-CZ" },
  { code: "HUF", name: "Hungarian Forint", symbol: "Ft", locale: "hu-HU" },
];
export const SUPPORTED_CURRENCY_CODES: string[] = CURRENCIES.map((c) => c.code);
export function currencyInfo(code?: string | null): CurrencyInfo {
  const upper = (code || "USD").toUpperCase();
  return CURRENCIES.find((c) => c.code === upper) || { code: upper, name: upper, symbol: upper, locale: "en-US" };
}
export function isSupportedCurrency(code?: string | null): boolean {
  return !!code && SUPPORTED_CURRENCY_CODES.includes(code.toUpperCase());
}
export function currencySymbol(code?: string | null): string { return currencyInfo(code).symbol; }
export function formatCurrency(amount: number, code?: string | null, locale?: string): string {
  const info = currencyInfo(code);
  try { return new Intl.NumberFormat(locale || info.locale, { style: "currency", currency: info.code }).format(amount); }
  catch { return info.symbol + " " + amount.toFixed(2); }
}
// Selecting a country sets currency, invoice language (12 supported) and tax label.
export const COUNTRIES: CountryInfo[] = [
  { code: "US", name: "United States", currency: "USD", language: "en", locale: "en-US", taxLabel: "Sales Tax" },
  { code: "GB", name: "United Kingdom", currency: "GBP", language: "en", locale: "en-GB", taxLabel: "VAT" },
  { code: "SE", name: "Sweden", currency: "SEK", language: "sv", locale: "sv-SE", taxLabel: "Moms" },
  { code: "NO", name: "Norway", currency: "NOK", language: "no", locale: "nb-NO", taxLabel: "MVA" },
  { code: "DK", name: "Denmark", currency: "DKK", language: "da", locale: "da-DK", taxLabel: "Moms" },
  { code: "IS", name: "Iceland", currency: "ISK", language: "en", locale: "is-IS", taxLabel: "VSK" },
  { code: "FI", name: "Finland", currency: "EUR", language: "fi", locale: "fi-FI", taxLabel: "ALV" },
  { code: "DE", name: "Germany", currency: "EUR", language: "de", locale: "de-DE", taxLabel: "MwSt." },
  { code: "FR", name: "France", currency: "EUR", language: "fr", locale: "fr-FR", taxLabel: "TVA" },
  { code: "ES", name: "Spain", currency: "EUR", language: "es", locale: "es-ES", taxLabel: "IVA" },
  { code: "IT", name: "Italy", currency: "EUR", language: "it", locale: "it-IT", taxLabel: "IVA" },
  { code: "PT", name: "Portugal", currency: "EUR", language: "pt", locale: "pt-PT", taxLabel: "IVA" },
  { code: "NL", name: "Netherlands", currency: "EUR", language: "nl", locale: "nl-NL", taxLabel: "BTW" },
  { code: "PL", name: "Poland", currency: "PLN", language: "pl", locale: "pl-PL", taxLabel: "VAT" },
  { code: "CH", name: "Switzerland", currency: "CHF", language: "de", locale: "de-CH", taxLabel: "MwSt." },
  { code: "IE", name: "Ireland", currency: "EUR", language: "en", locale: "en-IE", taxLabel: "VAT" },
  { code: "CA", name: "Canada", currency: "CAD", language: "en", locale: "en-CA", taxLabel: "GST/HST" },
  { code: "AU", name: "Australia", currency: "AUD", language: "en", locale: "en-AU", taxLabel: "GST" },
  { code: "NZ", name: "New Zealand", currency: "NZD", language: "en", locale: "en-NZ", taxLabel: "GST" },
  { code: "JP", name: "Japan", currency: "JPY", language: "en", locale: "ja-JP", taxLabel: "Consumption Tax" },
  { code: "CN", name: "China", currency: "CNY", language: "en", locale: "zh-CN", taxLabel: "VAT" },
  { code: "IN", name: "India", currency: "INR", language: "en", locale: "en-IN", taxLabel: "GST" },
  { code: "HK", name: "Hong Kong", currency: "HKD", language: "en", locale: "en-HK", taxLabel: "Tax" },
  { code: "SG", name: "Singapore", currency: "SGD", language: "en", locale: "en-SG", taxLabel: "GST" },
  { code: "KR", name: "South Korea", currency: "KRW", language: "en", locale: "ko-KR", taxLabel: "VAT" },
  { code: "MX", name: "Mexico", currency: "MXN", language: "es", locale: "es-MX", taxLabel: "IVA" },
  { code: "BR", name: "Brazil", currency: "BRL", language: "pt", locale: "pt-BR", taxLabel: "Imposto" },
  { code: "ZA", name: "South Africa", currency: "ZAR", language: "en", locale: "en-ZA", taxLabel: "VAT" },
  { code: "AE", name: "United Arab Emirates", currency: "AED", language: "en", locale: "en-AE", taxLabel: "VAT" },
  { code: "TR", name: "Turkey", currency: "TRY", language: "en", locale: "tr-TR", taxLabel: "KDV" },
  { code: "CZ", name: "Czechia", currency: "CZK", language: "en", locale: "cs-CZ", taxLabel: "DPH" },
  { code: "HU", name: "Hungary", currency: "HUF", language: "en", locale: "hu-HU", taxLabel: "AFA" },
];
export function countryInfo(code?: string | null): CountryInfo | undefined {
  return COUNTRIES.find((c) => c.code === (code || "").toUpperCase());
}
