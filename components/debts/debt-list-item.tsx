import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatDate, daysSince } from "@/lib/date";
import { formatCurrency } from "@/lib/currency";
import type { DebtWithBalance } from "@/lib/types";

function DueBadge({ debt }: { debt: DebtWithBalance }) {
  if (!debt.due_date || debt.is_settled) return null;

  const age = daysSince(debt.due_date);
  if (age > 0) {
    return (
      <span className="rounded-full px-2 py-0.5 text-xs text-white" style={{ backgroundColor: "#d03b3b" }}>
        Muddati o&apos;tgan
      </span>
    );
  }
  if (age === 0) {
    return (
      <span className="rounded-full px-2 py-0.5 text-xs text-white" style={{ backgroundColor: "#fab219" }}>
        Bugun tugaydi
      </span>
    );
  }
  return <span className="text-xs text-muted-foreground">Muddat: {formatDate(debt.due_date)}</span>;
}

export function DebtListItem({
  debt,
  onPay,
  onEdit,
  onDelete,
}: {
  debt: DebtWithBalance;
  onPay: (debtId: string) => void;
  onEdit: (debt: DebtWithBalance) => void;
  onDelete: (debt: DebtWithBalance) => void;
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
      <DueBadge debt={debt} />
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          Jami: {formatCurrency(debt.amount, debt.currency)}
        </span>
        <div className="flex items-center gap-1">
          <Button size="icon-sm" variant="ghost" aria-label="Tahrirlash" onClick={() => onEdit(debt)}>
            <Pencil />
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="O'chirish" onClick={() => onDelete(debt)}>
            <Trash2 />
          </Button>
          {!debt.is_settled && (
            <Button size="sm" variant="outline" onClick={() => onPay(debt.id)}>
              To&apos;lash
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
