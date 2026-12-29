import { createInitialGameState, reduceGame } from "../src/game-engine.js";

const HORIZON = 24;
const STARTING_CASH = 500000;
const TRADE_QUANTITY = 10;

function apply(state, type, payload = {}) {
  if (state.market.currentCard && type !== "RESOLVE_CARD") {
    const card = state.market.currentCard;
    const cash = state.player.cashMinor - state.player.reservedCashMinor;
    const canAfford = cash >= card.costMinor;
    const net = (card.monthlyRevenueMinor ?? 0) - (card.monthlyCostMinor ?? 0);
    const isTradeAction = ["MOVE_TO_NODE", "NEGOTIATE_CONTRACT", "BUY_INVENTORY", "SELL_INVENTORY"].includes(type);
    const acceptOpportunity = (card.type === "buy" || card.type === "invest") && canAfford && net > 0 && state.player.actionPoints > 0 && !isTradeAction;
    const deferExpense = card.type === "expense" && !canAfford;
    const resolved = reduceGame(state, {
      type: "RESOLVE_CARD",
      payload: {
        cardId: card.id,
        decision: card.type === "expense" || acceptOpportunity ? "accept" : "decline",
        defer: deferExpense
      }
    });
    state = resolved.state;
    if (type !== "END_TURN" && state.player.actionPoints < 1) return { state, events: resolved.events };
  }
  return reduceGame(state, { type, payload });
}
function endTurn(state) {
  return apply(state, "END_TURN").state;
}
function terminalCampaign(state) {
  return state.campaign.status !== "active";
}
function openReceivables(state) {
  return state.player.receivableItems.filter(item => item.status === "open");
}
function defaultedReceivables(state) {
  return state.player.receivableItems.filter(item => item.status === "defaulted" && (item.recoveryAttempts ?? 0) < 3);
}

function runProjectPolicy(state, policy) {
  const owned = new Set(state.player.projects.map(project => project.templateId));
  const nextProject = policy.projects.find(id => !owned.has(id));
  if (nextProject && state.player.actionPoints > 0) {
    try { state = apply(state, "ACQUIRE_PROJECT", { projectId: nextProject }).state; }
    catch (error) { if (!/insufficient available cash/.test(error.message)) throw error; }
  }
  const eligible = state.player.projects.find(project =>
    project.ownerDependencyBps > 4000 &&
    state.campaign.turn > project.startTurn &&
    state.player.cashMinor - state.player.reservedCashMinor >= project.systemizationCostMinor
  );
  if (eligible && state.player.actionPoints > 0) {
    state = apply(state, "SYSTEMIZE_PROJECT", { projectId: eligible.id }).state;
  }
  if (policy.repayDebt && state.player.actionPoints > 0 && state.player.interestPayableMinor > 0) {
    const principal = state.player.cashMinor > 350000
      ? Math.min(state.player.debtPrincipalMinor, 10000)
      : 0;
    state = apply(state, "PAY_DEBT", {
      principalMinor: principal,
      interestMinor: state.player.interestPayableMinor
    }).state;
  }
  return state;
}

function runTradePolicy(state, memory) {
  const p = state.player;
  if (memory.phase === "purchase") {
    if (state.map.currentNodeId === "local-market" && p.actionPoints > 0) {
      state = apply(state, "MOVE_TO_NODE", { nodeId: "supplier-lane" }).state;
    }
    if (state.map.currentNodeId === "supplier-lane" && p.actionPoints > 0) {
      const id = "buy-" + memory.cycle;
      state = apply(state, "NEGOTIATE_CONTRACT", {
        contractId: id, kind: "purchase", actorId: "supplierNorth",
        unitPriceMinor: 10000, quantity: TRADE_QUANTITY, paymentTermsTurns: memory.supplierCreditTerms ?? 0
      }).state;
      memory.purchaseId = id;
      memory.phase = "buy";
    }
  } else if (memory.phase === "buy") {
    if (p.actionPoints > 0) state = apply(state, "BUY_INVENTORY", { contractId: memory.purchaseId }).state;
    if (state.map.currentNodeId === "supplier-lane" && state.player.actionPoints > 0) {
      state = apply(state, "MOVE_TO_NODE", { nodeId: "local-market" }).state;
    }
    if (state.map.currentNodeId === "local-market") memory.phase = "sale";
  } else if (memory.phase === "sale") {
    if (state.map.currentNodeId === "local-market" && p.actionPoints > 0) {
      state = apply(state, "MOVE_TO_NODE", { nodeId: "customer-square" }).state;
    }
    if (state.map.currentNodeId === "customer-square" && state.player.actionPoints > 0) {
      const id = "sell-" + memory.cycle;
      state = apply(state, "NEGOTIATE_CONTRACT", {
        contractId: id, kind: "sale", actorId: "customerLocal",
        unitPriceMinor: 15000, quantity: TRADE_QUANTITY, paymentTermsTurns: 1
      }).state;
      memory.saleId = id;
      memory.phase = "sell";
    }
  } else if (memory.phase === "sell") {
    if (p.actionPoints > 0) {
      state = apply(state, "SELL_INVENTORY", {
        contractId: memory.saleId, cashReceivedMinor: memory.cashReceivedMinor ?? 50000
      }).state;
      memory.phase = "collect";
    }
  } else if (memory.phase === "collect") {
    const due = openReceivables(state).filter(item => item.dueTurn <= state.campaign.turn);
    if (due.length && p.actionPoints > 0) {
      state = apply(state, "COLLECT_RECEIVABLES").state;
    } else {
      const recoverable = defaultedReceivables(state);
      if (recoverable.length && state.player.actionPoints > 0) {
        state = apply(state, "RECOVER_BAD_DEBT", { receivableId: recoverable[0].id }).state;
      }
    }
    const duePayables = state.player.payableItems.filter(item => item.status === "open" && item.dueTurn <= state.campaign.turn);
    const duePayableMinor = duePayables.reduce((sum, item) => sum + item.amountMinor, 0);
    if (duePayables.length && state.player.actionPoints > 0 &&
        state.player.cashMinor - state.player.reservedCashMinor >= duePayableMinor) {
      state = apply(state, "PAY_SUPPLIER").state;
    }
    const stillOpen = openReceivables(state).length > 0;
    const stillRecoverable = defaultedReceivables(state).length > 0;
    if (!stillOpen && !stillRecoverable) {
      if (state.map.currentNodeId === "customer-square" && state.player.actionPoints > 0) {
        state = apply(state, "MOVE_TO_NODE", { nodeId: "local-market" }).state;
      }
      if (state.map.currentNodeId === "local-market") {
        memory.phase = "purchase";
        memory.cycle += 1;
      }
    }
  }
  return state;
}

const POLICIES = {
  cash_preserver: {
    description: "بدون سرمایه‌گذاری؛ حفظ وجه نقد",
    step: state => state
  },
  repair_systemize: {
    description: "خرید خدمات تعمیر و سیستم‌سازی زودهنگام",
    step: state => runProjectPolicy(state, { projects: ["repairService"] })
  },
  diversified_projects: {
    description: "خرید تدریجی خدمات دیجیتال، تعمیر و توزیع",
    step: state => runProjectPolicy(state, { projects: ["digitalService", "repairService", "wholesaleTrade"] })
  },
  leveraged_workshop: {
    description: "وام ۲۰۰هزار، خرید و سیستم‌سازی کارگاه، پرداخت بهره و بازپرداخت محدود",
    step: state => {
      if (!state.player.loans.length && state.player.actionPoints > 0) {
        state = apply(state, "TAKE_LOAN", { loanId: "growth-loan", amountMinor: 200000, rateBps: 150 }).state;
      }
      return runProjectPolicy(state, { projects: ["smallWorkshop"], repayDebt: true });
    }
  },
  trade_low_risk: {
    description: "چرخه خرید نقدی و فروش اعتباری با مشتری کم‌ریسک",
    setup: state => { state.market.actors.customerLocal.hiddenRisk = 20; return state; },
    step: (state, memory) => runTradePolicy(state, memory)
  },
  trade_base_risk: {
    description: "چرخه خرید نقدی و فروش اعتباری با ریسک پایه",
    setup: state => { state.market.actors.customerLocal.hiddenRisk = 55; return state; },
    step: (state, memory) => runTradePolicy(state, memory)
  },
  trade_high_risk: {
    description: "چرخه خرید نقدی و فروش اعتباری با مشتری پرریسک",
    setup: state => { state.market.actors.customerLocal.hiddenRisk = 90; return state; },
    step: (state, memory) => runTradePolicy(state, memory)
  },
  supplier_credit_stress: {
    description: "خرید اعتباری با سرمایه آغازین اندک و مشتری پرریسک؛ آزمون فشار بدهی تأمین‌کننده",
    startingCashMinor: 5000,
    setup: state => { state.market.actors.customerLocal.hiddenRisk = 90; return state; },
    step: (state, memory) => {
      memory.supplierCreditTerms = 2;
      memory.cashReceivedMinor = 0;
      return runTradePolicy(state, memory);
    }
  }
};

function summarizeRun(strategyId, seed) {
  const policy = POLICIES[strategyId];
  let state = createInitialGameState({ seed, cashMinor: policy.startingCashMinor ?? STARTING_CASH });
  if (policy.setup) state = policy.setup(state);
  const memory = { phase: "purchase", cycle: 1, purchaseId: null, saleId: null };
  while (state.campaign.turn <= HORIZON && !terminalCampaign(state)) {
    const beforeTurn = state.campaign.turn;
    state = policy.step(state, memory);
    if (state.campaign.status === "active" && state.campaign.turn === beforeTurn) {
      state = endTurn(state);
    }
  }
  const p = state.player;
  const openReceivableMinor = p.receivableItems.filter(x => x.status === "open").reduce((s, x) => s + x.amountMinor, 0);
  const writtenOffMinor = p.receivableItems.filter(x => x.status === "written-off").reduce((s, x) => s + x.amountMinor, 0);
  const defaultCount = p.receivableItems.filter(x => ["defaulted", "recovered", "written-off"].includes(x.status)).length;
  const delayCount = p.receivableItems.reduce((s, x) => s + (x.delayCount ?? 0), 0);
  const netWorthProxyMinor = p.cashMinor + p.inventoryMinor + p.fixedAssetsMinor +
    p.receivablesMinor - p.operatingPayablesMinor - p.debtPrincipalMinor -
    p.interestPayableMinor - p.badDebtMinor;
  return {
    strategy: strategyId, seed,
    survivedHorizon: state.campaign.status !== "failed" && state.campaign.turn > HORIZON,
    failed: state.campaign.status === "failed",
    turns: Math.min(HORIZON, state.campaign.turn - 1),
    cashMinor: p.cashMinor, debtMinor: p.debtPrincipalMinor,
    equityMinor: p.equityMinor, netWorthProxyMinor,
    receivablesMinor: p.receivablesMinor, openReceivableMinor,
    badDebtMinor: p.badDebtMinor, writtenOffMinor,
    defaults: defaultCount, delays: delayCount,
    recoveryAttempts: p.receivableItems.reduce((s, x) => s + (x.recoveryAttempts ?? 0), 0),
    projects: p.projects.length,
    systemizedProjects: p.projects.filter(x => x.systemized).length,
    tradeCycles: memory.cycle - 1
  };
}

function quantile(sorted, q) {
  if (!sorted.length) return null;
  const index = (sorted.length - 1) * q;
  const low = Math.floor(index), high = Math.ceil(index);
  if (low === high) return sorted[low];
  return Math.round(sorted[low] + (sorted[high] - sorted[low]) * (index - low));
}
function wilson(successes, total) {
  if (!total) return { low: null, high: null };
  const z = 1.96, phat = successes / total, den = 1 + z*z/total;
  const center = (phat + z*z/(2*total)) / den;
  const margin = z * Math.sqrt((phat*(1-phat) + z*z/(4*total))/total) / den;
  return { low: center-margin, high: center+margin };
}

export function runMonteCarlo({ runs = 1000, baseSeed = 100000 } = {}) {
  if (!Number.isSafeInteger(runs) || runs < 1 || runs > 100000) throw new RangeError("runs must be 1..100000");
  const results = [];
  for (const strategy of Object.keys(POLICIES)) {
    const samples = [];
    for (let i = 0; i < runs; i += 1) {
      const seed = (baseSeed + i * 7919) >>> 0;
      samples.push(summarizeRun(strategy, seed));
    }
    const cash = samples.map(x => x.cashMinor).sort((a,b) => a-b);
    const netWorth = samples.map(x => x.netWorthProxyMinor).sort((a,b) => a-b);
    const failures = samples.filter(x => x.failed).length;
    results.push({
      strategy, description: POLICIES[strategy].description, runs,
      horizonSurvivalRate: (runs-failures)/runs,
      survivalRate95CI: wilson(runs-failures, runs),
      failureRate: failures/runs,
      cashMinor: { mean: cash.reduce((s,x)=>s+x,0)/runs, p10: quantile(cash,.1), median: quantile(cash,.5), p90: quantile(cash,.9) },
      netWorthProxyMinor: { mean: netWorth.reduce((s,x)=>s+x,0)/runs, p10: quantile(netWorth,.1), median: quantile(netWorth,.5), p90: quantile(netWorth,.9) },
      meanDebtMinor: samples.reduce((s,x)=>s+x.debtMinor,0)/runs,
      meanDefaults: samples.reduce((s,x)=>s+x.defaults,0)/runs,
      meanDelays: samples.reduce((s,x)=>s+x.delays,0)/runs,
      meanRecoveryAttempts: samples.reduce((s,x)=>s+x.recoveryAttempts,0)/runs,
      meanTradeCycles: samples.reduce((s,x)=>s+x.tradeCycles,0)/runs,
      meanSystemizedProjects: samples.reduce((s,x)=>s+x.systemizedProjects,0)/runs
    });
  }
  return {
    model: "masir-sarvat-chapter-one-current-engine",
    horizonTurns: HORIZON,
    startingCashMinor: STARTING_CASH,
    campaignWinCondition: null,
    note: "The engine has no win/completion condition; horizon survival is not a win rate. Risk parameters are design assumptions, not real-world estimates.",
    results
  };
}

if (process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href) {
  const runs = Number(process.argv[2] ?? 1000);
  const report = runMonteCarlo({ runs });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}
