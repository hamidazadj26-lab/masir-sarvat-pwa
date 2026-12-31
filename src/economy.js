// Pure financial primitives for Masir Sarvat.
// All amounts are non-negative safe integers in the smallest internal currency unit.
// UI conversion (displayed million toman <-> minor unit) belongs outside this module.

export function assertMinor(value, label = "amount") {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`${label} must be a non-negative safe integer`);
  }
  return value;
}

export function toMinor(displayAmount, minorUnitsPerDisplayUnit = 1000) {
  if (!Number.isFinite(displayAmount) || displayAmount < 0) {
    throw new TypeError("displayAmount must be a finite non-negative number");
  }
  assertMinor(minorUnitsPerDisplayUnit, "minorUnitsPerDisplayUnit");
  if (minorUnitsPerDisplayUnit === 0) throw new RangeError("scale must be greater than zero");
  const value = Math.round(displayAmount * minorUnitsPerDisplayUnit);
  return assertMinor(value, "converted amount");
}

export function fromMinor(amountMinor, minorUnitsPerDisplayUnit = 1000) {
  assertMinor(amountMinor);
  assertMinor(minorUnitsPerDisplayUnit, "minorUnitsPerDisplayUnit");
  if (minorUnitsPerDisplayUnit === 0) throw new RangeError("scale must be greater than zero");
  return amountMinor / minorUnitsPerDisplayUnit;
}

// Integer ratio multiplication with deterministic half-up rounding.
export function multiplyRatio(amountMinor, numerator, denominator) {
  assertMinor(amountMinor);
  assertMinor(numerator, "numerator");
  assertMinor(denominator, "denominator");
  if (denominator === 0) throw new RangeError("denominator must be greater than zero");
  const n = BigInt(amountMinor) * BigInt(numerator);
  const d = BigInt(denominator);
  const rounded = (n * 2n + d) / (2n * d);
  const result = Number(rounded);
  return assertMinor(result, "ratio result");
}

export function createJournalEntry({ id, turn, debit, credit, amountMinor, source }) {
  if (!id || !debit || !credit || debit === credit || !source) {
    throw new TypeError("journal entry requires id, distinct debit/credit accounts, and source");
  }
  if (!Number.isSafeInteger(turn) || turn < 0) throw new TypeError("turn must be a non-negative integer");
  assertMinor(amountMinor);
  if (amountMinor === 0) throw new RangeError("journal amount must be greater than zero");
  return Object.freeze({ id, turn, debit, credit, amountMinor, source });
}

export function assertJournalBalanced(entries) {
  if (!Array.isArray(entries)) throw new TypeError("entries must be an array");
  return entries.map((entry) => {
    if (!entry || !entry.debit || !entry.credit || entry.debit === entry.credit) {
      throw new TypeError("invalid journal entry");
    }
    assertMinor(entry.amountMinor);
    if (entry.amountMinor === 0) throw new RangeError("journal amount must be greater than zero");
    return entry;
  });
}

export function purchaseInventory(state, amountMinor, turn, id = "inventory-purchase") {
  assertMinor(amountMinor);
  assertMinor(state.cashMinor, "cashMinor");
  assertMinor(state.inventoryMinor, "inventoryMinor");
  if (state.cashMinor < amountMinor) throw new RangeError("insufficient cash");
  if (amountMinor === 0) throw new RangeError("purchase amount must be greater than zero");
  return {
    state: {
      ...state,
      cashMinor: state.cashMinor - amountMinor,
      inventoryMinor: state.inventoryMinor + amountMinor
    },
    journal: [createJournalEntry({
      id, turn, debit: "inventory", credit: "cash", amountMinor, source: "inventory-purchase"
    })]
  };
}

export function sellInventory(state, { costMinor, saleMinor, cashReceivedMinor }, turn, id = "inventory-sale") {
  assertMinor(state.cashMinor, "cashMinor");
  assertMinor(state.inventoryMinor, "inventoryMinor");
  assertMinor(state.receivablesMinor, "receivablesMinor");
  assertMinor(costMinor, "costMinor");
  assertMinor(saleMinor, "saleMinor");
  assertMinor(cashReceivedMinor, "cashReceivedMinor");
  if (costMinor === 0 || saleMinor === 0) throw new RangeError("sale and cost must be greater than zero");
  if (costMinor > state.inventoryMinor) throw new RangeError("insufficient inventory");
  if (cashReceivedMinor > saleMinor) throw new RangeError("cash received cannot exceed sale value");
  const receivableMinor = saleMinor - cashReceivedMinor;
  const journal = [
    ...(cashReceivedMinor ? [createJournalEntry({ id: `${id}-cash`, turn, debit: "cash", credit: "sales-revenue", amountMinor: cashReceivedMinor, source: "inventory-sale" })] : []),
    ...(receivableMinor ? [createJournalEntry({ id: `${id}-receivable`, turn, debit: "receivables", credit: "sales-revenue", amountMinor: receivableMinor, source: "inventory-sale" })] : []),
    createJournalEntry({ id: `${id}-cogs`, turn, debit: "cost-of-goods-sold", credit: "inventory", amountMinor: costMinor, source: "inventory-cost" })
  ];
  return {
    state: {
      ...state,
      cashMinor: state.cashMinor + cashReceivedMinor,
      inventoryMinor: state.inventoryMinor - costMinor,
      receivablesMinor: state.receivablesMinor + receivableMinor
    },
    receivableCreatedMinor: receivableMinor,
    grossProfitMinor: saleMinor - costMinor,
    journal: assertJournalBalanced(journal)
  };
}

export function collectReceivable(state, amountMinor, turn, id = "receivable-collection") {
  assertMinor(state.cashMinor, "cashMinor");
  assertMinor(state.receivablesMinor, "receivablesMinor");
  assertMinor(amountMinor);
  if (amountMinor === 0) throw new RangeError("collection must be greater than zero");
  if (amountMinor > state.receivablesMinor) throw new RangeError("collection exceeds receivables");
  return {
    state: {
      ...state,
      cashMinor: state.cashMinor + amountMinor,
      receivablesMinor: state.receivablesMinor - amountMinor
    },
    journal: [createJournalEntry({
      id, turn, debit: "cash", credit: "receivables", amountMinor, source: "receivable-collection"
    })]
  };
}

export function payDebt(state, { principalMinor, interestMinor }, turn, id = "debt-payment", interestDebitAccount = "interest-expense") {
  assertMinor(state.cashMinor, "cashMinor");
  assertMinor(state.debtPrincipalMinor, "debtPrincipalMinor");
  assertMinor(principalMinor, "principalMinor");
  assertMinor(interestMinor, "interestMinor");
  if (principalMinor + interestMinor > state.cashMinor) throw new RangeError("insufficient cash for debt payment");
  if (principalMinor > state.debtPrincipalMinor) throw new RangeError("principal payment exceeds outstanding debt");
  if (principalMinor + interestMinor === 0) throw new RangeError("payment must be greater than zero");
  return {
    state: {
      ...state,
      cashMinor: state.cashMinor - principalMinor - interestMinor,
      debtPrincipalMinor: state.debtPrincipalMinor - principalMinor
    },
    journal: [
      ...(principalMinor ? [createJournalEntry({ id: `${id}-principal`, turn, debit: "debt-principal", credit: "cash", amountMinor: principalMinor, source: "principal-repayment" })] : []),
      ...(interestMinor ? [createJournalEntry({ id: `${id}-interest`, turn, debit: interestDebitAccount, credit: "cash", amountMinor: interestMinor, source: "interest-payment" })] : [])
    ]
  };
}

export function calculateBalanceSheet(state) {
  const assetKeys = ["cashMinor", "fixedAssetsMinor", "inventoryMinor", "receivablesMinor"];
  const liabilityKeys = ["debtPrincipalMinor", "operatingPayablesMinor", "interestPayableMinor", "leaseLiabilitiesMinor", "deferredRevenueMinor", "otherLiabilitiesMinor"];
  for (const key of [...assetKeys, ...liabilityKeys]) assertMinor(state[key] ?? 0, key);
  const equityMinor = state.equityMinor ?? 0;
  if (!Number.isSafeInteger(equityMinor)) throw new TypeError("equityMinor must be a safe integer");
  const assetsMinor = assetKeys.reduce((sum, key) => sum + (state[key] ?? 0), 0);
  const liabilitiesMinor = liabilityKeys.reduce((sum, key) => sum + (state[key] ?? 0), 0);
  if (![assetsMinor, liabilitiesMinor, assetsMinor + liabilitiesMinor].every(Number.isSafeInteger)) {
    throw new RangeError("balance sheet total exceeds safe integer range");
  }
  const differenceMinor = assetsMinor - liabilitiesMinor - equityMinor;
  return {
    assetsMinor,
    liabilitiesMinor,
    equityMinor,
    differenceMinor,
    balanced: differenceMinor === 0
  };
}
