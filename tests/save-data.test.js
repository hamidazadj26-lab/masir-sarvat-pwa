import test from "node:test";
import assert from "node:assert/strict";
import { createInitialGameState } from "../src/game-engine.js";
import {
  CURRENT_SAVE_SCHEMA, decodeSave, detectLegacySave, encodeSave, migrateSave
} from "../src/save-data.js";

test("current save round-trips without changing game state", () => {
  const state = createInitialGameState({ seed: 2026 });
  const raw = encodeSave(state);
  assert.equal(JSON.parse(raw).schemaVersion, CURRENT_SAVE_SCHEMA);
  assert.deepEqual(decodeSave(raw), state);
});

test("save validation rejects incomplete financial state", () => {
  const state = createInitialGameState({ seed: 2027 });
  delete state.player.cashMinor;
  const raw = JSON.stringify({ schemaVersion: CURRENT_SAVE_SCHEMA, state });
  assert.throws(() => decodeSave(raw), /player.cashMinor/);
});

test("save validation rejects invalid payable records", () => {
  const state = createInitialGameState({ seed: 2028 });
  state.player.payableItems.push({
    id: "bad-payable", amountMinor: -10, dueTurn: 2, status: "open"
  });
  const raw = JSON.stringify({ schemaVersion: CURRENT_SAVE_SCHEMA, state });
  assert.throws(() => decodeSave(raw), /payable amount/);
});

test("corrupt JSON is rejected without fallback overwrite", () => {
  assert.throws(() => decodeSave("{broken"), /valid JSON/);
});

test("unsupported future schema is rejected", () => {
  const state = createInitialGameState({ seed: 1 });
  const raw = JSON.stringify({ schemaVersion: 99, state });
  assert.throws(() => decodeSave(raw), /unsupported/);
});

test("legacy V4 save is identified and raw bytes are preserved", () => {
  const legacy = {
    game: {
      profile: "starter", cash: 1000, debt: 200, month: 3,
      streams: [{ name: "test", active: 10, passive: 0 }]
    },
    offers: [{ id: "offer-1" }],
    selectedId: "offer-1",
    log: "<p>legacy log</p>"
  };
  const raw = JSON.stringify(legacy);
  const detected = detectLegacySave(raw, "masirSarvatV4");
  assert.equal(detected.kind, "legacy");
  assert.equal(detected.raw, raw);
  assert.equal(detected.migrationStatus, "preserve-only");
});

test("legacy migration fails explicitly instead of silently losing data", () => {
  const raw = JSON.stringify({
    game: { cash: 100, debt: 10, month: 1, streams: [] },
    offers: []
  });
  const legacy = detectLegacySave(raw, "masirSarvatV4");
  assert.throws(
    () => migrateSave(legacy),
    (error) => error.code === "LEGACY_MIGRATION_NOT_READY"
  );
});

test("legacy save with missing financial fields is rejected", () => {
  const raw = JSON.stringify({ game: { streams: [] }, offers: [] });
  assert.throws(() => detectLegacySave(raw, "masirSarvatV4"), /numeric cash/);
});
