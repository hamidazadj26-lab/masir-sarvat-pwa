import test from "node:test";
import assert from "node:assert/strict";
import { createInitialGameState, reduceGame, replayActions } from "../src/game-engine.js";
import { calculateBalanceSheet } from "../src/economy.js";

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

test("project acquisition exchanges cash for a productive asset", () => {
  const initial = createInitialGameState({ seed: 11, cashMinor: 200000 });
  const result = reduceGame(initial, {
    type: "ACQUIRE_PROJECT", payload: { projectId: "repairService" }
  });
  assert.equal(result.state.player.cashMinor, 110000);
  assert.equal(result.state.player.fixedAssetsMinor, 90000);
  assert.equal(result.state.player.projects.length, 1);
  assert.equal(result.state.player.projects[0].ownerDependencyBps, 10000);
  assert.throws(() => reduceGame(result.state, {
    type: "ACQUIRE_PROJECT", payload: { projectId: "repairService" }
  }), /already acquired/);
});

test("systemization requires operating history and reduces owner dependence", () => {
  const initial = createInitialGameState({ seed: 12, cashMinor: 200000 });
  const acquired = reduceGame(initial, {
    type: "ACQUIRE_PROJECT", payload: { projectId: "repairService" }
  }).state;
  const projectId = acquired.player.projects[0].id;
  assert.throws(() => reduceGame(acquired, {
    type: "SYSTEMIZE_PROJECT", payload: { projectId }
  }), /operate for one turn/);
  const nextTurn = reduceGame(acquired, { type: "END_TURN" }).state;
  const systemized = reduceGame(nextTurn, {
    type: "SYSTEMIZE_PROJECT", payload: { projectId }
  }).state;
  assert.equal(systemized.player.projects[0].ownerDependencyBps, 4000);
  assert.equal(systemized.player.projects[0].systemized, true);
});

test("monthly project settlement separates active and passive net flow", () => {
  const initial = createInitialGameState({ seed: 13, cashMinor: 200000 });
  const acquired = reduceGame(initial, {
    type: "ACQUIRE_PROJECT", payload: { projectId: "repairService" }
  }).state;
  const projectId = acquired.player.projects[0].id;
  const turn2 = reduceGame(acquired, { type: "END_TURN" }).state;
  const systemized = reduceGame(turn2, {
    type: "SYSTEMIZE_PROJECT", payload: { projectId }
  }).state;
  const settled = reduceGame(systemized, { type: "END_TURN" });
  const event = settled.events.find((item) => item.type === "project-monthly-settlement");
  assert.equal(event.netMinor, 19000);
  assert.equal(event.activeMinor, 7600);
  assert.equal(event.passiveMinor, 11400);
  assert.equal(settled.state.player.cashMinor, 111000);
  assert.equal(settled.state.player.equityMinor, 201000);
  assert.equal(calculateBalanceSheet(settled.state.player).balanced, true);
  assert.equal(settled.state.history.journal.some(entry => entry.type === "project-systemization-expense"), true);
  assert.equal(settled.state.history.journal.some(entry => entry.type === "project-monthly-net-income"), true);
});

test("project operating shortfall creates a dated supplier payable and balances equity", () => {
  let state = createInitialGameState({ seed: 15, cashMinor: 100000 });
  state = reduceGame(state, { type: "ACQUIRE_PROJECT", payload: { projectId: "repairService" } }).state;
  const project = state.player.projects[0];
  project.monthlyRevenueMinor = 0;
  project.monthlyCostMinor = 25000;
  state = reduceGame(state, { type: "END_TURN" }).state;
  const result = reduceGame(state, { type: "END_TURN" });
  state = result.state;
  const payable = state.player.payableItems.find(item => item.source === "project-operating-shortfall");
  assert.equal(state.player.cashMinor, 0);
  assert.equal(state.player.operatingPayablesMinor, 15000);
  assert.equal(payable.amountMinor, 15000);
  assert.equal(payable.dueTurn, state.campaign.turn);
  assert.equal(state.player.equityMinor, 75000);
  assert.equal(calculateBalanceSheet(state.player).balanced, true);
  assert.equal(state.history.journal.some(entry => entry.credit === "accounts-payable" && entry.amountMinor === 15000), true);
});

test("project acquisition rejects insufficient unreserved cash", () => {
  const initial = createInitialGameState({ seed: 14, cashMinor: 100000 });
  const reserved = reduceGame(initial, {
    type: "RESERVE_CASH", payload: { amountMinor: 20000 }
  }).state;
  assert.throws(() => reduceGame(reserved, {
    type: "ACQUIRE_PROJECT", payload: { projectId: "repairService" }
  }), /insufficient available cash/);
});
