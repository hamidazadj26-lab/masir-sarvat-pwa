import test from "node:test";
import assert from "node:assert/strict";
import { createInitialGameState, reduceGame } from "../src/game-engine.js";

function seedFor(type) {
  for (let seed = 1; seed < 10000; seed += 1) {
    if (createInitialGameState({ seed }).market.currentCard.type === type) return seed;
  }
  throw new Error("could not find deterministic seed for " + type);
}

test("new campaign draws a deterministic card", () => {
  const a = createInitialGameState({ seed: 101 });
  const b = createInitialGameState({ seed: 101 });
  assert.deepEqual(a.market.currentCard, b.market.currentCard);
  assert.ok(["buy", "invest", "expense"].includes(a.market.currentCard.type));
});

test("turn cannot advance until the current card is resolved", () => {
  const state = createInitialGameState({ seed: 102 });
  assert.throws(() => reduceGame(state, { type: "END_TURN" }), /کارت تصمیم/);
  assert.equal(state.campaign.turn, 1);
});

test("declining a card consumes it without spending an action point", () => {
  const state = createInitialGameState({ seed: 103 });
  const cardId = state.market.currentCard.id;
  const result = reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId, decision: "decline" } });
  assert.equal(result.state.market.currentCard, null);
  assert.equal(result.state.market.previousCardId, cardId);
  assert.equal(result.state.player.actionPoints, 2);
  const next = reduceGame(result.state, { type: "END_TURN" }).state;
  assert.ok(next.market.currentCard);
  assert.notEqual(next.market.currentCard.id, cardId);
});

test("buy and investment cards exchange cash for a productive asset", () => {
  for (const type of ["buy", "invest"]) {
    const state = createInitialGameState({ seed: seedFor(type), cashMinor: 500000 });
    const card = state.market.currentCard;
    const result = reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId: card.id, decision: "accept" } });
    assert.equal(result.state.player.cashMinor, 500000 - card.costMinor);
    assert.equal(result.state.player.fixedAssetsMinor, card.costMinor);
    assert.equal(result.state.player.projects.length, 1);
    assert.equal(result.state.player.projects[0].sourceCardId, card.id);
    assert.equal(result.state.market.currentCard, null);
  }
});

test("expense card paid immediately reduces cash and equity", () => {
  const state = createInitialGameState({ seed: seedFor("expense"), cashMinor: 500000 });
  const card = state.market.currentCard;
  const result = reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId: card.id, decision: "accept" } });
  assert.equal(result.state.player.cashMinor, 500000 - card.costMinor);
  assert.equal(result.state.player.equityMinor, 500000 - card.costMinor);
  assert.equal(result.state.player.operatingPayablesMinor, 0);
});

test("expense card can be deferred with a disclosed fee and due date", () => {
  const state = createInitialGameState({ seed: seedFor("expense"), cashMinor: 500000 });
  const card = state.market.currentCard;
  const result = reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId: card.id, decision: "accept", defer: true } });
  const fee = Math.floor(card.costMinor * card.deferFeeBps / 10000);
  const payable = result.state.player.payableItems[0];
  assert.equal(payable.amountMinor, card.costMinor + fee);
  assert.equal(payable.dueTurn, 2);
  assert.equal(result.state.player.cashMinor, 500000);
  assert.equal(result.state.player.equityMinor, 500000 - card.costMinor - fee);
});

test("card resolution is deterministic and invalid resolution is atomic", () => {
  const state = createInitialGameState({ seed: 104 });
  const before = structuredClone(state);
  assert.throws(() => reduceGame(state, { type: "RESOLVE_CARD", payload: { cardId: "wrong", decision: "accept" } }), /missing or has changed/);
  assert.deepEqual(state, before);
});
