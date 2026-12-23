export const MISSING_HISTORY_MESSAGE = "Yetarli tarixiy ma'lumot yo'q";
export const MISSING_BUDGET_MESSAGE = "Byudjet belgilanmagan";
export const MISSING_INCOME_MESSAGE = "Oylik daromad yo'q";

export type LedgerEntry = {
  type: "INCOME" | "EXPENSE";
  amount: number;
  category: string;
  occurredAt: Date;
};

export type RatioResult =
  | { available: true; percent: number }
  | { available: false; label: string };

export type YoyResult =
  | {
      available: true;
      current: number;
      previous: number;
      percent: number;
    }
  | { available: false; label: typeof MISSING_HISTORY_MESSAGE };

export type DailyPoint = {
  day: number;
  label: string;
  thisYear: number;
  lastYear: number;
};

export type AnalyticsSnapshot = {
  todayIncome: number;
  todayExpense: number;
  monthToDateSpend: number;
  monthIncome: number;
  monthBudget: number | null;
  todaySpendOfBudget: RatioResult;
  todaySpendOfIncome: RatioResult;
  yoy: YoyResult;
  categoryBreakdown: Array<{ category: string; amount: number }>;
  dailySpend: Array<{ date: string; amount: number }>;
  yoyDaily: DailyPoint[];
};

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date: Date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999,
  );
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function sameCalendarDayLastYear(date: Date) {
  const year = date.getFullYear() - 1;
  const month = date.getMonth();
  const day = Math.min(date.getDate(), daysInMonth(year, month));
  return new Date(year, month, day, date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
}

function dateKey(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function inRange(date: Date, from: Date, to: Date) {
  return date.getTime() >= from.getTime() && date.getTime() <= to.getTime();
}

function sumByType(
  entries: LedgerEntry[],
  type: LedgerEntry["type"],
  from: Date,
  to: Date,
) {
  return entries.reduce((total, entry) => {
    if (entry.type !== type || !inRange(entry.occurredAt, from, to)) {
      return total;
    }
    return total + entry.amount;
  }, 0);
}

function isSpend(entry: LedgerEntry) {
  return entry.type === "EXPENSE" && entry.category !== "O'tkazma";
}

function isEarnedIncome(entry: LedgerEntry) {
  return entry.type === "INCOME" && entry.category !== "O'tkazma";
}

function hasSpend(entries: LedgerEntry[], from: Date, to: Date) {
  return entries.some(
    (entry) => isSpend(entry) && inRange(entry.occurredAt, from, to),
  );
}

export function ratioOf(part: number, whole: number): number | null {
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0) {
    return null;
  }
  return (part / whole) * 100;
}

export function buildAnalytics(
  entries: LedgerEntry[],
  monthBudget: number | null,
  now: Date,
): AnalyticsSnapshot {
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const monthStart = startOfMonth(now);
  const lastYearAnchor = sameCalendarDayLastYear(now);
  const lastYearStart = startOfMonth(lastYearAnchor);
  const lastYearEnd = endOfDay(lastYearAnchor);

  const todayIncome = sumByType(entries, "INCOME", todayStart, todayEnd);
  const todayExpense = sumByType(entries, "EXPENSE", todayStart, todayEnd);
  const todaySpend = entries.reduce((total, entry) => {
    if (!isSpend(entry) || !inRange(entry.occurredAt, todayStart, todayEnd)) {
      return total;
    }
    return total + entry.amount;
  }, 0);
  const monthToDateSpend = entries.reduce((total, entry) => {
    if (!isSpend(entry) || !inRange(entry.occurredAt, monthStart, todayEnd)) {
      return total;
    }
    return total + entry.amount;
  }, 0);
  const monthIncome = entries.reduce((total, entry) => {
    if (!isEarnedIncome(entry) || !inRange(entry.occurredAt, monthStart, todayEnd)) {
      return total;
    }
    return total + entry.amount;
  }, 0);
  const previousSpend = entries.reduce((total, entry) => {
    if (!isSpend(entry) || !inRange(entry.occurredAt, lastYearStart, lastYearEnd)) {
      return total;
    }
    return total + entry.amount;
  }, 0);

  const budgetPercent = ratioOf(todaySpend, monthBudget ?? 0);
  const incomePercent = ratioOf(todaySpend, monthIncome);

  const yoy: YoyResult =
    !hasSpend(entries, lastYearStart, lastYearEnd) || previousSpend <= 0
      ? { available: false, label: MISSING_HISTORY_MESSAGE }
      : {
          available: true,
          current: monthToDateSpend,
          previous: previousSpend,
          percent: ((monthToDateSpend - previousSpend) / previousSpend) * 100,
        };

  const categoryTotals = new Map<string, number>();
  const dailyTotals = new Map<string, number>();
  const lastYearDaily = new Map<number, number>();
  const thisYearDaily = new Map<number, number>();

  for (const entry of entries) {
    if (!isSpend(entry)) {
      continue;
    }

    if (inRange(entry.occurredAt, monthStart, todayEnd)) {
      categoryTotals.set(
        entry.category,
        (categoryTotals.get(entry.category) ?? 0) + entry.amount,
      );
      const key = dateKey(entry.occurredAt);
      dailyTotals.set(key, (dailyTotals.get(key) ?? 0) + entry.amount);
      const day = entry.occurredAt.getDate();
      thisYearDaily.set(day, (thisYearDaily.get(day) ?? 0) + entry.amount);
    }

    if (inRange(entry.occurredAt, lastYearStart, lastYearEnd)) {
      const day = entry.occurredAt.getDate();
      lastYearDaily.set(day, (lastYearDaily.get(day) ?? 0) + entry.amount);
    }
  }

  const dailySpend: AnalyticsSnapshot["dailySpend"] = [];
  const yoyDaily: DailyPoint[] = [];
  const cursor = new Date(monthStart);
  while (cursor.getTime() <= todayEnd.getTime()) {
    const key = dateKey(cursor);
    const day = cursor.getDate();
    dailySpend.push({ date: key.slice(5), amount: dailyTotals.get(key) ?? 0 });
    yoyDaily.push({
      day,
      label: String(day),
      thisYear: thisYearDaily.get(day) ?? 0,
      lastYear: lastYearDaily.get(day) ?? 0,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return {
    todayIncome,
    todayExpense,
    monthToDateSpend,
    monthIncome,
    monthBudget,
    todaySpendOfBudget:
      budgetPercent === null
        ? { available: false, label: MISSING_BUDGET_MESSAGE }
        : { available: true, percent: budgetPercent },
    todaySpendOfIncome:
      incomePercent === null
        ? { available: false, label: MISSING_INCOME_MESSAGE }
        : { available: true, percent: incomePercent },
    yoy,
    categoryBreakdown: [...categoryTotals.entries()]
      .map(([category, amount]) => ({ category, amount }))
      .sort((left, right) => right.amount - left.amount),
    dailySpend,
    yoyDaily,
  };
}
