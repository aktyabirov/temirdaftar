"use client";

import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, XAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatSom } from "@/lib/currency";
import type { AgingBuckets } from "@/lib/types";

// Status palette: aging buckets read as increasing risk, so the four buckets
// map directly onto good/warning/serious/critical rather than an arbitrary
// categorical order.
const BUCKETS: { key: keyof AgingBuckets; label: string; color: string }[] = [
  { key: "b0_30", label: "0–30 kun", color: "#0ca30c" },
  { key: "b31_60", label: "31–60 kun", color: "#fab219" },
  { key: "b61_90", label: "61–90 kun", color: "#ec835a" },
  { key: "b90_plus", label: "90+ kun", color: "#d03b3b" },
];

export function AgingChart({ aging }: { aging: AgingBuckets }) {
  const data = BUCKETS.map((bucket) => ({
    label: bucket.label,
    value: aging[bucket.key],
    color: bucket.color,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-normal text-muted-foreground">
          Qarz muddati bo&apos;yicha
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={data} margin={{ top: 20, right: 8, left: 8, bottom: 0 }}>
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#898781" }}
            />
            <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={48}>
              {data.map((entry) => (
                <Cell key={entry.label} fill={entry.color} />
              ))}
              <LabelList
                dataKey="value"
                position="top"
                formatter={(value: unknown) => {
                  const n = Number(value);
                  return n > 0 ? formatSom(n) : "";
                }}
                style={{ fontSize: 11, fill: "#0b0b0b" }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
