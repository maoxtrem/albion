import { getAll, put, remove, STORES, id } from '../core/database.js';
import { ageMinutes, validPrice, validQuoteDate } from '../core/utils.js';
import { CITIES, REGION_CONFIG } from '../config.js';

export async function getWatchlist() { return (await getAll(STORES.watchlist)).sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt)); }
export async function addWatchItem(input) {
  if (!input.itemId || !/^[A-Z0-9_]+$/.test(input.itemId) || !CITIES.includes(input.city) || !REGION_CONFIG[input.region]) throw new Error('Producto, región o ciudad no válidos.');
  const targetBuy=Number(input.targetBuy)||0, targetSell=Number(input.targetSell)||0;
  if (targetBuy <= 0 && targetSell <= 0) throw new Error('Indica al menos un precio objetivo.');
  return put(STORES.watchlist, {id:input.id || id(), itemId:input.itemId, city:input.city, region:input.region, tier:Number(input.tier)||0, enchantment:String(input.enchantment || 'Base'), quality:Number(input.quality)||1, targetBuy, targetSell, active:input.active !== false, createdAt:input.createdAt || new Date().toISOString(), updatedAt:new Date().toISOString()});
}
export async function deleteWatchItem(watchId) { return remove(STORES.watchlist, watchId); }
export async function deletePriceAlerts(watchId) { for (const side of ['buy','sell']) await remove(STORES.price_alerts, `${watchId}:${side}`); }
export async function getPriceAlerts() { return getAll(STORES.price_alerts); }

const quoteFor = (watch, rows) => rows.find(row => row.item_id === watch.itemId && row.city === watch.city && row.region === watch.region && Number(row.quality || 1) === Number(watch.quality || 1));
export async function evaluatePriceAlerts(watchlist, rows, maxAgeMinutes) {
  const alerts=[];
  const previousAlerts=await getAll(STORES.price_alerts);
  for (const watch of watchlist) {
    const quote=quoteFor(watch, rows);
    for (const side of ['buy','sell']) {
      const target=Number(side === 'buy' ? watch.targetBuy : watch.targetSell) || 0;
      if (!target) continue;
      const price=side === 'buy' ? Number(quote?.sell_price_min) : Number(quote?.buy_price_max);
      const quoteDate=side === 'buy' ? quote?.sell_price_min_date : quote?.buy_price_max_date;
      const fresh=Boolean(quote && validPrice(price) && validQuoteDate(quoteDate) && ageMinutes(quoteDate) <= Number(maxAgeMinutes));
      const reached=fresh && (side === 'buy' ? price <= target : price >= target);
      const record={id:`${watch.id}:${side}`,watchId:watch.id,side,targetPrice:target,observedPrice:price || 0,triggered:reached,triggeredAt:reached ? new Date().toISOString() : null,checkedAt:new Date().toISOString(),fresh};
      const previous=previousAlerts.find(alert=>alert.id===record.id);
      if (reached && !previous?.triggered) alerts.push({watch,side,price,target});
      await put(STORES.price_alerts, {...record, triggeredAt:reached ? previous?.triggeredAt || record.triggeredAt : null});
    }
  }
  return alerts;
}

export function matchWatchQuote(watch, rows) { return quoteFor(watch, rows); }
