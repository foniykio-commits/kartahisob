import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPinRecord, hashPin, isValidPin, verifyPin } from "./pin";

describe("PIN hashing", () => {
  it("accepts 4 to 6 digit PINs only", () => {
    assert.equal(isValidPin("1234"), true);
    assert.equal(isValidPin("123456"), true);
    assert.equal(isValidPin("123"), false);
    assert.equal(isValidPin("12ab"), false);
  });

  it("stores a salted hash rather than the raw PIN", async () => {
    const record = await createPinRecord("2580");
    assert.notEqual(record.hash, "2580");
    assert.equal(record.hash.length, 64);
    assert.equal(record.salt.length, 32);
    assert.equal(await verifyPin("2580", record), true);
    assert.equal(await verifyPin("2581", record), false);
  });

  it("produces different hashes for the same PIN with different salts", async () => {
    const first = await createPinRecord("1111");
    const second = await createPinRecord("1111");
    assert.notEqual(first.salt, second.salt);
    assert.notEqual(first.hash, second.hash);
    assert.equal(await hashPin("1111", first.salt, first.iterations), first.hash);
  });
});
