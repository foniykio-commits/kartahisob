import { Suspense } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { saveMonthlyBudget } from "@/app/actions/analytics";
import { DashboardCharts } from "@/components/dashboard/dashboard-charts";
import { SeedHistoryButton } from "@/components/dashboard/seed-history-button";
import { ACTIVE_CARD_COOKIE, ALL_CARDS } from "@/lib/constants";
import { loadDashboardAnalytics } from "@/lib/analytics-data";
import { MISSING_HISTORY_MESSAGE } from "@/lib/analytics";
import { formatUzs } from "@/lib/format";
import { prisma } from "@/lib/prisma";

function formatRatio(result: { available: true; percent: number } | { available: false; label: string }) {
  if (!result.available) {
    return result.label;
  }
  return `${result.percent.toFixed(1)}%`;
}

function formatDelta(percent: number) {
  const sign = percent > 0 ? "+" : "";
  return `${sign}${percent.toFixed(1)}%`;
}

export default function HomePage() {
  return (
    <Suspense fallback={<p className="text-sm text-stone-500">Asosiy sahifa yuklanmoqda...</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  await io();
  const now = new Date();
  const cookieStore = await cookies();
  const requestedCardId = cookieStore.get(ACTIVE_CARD_COOKIE)?.value ?? ALL_CARDS;
  const cards = await prisma.card.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, label: true },
  });
  const activeCardId =
    requestedCardId !== ALL_CARDS && cards.some((card) => card.id === requestedCardId)
      ? requestedCardId
      : ALL_CARDS;
  const activeCard = cards.find((card) => card.id === activeCardId);
  const analytics = await loadDashboardAnalytics(activeCardId, now);
  const budgetAmount = analytics.monthBudget ?? 0;

  const kpis = [
    { label: "Bugungi kirim", value: formatUzs(analytics.todayIncome) },
    { label: "Bugungi chiqim", value: formatUzs(analytics.todayExpense) },
    {
      label: "Bugungi sarf / oylik byudjet",
      value: formatRatio(analytics.todaySpendOfBudget),
    },
    {
      label: "Bugungi sarf / oylik daromad",
      value: formatRatio(analytics.todaySpendOfIncome),
    },
    { label: "Oy boshidan sarf", value: formatUzs(analytics.monthToDateSpend) },
    {
      label: "Yillik taqqoslash",
      value: analytics.yoy.available
        ? formatDelta(analytics.yoy.percent)
        : analytics.yoy.label,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-teal-800">KartaHisob</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-900">
              Asosiy
            </h1>
            <p className="mt-2 text-sm text-stone-500">
              {activeCard
                ? `${activeCard.label} ko'rsatilmoqda`
                : "Barcha kartalar ko'rsatilmoqda"}{" "}
              · {now.getFullYear()}-{String(now.getMonth() + 1).padStart(2, "0")}
            </p>
          </div>
          <SeedHistoryButton />
        </div>
        <p className="mt-3 text-sm text-stone-500">
          {"Namuna ma'lumot kartalar, amallar va byudjetlarni 14 oylik UZS harakatlari bilan almashtiradi, shunda yillik taqqoslash ishlaydi."}
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <article
            key={kpi.label}
            className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-stone-500">{kpi.label}</p>
            <p className="mt-2 text-xl font-semibold text-stone-900">{kpi.value}</p>
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-stone-900">Oylik byudjet</h2>
        <p className="mt-1 text-sm text-stone-500">
          Joriy byudjet:{" "}
          {analytics.monthBudget === null
            ? "belgilanmagan"
            : formatUzs(analytics.monthBudget)}
          . Oy daromadi: {formatUzs(analytics.monthIncome)}.
        </p>
        <form action={saveMonthlyBudget} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input type="hidden" name="year" value={now.getFullYear()} />
          <input type="hidden" name="month" value={now.getMonth() + 1} />
          <label className="block flex-1 text-sm font-medium text-stone-700">
            Shu oy (UZS)
            <input
              name="amount"
              required
              inputMode="numeric"
              defaultValue={budgetAmount > 0 ? String(budgetAmount) : ""}
              placeholder="6000000"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </label>
          <button
            type="submit"
            className="self-end rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Byudjetni saqlash
          </button>
        </form>
      </section>

      <DashboardCharts
        categories={analytics.categoryBreakdown}
        dailySpend={analytics.dailySpend}
        yoyDaily={analytics.yoyDaily}
        yoyAvailable={analytics.yoy.available}
        yoyMessage={analytics.yoy.available ? "" : MISSING_HISTORY_MESSAGE}
      />
    </div>
  );
}
