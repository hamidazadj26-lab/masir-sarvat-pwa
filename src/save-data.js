export const CURRENT_SAVE_SCHEMA = 1;
export const LEGACY_STORAGE_KEYS = Object.freeze(["masirSarvatV4", "masirSarvatV2"]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function validateCurrentSave(value) {
  if (!isObject(value) || value.schemaVersion !== CURRENT_SAVE_SCHEMA) {
    throw new TypeError("unsupported save schema version");
  }
  if (!isObject(value.state) || value.state.schemaVersion !== CURRENT_SAVE_SCHEMA) {
    throw new TypeError("save does not contain a valid game state");
  }
  if (!isObject(value.state.campaign) || !isObject(value.state.player) ||
      !isObject(value.state.market) || !isObject(value.state.map)) {
    throw new TypeError("save is missing required game sections");
  }
  return value;
}

export function encodeSave(state) {
  if (!isObject(state) || state.schemaVersion !== CURRENT_SAVE_SCHEMA) {
    throw new TypeError("cannot encode unsupported game state");
  }
  const envelope = { schemaVersion: CURRENT_SAVE_SCHEMA, savedAtTurn: state.campaign?.turn ?? null, state };
  return JSON.stringify(envelope);
}

export function decodeSave(raw) {
  if (typeof raw !== "string" || raw.length === 0) throw new TypeError("save data must be a non-empty string");
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new SyntaxError("save data is not valid JSON");
  }
  return validateCurrentSave(parsed).state;
}

// Existing V2/V4 saves are recognized and preserved byte-for-byte.
// They are deliberately not auto-converted until the old economy's units,
// stream semantics, and history are mapped and covered by migration tests.
export function detectLegacySave(raw, storageKey) {
  if (!LEGACY_STORAGE_KEYS.includes(storageKey)) throw new TypeError("unknown legacy storage key");
  if (typeof raw !== "string" || raw.length === 0) throw new TypeError("legacy save must be a non-empty string");
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new SyntaxError("legacy save data is not valid JSON");
  }
  if (!isObject(parsed) || !isObject(parsed.game)) throw new TypeError("unrecognized legacy save structure");
  const game = parsed.game;
  const requiredNumbers = ["cash", "debt", "month"];
  for (const key of requiredNumbers) {
    if (!Number.isFinite(game[key])) throw new TypeError(`legacy game is missing numeric ${key}`);
  }
  if (!Array.isArray(game.streams) || !Array.isArray(parsed.offers)) {
    throw new TypeError("legacy save is missing streams or offers");
  }
  return Object.freeze({
    kind: "legacy",
    storageKey,
    raw,
    data: parsed,
    migrationStatus: "preserve-only"
  });
}

export function migrateSave(input) {
  if (input?.kind === "legacy" && input.migrationStatus === "preserve-only") {
    const error = new Error("legacy save is preserved; automatic migration is not yet implemented");
    error.code = "LEGACY_MIGRATION_NOT_READY";
    throw error;
  }
  return validateCurrentSave(input).state;
}
