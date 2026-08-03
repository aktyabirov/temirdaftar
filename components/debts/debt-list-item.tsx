import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/date";
import { formatSom } from "@/lib/currency";
import type { DebtWithBalance } from "@/lib/types";

export function DebtListItem({
  debt,
  onPay,
}: {
  debt: DebtWithBalance;
  onPay: (debtId: string) => void;
}) {
  return (
    <li className="flex flex-col gap-1 border-b px-4 py-3 last:border-0">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{formatDate(debt.debt_date)}</span>
        {debt.is_settled ? (
          <Badge variant="secondary">To&apos;landi</Badge>
        ) : (
          <span className="font-medium tabular-nums">{formatSom(debt.remaining)}</span>
        )}
      </div>
      {debt.description && <p className="text-sm">{debt.description}</p>}
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">Jami: {formatSom(debt.amount)}</span>
        {!debt.is_settled && (
          <Button size="sm" variant="outline" onClick={() => onPay(debt.id)}>
            To&apos;lash
          </Button>
        )}
      </div>
    </li>
  );
}
