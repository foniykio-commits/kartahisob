export const PIN_STORAGE_KEY = "kartahisob_pin_v1";
export const PIN_SESSION_KEY = "kartahisob_unlocked";
export const PIN_EVENT = "kartahisob-pin";
export const PIN_ITERATIONS = 120_000;

export type PinRecord = {
  salt: string;
  hash: string;
  iterations: number;
};

function bytesToHex(bytes: ArrayBuffer | Uint8Array) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return [...view].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

export function isValidPin(pin: string) {
  return /^\d{4,6}$/.test(pin);
}

export async function hashPin(
  pin: string,
  saltHex: string,
  iterations = PIN_ITERATIONS,
) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: hexToBytes(saltHex),
      iterations,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return bytesToHex(bits);
}

export async function createPinRecord(pin: string): Promise<PinRecord> {
  if (!isValidPin(pin)) {
    throw new Error("PIN 4-6 ta raqamdan iborat bo'lishi kerak.");
  }
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  return {
    salt,
    hash: await hashPin(pin, salt),
    iterations: PIN_ITERATIONS,
  };
}

export async function verifyPin(pin: string, record: PinRecord) {
  if (!isValidPin(pin)) {
    return false;
  }
  const hash = await hashPin(pin, record.salt, record.iterations);
  if (hash.length !== record.hash.length) {
    return false;
  }
  let mismatch = 0;
  for (let index = 0; index < hash.length; index += 1) {
    mismatch |= hash.charCodeAt(index) ^ record.hash.charCodeAt(index);
  }
  return mismatch === 0;
}

export function readPinRecord(): PinRecord | null {
  if (typeof window === "undefined") {
    return null;
  }
  const raw = window.localStorage.getItem(PIN_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as PinRecord;
    if (!parsed.salt || !parsed.hash || !parsed.iterations) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writePinRecord(record: PinRecord) {
  window.localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(record));
}

export function clearPinRecord() {
  window.localStorage.removeItem(PIN_STORAGE_KEY);
  window.sessionStorage.removeItem(PIN_SESSION_KEY);
}

export function markUnlocked() {
  window.sessionStorage.setItem(PIN_SESSION_KEY, "1");
}

export function markLocked() {
  window.sessionStorage.removeItem(PIN_SESSION_KEY);
}

export function isSessionUnlocked() {
  return window.sessionStorage.getItem(PIN_SESSION_KEY) === "1";
}
