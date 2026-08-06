import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, type CurrencyCode } from "@/lib/currency";

export function TotalDebtCard({ total, currency }: { total: number; currency: CurrencyCode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-normal text-muted-foreground">
          Umumiy qarz
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold tabular-nums">{formatCurrency(total, currency)}</p>
      </CardContent>
    </Card>
  );
}
