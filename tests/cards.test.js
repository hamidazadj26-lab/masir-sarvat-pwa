import test from "node:test";
import assert from "node:assert/strict";
import { createInitialGameState, reduceGame } from "../src/game-engine.js";
import { CARD_DECK, drawCard } from "../src/cards.js";
import { DIGITAL_OPPORTUNITIES, PROPERTY_ASSETS, FINANCING_MODELS } from "../src/opportunity-library.js";

const PREDECESSOR = { "supplier-lane": "local-market", "trade-hub": "workshop", workshop: "supplier-lane" };
function stateAtNode(nodeId, seed = 501, cashMinor = 500000) {
  const state = createInitialGameState({ seed, cashMinor });
  state.map.currentNodeId = PREDECESSOR[nodeId];
  return reduceGame(state, { type: "MOVE_TO_NODE", payload: { nodeId } }).state;
}
function seedFor(nodeId, type) {
  for (let seed = 1; seed < 10000; seed += 1) {
    if (drawCard(seed, 0, null, nodeId).type === type) return seed;
  }
  throw new Error("could not find seed for " + nodeId + "/" + type);
}

test("a route landing deterministically draws the card category for that location", () => {
  const a = stateAtNode("supplier-lane", 101);
  const b = stateAtNode("supplier-lane", 101);
  assert.deepEqual(a.market.currentCard, b.market.currentCard);
  assert.equal(a.market.currentCard.type, "buy");
  assert.equal(stateAtNode("trade-hub", 102).market.currentCard.type, "invest");
  assert.equal(stateAtNode("workshop", 103).market.currentCard.type, "expense");
});

test("a player must resolve the location card before moving or ending the turn", () => {
  const state = stateAtNode("supplier-lane", 104);
  assert.throws(() => reduceGame(state, { type: "END_TURN" }), /کارت فعلی/);
  assert.throws(() => reduceGame(state, { type: "MOVE_TO_NODE", payload: { nodeId: "local-market" } }), /کارت فعلی/);
  assert.equal(state.campaign.turn, 1);
});

test("declining a card consumes it without spending an action point", () => {
  const state = stateAtNode("supplier-lane", 105);
  const cardId = state.market.currentCard.id;
  const result = reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId, decision: "decline" } });
  assert.equal(result.state.market.currentCard, null);
  assert.equal(result.state.market.previousCardId, cardId);
  assert.equal(result.state.player.actionPoints, 1);
  const next = reduceGame(result.state, { type: "MOVE_TO_NODE", payload: { nodeId: "local-market" } }).state;
  assert.ok(next.market.currentCard);
  assert.notEqual(next.market.currentCard.id, cardId);
});

test("buy and investment cards exchange cash for a productive asset", () => {
  for (const [nodeId, type] of [["supplier-lane", "buy"], ["trade-hub", "invest"]]) {
    const seed = seedFor(nodeId, type);
    const state = stateAtNode(nodeId, seed, 500000);
    const card = state.market.currentCard;
    const result = reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId: card.id, decision: "accept" } });
    assert.equal(result.state.player.cashMinor, 500000 - card.costMinor);
    assert.equal(result.state.player.fixedAssetsMinor, card.costMinor);
    assert.equal(result.state.player.projects.length, 1);
    assert.equal(result.state.player.projects[0].sourceCardId, card.id);
    assert.equal(result.state.market.currentCard, null);
  }
});

test("expense cards cannot be declined", () => {
  const state = stateAtNode("workshop", seedFor("workshop", "expense"), 500000);
  const card = state.market.currentCard;
  assert.throws(() => reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId: card.id, decision: "decline" } }), /هزینه این کارت/);
});

test("expense card paid immediately reduces cash and equity", () => {
  const state = stateAtNode("workshop", seedFor("workshop", "expense"), 500000);
  const card = state.market.currentCard;
  const result = reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId: card.id, decision: "accept" } });
  assert.equal(result.state.player.cashMinor, 500000 - card.costMinor);
  assert.equal(result.state.player.equityMinor, 500000 - card.costMinor);
  assert.equal(result.state.player.operatingPayablesMinor, 0);
});

test("expense card can be deferred with a disclosed fee and due date", () => {
  const state = stateAtNode("workshop", seedFor("workshop", "expense"), 500000);
  const card = state.market.currentCard;
  const result = reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId: card.id, decision: "accept", defer: true } });
  const fee = Math.floor(card.costMinor * card.deferFeeBps / 10000);
  const payable = result.state.player.payableItems[0];
  assert.equal(payable.amountMinor, card.costMinor + fee);
  assert.equal(payable.dueTurn, 2);
  assert.equal(result.state.player.cashMinor, 500000);
  assert.equal(result.state.player.equityMinor, 500000 - card.costMinor - fee);
});

test("card effect values come from the canonical deck, not imported save data", () => {
  const state = stateAtNode("supplier-lane", 106);
  const card = state.market.currentCard;
  const canonical = drawCard(106, 0, null, "supplier-lane");
  state.market.currentCard.costMinor = 1;
  const result = reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId: card.id, decision: "accept" } });
  assert.equal(result.state.player.cashMinor, 500000 - canonical.costMinor);
});

test("invalid card resolution is atomic", () => {
  const state = stateAtNode("supplier-lane", 107);
  const before = structuredClone(state);
  assert.throws(() => reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId: "wrong", decision: "accept" } }), /missing or has changed/);
  assert.deepEqual(state, before);
});

test("all digital and property opportunity cards are connected to the playable deck", () => {
  const playable = new Map(CARD_DECK.map(card => [card.id, card]));
  assert.equal(DIGITAL_OPPORTUNITIES.length, 20);
  assert.equal(PROPERTY_ASSETS.length, 20);
  for (const item of [...DIGITAL_OPPORTUNITIES, ...PROPERTY_ASSETS]) {
    const card = playable.get(item.id);
    assert.ok(card, "missing playable card " + item.id);
    assert.ok(["buy", "invest"].includes(card.type));
    assert.ok(Number.isSafeInteger(card.costMinor) && card.costMinor > 0);
    assert.ok(Number.isSafeInteger(card.monthlyRevenueMinor) && card.monthlyRevenueMinor >= 0);
    assert.ok(Number.isSafeInteger(card.monthlyCostMinor) && card.monthlyCostMinor >= 0);
    assert.match(card.simulationBasis, /واحد فرضی بازی/);
    assert.ok(card.customer && card.validation && card.risks && card.chooseWhen && card.avoidWhen);
  }
  assert.equal(FINANCING_MODELS.length, 20);
});

test("playable digital and property cards retain the normal cash-to-asset settlement", () => {
  for (const item of [DIGITAL_OPPORTUNITIES[0], PROPERTY_ASSETS[0]]) {
    const card = CARD_DECK.find(entry => entry.id === item.id);
    const seed = seedFor(card.type === "buy" ? "supplier-lane" : "trade-hub", card.type);
    const nodeId = card.type === "buy" ? "supplier-lane" : "trade-hub";
    // Exercise the canonical card resolver directly, independent of random draw order.
    const state = createInitialGameState({ seed, cashMinor: 500000 });
    state.market.currentCard = { ...card };
    const result = reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId: card.id, decision: "accept" } });
    assert.equal(result.state.player.cashMinor, 500000 - card.costMinor);
    assert.equal(result.state.player.projects[0].sourceCardId, card.id);
  }
});
