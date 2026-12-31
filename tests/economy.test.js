import test from "node:test";
import assert from "node:assert/strict";
import {
  assertJournalBalanced,
  calculateBalanceSheet,
  collectReceivable,
  createJournalEntry,
  fromMinor,
  multiplyRatio,
  payDebt,
  purchaseInventory,
  sellInventory,
  toMinor
} from "../src/economy.js";

test("display conversion is isolated at the boundary", () => {
  assert.equal(toMinor(12.345), 12345);
  assert.equal(fromMinor(12345), 12.345);
});

test("ratio multiplication uses deterministic integer rounding", () => {
  assert.equal(multiplyRatio(1001, 1, 2), 501);
  assert.equal(multiplyRatio(1000, 1, 4), 250);
  assert.throws(() => multiplyRatio(10, 1, 0), /denominator/);
});

test("journal entries are explicit double-entry records", () => {
  const entry = createJournalEntry({
    id: "j1", turn: 1, debit: "inventory", credit: "cash",
    amountMinor: 500, source: "purchase"
  });
  assert.equal(entry.amountMinor, 500);
  assert.equal(assertJournalBalanced([entry]).length, 1);
  assert.throws(() => createJournalEntry({
    id: "bad", turn: 1, debit: "cash", credit: "cash",
    amountMinor: 10, source: "bad"
  }), /distinct/);
});

test("inventory purchase transfers value from cash to inventory", () => {
  const result = purchaseInventory({
    cashMinor: 1000, inventoryMinor: 200
  }, 300, 1);
  assert.deepEqual(result.state, { cashMinor: 700, inventoryMinor: 500 });
  assert.equal(result.journal[0].debit, "inventory");
  assert.equal(result.journal[0].credit, "cash");
  assert.throws(() => purchaseInventory({ cashMinor: 10, inventoryMinor: 0 }, 11, 1), /insufficient/);
});

test("inventory sale splits proceeds between cash and receivables", () => {
  const result = sellInventory({
    cashMinor: 100, inventoryMinor: 500, receivablesMinor: 20
  }, { costMinor: 300, saleMinor: 450, cashReceivedMinor: 250 }, 2);
  assert.deepEqual(result.state, {
    cashMinor: 350, inventoryMinor: 200, receivablesMinor: 220
  });
  assert.equal(result.receivableCreatedMinor, 200);
  assert.equal(result.grossProfitMinor, 150);
  assert.equal(result.journal.reduce((n, e) => n + e.amountMinor, 0), 750);
});

test("fully deferred sale creates no fake cash journal line", () => {
  const result = sellInventory({
    cashMinor: 0, inventoryMinor: 100, receivablesMinor: 0
  }, { costMinor: 100, saleMinor: 120, cashReceivedMinor: 0 }, 1);
  assert.equal(result.state.cashMinor, 0);
  assert.equal(result.state.receivablesMinor, 120);
  assert.equal(result.journal.some(e => e.debit === "cash"), false);
});

test("receivable collection converts receivable into cash exactly once", () => {
  const result = collectReceivable({
    cashMinor: 50, receivablesMinor: 200
  }, 125, 3);
  assert.deepEqual(result.state, { cashMinor: 175, receivablesMinor: 75 });
  assert.equal(result.journal[0].debit, "cash");
  assert.equal(result.journal[0].credit, "receivables");
  assert.throws(() => collectReceivable({ cashMinor: 0, receivablesMinor: 10 }, 11, 1), /exceeds/);
});

test("principal and interest are accounted separately", () => {
  const result = payDebt({
    cashMinor: 500, debtPrincipalMinor: 400
  }, { principalMinor: 100, interestMinor: 25 }, 4);
  assert.deepEqual(result.state, { cashMinor: 375, debtPrincipalMinor: 300 });
  assert.deepEqual(result.journal.map(e => e.debit), ["debt-principal", "interest-expense"]);
  assert.throws(() => payDebt({
    cashMinor: 20, debtPrincipalMinor: 100
  }, { principalMinor: 10, interestMinor: 15 }, 1), /insufficient/);
});

test("balance sheet detects a real equity mismatch", () => {
  const balanced = calculateBalanceSheet({
    cashMinor: 100, fixedAssetsMinor: 50, inventoryMinor: 20,
    receivablesMinor: 30, debtPrincipalMinor: 80,
    otherLiabilitiesMinor: 20, leaseLiabilitiesMinor: 10, deferredRevenueMinor: 10, equityMinor: 100
  });
  assert.equal(balanced.balanced, true);
  assert.equal(balanced.differenceMinor, 0);
  const broken = calculateBalanceSheet({
    cashMinor: 100, fixedAssetsMinor: 50, inventoryMinor: 20,
    receivablesMinor: 30, debtPrincipalMinor: 80,
    otherLiabilitiesMinor: 20, leaseLiabilitiesMinor: 10, deferredRevenueMinor: 10, equityMinor: 99
  });
  assert.equal(broken.balanced, false);
  assert.equal(broken.differenceMinor, 1);
});
