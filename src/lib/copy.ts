import type { TransactionType } from "@/lib/constants";

export const APP_NAME = "KartaHisob";

export const NAV = {
  home: "Asosiy",
  cards: "Kartalar",
  transactions: "Amallar",
  settings: "Sozlama",
} as const;

export function typeLabel(type: TransactionType) {
  return type === "INCOME" ? "Kirim" : "Chiqim";
}

export const SMS_COMPANION_DISCLAIMER =
  "Haqiqiy bank SMS larini avtomatik o'qish uchun native Android companion ilova kerak. Brauzer SMS qutisini o'qiy olmaydi. Bu yerda faqat qo'lda joylashtirilgan matn qoralama sifatida tahlil qilinadi.";
