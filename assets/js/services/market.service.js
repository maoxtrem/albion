import { fetchPricesBatched } from '../core/api.js';
import { validPrice, validQuoteDate } from '../core/utils.js';

const firstNumber = (...values) => { const value = values.find(candidate => candidate !== null && candidate !== undefined && candidate !== '' && Number.isFinite(Number(candidate))); return value === undefined ? null : Number(value); };
const normalize = (row, region) => ({...row, region, updatedAt:new Date().toISOString(), historicalVolume:firstNumber(row.historical_volume,row.sales_volume,row.volume,row.avg_volume), validSell:validPrice(row.sell_price_min) && validQuoteDate(row.sell_price_min_date), validBuy:validPrice(row.buy_price_max) && validQuoteDate(row.buy_price_max_date)});
export async function collectMarket(settings, signal) {
  const rows = (await fetchPricesBatched({region:settings.region, itemIds:settings.monitoredItems, cities:settings.cities, signal})).map(row => normalize(row, settings.region));
  return rows;
}
