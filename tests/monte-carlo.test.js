import test from "node:test";
import assert from "node:assert/strict";
import { runMonteCarlo } from "../scripts/monte-carlo.js";

test("Monte Carlo report is deterministic for the same run count and seed range", () => {
  const first = runMonteCarlo({ runs: 8, baseSeed: 1234 });
  const second = runMonteCarlo({ runs: 8, baseSeed: 1234 });
  assert.deepEqual(first, second);
  assert.equal(first.results.length, 8);
  assert.equal(first.horizonTurns, 24);
  assert.equal(first.campaignWinCondition, null);
});

test("Monte Carlo reports uncertainty intervals and distribution quantiles", () => {
  const report = runMonteCarlo({ runs: 12, baseSeed: 99 });
  for (const row of report.results) {
    assert.ok(row.survivalRate95CI.low <= row.horizonSurvivalRate);
    assert.ok(row.survivalRate95CI.high >= row.horizonSurvivalRate);
    assert.ok(row.cashMinor.p10 <= row.cashMinor.median);
    assert.ok(row.cashMinor.median <= row.cashMinor.p90);
    assert.ok(row.netWorthProxyMinor.p10 <= row.netWorthProxyMinor.median);
    assert.ok(row.netWorthProxyMinor.median <= row.netWorthProxyMinor.p90);
  }
});

test("higher customer risk increases simulated defaults and supplier-credit stress exposes failure", () => {
  const report = runMonteCarlo({ runs: 100, baseSeed: 4000 });
  const row = id => report.results.find(item => item.strategy === id);
  assert.ok(row("trade_low_risk").meanDefaults < row("trade_base_risk").meanDefaults);
  assert.ok(row("trade_base_risk").meanDefaults < row("trade_high_risk").meanDefaults);
  assert.ok(row("supplier_credit_stress").failureRate > 0);
});
