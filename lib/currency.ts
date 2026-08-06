export type CurrencyCode = "UZS" | "USD" | "RUB";

export const CURRENCIES: { code: CurrencyCode; label: string }[] = [
  { code: "UZS", label: "so'm" },
  { code: "USD", label: "$" },
  { code: "RUB", label: "₽" },
];

export function isCurrencyCode(value: string): value is CurrencyCode {
  return CURRENCIES.some((c) => c.code === value);
}

const CURRENCY_META: Record<CurrencyCode, { symbol: string; position: "prefix" | "suffix" }> = {
  UZS: { symbol: "so'm", position: "suffix" },
  USD: { symbol: "$", position: "prefix" },
  RUB: { symbol: "₽", position: "suffix" },
};

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCY_META[currency];
  // so'm is never split into cents in everyday use; USD/RUB only show a
  // decimal part when the amount actually has one, to avoid noisy ".00".
  const hasCents = currency !== "UZS" && Math.round(amount * 100) % 100 !== 0;

  const rounded = hasCents ? Math.round(amount * 100) / 100 : Math.round(amount);
  const [intPart, decPart] = rounded.toFixed(hasCents ? 2 : 0).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const numberStr = decPart ? `${grouped}.${decPart}` : grouped;

  return meta.position === "prefix" ? `${meta.symbol}${numberStr}` : `${numberStr} ${meta.symbol}`;
}

export function formatSom(amount: number): string {
  return formatCurrency(amount, "UZS");
}
