import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseSmsDraft } from "./sms-parser";

describe("parseSmsDraft", () => {
  it("parses a Humo payment SMS", () => {
    const result = parseSmsDraft(
      "To'lov: ALIFNASIYA.UZ, 99,04.12.24 01:00,karta ***3138. summa:321000.00 UZS balans:2310494.52 UZS",
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.deepEqual(result.draft, {
      amount: 321000,
      direction: "EXPENSE",
      last4: "3138",
      counterparty: "ALIFNASIYA.UZ",
    });
  });

  it("parses a Humo purchase with spaced punctuation", () => {
    const result = parseSmsDraft(
      "Xarid: OOO BABYLON DISTRO, TASHKENT, TOSHKENT SHAHAR YASHNOBOD TUMAN 04.12.24 20:28 karta ***3138. summa:188000.00 UZS, balans:361694.52 UZS",
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.draft.amount, 188000);
    assert.equal(result.draft.direction, "EXPENSE");
    assert.equal(result.draft.last4, "3138");
    assert.equal(result.draft.counterparty, "OOO BABYLON DISTRO");
  });

  it("parses an Uzcard income notification", () => {
    const result = parseSmsDraft(
      "Kirim Uzcard *5678 26-12-23 09:15 ISH JOYI Summa: +8267000.00 UZS Balans: 12000000.00 UZS",
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.draft.amount, 8267000);
    assert.equal(result.draft.direction, "INCOME");
    assert.equal(result.draft.last4, "5678");
    assert.equal(result.draft.counterparty, "ISH JOYI");
  });

  it("parses an Uzcard expense with a signed amount", () => {
    const result = parseSmsDraft(
      "To'lov Uzcard *1234 26-12-23 13:10 OSHXONA Summa: -42000.00 UZS Balans: 2485000.00 UZS",
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.draft.amount, 42000);
    assert.equal(result.draft.direction, "EXPENSE");
    assert.equal(result.draft.last4, "1234");
    assert.equal(result.draft.counterparty, "OSHXONA");
  });

  it("accepts spaced UZS amounts", () => {
    const result = parseSmsDraft(
      "Kartadan 15 000 UZS yechildi. Karta *1234. Kimga: Yandex Taxi",
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.draft.amount, 15000);
    assert.equal(result.draft.direction, "EXPENSE");
    assert.equal(result.draft.last4, "1234");
  });

  it("accepts so'm amounts with thin spaces", () => {
    const result = parseSmsDraft(
      "Kartaga 1 200 000 so'm tushdi. Qoldiq 3 000 000 so'm",
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.draft.amount, 1200000);
    assert.equal(result.draft.direction, "INCOME");
    assert.equal(result.draft.last4, null);
  });

  it("returns a draft when last4 is missing", () => {
    const result = parseSmsDraft(
      "To'lov: PAYNET. summa: 30 000 UZS. balans: 500 000 UZS",
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.draft.amount, 30000);
    assert.equal(result.draft.direction, "EXPENSE");
    assert.equal(result.draft.last4, null);
    assert.equal(result.draft.counterparty, "PAYNET");
  });

  it("rejects empty and malformed strings", () => {
    assert.equal(parseSmsDraft("").ok, false);
    assert.equal(parseSmsDraft("salom").ok, false);
    assert.equal(parseSmsDraft("Balans: 2 485 000 UZS").ok, false);
    assert.equal(
      parseSmsDraft("DIQQAT! kodni hech kimga bermang! kod: 975380").ok,
      false,
    );
    assert.equal(
      parseSmsDraft(
        "To'lov Rad etildi. Kartada mablag' yetarli emas. Summa: 15000 UZS",
      ).ok,
      false,
    );
  });

  it("rejects non-UZS currency", () => {
    const result = parseSmsDraft(
      "Kirim Mastercard *7557 Summa: +5.30 USD Balans: 8.41 USD",
    );
    assert.equal(result.ok, false);
  });
});
