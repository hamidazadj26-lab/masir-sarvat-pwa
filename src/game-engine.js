import { normalizeSeed, randomInt } from "./rng.js";

export const ACTION_COSTS = Object.freeze({
  INSPECT_MARKET: 1,
  VERIFY_COUNTERPARTY: 1,
  MOVE_TO_NODE: 1,
  RESERVE_CASH: 0,
  END_TURN: 0
});

export const DEFAULT_NODES = Object.freeze({
  "local-market": { id: "local-market", title: "بازار محلی", links: ["supplier-lane", "customer-square"], sector: "general" },
  "supplier-lane": { id: "supplier-lane", title: "راسته تأمین‌کنندگان", links: ["local-market", "workshop"], sector: "supply" },
  "customer-square": { id: "customer-square", title: "میدان مشتریان", links: ["local-market", "trade-hub"], sector: "demand" },
  workshop: { id: "workshop", title: "کارگاه و عملیات", links: ["supplier-lane", "trade-hub"], sector: "operations" },
  "trade-hub": { id: "trade-hub", title: "مرکز مبادلات", links: ["customer-square", "workshop"], sector: "trade" }
});

export function createInitialGameState({ seed, roleId = "starter", cashMinor = 500000, nodes = DEFAULT_NODES } = {}) {
  const normalizedSeed = normalizeSeed(seed ?? 1);
  if (!Number.isSafeInteger(cashMinor) || cashMinor < 0) throw new TypeError("cashMinor must be a non-negative safe integer");
  const nodeMap = Object.fromEntries(Object.entries(nodes).map(([id, node]) => [id, { ...node, links: [...node.links] }]));
  if (!nodeMap["local-market"]) throw new TypeError("initial map must contain local-market");
  return {
    schemaVersion: 1,
    campaign: { seed: normalizedSeed, turn: 1, chapter: "foundation", status: "active" },
    player: {
      roleId, cashMinor, reservedCashMinor: 0, reputation: 0,
      actionPoints: 2, maxActionPoints: 2, debtPrincipalMinor: 0,
      receivablesMinor: 0, inventoryMinor: 0, fixedAssetsMinor: 0
    },
    market: {
      actors: {
        supplierNorth: { id: "supplierNorth", name: "تأمین‌کننده شمال", hiddenRisk: 35, knownRisk: null, verified: false },
        customerLocal: { id: "customerLocal", name: "مشتری محلی", hiddenRisk: 55, knownRisk: null, verified: false }
      },
      sectors: {
        general: { demand: 50, hiddenDemand: 50 },
        supply: { demand: 50, hiddenDemand: 50 },
        demand: { demand: 50, hiddenDemand: 50 },
        operations: { demand: 50, hiddenDemand: 50 },
        trade: { demand: 50, hiddenDemand: 50 }
      },
      activeEvents: [], eventQueue: []
    },
    map: { nodes: nodeMap, currentNodeId: "local-market", visitedNodeIds: ["local-market"], unlockedNodeIds: ["local-market"] },
    rng: { streams: { market: 0, events: 0, actors: 0, deals: 0 } },
    history: { actions: [], journal: [], reflections: [], outcomes: [] }
  };
}

function clone(value) {
  return structuredClone(value);
}

function assertActive(state) {
  if (state.campaign.status !== "active") throw new Error("campaign is not active");
}

function spendActionPoint(state, cost) {
  if (state.player.actionPoints < cost) throw new Error("not enough action points");
  state.player.actionPoints -= cost;
}

function recordAction(state, action, events) {
  state.history.actions.push({
    turn: state.campaign.turn,
    type: action.type,
    payload: clone(action.payload ?? {}),
    actionId: action.actionId ?? `turn-${state.campaign.turn}-action-${state.history.actions.length + 1}`
  });
  state.history.outcomes.push(...events.map((event) => ({ turn: state.campaign.turn, ...event })));
}

export function reduceGame(previousState, action) {
  if (!previousState || !action || typeof action.type !== "string") throw new TypeError("state and typed action are required");
  assertActive(previousState);
  const state = clone(previousState);
  const actionTurn = state.campaign.turn;
  const events = [];
  const payload = action.payload ?? {};

  switch (action.type) {
    case "INSPECT_MARKET": {
      const sectorId = payload.sectorId;
      const sector = state.market.sectors[sectorId];
      if (!sector) throw new Error("unknown market sector");
      spendActionPoint(state, ACTION_COSTS.INSPECT_MARKET);
      const low = Math.max(0, sector.hiddenDemand - 12);
      const high = Math.min(100, sector.hiddenDemand + 12);
      sector.revealedDemandRange = [low, high];
      events.push({ type: "market-inspected", sectorId, demandRange: [low, high] });
      break;
    }
    case "VERIFY_COUNTERPARTY": {
      const actorId = payload.actorId;
      if (!actorId || !state.market.actors?.[actorId]) throw new Error("unknown counterparty");
      spendActionPoint(state, ACTION_COSTS.VERIFY_COUNTERPARTY);
      const actor = state.market.actors[actorId];
      actor.verified = true;
      actor.knownRisk = actor.hiddenRisk;
      events.push({ type: "counterparty-verified", actorId, knownRisk: actor.knownRisk });
      break;
    }
    case "MOVE_TO_NODE": {
      const nodeId = payload.nodeId;
      const current = state.map.nodes[state.map.currentNodeId];
      if (!state.map.nodes[nodeId] || !current.links.includes(nodeId)) throw new Error("destination is not connected to current node");
      spendActionPoint(state, ACTION_COSTS.MOVE_TO_NODE);
      state.map.currentNodeId = nodeId;
      if (!state.map.visitedNodeIds.includes(nodeId)) state.map.visitedNodeIds.push(nodeId);
      if (!state.map.unlockedNodeIds.includes(nodeId)) state.map.unlockedNodeIds.push(nodeId);
      events.push({ type: "node-visited", nodeId });
      break;
    }
    case "RESERVE_CASH": {
      const amountMinor = payload.amountMinor;
      if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new TypeError("reserve amount must be a positive safe integer");
      const available = state.player.cashMinor - state.player.reservedCashMinor;
      if (amountMinor > available) throw new Error("insufficient available cash");
      state.player.reservedCashMinor += amountMinor;
      events.push({ type: "cash-reserved", amountMinor });
      break;
    }
    case "RELEASE_CASH": {
      const amountMinor = payload.amountMinor;
      if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > state.player.reservedCashMinor) {
        throw new Error("invalid reserved cash release");
      }
      state.player.reservedCashMinor -= amountMinor;
      events.push({ type: "cash-released", amountMinor });
      break;
    }
    case "END_TURN": {
      state.campaign.turn += 1;
      state.player.actionPoints = state.player.maxActionPoints;
      const streamCounter = state.rng.streams.events;
      const marketShift = randomInt(state.campaign.seed, streamCounter, -5, 5);
      state.rng.streams.events += 1;
      for (const sector of Object.values(state.market.sectors)) {
        sector.demand = Math.max(0, Math.min(100, sector.demand + marketShift));
      }
      events.push({ type: "turn-ended", marketShift });
      break;
    }
    default:
      throw new Error(`unsupported action: ${action.type}`);
  }

  recordAction(state, action, events);
  if (action.type === "END_TURN") state.history.actions[state.history.actions.length - 1].turn = actionTurn;
  return { state, events };
}

export function replayActions(initialState, actions) {
  return actions.reduce((state, action) => reduceGame(state, action).state, initialState);
}
