import {
  TRANSACTION_CATEGORIES,
  type TransactionCategory,
  type TransactionType,
} from "@/lib/constants";

export type QuickInputResult = {
  type: TransactionType;
  amount: number;
  reason: string;
  category: TransactionCategory;
};

const CATEGORY_KEYWORDS: Array<{
  category: TransactionCategory;
  words: string[];
}> = [
  {
    category: "Ovqatlanish",
    words: ["tushlik", "ovqat", "nonushta", "kechki", "restoran", "kafe", "choy"],
  },
  {
    category: "Transport",
    words: ["transport", "taxi", "taksi", "metro", "avtobus", "benzin", "yoqilgi"],
  },
  {
    category: "Kommunal",
    words: ["kommunal", "svet", "gaz", "suv", "internet", "elektr"],
  },
  {
    category: "Oylik",
    words: ["oylik", "maosh", "salary"],
  },
  {
    category: "O'tkazma",
    words: ["o'tkazma", "o‘tkazma", "otkazma", "transfer", "o'tkazish"],
  },
];

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .trim();
}

export function inferCategory(reason: string): TransactionCategory {
  const haystack = normalize(reason);
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.words.some((word) => haystack.includes(normalize(word)))) {
      return entry.category;
    }
  }
  return "Boshqa";
}

export function parseQuickInput(
  raw: string,
): QuickInputResult | { error: string } {
  const text = raw.trim();
  if (!text) {
    return { error: "Tez kiritish uchun -15000 tushlik kabi yozing." };
  }

  const match = text.match(/^([+-])\s*(\d[\d\s_]*)\s*(.*)$/);
  if (!match) {
    return {
      error: "Summadan oldin + yoki - qo'ying, masalan -15000 tushlik.",
    };
  }

  const amount = Number(match[2].replace(/[\s_]/g, ""));
  if (!Number.isInteger(amount) || amount <= 0) {
    return { error: "Summa musbat butun UZS bo'lishi kerak." };
  }

  const reason = match[3].trim();
  if (!reason) {
    return { error: "Summadan keyin qisqa sabab yozing." };
  }

  const type: TransactionType = match[1] === "+" ? "INCOME" : "EXPENSE";
  const category = inferCategory(reason);

  if (!TRANSACTION_CATEGORIES.includes(category)) {
    return { error: "Toifani aniqlab bo'lmadi." };
  }

  return { type, amount, reason, category };
}
