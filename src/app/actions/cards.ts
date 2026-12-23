"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { parseCardForm } from "@/lib/card-validation";
import { ACTIVE_CARD_COOKIE, ALL_CARDS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { resetAndSeed } from "@/lib/seed-data";

export type CardActionState = {
  error?: string;
  success?: string;
};

function refreshCards() {
  revalidatePath("/cards");
  revalidatePath("/");
}

export async function createCard(
  _prev: CardActionState,
  formData: FormData,
): Promise<CardActionState> {
  const parsed = parseCardForm(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }

  await prisma.card.create({
    data: { ...parsed, balance: parsed.initialBalance },
  });
  refreshCards();
  revalidatePath("/transactions");
  return { success: "Karta qo'shildi." };
}

export async function updateCard(
  _prev: CardActionState,
  formData: FormData,
): Promise<CardActionState> {
  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { error: "Karta identifikatori yo'q." };
  }

  const parsed = parseCardForm(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }

  const existing = await prisma.card.findUnique({ where: { id } });
  if (!existing) {
    return { error: "Karta topilmadi." };
  }

  const balanceDelta = parsed.initialBalance - existing.initialBalance;

  await prisma.card.update({
    where: { id },
    data: {
      ...parsed,
      balance: existing.balance + balanceDelta,
    },
  });
  refreshCards();
  revalidatePath("/transactions");
  return { success: "Karta yangilandi." };
}

export async function deleteCard(formData: FormData) {
  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return;
  }

  await prisma.card.delete({ where: { id } }).catch(() => null);

  const cookieStore = await cookies();
  if (cookieStore.get(ACTIVE_CARD_COOKIE)?.value === id) {
    cookieStore.set(ACTIVE_CARD_COOKIE, ALL_CARDS, {
      path: "/",
      sameSite: "lax",
    });
  }

  refreshCards();
  revalidatePath("/transactions");
}

export async function setActiveCard(formData: FormData) {
  const value = String(formData.get("cardId") ?? ALL_CARDS).trim() || ALL_CARDS;

  if (value !== ALL_CARDS) {
    const card = await prisma.card.findUnique({ where: { id: value } });
    if (!card) {
      return;
    }
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_CARD_COOKIE, value, {
    path: "/",
    sameSite: "lax",
  });
  refreshCards();
  revalidatePath("/transactions");
  revalidatePath("/");
}

export async function resetAppData() {
  await resetAndSeed(prisma);

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_CARD_COOKIE, ALL_CARDS, {
    path: "/",
    sameSite: "lax",
  });
  refreshCards();
  revalidatePath("/transactions");
}
