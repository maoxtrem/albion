import { getAll, put, STORES, id } from '../core/database.js';

export async function getSilverTransactions() { return (await getAll(STORES.silver_transactions)).sort((a,b) => new Date(b.date) - new Date(a.date)); }
export async function addSilverTransaction(input) {
  const amount=Number(input.amount);
  if (!['income','expense'].includes(input.side) || !Number.isFinite(amount) || amount <= 0) throw new Error('El movimiento de plata debe tener un importe positivo.');
  return put(STORES.silver_transactions, {id:input.id || id(), side:input.side, amount, date:input.date || new Date().toISOString(), category:String(input.category || 'otro').slice(0,80), notes:String(input.notes || '').slice(0,500)});
}

export async function getSavingsGoals() { return (await getAll(STORES.savings_goals)).sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt)); }
export async function addSavingsGoal(input) {
  const targetGold=Number(input.targetGold);
  if (!Number.isFinite(targetGold) || targetGold <= 0) throw new Error('La meta debe ser mayor que cero.');
  return put(STORES.savings_goals, {id:input.id || id(), label:String(input.label || `Meta de ${targetGold} oro`).slice(0,100), targetGold, active:input.active !== false, createdAt:input.createdAt || new Date().toISOString()});
}

export function summarizePortfolio(goldTransactions, silverTransactions, goldLedger) {
  const directSilver = silverTransactions.filter(transaction => !transaction.pairedGold).reduce((sum, transaction) => sum + (transaction.side === 'income' ? Number(transaction.amount) : -Number(transaction.amount)), 0);
  const goldSilverFlow = goldTransactions.reduce((sum, transaction) => sum + (transaction.side === 'buy' ? -Number(transaction.totalSilver) : Number(transaction.totalSilver)), 0);
  return {silver:directSilver + goldSilverFlow, gold:goldLedger.balanceGold, goldValue:goldLedger.currentValue, total:directSilver + goldSilverFlow + goldLedger.currentValue, realized:goldLedger.realizedPnl, unrealized:goldLedger.unrealizedPnl, avgGold:goldLedger.averageCost};
}
