import { assertMinor, multiplyRatio, payDebt } from "./economy.js";
import { randomInt } from "./rng.js";
import { applyFinancingAction } from "./financing.js";

const CONTRACT_ACTIONS = new Set([
  "NEGOTIATE_CONTRACT", "BUY_INVENTORY", "SELL_INVENTORY",
  "COLLECT_RECEIVABLES", "RECOVER_BAD_DEBT", "PAY_SUPPLIER",
  "RESTRUCTURE_PAYABLE", "TAKE_LOAN", "PAY_DEBT"
]);

function positiveInteger(value, label) {
  if (!Number.isSafeInteger(value) || value <= 0) throw new TypeError(label + " must be a positive safe integer");
  return value;
}
function safeTotal(unitPriceMinor, quantity) {
  const total = unitPriceMinor * quantity;
  if (!Number.isSafeInteger(total)) throw new RangeError("contract total exceeds safe integer range");
  return total;
}
function requireNode(state, expected) {
  if (state.map.currentNodeId !== expected) throw new Error("action requires location: " + expected);
}
function spendAP(state) {
  if (state.player.actionPoints < 1) throw new Error("not enough action points");
  state.player.actionPoints -= 1;
}
function available(state) {
  return state.player.cashMinor - state.player.reservedCashMinor;
}
function recordJournal(state, entry) {
  state.history.journal.push({ turn: state.campaign.turn, ...entry });
}
function nextDealRoll(state) {
  const counter = state.rng.streams.deals;
  const roll = randomInt(state.campaign.seed, counter, 0, 99);
  state.rng.streams.deals += 1;
  return roll;
}
function ensureRisk(value) {
  if (!Number.isSafeInteger(value) || value < 0 || value > 100) throw new RangeError("counterparty risk must be between 0 and 100");
  return value;
}

export function applyTradeAction(state, action) {
  const financingEvents = applyFinancingAction(state, action);
  if (financingEvents) return financingEvents;
  if (!CONTRACT_ACTIONS.has(action.type)) return null;
  const p = action.payload ?? {};
  const events = [];
  const player = state.player;
  player.contracts ??= [];
  player.receivableItems ??= [];
  player.payableItems ??= [];
  player.badDebtMinor ??= 0;
  player.loans ??= [];
  player.interestPayableMinor ??= 0;
  player.distress ??= { status: "stable", arrearsTurns: 0 };

  switch (action.type) {
    case "NEGOTIATE_CONTRACT": {
      spendAP(state);
      const kind = p.kind;
      const expectedActor = kind === "purchase" ? "supplierNorth" : kind === "sale" ? "customerLocal" : null;
      const expectedNode = kind === "purchase" ? "supplier-lane" : kind === "sale" ? "customer-square" : null;
      if (!expectedActor || p.actorId !== expectedActor) throw new Error("contract kind and counterparty do not match");
      requireNode(state, expectedNode);
      const actor = state.market.actors[expectedActor];
      if (!actor) throw new Error("unknown counterparty");
      const unitPriceMinor = positiveInteger(p.unitPriceMinor, "unitPriceMinor");
      const quantity = positiveInteger(p.quantity, "quantity");
      const paymentTermsTurns = p.paymentTermsTurns ?? 0;
      if (!Number.isSafeInteger(paymentTermsTurns) || paymentTermsTurns < 0 || paymentTermsTurns > 6) {
        throw new RangeError("payment terms must be between 0 and 6 turns");
      }
      const totalMinor = safeTotal(unitPriceMinor, quantity);
      const id = p.contractId;
      if (typeof id !== "string" || !id.trim() || player.contracts.some(c => c.id === id)) {
        throw new Error("a unique contractId is required");
      }
      const contract = {
        id, kind, actorId: expectedActor, unitPriceMinor, quantity,
        totalMinor, paymentTermsTurns, createdTurn: state.campaign.turn,
        riskScoreAtNegotiation: actor.verified ? ensureRisk(actor.knownRisk) : null,
        status: "negotiated"
      };
      player.contracts.push(contract);
      events.push({ type: "contract-negotiated", contractId: id, kind, totalMinor, paymentTermsTurns, verifiedRisk: contract.riskScoreAtNegotiation });
      break;
    }
    case "BUY_INVENTORY": {
      spendAP(state);
      const contract = player.contracts.find(c => c.id === p.contractId && c.kind === "purchase" && c.status === "negotiated");
      if (!contract) throw new Error("negotiated purchase contract not found");
      if (contract.paymentTermsTurns === 0 && available(state) < contract.totalMinor) throw new Error("insufficient available cash for inventory purchase");
      if (contract.paymentTermsTurns === 0) player.cashMinor -= contract.totalMinor;
      else {
        const dueTurn = state.campaign.turn + contract.paymentTermsTurns;
        if (!Number.isSafeInteger(player.operatingPayablesMinor + contract.totalMinor)) throw new RangeError("supplier payable exceeds safe integer range");
        player.operatingPayablesMinor += contract.totalMinor;
        player.payableItems.push({ id: "payable-" + contract.id, contractId: contract.id, amountMinor: contract.totalMinor, dueTurn, status: "open", restructureCount: 0 });
      }
      if (!Number.isSafeInteger(player.inventoryMinor + contract.totalMinor)) throw new RangeError("inventory value exceeds safe integer range");
      player.inventoryMinor += contract.totalMinor;
      player.inventoryLots ??= [];
      player.inventoryLots.push({
        id: "lot-" + contract.id, quantity: contract.quantity,
        unitCostMinor: contract.unitPriceMinor, remainingQuantity: contract.quantity
      });
      contract.status = "fulfilled";
      contract.fulfilledTurn = state.campaign.turn;
      recordJournal(state, {
        type: "inventory-purchased", contractId: contract.id,
        debit: "inventory", credit: contract.paymentTermsTurns === 0 ? "cash" : "accounts-payable", amountMinor: contract.totalMinor
      });
      events.push({ type: "inventory-purchased", contractId: contract.id, quantity: contract.quantity, amountMinor: contract.totalMinor, paymentDueTurn: contract.paymentTermsTurns ? state.campaign.turn + contract.paymentTermsTurns : state.campaign.turn });
      break;
    }
    case "SELL_INVENTORY": {
      spendAP(state);
      const contract = player.contracts.find(c => c.id === p.contractId && c.kind === "sale" && c.status === "negotiated");
      if (!contract) throw new Error("negotiated sale contract not found");
      const quantity = p.quantity ?? contract.quantity;
      positiveInteger(quantity, "quantity");
      if (quantity !== contract.quantity) throw new RangeError("sale quantity must match the negotiated contract quantity");
      const cashReceivedMinor = p.cashReceivedMinor ?? 0;
      assertMinor(cashReceivedMinor, "cashReceivedMinor");
      const saleMinor = safeTotal(contract.unitPriceMinor, quantity);
      if (cashReceivedMinor > saleMinor) throw new RangeError("cash received exceeds sale value");
      const lots = player.inventoryLots ?? [];
      const availableQuantity = lots.reduce((sum, lot) => sum + lot.remainingQuantity, 0);
      if (quantity > availableQuantity) throw new Error("insufficient inventory quantity");
      let remaining = quantity;
      let costMinor = 0;
      for (const lot of lots) {
        if (!remaining) break;
        const used = Math.min(remaining, lot.remainingQuantity);
        const lotCost = safeTotal(lot.unitCostMinor, used);
        costMinor += lotCost;
        lot.remainingQuantity -= used;
        remaining -= used;
      }
      if (!Number.isSafeInteger(costMinor) || costMinor > player.inventoryMinor) throw new RangeError("invalid inventory cost allocation");
      const receivableMinor = saleMinor - cashReceivedMinor;
      const dueTurn = state.campaign.turn + contract.paymentTermsTurns;
      if (!Number.isSafeInteger(dueTurn)) throw new RangeError("receivable due turn overflow");
      if (!Number.isSafeInteger(player.cashMinor + cashReceivedMinor) ||
          !Number.isSafeInteger(player.receivablesMinor + receivableMinor) ||
          !Number.isSafeInteger((player.equityMinor ?? 0) + saleMinor - costMinor)) {
        throw new RangeError("sale exceeds safe integer range");
      }
      player.inventoryMinor -= costMinor;
      player.cashMinor += cashReceivedMinor;
      player.receivablesMinor += receivableMinor;
      player.equityMinor = (player.equityMinor ?? 0) + saleMinor - costMinor;
      if (receivableMinor) player.receivableItems.push({
        id: "receivable-" + contract.id, contractId: contract.id,
        actorId: contract.actorId, amountMinor: receivableMinor, dueTurn,
        status: "open", delayCount: 0, recoveryAttempts: 0
      });
      contract.status = "fulfilled";
      contract.fulfilledTurn = state.campaign.turn;
      contract.soldQuantity = quantity;
      recordJournal(state, {
        type: "inventory-sale", contractId: contract.id,
        debit: "cash-and-receivables", credit: "sales-revenue", amountMinor: saleMinor
      });
      recordJournal(state, {
        type: "inventory-cost", contractId: contract.id,
        debit: "cost-of-goods-sold", credit: "inventory", amountMinor: costMinor
      });
      events.push({
        type: "inventory-sold", contractId: contract.id, quantity,
        saleMinor, costMinor, grossProfitMinor: saleMinor - costMinor,
        cashReceivedMinor, receivableMinor, dueTurn
      });
      break;
    }
    case "COLLECT_RECEIVABLES": {
      spendAP(state);
      const due = player.receivableItems.filter(item => item.status === "open" && item.dueTurn <= state.campaign.turn);
      if (!due.length) throw new Error("no receivables are due for collection");
      let collectedMinor = 0;
      let defaultedMinor = 0;
      const outcomes = [];
      for (const item of due) {
        const contract = player.contracts.find(c => c.id === item.contractId);
        const actor = state.market.actors[item.actorId ?? contract?.actorId];
        if (!actor) throw new Error("receivable has no valid counterparty");
        const risk = ensureRisk(actor.hiddenRisk);
        const defaultChance = Math.floor(risk * 0.15);
        const delayChance = Math.min(55, 10 + Math.floor(risk * 0.35));
        const roll = nextDealRoll(state);
        if (roll < defaultChance) {
          item.status = "defaulted";
          item.defaultedTurn = state.campaign.turn;
          player.receivablesMinor -= item.amountMinor;
          player.badDebtMinor += item.amountMinor;
          player.equityMinor -= item.amountMinor;
          defaultedMinor += item.amountMinor;
          recordJournal(state, { type: "receivable-defaulted", debit: "bad-debt-expense", credit: "receivables", amountMinor: item.amountMinor });
          outcomes.push({ receivableId: item.id, outcome: "defaulted", amountMinor: item.amountMinor, risk, roll });
        } else if (roll < defaultChance + delayChance) {
          item.dueTurn += 1;
          item.delayCount = (item.delayCount ?? 0) + 1;
          outcomes.push({ receivableId: item.id, outcome: "delayed", nextDueTurn: item.dueTurn, risk, roll });
        } else {
          item.status = "collected";
          item.collectedTurn = state.campaign.turn;
          collectedMinor += item.amountMinor;
          outcomes.push({ receivableId: item.id, outcome: "collected", amountMinor: item.amountMinor, risk, roll });
        }
      }
      if (!Number.isSafeInteger(collectedMinor) || !Number.isSafeInteger(defaultedMinor) ||
          !Number.isSafeInteger(player.cashMinor + collectedMinor) || !Number.isSafeInteger(player.badDebtMinor)) {
        throw new RangeError("receivable settlement exceeds safe integer range");
      }
      player.receivablesMinor -= collectedMinor;
      player.cashMinor += collectedMinor;
      if (collectedMinor) recordJournal(state, { type: "receivable-collected", debit: "cash", credit: "receivables", amountMinor: collectedMinor });
      events.push({ type: "receivables-assessed", collectedMinor, defaultedMinor, outcomes });
      break;
    }
    case "RECOVER_BAD_DEBT": {
      spendAP(state);
      const item = player.receivableItems.find(entry => entry.id === p.receivableId && entry.status === "defaulted");
      if (!item) throw new Error("defaulted receivable not found");
      const actor = state.market.actors[item.actorId];
      if (!actor) throw new Error("defaulted receivable has no valid counterparty");
      const risk = ensureRisk(actor.hiddenRisk);
      const recoveryChance = Math.max(20, Math.min(70, 30 + Math.floor((100 - risk) * 0.4)));
      const roll = nextDealRoll(state);
      item.recoveryAttempts = (item.recoveryAttempts ?? 0) + 1;
      if (roll < recoveryChance) {
        const recoveredMinor = Math.max(1, Math.floor(item.amountMinor / 2));
        const actualRecoveredMinor = Math.min(item.amountMinor, recoveredMinor);
        if (!Number.isSafeInteger(player.cashMinor + actualRecoveredMinor) ||
            !Number.isSafeInteger(player.equityMinor + actualRecoveredMinor)) {
          throw new RangeError("debt recovery exceeds safe integer range");
        }
        item.amountMinor -= actualRecoveredMinor;
        player.badDebtMinor -= actualRecoveredMinor;
        player.cashMinor += actualRecoveredMinor;
        player.equityMinor += actualRecoveredMinor;
        if (item.amountMinor === 0) {
          item.status = "recovered";
          item.recoveredTurn = state.campaign.turn;
        }
        recordJournal(state, { type: "bad-debt-recovered", debit: "cash", credit: "bad-debt-recovery", amountMinor: actualRecoveredMinor });
        events.push({ type: "bad-debt-recovered", receivableId: item.id, amountMinor: actualRecoveredMinor, remainingMinor: item.amountMinor, roll, recoveryChance });
      } else {
        if (item.recoveryAttempts >= 3) {
          item.status = "written-off";
          player.badDebtMinor -= item.amountMinor;
          events.push({ type: "bad-debt-written-off", receivableId: item.id, amountMinor: item.amountMinor, attempts: item.recoveryAttempts, roll, recoveryChance });
        } else {
          events.push({ type: "bad-debt-recovery-failed", receivableId: item.id, attempts: item.recoveryAttempts, roll, recoveryChance });
        }
      }
      break;
    }
    case "PAY_SUPPLIER": {
      spendAP(state);
      const due = player.payableItems.filter(item => item.status === "open" && item.dueTurn <= state.campaign.turn);
      if (!due.length) throw new Error("no supplier payables are due");
      const amountMinor = due.reduce((sum, item) => sum + item.amountMinor, 0);
      if (!Number.isSafeInteger(amountMinor)) throw new RangeError("supplier payable total exceeds safe integer range");
      if (available(state) < amountMinor) throw new Error("insufficient available cash to pay supplier");
      player.cashMinor -= amountMinor;
      player.operatingPayablesMinor -= amountMinor;
      player.payableItems = player.payableItems.map(item => due.some(d => d.id === item.id) ? { ...item, status: "paid", paidTurn: state.campaign.turn } : item);
      recordJournal(state, { type: "supplier-payable-settled", debit: "accounts-payable", credit: "cash", amountMinor });
      player.distress = { status: "stable", arrearsTurns: 0 };
      events.push({ type: "supplier-payables-paid", amountMinor, count: due.length });
      break;
    }
    case "RESTRUCTURE_PAYABLE": {
      spendAP(state);
      const item = player.payableItems.find(entry => entry.id === p.payableId && entry.status === "open" && entry.dueTurn <= state.campaign.turn);
      if (!item) throw new Error("overdue supplier payable not found");
      const extraTurns = p.extraTurns ?? 2;
      if (!Number.isSafeInteger(extraTurns) || extraTurns < 1 || extraTurns > 3) throw new RangeError("restructure extension must be 1 to 3 turns");
      const feeMinor = Math.max(1, multiplyRatio(item.amountMinor, 500, 10000));
      const nextAmount = item.amountMinor + feeMinor;
      const nextDue = state.campaign.turn + extraTurns;
      if (![nextAmount, nextDue, player.operatingPayablesMinor + feeMinor].every(Number.isSafeInteger) ||
          !Number.isSafeInteger(player.equityMinor - feeMinor)) {
        throw new RangeError("payable restructuring exceeds safe integer range");
      }
      item.amountMinor = nextAmount;
      item.dueTurn = nextDue;
      item.restructureCount = (item.restructureCount ?? 0) + 1;
      item.lastRestructuredTurn = state.campaign.turn;
      player.operatingPayablesMinor += feeMinor;
      player.equityMinor -= feeMinor;
      player.distress = { status: "stable", arrearsTurns: 0 };
      recordJournal(state, { type: "supplier-payable-restructured", debit: "financing-expense", credit: "accounts-payable", amountMinor: feeMinor });
      events.push({ type: "supplier-payable-restructured", payableId: item.id, feeMinor, newAmountMinor: nextAmount, newDueTurn: nextDue });
      break;
    }
    case "TAKE_LOAN": {
      spendAP(state);
      const amountMinor = positiveInteger(p.amountMinor, "amountMinor");
      const rateBps = p.rateBps ?? 100;
      if (!Number.isSafeInteger(rateBps) || rateBps < 0 || rateBps > 5000) throw new RangeError("loan rate must be between 0 and 5000 basis points per turn");
      const id = p.loanId;
      if (typeof id !== "string" || !id.trim() || player.loans.some(loan => loan.id === id)) throw new Error("a unique loanId is required");
      if (!Number.isSafeInteger(player.cashMinor + amountMinor) || !Number.isSafeInteger(player.debtPrincipalMinor + amountMinor)) {
        throw new RangeError("loan exceeds safe integer range");
      }
      player.cashMinor += amountMinor;
      player.debtPrincipalMinor += amountMinor;
      player.loans.push({ id, principalMinor: amountMinor, rateBps, createdTurn: state.campaign.turn, status: "active" });
      recordJournal(state, { type: "loan-drawn", debit: "cash", credit: "debt-principal", amountMinor });
      events.push({ type: "loan-drawn", loanId: id, amountMinor, rateBps });
      break;
    }
    case "PAY_DEBT": {
      spendAP(state);
      const principalMinor = p.principalMinor ?? 0;
      const interestMinor = p.interestMinor ?? 0;
      assertMinor(principalMinor, "principalMinor");
      assertMinor(interestMinor, "interestMinor");
      if (principalMinor + interestMinor === 0) throw new RangeError("debt payment must be greater than zero");
      if (interestMinor > player.interestPayableMinor) throw new Error("interest payment exceeds accrued interest");
      const result = payDebt({
        cashMinor: player.cashMinor, debtPrincipalMinor: player.debtPrincipalMinor
      }, { principalMinor, interestMinor }, state.campaign.turn, "debt-payment-" + state.campaign.turn, "interest-payable");
      player.cashMinor = result.state.cashMinor;
      player.debtPrincipalMinor = result.state.debtPrincipalMinor;
      player.interestPayableMinor -= interestMinor;
      for (const loan of player.loans) {
        if (principalMinor <= 0) break;
        const paid = Math.min(principalMinor, loan.principalMinor);
        loan.principalMinor -= paid;
        if (loan.principalMinor === 0) loan.status = "repaid";
      }
      for (const entry of result.journal) recordJournal(state, entry);
      events.push({ type: "debt-paid", principalMinor, interestMinor, remainingPrincipalMinor: player.debtPrincipalMinor, remainingInterestMinor: player.interestPayableMinor });
      break;
    }
  }
  return events;
}

export function accrueLoanInterest(state) {
  const player = state.player;
  player.interestPayableMinor ??= 0;
  let accruedMinor = 0;
  for (const loan of player.loans ?? []) {
    if (loan.status !== "active" || loan.principalMinor <= 0 || loan.rateBps === 0) continue;
    const interest = multiplyRatio(loan.principalMinor, loan.rateBps, 10000);
    accruedMinor += interest;
    if (!Number.isSafeInteger(accruedMinor)) throw new RangeError("interest accrual exceeds safe integer range");
  }
  if (!Number.isSafeInteger(player.interestPayableMinor + accruedMinor)) throw new RangeError("interest balance exceeds safe integer range");
  const nextEquityMinor = (player.equityMinor ?? 0) - accruedMinor;
  if (!Number.isSafeInteger(nextEquityMinor)) throw new RangeError("interest expense exceeds safe integer range");
  player.interestPayableMinor += accruedMinor;
  player.equityMinor = nextEquityMinor;
  if (accruedMinor > 0) recordJournal(state, { type: "interest-accrued", debit: "interest-expense", credit: "interest-payable", amountMinor: accruedMinor });
  return accruedMinor;
}
