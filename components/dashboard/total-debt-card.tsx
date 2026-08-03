import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatSom } from "@/lib/currency";

export function TotalDebtCard({ total }: { total: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-normal text-muted-foreground">
          Umumiy qarz
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold tabular-nums">{formatSom(total)}</p>
      </CardContent>
    </Card>
  );
}
