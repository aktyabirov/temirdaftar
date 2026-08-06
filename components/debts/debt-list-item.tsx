import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatDate } from "@/lib/date";
import { formatCurrency } from "@/lib/currency";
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
          <span className="font-medium tabular-nums">
            {formatCurrency(debt.remaining, debt.currency)}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {debt.receipt_url && (
          <Dialog>
            <DialogTrigger className="shrink-0 rounded-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={debt.receipt_url}
                alt="Chek"
                className="h-10 w-10 rounded-md border object-cover"
              />
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Chek</DialogTitle>
              </DialogHeader>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={debt.receipt_url} alt="Chek" className="w-full rounded-md" />
            </DialogContent>
          </Dialog>
        )}
        {debt.description && <p className="text-sm">{debt.description}</p>}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          Jami: {formatCurrency(debt.amount, debt.currency)}
        </span>
        {!debt.is_settled && (
          <Button size="sm" variant="outline" onClick={() => onPay(debt.id)}>
            To&apos;lash
          </Button>
        )}
      </div>
    </li>
  );
}
