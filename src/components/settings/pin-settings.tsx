"use client";

import { useState, useSyncExternalStore } from "react";
import { notifyPinChange } from "@/components/security/pin-gate";
import { SMS_COMPANION_DISCLAIMER } from "@/lib/copy";
import {
  clearPinRecord,
  createPinRecord,
  isValidPin,
  markLocked,
  markUnlocked,
  PIN_EVENT,
  readPinRecord,
  verifyPin,
  writePinRecord,
} from "@/lib/pin";

function subscribe(onStoreChange: () => void) {
  window.addEventListener(PIN_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(PIN_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function hasStoredPin() {
  return Boolean(readPinRecord());
}

export function PinSettings() {
  const pinEnabled = useSyncExternalStore(subscribe, hasStoredPin, () => false);
  const [currentPin, setCurrentPin] = useState("");
  const [nextPin, setNextPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function savePin(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!isValidPin(nextPin) || nextPin !== confirmPin) {
      setError("Yangi PIN 4-6 raqam bo'lsin va tasdiq bilan mos kelsin.");
      return;
    }

    const existing = readPinRecord();
    if (existing && !(await verifyPin(currentPin, existing))) {
      setError("Joriy PIN noto'g'ri.");
      return;
    }

    writePinRecord(await createPinRecord(nextPin));
    markUnlocked();
    notifyPinChange();
    setCurrentPin("");
    setNextPin("");
    setConfirmPin("");
    setMessage(existing ? "PIN yangilandi." : "PIN o'rnatildi.");
  }

  async function removePin(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    const existing = readPinRecord();
    if (!existing || !(await verifyPin(currentPin, existing))) {
      setError("Joriy PIN noto'g'ri.");
      return;
    }
    clearPinRecord();
    notifyPinChange();
    setCurrentPin("");
    setMessage("PIN o'chirildi.");
  }

  function lockNow() {
    markLocked();
    notifyPinChange();
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h1 className="text-2xl font-semibold text-stone-900">Sozlama</h1>
        <p className="mt-1 text-sm text-stone-500">
          PIN qulfi shu qurilmada tezkor maxfiylik beradi. Hash va salt local
          storage da saqlanadi, ochiq sessiya esa faqat joriy brauzer sessiyasida
          turadi.
        </p>
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
        <h2 className="text-base font-semibold">SMS haqida eslatma</h2>
        <p className="mt-2">{SMS_COMPANION_DISCLAIMER}</p>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-stone-900">PIN qulfi</h2>
        <p className="mt-1 text-sm text-stone-500">
          {pinEnabled ? "PIN yoqilgan." : "PIN hali o'rnatilmagan."}
        </p>

        <form onSubmit={savePin} className="mt-4 space-y-3">
          {pinEnabled ? (
            <label className="block text-sm font-medium text-stone-700">
              Joriy PIN
              <input
                value={currentPin}
                onChange={(event) =>
                  setCurrentPin(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                type="password"
                inputMode="numeric"
                autoComplete="off"
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
              />
            </label>
          ) : null}
          <label className="block text-sm font-medium text-stone-700">
            {pinEnabled ? "Yangi PIN" : "PIN"}
            <input
              value={nextPin}
              onChange={(event) =>
                setNextPin(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              type="password"
              inputMode="numeric"
              autoComplete="off"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </label>
          <label className="block text-sm font-medium text-stone-700">
            PIN ni tasdiqlang
            <input
              value={confirmPin}
              onChange={(event) =>
                setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              type="password"
              inputMode="numeric"
              autoComplete="off"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </label>
          <button
            type="submit"
            className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            {pinEnabled ? "PIN ni yangilash" : "PIN o'rnatish"}
          </button>
        </form>

        {pinEnabled ? (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={lockNow}
              className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50"
            >
              Hozir qulflash
            </button>
            <form onSubmit={removePin} className="flex flex-1 flex-col gap-2 sm:flex-row">
              <input
                value={currentPin}
                onChange={(event) =>
                  setCurrentPin(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                type="password"
                inputMode="numeric"
                placeholder="O'chirish uchun PIN"
                autoComplete="off"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
              />
              <button
                type="submit"
                className="rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                {"PIN ni o'chirish"}
              </button>
            </form>
          </div>
        ) : null}

        {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
        {message ? <p className="mt-3 text-sm text-teal-800">{message}</p> : null}
      </section>
    </div>
  );
}
