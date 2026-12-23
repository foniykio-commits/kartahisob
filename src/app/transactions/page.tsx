import { cookies } from "next/headers";
import { io } from "next/cache";
import { TransactionWorkspace } from "@/components/transactions/transaction-workspace";
import {
  ACTIVE_CARD_COOKIE,
  ALL_CARDS,
  TRANSACTION_CATEGORIES,
  TRANSACTION_TYPES,
  type CardType,
  type TransactionCategory,
  type TransactionType,
} from "@/lib/constants";
import { formatDateTimeLocal } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  buildTransactionWhere,
  filtersToSearchParams,
  parseTransactionFilters,
} from "@/lib/transaction-query";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  await io();
  const cookieStore = await cookies();
  const activeCardId = cookieStore.get(ACTIVE_CARD_COOKIE)?.value ?? ALL_CARDS;
  const filters = parseTransactionFilters(params, activeCardId);
  const startComposer = params.yangi === "1";

  const cards = await prisma.card.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      label: true,
      type: true,
      last4: true,
      balance: true,
    },
  });

  const transactions = await prisma.transaction.findMany({
    where: buildTransactionWhere(filters),
    orderBy: { occurredAt: "desc" },
    include: { card: { select: { label: true } } },
  });

  const exportQuery = filtersToSearchParams(filters).toString();
  const exportHref = exportQuery
    ? `/api/transactions/export?${exportQuery}`
    : "/api/transactions/export";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-stone-900">Amallar</h1>
            <p className="mt-1 text-sm text-stone-500">
              Amallarni filtrlang, qidiring va CSV ga eksport qiling.
            </p>
          </div>
          <a
            href={exportHref}
            className="inline-flex rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50"
          >
            CSV eksport
          </a>
        </div>

        <form className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-sm font-medium text-stone-700">
            Karta
            <select
              name="card"
              defaultValue={filters.card}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              <option value={ALL_CARDS}>Barcha kartalar</option>
              {cards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-stone-700">
            Turi
            <select
              name="type"
              defaultValue={filters.type}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              <option value="">Barcha turlar</option>
              {TRANSACTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type === "INCOME" ? "Kirim" : "Chiqim"}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-stone-700">
            Toifa
            <select
              name="category"
              defaultValue={filters.category}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              <option value="">Barcha toifalar</option>
              {TRANSACTION_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-stone-700">
            Kontragent
            <input
              name="counterparty"
              defaultValue={filters.counterparty}
              placeholder="Kimdan / kimga"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </label>

          <label className="block text-sm font-medium text-stone-700">
            Dan
            <input
              type="date"
              name="from"
              defaultValue={filters.from}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </label>

          <label className="block text-sm font-medium text-stone-700">
            Gacha
            <input
              type="date"
              name="to"
              defaultValue={filters.to}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </label>

          <label className="block text-sm font-medium text-stone-700 lg:col-span-2">
            Qidiruv
            <input
              name="q"
              defaultValue={filters.q}
              placeholder="Sabab, kontragent, toifa, karta"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </label>

          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Filtrlash
            </button>
            <a
              href="/transactions?card=all"
              className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Tozalash
            </a>
          </div>
        </form>
      </section>

      {cards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
          {"Amal yozishdan oldin karta qo'shing."}
        </div>
      ) : (
        <TransactionWorkspace
          defaultCardId={filters.card}
          defaultOccurredAt={formatDateTimeLocal(new Date())}
          startComposer={startComposer}
          cards={cards.map((card) => ({
            ...card,
            type: card.type as CardType,
          }))}
          transactions={transactions.map((transaction) => ({
            id: transaction.id,
            cardId: transaction.cardId,
            cardLabel: transaction.card.label,
            type: transaction.type as TransactionType,
            amount: transaction.amount,
            counterparty: transaction.counterparty,
            category: transaction.category as TransactionCategory,
            reason: transaction.reason,
            occurredAt: transaction.occurredAt.toISOString(),
          }))}
        />
      )}
    </div>
  );
}
