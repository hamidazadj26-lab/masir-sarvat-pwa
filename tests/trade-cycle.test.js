import test from "node:test";
import assert from "node:assert/strict";
import { createInitialGameState, reduceGame } from "../src/game-engine.js";

const act = (state, type, payload = {}) => reduceGame(state, { type, payload }).state;

test("chapter-one trade loop: buy stock, negotiate a sale, defer payment, then collect", () => {
  let state = createInitialGameState({ seed: 701, cashMinor: 500000 });
  state = act(state, "MOVE_TO_NODE", { nodeId: "supplier-lane" });
  state = act(state, "NEGOTIATE_CONTRACT", {
    contractId: "buy-1", kind: "purchase", actorId: "supplierNorth",
    unitPriceMinor: 10000, quantity: 10, paymentTermsTurns: 0
  });
  state = act(state, "END_TURN");
  state = act(state, "BUY_INVENTORY", { contractId: "buy-1" });
  assert.equal(state.player.cashMinor, 400000);
  assert.equal(state.player.inventoryMinor, 100000);
  assert.equal(state.player.inventoryLots[0].remainingQuantity, 10);

  state = act(state, "END_TURN");
  state = act(state, "MOVE_TO_NODE", { nodeId: "local-market" });
  state = act(state, "MOVE_TO_NODE", { nodeId: "customer-square" });
  state = act(state, "END_TURN");
  state = act(state, "NEGOTIATE_CONTRACT", {
    contractId: "sale-1", kind: "sale", actorId: "customerLocal",
    unitPriceMinor: 15000, quantity: 10, paymentTermsTurns: 1
  });
  const sold = reduceGame(state, {
    type: "SELL_INVENTORY",
    payload: { contractId: "sale-1", cashReceivedMinor: 50000 }
  });
  state = sold.state;
  const saleEvent = sold.events.find(event => event.type === "inventory-sold");
  assert.equal(saleEvent.grossProfitMinor, 50000);
  assert.equal(saleEvent.receivableMinor, 100000);
  assert.equal(state.player.cashMinor, 450000);
  assert.equal(state.player.receivablesMinor, 100000);
  assert.equal(state.player.inventoryMinor, 0);
  assert.equal(state.player.equityMinor, 550000);

  state = act(state, "END_TURN");
  const collected = reduceGame(state, { type: "COLLECT_RECEIVABLES" });
  state = collected.state;
  assert.equal(collected.events[0].amountMinor, 100000);
  assert.equal(state.player.cashMinor, 550000);
  assert.equal(state.player.receivablesMinor, 0);
  assert.equal(state.player.receivableItems[0].status, "collected");
  assert.equal(state.history.journal.length, 4);
});

test("loan interest accrues deterministically and principal and interest repay separately", () => {
  let state = createInitialGameState({ seed: 702, cashMinor: 100000 });
  state = act(state, "TAKE_LOAN", { loanId: "loan-1", amountMinor: 50000, rateBps: 100 });
  assert.equal(state.player.cashMinor, 150000);
  assert.equal(state.player.debtPrincipalMinor, 50000);
  state = act(state, "END_TURN");
  assert.equal(state.player.interestPayableMinor, 500);
  const paid = reduceGame(state, {
    type: "PAY_DEBT", payload: { principalMinor: 10000, interestMinor: 500 }
  });
  state = paid.state;
  assert.equal(state.player.cashMinor, 139500);
  assert.equal(state.player.debtPrincipalMinor, 40000);
  assert.equal(state.player.interestPayableMinor, 0);
  assert.equal(state.player.loans[0].principalMinor, 40000);
});

test("trade actions enforce location, action points, counterparty and cash constraints", () => {
  let state = createInitialGameState({ seed: 703, cashMinor: 50000 });
  assert.throws(() => reduceGame(state, {
    type: "NEGOTIATE_CONTRACT",
    payload: { contractId: "x", kind: "purchase", actorId: "supplierNorth", unitPriceMinor: 1000, quantity: 1 }
  }), /action requires location/);
  state = act(state, "MOVE_TO_NODE", { nodeId: "supplier-lane" });
  state = act(state, "NEGOTIATE_CONTRACT", {
    contractId: "expensive", kind: "purchase", actorId: "supplierNorth",
    unitPriceMinor: 100000, quantity: 1
  });
  state = act(state, "END_TURN");
  assert.throws(() => reduceGame(state, {
    type: "BUY_INVENTORY", payload: { contractId: "expensive" }
  }), /insufficient available cash/);
  assert.equal(state.player.cashMinor, 50000);
  assert.equal(state.player.inventoryMinor, 0);
});

test("receivables cannot be collected before their contractual due turn", () => {
  let state = createInitialGameState({ seed: 704, cashMinor: 500000 });
  state = act(state, "MOVE_TO_NODE", { nodeId: "supplier-lane" });
  state = act(state, "NEGOTIATE_CONTRACT", {
    contractId: "buy", kind: "purchase", actorId: "supplierNorth",
    unitPriceMinor: 1000, quantity: 1
  });
  state = act(state, "END_TURN");
  state = act(state, "BUY_INVENTORY", { contractId: "buy" });
  state = act(state, "END_TURN");
  state = act(state, "MOVE_TO_NODE", { nodeId: "local-market" });
  state = act(state, "MOVE_TO_NODE", { nodeId: "customer-square" });
  state = act(state, "END_TURN");
  state = act(state, "NEGOTIATE_CONTRACT", {
    contractId: "sale", kind: "sale", actorId: "customerLocal",
    unitPriceMinor: 2000, quantity: 1, paymentTermsTurns: 2
  });
  state = act(state, "SELL_INVENTORY", { contractId: "sale", cashReceivedMinor: 0 });
  state = act(state, "END_TURN");
  assert.throws(() => reduceGame(state, { type: "COLLECT_RECEIVABLES" }), /no receivables are due/);
});

test("supplier credit creates a payable that can only be settled when due", () => {
  let state = createInitialGameState({ seed: 705, cashMinor: 50000 });
  state = act(state, "MOVE_TO_NODE", { nodeId: "supplier-lane" });
  state = act(state, "NEGOTIATE_CONTRACT", {
    contractId: "credit-buy", kind: "purchase", actorId: "supplierNorth",
    unitPriceMinor: 20000, quantity: 2, paymentTermsTurns: 1
  });
  state = act(state, "END_TURN");
  state = act(state, "BUY_INVENTORY", { contractId: "credit-buy" });
  assert.equal(state.player.cashMinor, 50000);
  assert.equal(state.player.inventoryMinor, 40000);
  assert.equal(state.player.operatingPayablesMinor, 40000);
  assert.throws(() => reduceGame(state, { type: "PAY_SUPPLIER" }), /no supplier payables are due/);
  state = act(state, "END_TURN");
  const paid = reduceGame(state, { type: "PAY_SUPPLIER" });
  assert.equal(paid.state.player.cashMinor, 10000);
  assert.equal(paid.state.player.operatingPayablesMinor, 0);
  assert.equal(paid.state.player.payableItems[0].status, "paid");
});
