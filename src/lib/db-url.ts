export function isPostgresUrl(url: string) {
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

export function resolveDatabaseUrl() {
  return process.env.DATABASE_URL ?? "file:./prisma/dev.db";
}

export function usesPostgres() {
  return isPostgresUrl(resolveDatabaseUrl());
}
