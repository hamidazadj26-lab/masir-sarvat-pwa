export const CURRENT_SAVE_SCHEMA = 1;
export const LEGACY_STORAGE_KEYS = Object.freeze(["masirSarvatV4", "masirSarvatV2"]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function assertNonNegativeInteger(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(label + " must be a non-negative safe integer");
  }
}

function assertArray(value, label) {
  if (!Array.isArray(value)) throw new TypeError(label + " must be an array");
}

export function validateCurrentSave(value) {
  if (!isObject(value) || value.schemaVersion !== CURRENT_SAVE_SCHEMA) {
    throw new TypeError("unsupported save schema version");
  }
  const state = value.state;
  if (!isObject(state) || state.schemaVersion !== CURRENT_SAVE_SCHEMA) {
    throw new TypeError("save does not contain a valid game state");
  }
  if (!isObject(state.campaign) || !isObject(state.player) ||
      !isObject(state.market) || !isObject(state.map) ||
      !isObject(state.rng) || !isObject(state.history)) {
    throw new TypeError("save is missing required game sections");
  }

  const campaign = state.campaign;
  if (!Number.isSafeInteger(campaign.turn) || campaign.turn < 1 ||
      !Number.isSafeInteger(campaign.seed) ||
      !["active", "failed"].includes(campaign.status) ||
      typeof campaign.chapter !== "string") {
    throw new TypeError("save campaign fields are invalid");
  }

  const player = state.player;
  for (const key of [
    "cashMinor", "reservedCashMinor", "debtPrincipalMinor",
    "receivablesMinor", "inventoryMinor", "fixedAssetsMinor",
    "operatingPayablesMinor", "interestPayableMinor", "badDebtMinor",
    "actionPoints", "maxActionPoints", "reputation"
  ]) {
    assertNonNegativeInteger(player[key], "player." + key);
  }
  if (!Number.isSafeInteger(player.equityMinor)) {
    throw new TypeError("player.equityMinor must be a safe integer");
  }
  if (player.reservedCashMinor > player.cashMinor ||
      player.actionPoints > player.maxActionPoints) {
    throw new TypeError("player cash reservation or action points are inconsistent");
  }
  for (const key of ["projects", "contracts", "receivableItems", "inventoryLots", "payableItems", "loans"]) {
    assertArray(player[key], "player." + key);
  }
  for (const [index, project] of player.projects.entries()) {
    if (!isObject(project) || typeof project.id !== "string" ||
        !Number.isSafeInteger(project.startTurn) || project.startTurn < 1 ||
        !Number.isSafeInteger(project.monthlyRevenueMinor) || project.monthlyRevenueMinor < 0 ||
        !Number.isSafeInteger(project.monthlyCostMinor) || project.monthlyCostMinor < 0 ||
        !Number.isSafeInteger(project.ownerDependencyBps) ||
        project.ownerDependencyBps < 0 || project.ownerDependencyBps > 10000) {
      throw new TypeError("player.projects[" + index + "] is invalid");
    }
  }
  for (const [index, item] of player.payableItems.entries()) {
    if (!isObject(item) || typeof item.id !== "string" ||
        !["open", "paid"].includes(item.status) ||
        !Number.isSafeInteger(item.dueTurn) || item.dueTurn < 1) {
      throw new TypeError("player.payableItems[" + index + "] is invalid");
    }
    assertNonNegativeInteger(item.amountMinor, "payable amount");
  }
  for (const [index, item] of player.receivableItems.entries()) {
    if (!isObject(item) || typeof item.id !== "string" ||
        !["open", "collected", "defaulted", "recovered", "written-off"].includes(item.status) ||
        !Number.isSafeInteger(item.dueTurn) || item.dueTurn < 1) {
      throw new TypeError("player.receivableItems[" + index + "] is invalid");
    }
    assertNonNegativeInteger(item.amountMinor, "receivable amount");
  }
  for (const [index, item] of player.loans.entries()) {
    if (!isObject(item) || typeof item.id !== "string" ||
        !Number.isSafeInteger(item.rateBps) || item.rateBps < 0 ||
        !["active", "repaid"].includes(item.status)) {
      throw new TypeError("player.loans[" + index + "] is invalid");
    }
    assertNonNegativeInteger(item.principalMinor, "loan principal");
  }

  if (!isObject(state.market.actors) || !isObject(state.market.sectors)) {
    throw new TypeError("save market data is invalid");
  }
  for (const actor of Object.values(state.market.actors)) {
    if (!isObject(actor) || !Number.isSafeInteger(actor.hiddenRisk) ||
        actor.hiddenRisk < 0 || actor.hiddenRisk > 100) {
      throw new TypeError("save contains an invalid market actor");
    }
  }
  for (const sector of Object.values(state.market.sectors)) {
    if (!isObject(sector) || !Number.isSafeInteger(sector.demand) ||
        sector.demand < 0 || sector.demand > 100 ||
        !Number.isSafeInteger(sector.hiddenDemand) ||
        sector.hiddenDemand < 0 || sector.hiddenDemand > 100) {
      throw new TypeError("save contains an invalid market sector");
    }
  }

  if (!isObject(state.map.nodes) ||
      typeof state.map.currentNodeId !== "string" ||
      !state.map.nodes[state.map.currentNodeId]) {
    throw new TypeError("save map is invalid");
  }
  for (const key of ["visitedNodeIds", "unlockedNodeIds"]) {
    assertArray(state.map[key], "map." + key);
  }
  if (!isObject(state.rng.streams)) throw new TypeError("save RNG state is invalid");
  for (const [key, counter] of Object.entries(state.rng.streams)) {
    assertNonNegativeInteger(counter, "rng.streams." + key);
  }
  for (const key of ["actions", "journal", "reflections", "outcomes"]) {
    assertArray(state.history[key], "history." + key);
  }
  return value;
}

export function encodeSave(state) {
  if (!isObject(state) || state.schemaVersion !== CURRENT_SAVE_SCHEMA) {
    throw new TypeError("cannot encode unsupported game state");
  }
  validateCurrentSave({ schemaVersion: CURRENT_SAVE_SCHEMA, state });
  const envelope = { schemaVersion: CURRENT_SAVE_SCHEMA, savedAtTurn: state.campaign?.turn ?? null, state };
  return JSON.stringify(envelope);
}

export function decodeSave(raw) {
  if (typeof raw !== "string" || raw.length === 0) throw new TypeError("save data must be a non-empty string");
  if (raw.length > 5_000_000) throw new RangeError("save data exceeds the 5 MB safety limit");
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
