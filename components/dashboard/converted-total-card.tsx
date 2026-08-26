"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CURRENCIES, formatCurrency, type CurrencyCode } from "@/lib/currency";
import { useApi } from "@/lib/use-api";
import type { ExchangeRates } from "@/lib/exchange-rates";
import type { CurrencyTotals } from "@/lib/types";

// Rates are exchange figures, not money amounts — always show 2 decimals
// (formatCurrency's UZS mode strips them), just grouped for readability.
function formatRate(n: number): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(
    /,/g,
    " ",
  );
}

export function ConvertedTotalCard({ currencies }: { currencies: CurrencyTotals[] }) {
  const { data: rates } = useApi<ExchangeRates>("/api/exchange-rates");
  const [selected, setSelected] = useState<CurrencyCode>("UZS");

  // Rates failed to load (or CBU is unreachable) — skip the card rather
  // than showing a total computed from missing/zero rates.
  if (!rates) return null;

  const totalInSelected =
    currencies.reduce((sum, entry) => sum + entry.totalOutstanding * rates.rates[entry.currency], 0) /
    rates.rates[selected];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-normal text-muted-foreground">
          Umumiy qarz (barcha valyutalarda)
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-3xl font-semibold tabular-nums">
          {formatCurrency(totalInSelected, selected)}
        </p>

        <div className="grid grid-cols-3 gap-2">
          {CURRENCIES.map((c) => (
            <Button
              key={c.code}
              type="button"
              variant={selected === c.code ? "default" : "outline"}
              size="sm"
              onClick={() => setSelected(c.code)}
            >
              {c.label}
            </Button>
          ))}
        </div>

        <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
          <span>1 $ = {formatRate(rates.rates.USD)} so&apos;m</span>
          <span>1 ₽ = {formatRate(rates.rates.RUB)} so&apos;m</span>
          <span>Manba: O&apos;zbekiston Markaziy banki, {rates.date} holatiga (taxminiy)</span>
        </div>
      </CardContent>
    </Card>
  );
}
