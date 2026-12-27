// Deterministic PRNG utilities. No dependency on Math.random or system time.
export function normalizeSeed(seed) {
  if (!Number.isSafeInteger(seed)) throw new TypeError("seed must be a safe integer");
  return seed >>> 0;
}

export function nextUint32(seed, counter = 0) {
  if (!Number.isSafeInteger(counter) || counter < 0) throw new TypeError("counter must be a non-negative integer");
  let t = (normalizeSeed(seed) + Math.imul(counter + 1, 0x6D2B79F5)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}

export function randomInt(seed, counter, min, max) {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || max < min) {
    throw new RangeError("invalid integer range");
  }
  const span = max - min + 1;
  if (!Number.isSafeInteger(span) || span <= 0 || span > 0x100000000) {
    throw new RangeError("integer range is too wide");
  }
  return min + Math.floor((nextUint32(seed, counter) / 0x100000000) * span);
}

export function nextStream(streams, name) {
  if (!streams || !Object.hasOwn(streams, name)) throw new TypeError("unknown random stream");
  const counter = streams[name];
  if (!Number.isSafeInteger(counter) || counter < 0) throw new TypeError("invalid stream counter");
  return {
    value: nextUint32(streams.seed, counter),
    streams: { ...streams, [name]: counter + 1 }
  };
}
