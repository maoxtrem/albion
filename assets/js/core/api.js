import { REGION_CONFIG } from '../config.js';

export class ApiError extends Error { constructor(message, status = 0) { super(message); this.status = status; this.name = 'ApiError'; } }

export async function requestJson(url, { timeout = 20000, retries = 2, signal } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), timeout);
    const abort = () => controller.abort(); signal?.addEventListener('abort', abort, {once:true});
    try { const response = await fetch(url, {signal:controller.signal, headers:{Accept:'application/json'}}); if (!response.ok) throw new ApiError(`La API respondió HTTP ${response.status}`, response.status); return await response.json(); }
    catch (error) { lastError = error.name === 'AbortError' ? new ApiError('La solicitud superó el tiempo límite o fue cancelada') : error; if (attempt < retries && !(lastError instanceof ApiError && lastError.status >= 400 && lastError.status < 500)) await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1))); }
    finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
  }
  throw lastError;
}

export function buildPricesUrl(region, itemIds, cities, quality = 1) { const config = REGION_CONFIG[region] || REGION_CONFIG.west; const params = new URLSearchParams({locations:cities.join(','), qualities:String(quality)}); return `${config.host}/prices/${itemIds.join(',')}.json?${params}`; }
export function buildGoldUrl(region, count = 30) { const config = REGION_CONFIG[region] || REGION_CONFIG.west; return `${config.host}/gold.json?count=${count}`; }
export function buildOrderBookUrl(region, itemId, cities, quality = 1) { const config = REGION_CONFIG[region] || REGION_CONFIG.west; const params = new URLSearchParams({locations:cities.join(','), qualities:String(quality)}); return `${config.host}/orderbook/${itemId}.json?${params}`; }
export async function fetchPrices({region, itemIds, cities, quality = 1, signal}) { return requestJson(buildPricesUrl(region, itemIds, cities, quality), {signal}); }
export async function fetchPricesBatched({region, itemIds, cities, quality = 1, signal, batchSize = 25, delayMs = 650, onProgress}) {
  const ids = [...new Set(itemIds || [])].filter(Boolean); const rows = [];
  for (let index = 0; index < ids.length; index += batchSize) {
    if (signal?.aborted) throw new ApiError('Consulta cancelada');
    if (index > 0) await new Promise(resolve => setTimeout(resolve, delayMs));
    const batch = ids.slice(index, index + batchSize);
    rows.push(...await fetchPrices({region, itemIds:batch, cities, quality, signal}));
    onProgress?.({completed:Math.min(index + batch.length, ids.length), total:ids.length});
  }
  return rows;
}
export async function fetchGold({region, count = 30, signal}) { return requestJson(buildGoldUrl(region, count), {signal}); }
export async function fetchOrderBook({region, itemId, cities, quality = 1, signal}) { return requestJson(buildOrderBookUrl(region, itemId, cities, quality), {signal}); }
