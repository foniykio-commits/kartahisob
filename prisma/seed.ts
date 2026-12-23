import "dotenv/config";
import { seedHistory } from "../src/lib/history-seed";
import { createPrismaClient } from "../src/lib/create-prisma";
import { resetAndSeed } from "../src/lib/seed-data";

const prisma = createPrismaClient();

async function main() {
  const history = process.argv.includes("--history");
  if (history) {
    const result = await seedHistory(prisma);
    console.log(
      `Seeded ${result.transactions} transactions and ${result.budgets} monthly budgets across 14 months.`,
    );
  } else {
    await resetAndSeed(prisma);
  }

  const cards = await prisma.card.findMany({ orderBy: { createdAt: "asc" } });
  console.log(`Seeded ${cards.length} cards:`);
  for (const card of cards) {
    console.log(`- ${card.label} (${card.type} •••• ${card.last4})`);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
