import type { TransactionType } from "@/lib/constants";

export type SmsDraft = {
  amount: number;
  direction: TransactionType;
  last4: string | null;
  counterparty: string | null;
};

export type SmsParseResult =
  | { ok: true; draft: SmsDraft }
  | { ok: false; error: string };

const INCOME_MARKERS = [
  "kirim",
  "tushdi",
  "tushum",
  "zachislen",
  "postuplen",
  "popolnen",
  "income",
  "credited",
];

const EXPENSE_MARKERS = [
  "to'lov",
  "tolov",
  "xarid",
  "yechildi",
  "yechish",
  "chiqim",
  "oplata",
  "pokupka",
  "platezh",
  "spisan",
  "snyati",
  "vidacha",
  "e-com",
  "bankomat",
  "expense",
  "purchase",
];

const REJECT_MARKERS = [
  "rad etildi",
  "mablag' yetarli emas",
  "mablag yetarli emas",
  "otkaz",
  "neverny",
  "zablokirovana",
  "kodni hech kimga",
  "tasdiqlash kodi",
  "bir martalik",
  "otp",
];

function normalizeSms(raw: string) {
  return raw
    .replace(/[\u00a0\u202f]/g, " ")
    .replace(/[\u2018\u2019\u02bb\u02bc\u0060\u00b4]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function fold(value: string) {
  return normalizeSms(value).toLowerCase();
}

function parseUzAmount(raw: string): number | null {
  const compact = raw.replace(/[^\d.,+-]/g, "").replace(/^\+/, "");
  if (!compact || compact.startsWith("-")) {
    const unsigned = compact.replace(/^-/, "");
    return parseUzAmount(unsigned);
  }

  let normalized = compact;
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(normalized)) {
    normalized = normalized.replace(/,/g, "");
  } else if (/^\d+,\d{1,2}$/.test(normalized) && !normalized.includes(".")) {
    normalized = normalized.replace(",", ".");
  } else {
    normalized = normalized.replace(/,/g, "");
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const [whole, fraction = ""] = normalized.split(".");
  if (fraction && fraction !== "0" && fraction !== "00") {
    return null;
  }

  const amount = Number(whole);
  if (!Number.isInteger(amount) || amount <= 0) {
    return null;
  }
  return amount;
}

function stripBalanceClauses(text: string) {
  return text.replace(
    /(?:balans|balance|qoldiq|ostatok)\s*[:=]?\s*[+-]?\s*\d[\d\s.,]*/gi,
    " ",
  );
}

function signedDirection(raw: string): TransactionType | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith("-")) {
    return "EXPENSE";
  }
  if (trimmed.startsWith("+")) {
    return "INCOME";
  }
  return null;
}

function extractLabeledAmount(text: string) {
  const match = text.match(
    /(?:summa|amount)\s*[:=]?\s*([+-]?\s*\d[\d\s.,]*)\s*(uzs|so'?m|som|sum)?/i,
  );
  if (!match) {
    return null;
  }
  return {
    amount: parseUzAmount(match[1]),
    signed: signedDirection(match[1]),
    currency: match[2]?.toLowerCase() ?? null,
  };
}

function extractCurrencyAmount(text: string) {
  const match = text.match(
    /([+-]?\s*\d[\d\s.,]*)\s*(uzs|so'?m|som|sum)\b/i,
  );
  if (!match) {
    return null;
  }
  return {
    amount: parseUzAmount(match[1]),
    signed: signedDirection(match[1]),
  };
}

function extractLast4(text: string) {
  const patterns = [
    /(?:karta|card|humo|uzcard|visa|mastercard)\s*[*x•.]{0,6}\s*(\d{4})\b/i,
    /[*x•]{1,6}\s*(\d{4})\b/i,
    /\*{2,}(\d{4})\b/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      return match[1];
    }
  }
  return null;
}

function cleanCounterparty(value: string) {
  const cleaned = value
    .replace(/\b\d{2}[./-]\d{2}[./-]\d{2,4}\b.*$/g, "")
    .replace(/\b\d{2}:\d{2}\b.*$/g, "")
    .replace(/(?:karta|card|summa|amount|balans|balance|qoldiq).*$/i, "")
    .replace(/[.,;:\s]+$/g, "")
    .trim();
  return cleaned.length >= 2 ? cleaned.slice(0, 80) : null;
}

function extractCounterparty(original: string) {
  const labeled = original.match(
    /(?:to'?lov|e-com to'?lovi|xarid|platezh|oplata|pokupka|kirim)\s*:\s*([^,\n]+)/i,
  );
  if (labeled?.[1]) {
    return cleanCounterparty(labeled[1]);
  }

  const afterCard = original.match(
    /(?:kirim|to'?lov|xarid|pokupka)\s+(?:humo|uzcard|visa|mastercard)?\s*[*x•.]{0,6}\s*\d{4}\s+\d{2}[-./]\d{2}[-./]\d{2,4}\s+\d{2}:\d{2}\s+(.+?)(?:\s+summa\s*:|$)/i,
  );
  if (afterCard?.[1]) {
    return cleanCounterparty(afterCard[1]);
  }

  const merchant = original.match(
    /(?:xarid|pokupka)\s*:\s*([^,\n]+)/i,
  );
  if (merchant?.[1]) {
    return cleanCounterparty(merchant[1]);
  }

  if (/bankomat/i.test(original)) {
    return "BANKOMAT";
  }

  return null;
}

function detectDirection(
  folded: string,
  signed: "INCOME" | "EXPENSE" | null,
): TransactionType | null {
  if (signed) {
    return signed;
  }

  const income = INCOME_MARKERS.some((marker) => folded.includes(marker));
  const expense = EXPENSE_MARKERS.some((marker) => folded.includes(marker));

  if (income && !expense) {
    return "INCOME";
  }
  if (expense && !income) {
    return "EXPENSE";
  }
  if (income && expense) {
    if (folded.includes("kirim") || folded.includes("tushdi")) {
      return "INCOME";
    }
    return "EXPENSE";
  }
  return null;
}

export function parseSmsDraft(raw: string): SmsParseResult {
  const text = normalizeSms(raw);
  if (!text) {
    return { ok: false, error: "SMS yoki bildirishnoma matnini joylashtiring." };
  }

  const folded = fold(text);
  if (REJECT_MARKERS.some((marker) => folded.includes(marker))) {
    return {
      ok: false,
      error: "Bu xabar to'lov emas yoki operatsiya amalga oshmagan.",
    };
  }

  if (/\b(usd|eur|rub)\b/i.test(text) && !/\buzs\b/i.test(text)) {
    return { ok: false, error: "Faqat UZS summalari qabul qilinadi." };
  }

  const withoutBalance = stripBalanceClauses(text);
  const labeled = extractLabeledAmount(withoutBalance);
  const currencyAmount = labeled?.amount
    ? labeled
    : extractCurrencyAmount(withoutBalance);

  if (!currencyAmount?.amount) {
    return {
      ok: false,
      error: "Summani aniqlab bo'lmadi. UZS miqdorini tekshiring.",
    };
  }

  const direction = detectDirection(folded, currencyAmount.signed);
  if (!direction) {
    return {
      ok: false,
      error: "Kirim yoki chiqim ekanini aniqlab bo'lmadi.",
    };
  }

  return {
    ok: true,
    draft: {
      amount: currencyAmount.amount,
      direction,
      last4: extractLast4(text),
      counterparty: extractCounterparty(text),
    },
  };
}
