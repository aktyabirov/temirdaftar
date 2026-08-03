import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatSom } from "@/lib/currency";
import type { DebtorWithBalance } from "@/lib/types";

export function TopDebtorsList({ debtors }: { debtors: DebtorWithBalance[] }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-sm font-normal text-muted-foreground">
          Eng ko&apos;p qarzdorlar
        </CardTitle>
        <Link href="/debtors" className="text-sm text-primary">
          Barchasi
        </Link>
      </CardHeader>
      <CardContent className="px-0">
        {debtors.length === 0 ? (
          <p className="px-4 text-sm text-muted-foreground">Hozircha qarzdorlar yo&apos;q</p>
        ) : (
          <ul>
            {debtors.map((debtor) => (
              <li key={debtor.id} className="border-b last:border-0">
                <Link
                  href={`/debtors/${debtor.id}`}
                  className="flex items-center justify-between px-4 py-3 active:bg-muted"
                >
                  <span className="font-medium">{debtor.full_name}</span>
                  <span className="tabular-nums text-sm">{formatSom(debtor.outstanding)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
