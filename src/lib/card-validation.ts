import { CARD_TYPES, type CardType } from "@/lib/constants";

export type CardInput = {
  label: string;
  type: CardType;
  last4: string;
  initialBalance: number;
};

export function parseCardForm(formData: FormData): CardInput | { error: string } {
  const label = String(formData.get("label") ?? "").trim();
  const type = String(formData.get("type") ?? "").trim();
  const last4 = String(formData.get("last4") ?? "").trim();
  const balanceRaw = String(formData.get("initialBalance") ?? "").trim();

  if (!label) {
    return { error: "Karta nomini kiriting." };
  }

  if (label.length > 40) {
    return { error: "Nom 40 belgidan oshmasligi kerak." };
  }

  if (!CARD_TYPES.includes(type as CardType)) {
    return { error: "Karta turini tanlang." };
  }

  if (!/^\d{4}$/.test(last4)) {
    return { error: "Oxirgi 4 raqam aniq 4 ta son bo'lishi kerak." };
  }

  if (!/^-?\d+$/.test(balanceRaw)) {
    return { error: "Boshlang'ich balans butun UZS bo'lishi kerak." };
  }

  return {
    label,
    type: type as CardType,
    last4,
    initialBalance: Number(balanceRaw),
  };
}
