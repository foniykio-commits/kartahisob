import type { PrismaClient } from "../generated/prisma/client";

function signedAmount(type: "INCOME" | "EXPENSE", amount: number) {
  return type === "INCOME" ? amount : -amount;
}

export const SAMPLE_CARDS = [
  {
    label: "Asosiy HUMO",
    type: "HUMO" as const,
    last4: "1234",
    initialBalance: 2_500_000,
  },
  {
    label: "Ish UZCARD",
    type: "UZCARD" as const,
    last4: "5678",
    initialBalance: 850_000,
  },
];

export async function resetAndSeed(prisma: PrismaClient) {
  await prisma.transaction.deleteMany();
  await prisma.monthlyBudget.deleteMany();
  await prisma.card.deleteMany();

  const humo = await prisma.card.create({
    data: {
      ...SAMPLE_CARDS[0],
      balance: SAMPLE_CARDS[0].initialBalance,
    },
  });
  const uzcard = await prisma.card.create({
    data: {
      ...SAMPLE_CARDS[1],
      balance: SAMPLE_CARDS[1].initialBalance,
    },
  });

  const sampleTransactions = [
    {
      cardId: humo.id,
      type: "EXPENSE" as const,
      amount: 15_000,
      counterparty: "Oshxona",
      category: "Ovqatlanish",
      reason: "tushlik",
      occurredAt: new Date("2026-12-20T13:10:00"),
    },
    {
      cardId: uzcard.id,
      type: "INCOME" as const,
      amount: 500_000,
      counterparty: "Ish joyi",
      category: "Oylik",
      reason: "oylik",
      occurredAt: new Date("2026-12-21T09:00:00"),
    },
  ];

  for (const entry of sampleTransactions) {
    await prisma.$transaction(async (tx) => {
      await tx.transaction.create({ data: entry });
      await tx.card.update({
        where: { id: entry.cardId },
        data: { balance: { increment: signedAmount(entry.type, entry.amount) } },
      });
    });
  }
}
