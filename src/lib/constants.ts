export const CURRENCY = "UZS" as const;

export const CARD_TYPES = ["HUMO", "UZCARD", "VISA", "CASH"] as const;

export type CardType = (typeof CARD_TYPES)[number];

export const ACTIVE_CARD_COOKIE = "kartahisob_active_card";

export const ALL_CARDS = "all";

export const TRANSACTION_TYPES = ["INCOME", "EXPENSE"] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const TRANSACTION_CATEGORIES = [
  "Ovqatlanish",
  "Transport",
  "Kommunal",
  "Oylik",
  "O'tkazma",
  "Boshqa",
] as const;

export type TransactionCategory = (typeof TRANSACTION_CATEGORIES)[number];
