import test from "node:test";
import assert from "node:assert/strict";
import { nextUint32, normalizeSeed, randomInt } from "../src/rng.js";

test("same seed and counter always produce same value", () => {
  assert.equal(nextUint32(12345, 7), nextUint32(12345, 7));
  assert.notEqual(nextUint32(12345, 7), nextUint32(12345, 8));
});

test("seed normalization is stable for unsigned 32-bit PRNG", () => {
  assert.equal(normalizeSeed(-1), 4294967295);
  assert.throws(() => normalizeSeed(1.5), /safe integer/);
});

test("random integer stays within inclusive bounds", () => {
  for (let counter = 0; counter < 500; counter += 1) {
    const value = randomInt(99, counter, -3, 8);
    assert.ok(value >= -3 && value <= 8);
    assert.equal(Number.isInteger(value), true);
  }
});

test("invalid random ranges are rejected", () => {
  assert.throws(() => randomInt(1, 0, 5, 4), /range/);
});
