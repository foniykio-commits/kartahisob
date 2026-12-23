"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatUzs } from "@/lib/format";

const CATEGORY_COLORS = [
  "#0f766e",
  "#b45309",
  "#1d4ed8",
  "#be123c",
  "#6d28d9",
  "#57534e",
];

type CategoryPoint = { category: string; amount: number };
type DailyPoint = { date: string; amount: number };
type YoyPoint = { label: string; thisYear: number; lastYear: number };

function subscribeToNothing() {
  return () => {};
}

function useIsClient() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

function ChartFrame({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-stone-900">{title}</h2>
      <div className="mt-4 h-72 w-full">{children}</div>
    </section>
  );
}

function MoneyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm shadow-sm">
      {label ? <p className="font-medium text-stone-800">{label}</p> : null}
      {payload.map((item) => (
        <p key={`${item.name}-${item.value}`} style={{ color: item.color }}>
          {item.name}: {formatUzs(item.value ?? 0)}
        </p>
      ))}
    </div>
  );
}

export function DashboardCharts({
  categories,
  dailySpend,
  yoyDaily,
  yoyAvailable,
  yoyMessage,
}: {
  categories: CategoryPoint[];
  dailySpend: DailyPoint[];
  yoyDaily: YoyPoint[];
  yoyAvailable: boolean;
  yoyMessage: string;
}) {
  const ready = useIsClient();

  if (!ready) {
    return (
      <div className="grid gap-6">
        <div className="h-80 rounded-2xl border border-stone-200 bg-white" />
        <div className="h-80 rounded-2xl border border-stone-200 bg-white" />
        <div className="h-80 rounded-2xl border border-stone-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <ChartFrame title="Toifalar bo'yicha">
        {categories.length === 0 ? (
          <p className="text-sm text-stone-500">{"Bu oy hali chiqim yo'q."}</p>
        ) : (
          <PieChart responsive style={{ width: "100%", height: "100%" }}>
            <Pie
              data={categories}
              dataKey="amount"
              nameKey="category"
              innerRadius="52%"
              outerRadius="78%"
              paddingAngle={2}
            >
              {categories.map((entry, index) => (
                <Cell
                  key={entry.category}
                  fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<MoneyTooltip />} />
            <Legend />
          </PieChart>
        )}
      </ChartFrame>

      <ChartFrame title="Kunlik sarf">
        <LineChart
          data={dailySpend}
          responsive
          style={{ width: "100%", height: "100%" }}
        >
          <CartesianGrid stroke="#e7e5e4" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} width={72} />
          <Tooltip content={<MoneyTooltip />} />
          <Line
            type="monotone"
            dataKey="amount"
            name="Sarf"
            stroke="#0f766e"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ChartFrame>

      <ChartFrame title="Yillik taqqoslash">
        {yoyAvailable ? (
          <BarChart
            data={yoyDaily}
            responsive
            style={{ width: "100%", height: "100%" }}
          >
            <CartesianGrid stroke="#e7e5e4" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} width={72} />
            <Tooltip content={<MoneyTooltip />} />
            <Legend />
            <Bar dataKey="thisYear" name="Bu yil" fill="#0f766e" radius={4} />
            <Bar dataKey="lastYear" name="O'tgan yil" fill="#d6d3d1" radius={4} />
          </BarChart>
        ) : (
          <p className="text-sm text-stone-600">{yoyMessage}</p>
        )}
      </ChartFrame>
    </div>
  );
}
