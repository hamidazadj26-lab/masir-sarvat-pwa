import test from "node:test";
import assert from "node:assert/strict";
import { createInitialGameState, DEFAULT_NODES } from "../src/game-engine.js";
import { CARD_DECK, drawCard } from "../src/cards.js";

test("the five market stations form one closed circular route", () => {
  const route = ["local-market", "supplier-lane", "workshop", "trade-hub", "customer-square"];
  for (let i = 0; i < route.length; i += 1) {
    const current = DEFAULT_NODES[route[i]];
    const next = route[(i + 1) % route.length];
    const previous = route[(i + route.length - 1) % route.length];
    assert.deepEqual(new Set(current.links), new Set([next, previous]));
  }
  assert.equal(new Set(route).size, 5);
});

test("each station draws only the event category assigned to that stop", () => {
  const expected = {
    "local-market": ["buy", "invest"],
    "supplier-lane": ["buy"],
    workshop: ["expense"],
    "trade-hub": ["invest"],
    "customer-square": ["buy", "invest"]
  };
  for (const [nodeId, types] of Object.entries(expected)) {
    for (let seed = 1; seed <= 50; seed += 1) {
      const card = drawCard(seed, seed, null, nodeId);
      assert.ok(types.includes(card.type), nodeId + " drew unexpected card type " + card.type);
    }
  }
  assert.equal(CARD_DECK.length, 36);\n  assert.equal(new Set(CARD_DECK.map(card => card.id)).size, 36, "card IDs must be unique");\n  assert.ok(CARD_DECK.some(card => card.type === "buy"));\n  assert.ok(CARD_DECK.some(card => card.type === "invest"));\n  assert.ok(CARD_DECK.some(card => card.type === "expense"));
});
