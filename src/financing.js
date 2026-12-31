// Distinct educational accounting treatments for the twenty financing models.
export const FINANCING_INSTRUMENTS=Object.freeze([
["bank-loan","وام بانکی","debt"],["qard","قرض‌الحسنه","debt"],["working-capital","اعتبار سرمایه در گردش","debt"],["discount-receivables","خرید دین","debt"],["letter-of-credit","اعتبار اسنادی","contingent"],["bank-guarantee","ضمانت‌نامه بانکی","contingent"],["leasing","لیزینگ تجهیزات","lease"],["murabaha","مرابحه","debt"],["civil-partnership","مشارکت مدنی","equity"],["mudaraba","مضاربه","profit-share"],["profit-loss-share","مشارکت در سود و زیان","profit-share"],["lease-to-own","اجاره به شرط تملیک","lease"],["istisna","استصناع","preorder"],["salam","سَلَم","preorder"],["angel","سرمایه‌گذار فرشته","equity"],["venture-capital","سرمایه‌گذاری خطرپذیر","equity"],["crowdfunding","تأمین مالی جمعی","profit-share"],["supplier-credit","اعتبار تأمین‌کننده","supplier-credit"],["credit-guarantee","ضمانت اعتباری","contingent"],["pre-sale","پیش‌فروش سفارش‌محور","preorder"]
].map(([id,name,mechanism])=>Object.freeze({id,name,mechanism})));
const catalog=new Map(FINANCING_INSTRUMENTS.map(x=>[x.id,x]));
const nat=(v,n,min=0)=>{if(!Number.isSafeInteger(v)||v<min)throw new RangeError(n+" is invalid");return v;};
export function applyFinancingAction(state,action){
 if(!["OPEN_FINANCING","SETTLE_FINANCING","FULFILL_PREORDER"].includes(action.type))return null;
 const p=action.payload??{},u=state.player;u.financing??=[];u.loans??=[];u.contingentCommitmentsMinor??=0;u.leaseLiabilitiesMinor??=0;u.deferredRevenueMinor??=0;u.investorOwnershipBps??=10000;
 const log=e=>state.history.journal.push({turn:state.campaign.turn,...e});
 if(action.type==="OPEN_FINANCING"){
  const x=catalog.get(p.instrumentId);if(!x)throw Error("unknown financing instrument");
  if(typeof p.id!=="string"||!p.id.trim()||u.financing.some(y=>y.id===p.id))throw Error("unique financing id required");
  const amount=nat(p.amountMinor,"amountMinor",1),feeBps=nat(p.feeBps??0,"feeBps");if(feeBps>5000)throw RangeError("feeBps too high");
  const fee=Math.floor(amount*feeBps/10000),item={id:p.id,instrumentId:x.id,mechanism:x.mechanism,amountMinor:amount,feeMinor:fee,openedTurn:state.campaign.turn,status:"active"};
  if(x.mechanism==="debt"){
   const rateBps=nat(p.rateBps??100,"rateBps");if(rateBps>5000)throw RangeError("rateBps too high");
   if(!Number.isSafeInteger(u.cashMinor+amount-fee)||!Number.isSafeInteger(u.debtPrincipalMinor+amount))throw RangeError("debt overflow");
   u.cashMinor+=amount-fee;u.debtPrincipalMinor+=amount;u.equityMinor-=fee;item.principalMinor=amount;item.rateBps=rateBps;u.loans.push({id:"financing-"+p.id,financingId:p.id,principalMinor:amount,rateBps,createdTurn:state.campaign.turn,status:"active"});
   log({type:"financing-debt-opened",debit:"cash",credit:"debt-principal",amountMinor:amount,feeMinor:fee});
  }else if(x.mechanism==="supplier-credit"){
   const due=nat(p.dueTurns??2,"dueTurns",1);if(due>12||!Number.isSafeInteger(u.operatingPayablesMinor+amount+fee))throw RangeError("supplier credit terms invalid");
   u.operatingPayablesMinor+=amount+fee;u.inventoryMinor+=amount;if(!Number.isSafeInteger(u.inventoryMinor))throw RangeError("supplier-credit inventory overflow");u.equityMinor-=fee;u.payableItems??=[];u.payableItems.push({id:"payable-"+p.id,amountMinor:amount+fee,dueTurn:state.campaign.turn+due,status:"open",restructureCount:0,source:"financing-credit"});item.dueTurn=state.campaign.turn+due;
   log({type:"supplier-credit-opened",debit:"inventory",credit:"accounts-payable",amountMinor:amount});if(fee)log({type:"financing-fee-expensed",debit:"financing-expense",credit:"accounts-payable",amountMinor:fee});
  }else if(x.mechanism==="contingent"){
   if(!Number.isSafeInteger(u.contingentCommitmentsMinor+amount)||!Number.isSafeInteger(u.cashMinor-fee))throw RangeError("commitment overflow");
   u.contingentCommitmentsMinor+=amount;u.cashMinor-=fee;u.equityMinor-=fee;item.coverageMinor=amount;
   log({type:"contingent-commitment-opened",debit:"memo-commitment",credit:"contingent-obligation",amountMinor:amount,feeMinor:fee});
  }else if(x.mechanism==="lease"){
   const term=nat(p.termTurns??6,"termTurns",1),period=nat(p.periodicPaymentMinor,"periodicPaymentMinor",1);
   if(term>120||amount!==period*term||!Number.isSafeInteger(u.leaseLiabilitiesMinor+amount)||!Number.isSafeInteger(u.fixedAssetsMinor+amount)||u.cashMinor<fee)throw RangeError("lease terms invalid");
   u.leaseLiabilitiesMinor+=amount;u.fixedAssetsMinor+=amount;u.cashMinor-=fee;u.equityMinor-=fee;Object.assign(item,{liabilityMinor:amount,remainingTurns:term,periodicPaymentMinor:period});
   log({type:"lease-asset-recognized",debit:"leased-asset",credit:"lease-liability",amountMinor:amount});
  }else if(x.mechanism==="equity"){
   const dilution=nat(p.dilutionBps??1000,"dilutionBps",1);if(dilution>9000||!Number.isSafeInteger(u.cashMinor+amount-fee))throw RangeError("equity terms invalid");
   u.cashMinor+=amount-fee;u.equityMinor+=amount-fee;u.investorOwnershipBps=Math.floor(u.investorOwnershipBps*(10000-dilution)/10000);item.dilutionBps=dilution;
   log({type:"equity-capital-raised",debit:"cash",credit:"capital",amountMinor:amount-fee,dilutionBps:dilution});
  }else if(x.mechanism==="profit-share"){
   const share=nat(p.shareBps??2000,"shareBps",1),cap=nat(p.capMinor??amount*2,"capMinor",1);if(share>9000||!Number.isSafeInteger(u.cashMinor+amount-fee))throw RangeError("profit-share terms invalid");
   u.cashMinor+=amount-fee;u.equityMinor+=amount-fee;Object.assign(item,{shareBps:share,capMinor:cap,paidMinor:0});
   log({type:"profit-share-capital-raised",debit:"cash",credit:"participating-capital",amountMinor:amount-fee,shareBps:share});
  }else{
   if(!Number.isSafeInteger(u.cashMinor+amount-fee)||!Number.isSafeInteger(u.deferredRevenueMinor+amount))throw RangeError("preorder overflow");
   u.cashMinor+=amount-fee;u.deferredRevenueMinor+=amount;item.remainingDeliveryMinor=amount;
   log({type:"preorder-funded",debit:"cash",credit:"deferred-revenue",amountMinor:amount});
  }
  u.financing.push(item);return [{type:"financing-opened",financingId:p.id,instrumentId:x.id,mechanism:x.mechanism,amountMinor:amount,feeMinor:fee}];
 }
 const item=u.financing.find(x=>x.id===p.id&&x.status==="active");if(!item)throw Error("active financing agreement not found");
 if(action.type==="FULFILL_PREORDER"){
  if(item.mechanism!=="preorder")throw Error("not a preorder");const n=nat(p.amountMinor,"amountMinor",1);if(n>item.remainingDeliveryMinor)throw RangeError("fulfillment exceeds balance");
  item.remainingDeliveryMinor-=n;u.deferredRevenueMinor-=n;u.equityMinor+=n;if(!Number.isSafeInteger(u.equityMinor))throw RangeError("preorder revenue overflow");if(!item.remainingDeliveryMinor)item.status="fulfilled";log({type:"preorder-fulfilled",debit:"deferred-revenue",credit:"earned-revenue",amountMinor:n});return [{type:"preorder-fulfilled",financingId:item.id,amountMinor:n}];
 }
 if(item.mechanism==="debt"){
  const principal=nat(p.principalMinor??0,"principalMinor"),interest=nat(p.interestMinor??0,"interestMinor");
  if(principal+interest<1||principal>item.principalMinor||interest>u.interestPayableMinor||principal+interest>u.cashMinor)throw Error("invalid debt settlement");
  u.cashMinor-=principal+interest;u.debtPrincipalMinor-=principal;u.interestPayableMinor-=interest;u.equityMinor-=interest;item.principalMinor-=principal;let remainingPrincipal=principal;for(const loan of u.loans??[]){if(remainingPrincipal<=0)break;if(loan.financingId!==item.id||loan.status!=="active")continue;const paid=Math.min(remainingPrincipal,loan.principalMinor);loan.principalMinor-=paid;remainingPrincipal-=paid;if(!loan.principalMinor)loan.status="repaid";}if(remainingPrincipal>0)throw Error("financing loan ledger is inconsistent");if(!item.principalMinor)item.status="settled";
  log({type:"financing-debt-settled",debit:"debt-and-interest",credit:"cash",amountMinor:principal+interest});return [{type:"financing-debt-settled",financingId:item.id,principalMinor:principal,interestMinor:interest}];
 }
 if(item.mechanism==="contingent"){
  if(p.called!==true)throw Error("set called=true to draw contingent commitment");const n=nat(p.amountMinor,"amountMinor",1);if(n>item.coverageMinor||n>u.contingentCommitmentsMinor)throw RangeError("draw exceeds commitment");
  u.contingentCommitmentsMinor-=n;item.coverageMinor-=n;u.cashMinor+=n;u.debtPrincipalMinor+=n;u.loans??=[];const calledLoanId="called-"+item.id;const calledLoan=u.loans.find(x=>x.id===calledLoanId);if(calledLoan){calledLoan.principalMinor+=n;}else{u.loans.push({id:calledLoanId,financingId:item.id,principalMinor:n,rateBps:nat(p.rateBps??100,"rateBps"),createdTurn:state.campaign.turn,status:"active"});}if(!Number.isSafeInteger(u.debtPrincipalMinor)||!Number.isSafeInteger(calledLoan?.principalMinor??n))throw RangeError("called commitment debt overflow");if(!item.coverageMinor)item.status="called";log({type:"contingent-commitment-called",debit:"cash",credit:"called-obligation",amountMinor:n});return [{type:"contingent-commitment-called",financingId:item.id,amountMinor:n}];
 }
 if(item.mechanism==="lease"){
  const n=nat(p.amountMinor,"amountMinor",1),expected=Math.min(item.periodicPaymentMinor,item.liabilityMinor);if(n!==expected||n>u.cashMinor)throw Error("lease payment must match the scheduled installment and available cash");
  u.cashMinor-=n;u.leaseLiabilitiesMinor-=n;item.liabilityMinor-=n;item.remainingTurns-=1;if(!item.liabilityMinor||!item.remainingTurns)item.status="settled";log({type:"lease-payment",debit:"lease-liability",credit:"cash",amountMinor:n});return [{type:"lease-payment",financingId:item.id,amountMinor:n}];
 }
 if(item.mechanism==="profit-share"){
  const profit=nat(p.profitMinor,"profitMinor"),n=Math.min(item.capMinor-item.paidMinor,Math.floor(profit*item.shareBps/10000));if(n>u.cashMinor)throw Error("profit distribution exceeds cash");
  u.cashMinor-=n;u.equityMinor-=n;item.paidMinor+=n;if(item.paidMinor>=item.capMinor)item.status="settled";log({type:"profit-share-distributed",debit:"profit-distribution",credit:"cash",amountMinor:n});return [{type:"profit-share-distributed",financingId:item.id,amountMinor:n}];
 }
 throw Error("this agreement is settled through its linked payable workflow");
}
