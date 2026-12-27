import test from "node:test";
import assert from "node:assert/strict";
import { createInitialGameState, reduceGame, replayActions } from "../src/game-engine.js";

test("new campaign starts with two action points and local market", () => {
  const state = createInitialGameState({ seed: 123 });
  assert.equal(state.campaign.chapter, "foundation");
  assert.equal(state.player.actionPoints, 2);
  assert.equal(state.map.currentNodeId, "local-market");
});

test("market inspection reveals a range but does not alter hidden demand", () => {
  const initial = createInitialGameState({ seed: 5 });
  const hidden = initial.market.sectors.general.hiddenDemand;
  const result = reduceGame(initial, {
    type: "INSPECT_MARKET", payload: { sectorId: "general" }
  });
  assert.deepEqual(result.state.market.sectors.general.revealedDemandRange, [
    Math.max(0, hidden - 12), Math.min(100, hidden + 12)
  ]);
  assert.equal(result.state.market.sectors.general.hiddenDemand, hidden);
  assert.equal(result.state.player.actionPoints, 1);
  assert.equal(initial.player.actionPoints, 2);
});

test("counterparty verification reveals risk, not outcome probability", () => {
  const initial = createInitialGameState({ seed: 7 });
  const result = reduceGame(initial, {
    type: "VERIFY_COUNTERPARTY", payload: { actorId: "supplierNorth" }
  });
  assert.equal(result.state.market.actors.supplierNorth.verified, true);
  assert.equal(result.state.market.actors.supplierNorth.knownRisk, 35);
});

test("movement only allows connected nodes and spends one action point", () => {
  const initial = createInitialGameState({ seed: 8 });
  const moved = reduceGame(initial, {
    type: "MOVE_TO_NODE", payload: { nodeId: "supplier-lane" }
  });
  assert.equal(moved.state.map.currentNodeId, "supplier-lane");
  assert.equal(moved.state.player.actionPoints, 1);
  assert.throws(() => reduceGame(initial, {
    type: "MOVE_TO_NODE", payload: { nodeId: "trade-hub" }
  }), /not connected/);
});

test("failed actions leave the original state unchanged", () => {
  const initial = createInitialGameState({ seed: 9 });
  assert.throws(() => reduceGame(initial, {
    type: "RESERVE_CASH", payload: { amountMinor: 900000 }
  }), /insufficient/);
  assert.equal(initial.player.reservedCashMinor, 0);
  assert.equal(initial.player.cashMinor, 500000);
});

test("ending a turn restores action points and advances deterministic market state", () => {
  const initialA = createInitialGameState({ seed: 42 });
  const initialB = createInitialGameState({ seed: 42 });
  const action = { type: "END_TURN", actionId: "end-1" };
  const a = reduceGame(initialA, action).state;
  const b = reduceGame(initialB, action).state;
  assert.equal(a.campaign.turn, 2);
  assert.equal(a.player.actionPoints, 2);
  assert.deepEqual(a.market.sectors, b.market.sectors);
  assert.equal(a.history.actions[0].turn, 1);
});

test("action log replays to the exact same state", () => {
  const initial = createInitialGameState({ seed: 321 });
  const actions = [
    { type: "INSPECT_MARKET", payload: { sectorId: "general" }, actionId: "a1" },
    { type: "END_TURN", actionId: "a2" },
    { type: "MOVE_TO_NODE", payload: { nodeId: "supplier-lane" }, actionId: "a3" },
    { type: "VERIFY_COUNTERPARTY", payload: { actorId: "supplierNorth" }, actionId: "a4" }
  ];
  const finalState = actions.reduce((state, action) => reduceGame(state, action).state, initial);
  assert.deepEqual(replayActions(initial, actions), finalState);
});

test("campaign status blocks actions after terminal state", () => {
  const initial = createInitialGameState({ seed: 1 });
  const terminal = structuredClone(initial);
  terminal.campaign.status = "failed";
  assert.throws(() => reduceGame(terminal, { type: "END_TURN" }), /not active/);
});
