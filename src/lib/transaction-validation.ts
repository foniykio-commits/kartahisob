import {
  TRANSACTION_CATEGORIES,
  TRANSACTION_TYPES,
  type TransactionCategory,
  type TransactionType,
} from "@/lib/constants";

export type TransactionInput = {
  cardId: string;
  type: TransactionType;
  amount: number;
  counterparty: string;
  category: TransactionCategory;
  reason: string;
  occurredAt: Date;
};

export function signedAmount(type: TransactionType, amount: number) {
  return type === "INCOME" ? amount : -amount;
}

export function parseTransactionForm(
  formData: FormData,
): TransactionInput | { error: string } {
  const cardId = String(formData.get("cardId") ?? "").trim();
  const type = String(formData.get("type") ?? "").trim();
  const amountRaw = String(formData.get("amount") ?? "").trim();
  const counterparty = String(formData.get("counterparty") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();
  const occurredAtRaw = String(formData.get("occurredAt") ?? "").trim();

  if (!cardId) {
    return { error: "Kartani tanlang." };
  }

  if (!TRANSACTION_TYPES.includes(type as TransactionType)) {
    return { error: "Kirim yoki chiqimni tanlang." };
  }

  if (!/^\d+$/.test(amountRaw) || Number(amountRaw) <= 0) {
    return { error: "Summa musbat butun UZS bo'lishi kerak." };
  }

  if (!counterparty) {
    return {
      error:
        type === "INCOME"
          ? "Bu kirim uchun kimdan ekanini yozing."
          : "Bu chiqim uchun kimga ekanini yozing.",
    };
  }

  if (counterparty.length > 80) {
    return { error: "Kontragent 80 belgidan oshmasligi kerak." };
  }

  if (!TRANSACTION_CATEGORIES.includes(category as TransactionCategory)) {
    return { error: "Toifani tanlang." };
  }

  if (!reason) {
    return { error: "Nima uchun ekanini yozing." };
  }

  if (reason.length > 120) {
    return { error: "Sabab 120 belgidan oshmasligi kerak." };
  }

  const occurredAt = occurredAtRaw ? new Date(occurredAtRaw) : new Date();
  if (Number.isNaN(occurredAt.getTime())) {
    return { error: "To'g'ri sana va vaqt kiriting." };
  }

  return {
    cardId,
    type: type as TransactionType,
    amount: Number(amountRaw),
    counterparty,
    category: category as TransactionCategory,
    reason,
    occurredAt,
  };
}
