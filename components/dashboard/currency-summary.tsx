import { formatCurrency } from "@/lib/currency";
import type { CurrencyTotals } from "@/lib/types";

// Only worth showing when a shop actually has debt in more than one
// currency — otherwise the single TotalDebtCard below is already the
// summary, and this would just be a redundant duplicate of it.
export function CurrencySummary({ currencies }: { currencies: CurrencyTotals[] }) {
  if (currencies.length < 2) return null;

  return (
    <div className="flex gap-2 overflow-x-auto">
      {currencies.map((entry) => (
        <a
          key={entry.currency}
          href={`#currency-${entry.currency}`}
          className="flex min-w-[110px] flex-1 flex-col gap-0.5 rounded-lg border px-3 py-2 active:bg-muted"
        >
          <span className="text-xs text-muted-foreground">{entry.currency}</span>
          <span className="text-lg font-semibold tabular-nums">
            {formatCurrency(entry.totalOutstanding, entry.currency)}
          </span>
        </a>
      ))}
    </div>
  );
}
