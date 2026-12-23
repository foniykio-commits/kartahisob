import "dotenv/config";
import { defineConfig, env } from "prisma/config";

const databaseUrl = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
const postgres =
  process.env.RENDER === "true" ||
  databaseUrl.startsWith("postgres://") ||
  databaseUrl.startsWith("postgresql://");

export default defineConfig({
  schema: postgres ? "prisma/schema.prisma" : "prisma/schema.sqlite.prisma",
  migrations: {
    path: postgres ? "prisma/migrations" : "prisma/migrations-sqlite",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
