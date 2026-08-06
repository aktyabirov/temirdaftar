import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, type CurrencyCode } from "@/lib/currency";
import { AGING_BUCKET_META } from "@/lib/aging";
import type { AgingBuckets } from "@/lib/types";

const TRACK_HEIGHT = 128;

export function AgingChart({ aging, currency }: { aging: AgingBuckets; currency: CurrencyCode }) {
  const data = AGING_BUCKET_META.map((bucket) => ({
    key: bucket.key,
    label: bucket.label,
    value: aging[bucket.key],
    color: bucket.color,
  }));
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-normal text-muted-foreground">
          Qarz muddati bo&apos;yicha
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between gap-3">
          {data.map((bucket) => {
            const heightPx = bucket.value > 0 ? Math.max((bucket.value / max) * TRACK_HEIGHT, 6) : 0;
            return (
              <Link
                key={bucket.key}
                href={`/debtors?bucket=${bucket.key}&currency=${currency}`}
                className="flex flex-1 flex-col items-center gap-1.5 rounded-md py-1 active:bg-muted"
              >
                <span className="h-4 text-xs font-medium tabular-nums">
                  {bucket.value > 0 ? formatCurrency(bucket.value, currency) : ""}
                </span>
                <div
                  className="flex w-full items-end justify-center"
                  style={{ height: TRACK_HEIGHT }}
                >
                  <div
                    className="w-full max-w-12 rounded-t"
                    style={{ height: heightPx, backgroundColor: bucket.color }}
                  />
                </div>
                <span className="text-center text-xs text-muted-foreground">{bucket.label}</span>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
