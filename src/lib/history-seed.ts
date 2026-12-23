import type { PrismaClient } from "../generated/prisma/client";
import { SAMPLE_CARDS } from "./seed-data";

type SeedTransaction = {
  cardId: string;
  type: "INCOME" | "EXPENSE";
  amount: number;
  counterparty: string;
  category: string;
  reason: string;
  occurredAt: Date;
};

function hash(input: string) {
  let value = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    value ^= input.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function rangedAmount(key: string, min: number, max: number) {
  const span = Math.max(max - min, 0);
  const raw = min + (hash(key) % (span + 1));
  return Math.max(1000, Math.round(raw / 1000) * 1000);
}

function atHour(date: Date, hour: number, minute: number, now: Date) {
  const occurredAt = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    hour,
    minute,
  );
  if (
    occurredAt.getFullYear() === now.getFullYear() &&
    occurredAt.getMonth() === now.getMonth() &&
    occurredAt.getDate() === now.getDate() &&
    occurredAt.getTime() > now.getTime()
  ) {
    return new Date(now.getTime() - 5 * 60 * 1000);
  }
  return occurredAt;
}

export async function seedHistory(prisma: PrismaClient, now = new Date()) {
  await prisma.transaction.deleteMany();
  await prisma.monthlyBudget.deleteMany();
  await prisma.card.deleteMany();

  const humo = await prisma.card.create({
    data: { ...SAMPLE_CARDS[0], balance: SAMPLE_CARDS[0].initialBalance },
  });
  const uzcard = await prisma.card.create({
    data: { ...SAMPLE_CARDS[1], balance: SAMPLE_CARDS[1].initialBalance },
  });

  const rangeStart = new Date(now.getFullYear(), now.getMonth() - 13, 1);
  const rangeEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const transactions: SeedTransaction[] = [];
  const budgets: Array<{ year: number; month: number; amount: number }> = [];

  const cursor = new Date(rangeStart);
  while (cursor.getTime() <= rangeEnd.getTime()) {
    const year = cursor.getFullYear();
    const month = cursor.getMonth() + 1;
    const day = cursor.getDate();
    const weekday = cursor.getDay();
    const key = `${year}-${month}-${day}`;

    if (day === 1) {
      budgets.push({
        year,
        month,
        amount: rangedAmount(`budget-${year}-${month}`, 5_500_000, 7_200_000),
      });
    }

    if (day === 5 && cursor.getTime() <= rangeEnd.getTime()) {
      transactions.push({
        cardId: uzcard.id,
        type: "INCOME",
        amount: rangedAmount(`oylik-${year}-${month}`, 8_000_000, 9_500_000),
        counterparty: "Ish joyi",
        category: "Oylik",
        reason: "oylik",
        occurredAt: atHour(cursor, 9, 0, now),
      });
    }

    if (weekday !== 0 && weekday !== 6) {
      transactions.push({
        cardId: humo.id,
        type: "EXPENSE",
        amount: rangedAmount(`tushlik-${key}`, 18_000, 42_000),
        counterparty: hash(key) % 2 === 0 ? "Oshxona" : "Lag'mon",
        category: "Ovqatlanish",
        reason: "tushlik",
        occurredAt: atHour(cursor, 13, 10, now),
      });
    }

    if (day % 2 === 0) {
      transactions.push({
        cardId: humo.id,
        type: "EXPENSE",
        amount: rangedAmount(`taxi-${key}`, 8_000, 28_000),
        counterparty: "Yandex Taxi",
        category: "Transport",
        reason: "taxi",
        occurredAt: atHour(cursor, 18, 20, now),
      });
    }

    if (weekday === 6) {
      transactions.push({
        cardId: humo.id,
        type: "EXPENSE",
        amount: rangedAmount(`bozor-${key}`, 70_000, 180_000),
        counterparty: "Chorsu",
        category: "Boshqa",
        reason: "bozor",
        occurredAt: atHour(cursor, 11, 30, now),
      });
    }

    if (day === 6) {
      const topUp = rangedAmount(`topup-${year}-${month}`, 3_200_000, 4_200_000);
      transactions.push({
        cardId: uzcard.id,
        type: "EXPENSE",
        amount: topUp,
        counterparty: "Asosiy HUMO",
        category: "O'tkazma",
        reason: "o'tkazma",
        occurredAt: atHour(cursor, 10, 40, now),
      });
      transactions.push({
        cardId: humo.id,
        type: "INCOME",
        amount: topUp,
        counterparty: "Ish UZCARD",
        category: "O'tkazma",
        reason: "o'tkazma",
        occurredAt: atHour(cursor, 10, 45, now),
      });
    }

    if (day === 12) {
      transactions.push({
        cardId: uzcard.id,
        type: "EXPENSE",
        amount: rangedAmount(`kommunal-${year}-${month}`, 220_000, 380_000),
        counterparty: "HET",
        category: "Kommunal",
        reason: "kommunal",
        occurredAt: atHour(cursor, 16, 0, now),
      });
    }

    if (day === 18) {
      transactions.push({
        cardId: uzcard.id,
        type: "EXPENSE",
        amount: rangedAmount(`otkazma-${year}-${month}`, 150_000, 400_000),
        counterparty: "Oilaga",
        category: "O'tkazma",
        reason: "o'tkazma",
        occurredAt: atHour(cursor, 19, 15, now),
      });
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  const todayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const hasTodayExpense = transactions.some(
    (entry) =>
      entry.type === "EXPENSE" &&
      entry.occurredAt.getFullYear() === now.getFullYear() &&
      entry.occurredAt.getMonth() === now.getMonth() &&
      entry.occurredAt.getDate() === now.getDate(),
  );
  if (!hasTodayExpense) {
    transactions.push({
      cardId: humo.id,
      type: "EXPENSE",
      amount: rangedAmount(`today-${todayKey}`, 20_000, 35_000),
      counterparty: "Oshxona",
      category: "Ovqatlanish",
      reason: "tushlik",
      occurredAt: atHour(now, 13, 5, now),
    });
  }

  const hasTodayIncome = transactions.some(
    (entry) =>
      entry.type === "INCOME" &&
      entry.occurredAt.getFullYear() === now.getFullYear() &&
      entry.occurredAt.getMonth() === now.getMonth() &&
      entry.occurredAt.getDate() === now.getDate(),
  );
  if (!hasTodayIncome) {
    transactions.push({
      cardId: uzcard.id,
      type: "INCOME",
      amount: rangedAmount(`today-income-${todayKey}`, 180_000, 420_000),
      counterparty: "Mijoz",
      category: "O'tkazma",
      reason: "kirim",
      occurredAt: atHour(now, 10, 15, now),
    });
  }

  for (let index = 0; index < transactions.length; index += 200) {
    await prisma.transaction.createMany({
      data: transactions.slice(index, index + 200),
    });
  }

  await prisma.monthlyBudget.createMany({ data: budgets });

  for (const card of [humo, uzcard]) {
    const [income, expense] = await Promise.all([
      prisma.transaction.aggregate({
        where: { cardId: card.id, type: "INCOME" },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { cardId: card.id, type: "EXPENSE" },
        _sum: { amount: true },
      }),
    ]);
    await prisma.card.update({
      where: { id: card.id },
      data: {
        balance:
          card.initialBalance +
          (income._sum.amount ?? 0) -
          (expense._sum.amount ?? 0),
      },
    });
  }

  return {
    cards: 2,
    transactions: transactions.length,
    budgets: budgets.length,
  };
}
