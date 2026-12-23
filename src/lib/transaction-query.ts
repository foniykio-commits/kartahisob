import { ALL_CARDS } from "@/lib/constants";
import type { Prisma } from "@/generated/prisma/client";

export type TransactionFilters = {
  card: string;
  type: string;
  category: string;
  counterparty: string;
  from: string;
  to: string;
  q: string;
};

function firstValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

export function parseTransactionFilters(
  searchParams: Record<string, string | string[] | undefined>,
  fallbackCard = ALL_CARDS,
): TransactionFilters {
  return {
    card: firstValue(searchParams.card) || fallbackCard,
    type: firstValue(searchParams.type),
    category: firstValue(searchParams.category),
    counterparty: firstValue(searchParams.counterparty),
    from: firstValue(searchParams.from),
    to: firstValue(searchParams.to),
    q: firstValue(searchParams.q),
  };
}

export function filtersToSearchParams(filters: TransactionFilters) {
  const params = new URLSearchParams();
  if (filters.card && filters.card !== ALL_CARDS) params.set("card", filters.card);
  if (filters.type) params.set("type", filters.type);
  if (filters.category) params.set("category", filters.category);
  if (filters.counterparty) params.set("counterparty", filters.counterparty);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.q) params.set("q", filters.q);
  return params;
}

export function buildTransactionWhere(
  filters: TransactionFilters,
): Prisma.TransactionWhereInput {
  const where: Prisma.TransactionWhereInput = {};

  if (filters.card && filters.card !== ALL_CARDS) {
    where.cardId = filters.card;
  }

  if (filters.type === "INCOME" || filters.type === "EXPENSE") {
    where.type = filters.type;
  }

  if (filters.category) {
    where.category = filters.category;
  }

  if (filters.counterparty) {
    where.counterparty = { contains: filters.counterparty };
  }

  if (filters.from || filters.to) {
    where.occurredAt = {};
    if (filters.from) {
      where.occurredAt.gte = new Date(`${filters.from}T00:00:00`);
    }
    if (filters.to) {
      where.occurredAt.lte = new Date(`${filters.to}T23:59:59.999`);
    }
  }

  if (filters.q) {
    where.OR = [
      { reason: { contains: filters.q } },
      { counterparty: { contains: filters.q } },
      { category: { contains: filters.q } },
      { card: { label: { contains: filters.q } } },
    ];
  }

  return where;
}
