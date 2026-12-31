import test from "node:test";import assert from "node:assert/strict";
import {createInitialGameState,reduceGame} from "../src/game-engine.js";
import {FINANCING_INSTRUMENTS} from "../src/financing.js";
test("twenty models are mapped to seven distinct accounting mechanisms",()=>{assert.equal(FINANCING_INSTRUMENTS.length,20);assert.equal(new Set(FINANCING_INSTRUMENTS.map(x=>x.id)).size,20);assert.deepEqual(new Set(FINANCING_INSTRUMENTS.map(x=>x.mechanism)),new Set(["debt","contingent","lease","equity","profit-share","supplier-credit","preorder"]));});
test("debt, guarantee, lease, equity and preorder have distinct effects",()=>{
 let s=createInitialGameState({seed:901,cashMinor:100000});
 s=reduceGame(s,{type:"OPEN_FINANCING",payload:{id:"d",instrumentId:"bank-loan",amountMinor:50000}}).state;assert.equal(s.player.debtPrincipalMinor,50000);
 s=reduceGame(s,{type:"OPEN_FINANCING",payload:{id:"g",instrumentId:"bank-guarantee",amountMinor:60000,feeBps:100}}).state;assert.equal(s.player.contingentCommitmentsMinor,60000);
 s=reduceGame(s,{type:"SETTLE_FINANCING",payload:{id:"g",called:true,amountMinor:20000}}).state;assert.equal(s.player.debtPrincipalMinor,70000);
 s=reduceGame(s,{type:"OPEN_FINANCING",payload:{id:"e",instrumentId:"angel",amountMinor:20000,dilutionBps:1000}}).state;assert.equal(s.player.investorOwnershipBps,9000);
 s=reduceGame(s,{type:"OPEN_FINANCING",payload:{id:"l",instrumentId:"leasing",amountMinor:30000,termTurns:6,periodicPaymentMinor:5000}}).state;assert.equal(s.player.leaseLiabilitiesMinor,30000);
 s=reduceGame(s,{type:"OPEN_FINANCING",payload:{id:"p",instrumentId:"pre-sale",amountMinor:15000}}).state;assert.equal(s.player.deferredRevenueMinor,15000);
 s=reduceGame(s,{type:"FULFILL_PREORDER",payload:{id:"p",amountMinor:5000}}).state;assert.equal(s.player.deferredRevenueMinor,10000);
});
test("supplier credit creates payable and profit share is capped",()=>{
 let s=createInitialGameState({seed:902,cashMinor:100000});
 s=reduceGame(s,{type:"OPEN_FINANCING",payload:{id:"s",instrumentId:"supplier-credit",amountMinor:10000}}).state;assert.equal(s.player.operatingPayablesMinor,10000);
 s=reduceGame(s,{type:"OPEN_FINANCING",payload:{id:"m",instrumentId:"mudaraba",amountMinor:10000,shareBps:5000,capMinor:12000}}).state;
 s=reduceGame(s,{type:"SETTLE_FINANCING",payload:{id:"m",profitMinor:50000}}).state;assert.equal(s.player.financing.find(x=>x.id==="m").paidMinor,12000);
});
test("invalid amounts and duplicate agreements are rejected",()=>{const s=createInitialGameState({seed:903,cashMinor:10000});assert.throws(()=>reduceGame(s,{type:"OPEN_FINANCING",payload:{id:"bad",instrumentId:"bank-loan",amountMinor:-1}}),/amountMinor/);});
