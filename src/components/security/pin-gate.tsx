"use client";

import { useState, useSyncExternalStore } from "react";
import {
  isSessionUnlocked,
  markLocked,
  markUnlocked,
  PIN_EVENT,
  readPinRecord,
  verifyPin,
} from "@/lib/pin";

function emitPinChange() {
  window.dispatchEvent(new Event(PIN_EVENT));
}

function subscribe(onStoreChange: () => void) {
  function onVisibility() {
    if (document.visibilityState === "hidden" && readPinRecord()) {
      markLocked();
      onStoreChange();
    }
  }

  window.addEventListener("storage", onStoreChange);
  window.addEventListener(PIN_EVENT, onStoreChange);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(PIN_EVENT, onStoreChange);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

function getLockState() {
  const record = readPinRecord();
  if (!record) {
    return "open";
  }
  return isSessionUnlocked() ? "open" : "locked";
}

function getServerLockState() {
  return "loading";
}

export function PinGate({ children }: { children: React.ReactNode }) {
  const lockState = useSyncExternalStore(
    subscribe,
    getLockState,
    getServerLockState,
  );
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function unlock(event: React.FormEvent) {
    event.preventDefault();
    const record = readPinRecord();
    if (!record) {
      markUnlocked();
      emitPinChange();
      return;
    }
    setPending(true);
    const ok = await verifyPin(pin, record);
    setPending(false);
    if (!ok) {
      setError("PIN noto'g'ri.");
      setPin("");
      return;
    }
    markUnlocked();
    setError("");
    setPin("");
    emitPinChange();
  }

  if (lockState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 text-sm text-stone-500">
        KartaHisob yuklanmoqda...
      </div>
    );
  }

  if (lockState === "locked") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 px-4">
        <form
          onSubmit={unlock}
          className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-teal-800">KartaHisob</p>
          <h1 className="mt-1 text-2xl font-semibold text-stone-900">PIN kiriting</h1>
          <p className="mt-2 text-sm text-stone-500">
            {"Bu qulf faqat shu brauzerdagi tezkor maxfiylik uchun. U bank PIN kodi emas."}
          </p>
          <label className="mt-4 block text-sm font-medium text-stone-700">
            PIN
            <input
              value={pin}
              onChange={(event) =>
                setPin(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 text-center text-lg tracking-[0.4em] outline-none focus:border-teal-600"
            />
          </label>
          {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
          <button
            type="submit"
            disabled={pending || pin.length < 4}
            className="mt-4 w-full rounded-xl bg-teal-700 px-4 py-3 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {pending ? "Tekshirilmoqda..." : "Ochish"}
          </button>
        </form>
      </div>
    );
  }

  return children;
}

export function notifyPinChange() {
  emitPinChange();
}
