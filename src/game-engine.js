import { normalizeSeed, randomInt } from "./rng.js";
import { multiplyRatio } from "./economy.js";
import { applyTradeAction, accrueLoanInterest } from "./trade-cycle.js";
import { CARD_DECK, drawCard } from "./cards.js";

export const ACTION_COSTS = Object.freeze({
  INSPECT_MARKET: 1,
  VERIFY_COUNTERPARTY: 1,
  MOVE_TO_NODE: 1,
  ACQUIRE_PROJECT: 1,
  SYSTEMIZE_PROJECT: 1,
  RESOLVE_CARD: 1,
  RESERVE_CASH: 0,
  END_TURN: 0
});

export const PROJECT_CATALOG = Object.freeze({
  repairService: Object.freeze({
    id: "repairService", title: "خدمات تعمیر و نگهداری", sectorId: "operations",
    entryCostMinor: 90000, monthlyRevenueMinor: 28000, monthlyCostMinor: 9000,
    systemizationCostMinor: 18000, description: "قرارداد خدمات دوره‌ای با مشتریان محلی."
  }),
  wholesaleTrade: Object.freeze({
    id: "wholesaleTrade", title: "توزیع کالای پرتقاضا", sectorId: "trade",
    entryCostMinor: 140000, monthlyRevenueMinor: 42000, monthlyCostMinor: 26000,
    systemizationCostMinor: 22000, description: "خرید و توزیع با نیاز به سرمایه در گردش."
  }),
  smallWorkshop: Object.freeze({
    id: "smallWorkshop", title: "کارگاه تولید کوچک", sectorId: "supply",
    entryCostMinor: 180000, monthlyRevenueMinor: 56000, monthlyCostMinor: 33000,
    systemizationCostMinor: 30000, description: "تولید محدود با ظرفیت و هزینه عملیاتی."
  }),
  digitalService: Object.freeze({
    id: "digitalService", title: "خدمات تخصصی قراردادی", sectorId: "general",
    entryCostMinor: 60000, monthlyRevenueMinor: 22000, monthlyCostMinor: 5000,
    systemizationCostMinor: 14000, description: "خدمت تخصصی با امکان مستندسازی و واگذاری."
  })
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
      receivablesMinor: 0, inventoryMinor: 0, fixedAssetsMinor: 0,
      operatingPayablesMinor: 0, projects: [], equityMinor: cashMinor,
      contracts: [], receivableItems: [], inventoryLots: [], payableItems: [], loans: [], interestPayableMinor: 0,
      badDebtMinor: 0, distress: { status: "stable", arrearsTurns: 0 }
    },
    market: {
      actors: {
        supplierNorth: { id: "supplierNorth", name: "تأمین‌کننده شمال", hiddenRisk: 35, knownRisk: null, verified: false },
        customerLocal: { id: "customerLocal", name: "مشتری محلی", hiddenRisk: 55, knownRisk: null, verified: false }
      },
      currentCard: null,
      previousCardId: null,
      sectors: Object.fromEntries(
        ["general", "supply", "demand", "operations", "trade"].map((id, index) => [
          id,
          { demand: 50, hiddenDemand: randomInt(normalizedSeed, index, 35, 65) }
        ])
      ),
      activeEvents: [], eventQueue: []
    },
    map: { nodes: nodeMap, currentNodeId: "local-market", visitedNodeIds: ["local-market"], unlockedNodeIds: ["local-market"] },
    rng: { streams: { market: 0, events: 0, actors: 0, deals: 0, cards: 0 } },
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

function availableCash(state) {
  return state.player.cashMinor - state.player.reservedCashMinor;
}

function settleProjects(state, turn, events) {
  const player = state.player;
  for (const project of player.projects) {
    if (project.status !== "active" || project.startTurn >= turn) continue;
    const netMinor = project.monthlyRevenueMinor - project.monthlyCostMinor;
    const nextEquityMinor = (player.equityMinor ?? 0) + netMinor;
    if (!Number.isSafeInteger(nextEquityMinor)) throw new RangeError("project settlement equity exceeds safe integer range");

    let cashDeltaMinor = netMinor;
    let payableCreatedMinor = 0;
    if (netMinor < 0) {
      const payableNow = Math.max(0, Math.min(availableCash(state), -netMinor));
      player.cashMinor -= payableNow;
      payableCreatedMinor = -netMinor - payableNow;
      if (payableCreatedMinor > 0) {
        const nextPayables = player.operatingPayablesMinor + payableCreatedMinor;
        const dueTurn = turn + 1;
        if (!Number.isSafeInteger(nextPayables) || !Number.isSafeInteger(dueTurn)) {
          throw new RangeError("project operating payable exceeds safe integer range");
        }
        player.operatingPayablesMinor = nextPayables;
        player.payableItems ??= [];
        const payableId = "payable-project-" + project.id + "-" + turn;
        if (player.payableItems.some(item => item.id === payableId)) {
          throw new Error("duplicate project operating payable");
        }
        player.payableItems.push({
          id: payableId,
          projectId: project.id,
          amountMinor: payableCreatedMinor,
          dueTurn,
          status: "open",
          restructureCount: 0,
          source: "project-operating-shortfall"
        });
        events.push({
          type: "project-operating-shortfall",
          projectId: project.id,
          payableId,
          payableCreatedMinor,
          dueTurn
        });
      }
      cashDeltaMinor = -payableNow;
    } else {
      const nextCashMinor = player.cashMinor + netMinor;
      if (!Number.isSafeInteger(nextCashMinor)) throw new RangeError("project settlement cash exceeds safe integer range");
      player.cashMinor = nextCashMinor;
    }

    player.equityMinor = nextEquityMinor;
    state.history.journal ??= [];
    if (netMinor > 0) {
      state.history.journal.push({ turn, type: "project-monthly-net-income", debit: "cash", credit: "project-operating-income", amountMinor: netMinor });
    } else if (netMinor < 0) {
      const expenseMinor = -netMinor;
      const paidMinor = expenseMinor - payableCreatedMinor;
      if (paidMinor > 0) state.history.journal.push({ turn, type: "project-operating-expense", debit: "project-operating-expense", credit: "cash", amountMinor: paidMinor });
      if (payableCreatedMinor > 0) state.history.journal.push({ turn, type: "project-operating-expense", debit: "project-operating-expense", credit: "accounts-payable", amountMinor: payableCreatedMinor });
    }
    const activeMinor = netMinor > 0
      ? multiplyRatio(netMinor, project.ownerDependencyBps, 10000)
      : 0;
    const passiveMinor = netMinor > 0 ? netMinor - activeMinor : 0;
    project.turnsActive += 1;
    project.lastSettledTurn = turn;
    events.push({
      type: "project-monthly-settlement",
      projectId: project.id,
      netMinor,
      cashDeltaMinor,
      activeMinor,
      passiveMinor,
      ownerDependencyBps: project.ownerDependencyBps
    });
  }
}

function assessSupplierDistress(state, turn, events) {
  const player = state.player;
  player.distress ??= { status: "stable", arrearsTurns: 0 };
  const due = (player.payableItems ?? []).filter(item => item.status === "open" && item.dueTurn <= turn);
  const dueMinor = due.reduce((sum, item) => sum + item.amountMinor, 0);
  if (!Number.isSafeInteger(dueMinor)) throw new RangeError("due supplier payable total exceeds safe integer range");
  const available = player.cashMinor - player.reservedCashMinor;
  if (dueMinor > available) {
    player.distress.arrearsTurns += 1;
    player.distress.status = player.distress.arrearsTurns >= 2 ? "critical" : "warning";
    events.push({
      type: "supplier-arrears",
      dueMinor,
      availableCashMinor: available,
      arrearsTurns: player.distress.arrearsTurns,
      status: player.distress.status
    });
    if (player.distress.arrearsTurns >= 3) {
      state.campaign.status = "failed";
      state.campaign.failureReason = "supplier-arrears";
      events.push({ type: "campaign-failed", reason: "supplier-arrears", dueMinor, availableCashMinor: available });
    }
  } else if (due.length === 0) {
    player.distress = { status: "stable", arrearsTurns: 0 };
  } else {
    player.distress = { status: "warning", arrearsTurns: 0 };
  }
}

function recordAction(state, action, events, turn = state.campaign.turn) {
  state.history.actions.push({
    turn,
    type: action.type,
    payload: clone(action.payload ?? {}),
    actionId: action.actionId ?? `turn-${state.campaign.turn}-action-${state.history.actions.length + 1}`
  });
  state.history.outcomes.push(...events.map((event) => ({ turn, ...event })));
}

export function reduceGame(previousState, action) {
  if (!previousState || !action || typeof action.type !== "string") throw new TypeError("state and typed action are required");
  assertActive(previousState);
  const state = clone(previousState);
  const actionTurn = state.campaign.turn;
  const events = [];
  const payload = action.payload ?? {};
  if (state.market.currentCard && action.type !== "RESOLVE_CARD") throw new Error("ابتدا کارت فعلی را بپذیرید یا رد کنید.");
  const tradeEvents = applyTradeAction(state, action);
  if (tradeEvents) {
    recordAction(state, action, tradeEvents, actionTurn);
    return { state, events: tradeEvents };
  }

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
      if (state.market.currentCard) throw new Error("ابتدا کارت فعلی را بپذیرید یا رد کنید.");
      const nodeId = payload.nodeId;
      const current = state.map.nodes[state.map.currentNodeId];
      if (!state.map.nodes[nodeId] || !current.links.includes(nodeId)) throw new Error("destination is not connected to current node");
      spendActionPoint(state, ACTION_COSTS.MOVE_TO_NODE);
      state.map.currentNodeId = nodeId;
      if (!state.map.visitedNodeIds.includes(nodeId)) state.map.visitedNodeIds.push(nodeId);
      if (!state.map.unlockedNodeIds.includes(nodeId)) state.map.unlockedNodeIds.push(nodeId);
      events.push({ type: "node-visited", nodeId });
      const cardCounter = state.rng.streams.cards ?? 0;
      state.market.currentCard = drawCard(state.campaign.seed, cardCounter, state.market.previousCardId, nodeId);
      state.rng.streams.cards = cardCounter + 1;
      events.push({ type: "card-drawn", cardId: state.market.currentCard.id, cardType: state.market.currentCard.type, title: state.market.currentCard.title, nodeId });
      break;
    }
    case "ACQUIRE_PROJECT": {
      const template = PROJECT_CATALOG[payload.projectId];
      if (!template) throw new Error("unknown project opportunity");
      if (state.player.projects.some((project) => project.templateId === template.id)) {
        throw new Error("project already acquired");
      }
      spendActionPoint(state, ACTION_COSTS.ACQUIRE_PROJECT);
      if (availableCash(state) < template.entryCostMinor) throw new Error("insufficient available cash");
      state.player.cashMinor -= template.entryCostMinor;
      state.player.fixedAssetsMinor += template.entryCostMinor;
      state.player.projects.push({
        id: "project-" + template.id + "-" + state.campaign.turn,
        templateId: template.id,
        title: template.title,
        sectorId: template.sectorId,
        status: "active",
        startTurn: state.campaign.turn,
        turnsActive: 0,
        monthlyRevenueMinor: template.monthlyRevenueMinor,
        monthlyCostMinor: template.monthlyCostMinor,
        systemizationCostMinor: template.systemizationCostMinor,
        ownerDependencyBps: 10000,
        lastSettledTurn: null
      });
      events.push({ type: "project-acquired", projectId: template.id, entryCostMinor: template.entryCostMinor });
      break;
    }
    case "SYSTEMIZE_PROJECT": {
      const project = state.player.projects.find((item) => item.id === payload.projectId && item.status === "active");
      if (!project) throw new Error("active project not found");
      if (project.ownerDependencyBps <= 4000) throw new Error("project is already systemized");
      if (state.campaign.turn <= project.startTurn) throw new Error("project must operate for one turn before systemization");
      spendActionPoint(state, ACTION_COSTS.SYSTEMIZE_PROJECT);
      if (availableCash(state) < project.systemizationCostMinor) throw new Error("insufficient available cash");
      const nextEquityMinor = (state.player.equityMinor ?? 0) - project.systemizationCostMinor;
      if (!Number.isSafeInteger(nextEquityMinor)) throw new RangeError("systemization equity exceeds safe integer range");
      state.player.cashMinor -= project.systemizationCostMinor;
      state.player.equityMinor = nextEquityMinor;
      state.history.journal.push({ turn: state.campaign.turn, type: "project-systemization-expense", debit: "systemization-expense", credit: "cash", amountMinor: project.systemizationCostMinor });
      project.ownerDependencyBps = 4000;
      project.systemized = true;
      events.push({
        type: "project-systemized",
        projectId: project.id,
        costMinor: project.systemizationCostMinor,
        ownerDependencyBps: project.ownerDependencyBps
      });
      break;
    }
    case "RESOLVE_CARD": {
      const savedCard = state.market.currentCard;
      if (!savedCard || savedCard.id !== payload.cardId) throw new Error("current card is missing or has changed");
      const card = CARD_DECK.find(item => item.id === savedCard.id);
      if (!card) throw new Error("current card is not part of the official deck");
      const decision = payload.decision;
      if (decision === "decline") {
        if (card.type === "expense") throw new Error("هزینه این کارت باید پرداخت یا با کارمزد به تعویق انداخته شود.");
        state.market.previousCardId = card.id;
        state.market.currentCard = null;
        events.push({ type: "card-declined", cardId: card.id, title: card.title });
        break;
      }
      if (decision !== "accept") throw new Error("unsupported card decision");
      spendActionPoint(state, ACTION_COSTS.RESOLVE_CARD);
      const player = state.player;
      if (card.type === "buy" || card.type === "invest") {
        if (availableCash(state) < card.costMinor) throw new Error("برای پذیرش این فرصت، نقدینگی آزاد کافی نیست.");
        const nextFixed = player.fixedAssetsMinor + card.costMinor;
        if (![nextFixed, player.cashMinor - card.costMinor].every(Number.isSafeInteger)) throw new RangeError("card purchase exceeds safe integer range");
        player.cashMinor -= card.costMinor;
        player.fixedAssetsMinor = nextFixed;
        const projectId = "card-project-" + card.id + "-" + state.campaign.turn;
        player.projects.push({
          id: projectId, templateId: "card:" + card.id, title: card.title,
          sectorId: card.sectorId, status: "active", startTurn: state.campaign.turn,
          turnsActive: 0, monthlyRevenueMinor: card.monthlyRevenueMinor,
          monthlyCostMinor: card.monthlyCostMinor,
          systemizationCostMinor: card.systemizationCostMinor,
          ownerDependencyBps: 10000, lastSettledTurn: null, sourceCardId: card.id
        });
        state.history.journal.push({ turn: state.campaign.turn, type: "card-asset-acquired", debit: "productive-assets", credit: "cash", amountMinor: card.costMinor, cardId: card.id });
        events.push({ type: "card-opportunity-accepted", cardId: card.id, projectId, costMinor: card.costMinor, monthlyNetMinor: card.monthlyRevenueMinor - card.monthlyCostMinor });
      } else if (card.type === "expense") {
        const defer = payload.defer === true;
        const feeMinor = defer ? multiplyRatio(card.costMinor, card.deferFeeBps, 10000) : 0;
        const totalMinor = card.costMinor + feeMinor;
        if (!Number.isSafeInteger(totalMinor)) throw new RangeError("card expense exceeds safe integer range");
        if (!defer && availableCash(state) < totalMinor) throw new Error("نقدینگی کافی نیست؛ گزینه تعویق را انتخاب کنید.");
        if (defer) {
          const dueTurn = state.campaign.turn + 1;
          player.operatingPayablesMinor += totalMinor;
          player.payableItems.push({ id: "payable-card-" + card.id + "-" + state.campaign.turn, amountMinor: totalMinor, dueTurn, status: "open", restructureCount: 0, source: "expense-card" });
          state.history.journal.push({ turn: state.campaign.turn, type: "card-expense-deferred", debit: "operating-expense", credit: "accounts-payable", amountMinor: totalMinor, cardId: card.id });
        } else {
          player.cashMinor -= totalMinor;
          state.history.journal.push({ turn: state.campaign.turn, type: "card-expense-paid", debit: "operating-expense", credit: "cash", amountMinor: totalMinor, cardId: card.id });
        }
        player.equityMinor -= totalMinor;
        events.push({ type: "card-expense-resolved", cardId: card.id, amountMinor: card.costMinor, feeMinor, deferred: defer, dueTurn: defer ? state.campaign.turn + 1 : null });
      } else {
        throw new Error("unknown card type");
      }
      state.market.previousCardId = card.id;
      state.market.currentCard = null;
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
      if (state.market.currentCard) throw new Error("ابتدا کارت تصمیم این دور را بپذیرید یا رد کنید.");
      settleProjects(state, actionTurn, events);
      const interestAccruedMinor = accrueLoanInterest(state);
      if (interestAccruedMinor > 0) events.push({ type: "loan-interest-accrued", amountMinor: interestAccruedMinor });
      assessSupplierDistress(state, actionTurn, events);
      state.campaign.turn += 1;
      state.player.actionPoints = state.player.maxActionPoints;
      const shifts = {};
      for (const [sectorId, sector] of Object.entries(state.market.sectors)) {
        const streamCounter = state.rng.streams.events;
        const shift = randomInt(state.campaign.seed, streamCounter, -5, 5);
        state.rng.streams.events += 1;
        sector.demand = Math.max(0, Math.min(100, sector.demand + shift));
        shifts[sectorId] = shift;
      }
      events.push({ type: "turn-ended", marketShifts: shifts });
      break;
    }
    default:
      throw new Error(`unsupported action: ${action.type}`);
  }

  recordAction(state, action, events, actionTurn);
  return { state, events };
}

export function replayActions(initialState, actions) {
  return actions.reduce((state, action) => reduceGame(state, action).state, initialState);
}
