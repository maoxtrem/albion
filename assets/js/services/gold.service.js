import { fetchGold } from '../core/api.js';
import { id, getAll, put, STORES } from '../core/database.js';

export async function collectGold(settings, signal) {
  const payload = await fetchGold({region:settings.region, count:30, signal});
  return (Array.isArray(payload) ? payload : []).map((row, index) => ({...row, region:settings.region, capturedAt:row.timestamp || row.date || new Date().toISOString(), transientId:`${settings.region}:${row.timestamp || row.date || index}`}));
}

export const goldValue = row => Number(row?.gold ?? row?.price ?? row?.gold_price ?? 0);
export const latestGoldPrice = rows => rows.reduce((latest, row) => goldValue(row) > 0 && (!latest || new Date(row.capturedAt || row.timestamp || row.date) > new Date(latest.capturedAt || latest.timestamp || latest.date)) ? row : latest, null);

export function normalizeGoldTransaction(input) {
  const quantity = Number(input.quantity);
  const unitPriceSilver = Number(input.unitPriceSilver);
  const commissionSilver = Number(input.commissionSilver || 0);
  if (!['buy','sell'].includes(input.side) || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(unitPriceSilver) || unitPriceSilver < 0 || !Number.isFinite(commissionSilver) || commissionSilver < 0) throw new Error('Cantidad, precio y comisión de oro deben ser válidos.');
  const grossSilver = quantity * unitPriceSilver;
  if (input.side === 'sell' && commissionSilver > grossSilver) throw new Error('La comisión de venta no puede superar el importe bruto.');
  const totalSilver = input.side === 'buy' ? grossSilver + commissionSilver : Math.max(0, grossSilver - commissionSilver);
  return {id:input.id || id(), side:input.side, date:input.date || new Date().toISOString(), quantity, unitPriceSilver, commissionSilver, grossSilver, totalSilver, apiReferencePrice:Number(input.apiReferencePrice)||0, notes:String(input.notes || '').slice(0,500)};
}

export function calculateGoldLedger(transactions, apiReferencePrice = 0, settings = {}) {
  let balanceGold = 0;
  let costBasis = 0;
  let realizedPnl = 0;
  let totalBuyCost = 0;
  let totalSellProceeds = 0;
  let totalFees = 0;
  const ordered = [...transactions].map(normalizeGoldTransaction).sort((a,b) => new Date(a.date) - new Date(b.date));
  for (const transaction of ordered) {
    if (transaction.side === 'buy') {
      balanceGold += transaction.quantity;
      costBasis += transaction.totalSilver;
      totalBuyCost += transaction.totalSilver;
      totalFees += transaction.commissionSilver;
      continue;
    }
    if (transaction.quantity > balanceGold + 1e-8) throw new Error(`La venta del ${new Date(transaction.date).toLocaleString('es-CO')} supera el saldo disponible de oro.`);
    const weightedCost = balanceGold > 0 ? costBasis / balanceGold : 0;
    const removedCost = weightedCost * transaction.quantity;
    balanceGold -= transaction.quantity;
    costBasis -= removedCost;
    realizedPnl += transaction.totalSilver - removedCost;
    totalSellProceeds += transaction.totalSilver;
    totalFees += transaction.commissionSilver;
  }
  const averageCost = balanceGold > 0 ? costBasis / balanceGold : 0;
  const currentValue = balanceGold * (Number(apiReferencePrice) || 0);
  const unrealizedPnl = currentValue - costBasis;
  const totalPnl = realizedPnl + unrealizedPnl;
  const returnPct = totalBuyCost > 0 ? totalPnl / totalBuyCost * 100 : 0;
  const feeRate = Math.min(99.99, Math.max(0, Number(settings.goldSaleFeePercent) || 0)) / 100;
  const desiredRoi = Math.max(0, Number(settings.desiredGoldRoi) || 0) / 100;
  const recoveryPrice = balanceGold > 0 ? averageCost / Math.max(0.0001, 1 - feeRate) : 0;
  const targetPrice = balanceGold > 0 ? averageCost * (1 + desiredRoi) / Math.max(0.0001, 1 - feeRate) : 0;
  return {balanceGold, costBasis, capitalInvested:costBasis, averageCost, currentValue, apiReferencePrice:Number(apiReferencePrice)||0, realizedPnl, unrealizedPnl, totalPnl, returnPct, recoveryPrice, targetPrice, totalBuyCost, totalSellProceeds, totalFees};
}

export async function getGoldTransactions() { return (await getAll(STORES.gold_transactions)).sort((a,b) => new Date(a.date) - new Date(b.date)); }
export async function addGoldTransaction(input, existingTransactions = []) { const normalized=normalizeGoldTransaction(input); calculateGoldLedger([...existingTransactions, normalized]); return put(STORES.gold_transactions, normalized); }
