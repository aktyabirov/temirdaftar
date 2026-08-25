import type { CurrencyCode } from "@/lib/currency";

type CbuEntry = {
  Ccy: string;
  Nominal: string;
  Rate: string;
  Date: string;
};

export type ExchangeRates = {
  // Date as reported by CBU (DD.MM.YYYY), so the UI can show "as of" info.
  date: string;
  // UZS per 1 unit of the currency; UZS itself is always 1.
  rates: Record<CurrencyCode, number>;
};

let cached: { data: ExchangeRates; fetchedAt: number } | null = null;
// CBU publishes rates once a day; this just avoids re-fetching on every
// dashboard load within the same serverless instance's lifetime.
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export async function getExchangeRates(): Promise<ExchangeRates> {
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.data;
  }

  const res = await fetch("https://cbu.uz/en/arkhiv-kursov-valyut/json/", {
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    throw new Error(`CBU API returned ${res.status}`);
  }

  const entries = (await res.json()) as CbuEntry[];
  const rates: Record<CurrencyCode, number> = { UZS: 1, USD: 0, RUB: 0 };
  let date = "";

  for (const entry of entries) {
    if (entry.Ccy === "USD" || entry.Ccy === "RUB") {
      rates[entry.Ccy] = Number(entry.Rate) / Number(entry.Nominal || "1");
      date = entry.Date;
    }
  }

  if (!rates.USD || !rates.RUB) {
    throw new Error("CBU response missing USD/RUB rate");
  }

  const data: ExchangeRates = { date, rates };
  cached = { data, fetchedAt: Date.now() };
  return data;
}
