"use client";

import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { BOOKING_STATUS_LABELS, formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

export function compactCurrency(value: number): string {
  const amount = Number(value ?? 0);
  if (Math.abs(amount) >= 1_000_000) return `৳${(amount / 1_000_000).toFixed(amount % 1_000_000 === 0 ? 0 : 1)}M`;
  if (Math.abs(amount) >= 1_000) return `৳${(amount / 1_000).toFixed(amount % 1_000 === 0 ? 0 : 1)}k`;
  return `৳${amount}`;
}

export function TrendAreaChart({
  data,
  dataKey = "amount",
  label = "Amount",
  emptyText = "No trend data yet. Completed payments will appear here.",
  className,
}: {
  data: Array<Record<string, string | number>>;
  dataKey?: string;
  label?: string;
  emptyText?: string;
  className?: string;
}) {
  const chartConfig: ChartConfig = {
    [dataKey]: { label, color: "var(--primary)" },
  };

  const hasData = data.some((entry) => Number(entry[dataKey] ?? 0) > 0);

  if (!data.length) {
    return (
      <div
        className={cn(
          "flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-secondary/25 px-6 text-center text-sm text-muted-foreground",
          className,
        )}
      >
        {emptyText}
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
        <AreaChart data={data} margin={{ top: 12, right: 14, left: 2, bottom: 0 }}>
          <defs>
            <linearGradient id={`fill-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.38} />
              <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="4 4" />
          <XAxis
            dataKey="month"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            minTickGap={16}
            tickFormatter={(value: string) => {
              const [year, month] = String(value).split("-");
              if (year && month) {
                const date = new Date(Number(year), Number(month) - 1, 1);
                return date.toLocaleDateString("en-US", { month: "short" });
              }
              return String(value);
            }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(value: number) => compactCurrency(value)}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                indicator="dot"
                formatter={(value) => (
                  <span className="font-semibold text-foreground">{formatCurrency(Number(value))}</span>
                )}
              />
            }
          />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={`var(--color-${dataKey})`}
            strokeWidth={2.4}
            fill={`url(#fill-${dataKey})`}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </AreaChart>
      </ChartContainer>
      {!hasData && (
        <p className="mt-1 text-center text-xs text-muted-foreground">
          No payments recorded in this period yet — the chart will fill as events are paid.
        </p>
      )}
    </div>
  );
}

const DONUT_COLORS = ["#e0a93f", "#4f9a78", "#6f93cf", "#a97fc0", "#5fbf84", "#e07a63", "#aab4ad"];

export function StatusDonutChart({
  data,
  emptyText = "Status data will appear once bookings start coming in.",
}: {
  data: Array<{ name: string; value: number }>;
  emptyText?: string;
}) {
  const cleaned = data
    .map((entry) => {
      const key = entry.name.toLowerCase().replace(/\s+/g, "_");
      const label = BOOKING_STATUS_LABELS[key as keyof typeof BOOKING_STATUS_LABELS] ?? entry.name;
      return { ...entry, label, value: Number(entry.value ?? 0) };
    })
    .filter((entry) => entry.value > 0);

  const total = cleaned.reduce((sum, entry) => sum + entry.value, 0);

  if (!cleaned.length) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-secondary/25 px-6 text-center text-sm text-muted-foreground">
        {emptyText}
      </div>
    );
  }

  const config: ChartConfig = Object.fromEntries(
    cleaned.map((entry, index) => [
      entry.label,
      { label: entry.label, color: DONUT_COLORS[index % DONUT_COLORS.length] },
    ]),
  );

  const chartData = cleaned.map((entry, index) => ({
    ...entry,
    fill: DONUT_COLORS[index % DONUT_COLORS.length],
  }));

  return (
    <div className="grid items-center gap-4 sm:grid-cols-[1fr_1fr]">
      <ChartContainer config={config} className="mx-auto aspect-square h-56 w-full max-w-56">
        <PieChart>
          <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="label" />} />
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="label"
            innerRadius={58}
            outerRadius={88}
            paddingAngle={2}
            strokeWidth={2}
          >
            {chartData.map((entry) => (
              <Cell key={entry.label} fill={entry.fill} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>

      <ul className="space-y-2.5">
        {chartData.map((entry) => (
          <li key={entry.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="inline-flex items-center gap-2 text-foreground/80">
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: entry.fill }} />
              {entry.label}
            </span>
            <span className="font-medium text-foreground">
              {entry.value}
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                {total > 0 ? `${Math.round((entry.value / total) * 100)}%` : ""}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
