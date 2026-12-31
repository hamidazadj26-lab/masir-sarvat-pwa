import test from "node:test";
import assert from "node:assert/strict";
import {
  DIGITAL_OPPORTUNITIES, FINANCING_MODELS, PROPERTY_ASSETS,
  OPPORTUNITY_LIBRARY, validateOpportunityLibrary
} from "../src/opportunity-library.js";

test("the library contains exactly twenty entries in each new category", () => {
  assert.equal(DIGITAL_OPPORTUNITIES.length, 20);
  assert.equal(FINANCING_MODELS.length, 20);
  assert.equal(PROPERTY_ASSETS.length, 20);
  assert.equal(OPPORTUNITY_LIBRARY.length, 60);
});

test("all library cards have unique stable IDs and decision-support fields", () => {
  const result = validateOpportunityLibrary();
  assert.equal(result.uniqueIds, true);
  assert.equal(result.complete, true);
  for (const card of OPPORTUNITY_LIBRARY) {
    assert.ok(card.id && card.title && card.sector && card.customer);
    assert.ok(card.model && card.validation && card.risks && card.glyph && card.caveat);
    assert.ok(card.example && card.chooseWhen && card.avoidWhen);
  }
});

test("finance and property cards explicitly avoid live availability or guaranteed-return claims", () => {
  for (const card of [...FINANCING_MODELS, ...PROPERTY_ASSETS]) {
    assert.match(card.caveat, /باید/);
    assert.ok(!/سود تضمینی|وام قطعی|بازده تضمینی/.test(card.caveat));
  }
});
