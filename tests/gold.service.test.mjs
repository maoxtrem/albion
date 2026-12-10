import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateGoldLedger, normalizeGoldTransaction } from '../assets/js/services/gold.service.js';

const baseSettings = {goldSaleFeePercent:0, desiredGoldRoi:10};

test('calcula costo promedio ponderado con compras múltiples', () => {
  const ledger=calculateGoldLedger([
    {side:'buy',quantity:10,unitPriceSilver:100,commissionSilver:10,date:'2026-01-01T00:00:00Z'},
    {side:'buy',quantity:10,unitPriceSilver:140,commissionSilver:20,date:'2026-01-02T00:00:00Z'}
  ],0,baseSettings);
  assert.equal(ledger.balanceGold,20);
  assert.equal(ledger.costBasis,2430);
  assert.equal(ledger.averageCost,121.5);
  assert.equal(ledger.realizedPnl,0);
});

test('actualiza costo restante y ganancia realizada después de una venta parcial', () => {
  const ledger=calculateGoldLedger([
    {side:'buy',quantity:10,unitPriceSilver:100,commissionSilver:10,date:'2026-01-01T00:00:00Z'},
    {side:'buy',quantity:10,unitPriceSilver:140,commissionSilver:20,date:'2026-01-02T00:00:00Z'},
    {side:'sell',quantity:5,unitPriceSilver:180,commissionSilver:10,date:'2026-01-03T00:00:00Z'}
  ],160,baseSettings);
  assert.equal(ledger.balanceGold,15);
  assert.equal(ledger.costBasis,1822.5);
  assert.equal(ledger.averageCost,121.5);
  assert.equal(ledger.realizedPnl,282.5);
  assert.equal(ledger.unrealizedPnl,577.5);
});

test('calcula recuperación y objetivo considerando comisión futura', () => {
  const ledger=calculateGoldLedger([{side:'buy',quantity:2,unitPriceSilver:100,commissionSilver:0,date:'2026-01-01T00:00:00Z'}],100,{goldSaleFeePercent:5,desiredGoldRoi:10});
  assert.ok(Math.abs(ledger.recoveryPrice-100/0.95)<1e-9);
  assert.ok(Math.abs(ledger.targetPrice-110/0.95)<1e-9);
});

test('rechaza vender más oro del saldo disponible', () => {
  assert.throws(() => calculateGoldLedger([
    {side:'buy',quantity:1,unitPriceSilver:100,commissionSilver:0,date:'2026-01-01T00:00:00Z'},
    {side:'sell',quantity:1.01,unitPriceSilver:200,commissionSilver:0,date:'2026-01-02T00:00:00Z'}
  ]), /supera el saldo disponible/);
});

test('normaliza importe total de compra y venta', () => {
  assert.equal(normalizeGoldTransaction({side:'buy',quantity:2,unitPriceSilver:100,commissionSilver:5}).totalSilver,205);
  assert.equal(normalizeGoldTransaction({side:'sell',quantity:2,unitPriceSilver:100,commissionSilver:5}).totalSilver,195);
});
