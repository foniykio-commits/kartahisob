import { io } from "next/cache";
import { ALL_CARDS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { buildAnalytics, sameCalendarDayLastYear, type AnalyticsSnapshot } from "@/lib/analytics";

export async function loadDashboardAnalytics(
  cardId: string,
  now = new Date(),
): Promise<AnalyticsSnapshot> {
  await io();

  const lastYear = sameCalendarDayLastYear(now);
  const historyStart = new Date(lastYear.getFullYear(), lastYear.getMonth(), 1);
  const todayEnd = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999,
  );
  const cardFilter = cardId !== ALL_CARDS ? { cardId } : {};

  const [transactions, budget] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        ...cardFilter,
        occurredAt: { gte: historyStart, lte: todayEnd },
      },
      select: {
        type: true,
        amount: true,
        category: true,
        occurredAt: true,
      },
    }),
    prisma.monthlyBudget.findUnique({
      where: {
        year_month: {
          year: now.getFullYear(),
          month: now.getMonth() + 1,
        },
      },
    }),
  ]);

  return buildAnalytics(
    transactions.map((transaction) => ({
      type: transaction.type,
      amount: transaction.amount,
      category: transaction.category,
      occurredAt: transaction.occurredAt,
    })),
    budget?.amount ?? null,
    now,
  );
}
