import { requestJson } from '../core/api.js';
import { BASE_ITEM_CATALOG, ITEM_CATALOG } from '../config.js';

export const CATALOG_URLS = {
  formatted: 'https://raw.githubusercontent.com/ao-data/ao-bin-dumps/master/formatted/items.json',
  raw: 'https://raw.githubusercontent.com/ao-data/ao-bin-dumps/master/items.json'
};

const CATEGORY_BY_SHOP = {
  weapons: 'Armas', armors: 'Armaduras', head: 'Armaduras', shoes: 'Armaduras', offhands: 'Armaduras',
  mounts: 'Monturas', capes: 'Capas', bags: 'Bolsas', artefacts: 'Artefactos'
};
const FALLBACK_CATALOG = ITEM_CATALOG.length ? ITEM_CATALOG : BASE_ITEM_CATALOG;
let catalogPromise;

function text(value) { return typeof value === 'string' ? value : ''; }
function numberOrNull(value) { const number = Number(value); return Number.isFinite(number) ? number : null; }
function localName(item) { return item?.LocalizedNames?.['ES-ES'] || item?.LocalizedNames?.['EN-US'] || item?.UniqueName || ''; }
function categoryFor(item) {
  const shop = text(item['@shopcategory']).toLowerCase();
  const sub = text(item['@shopsubcategory1']).toLowerCase();
  if (shop === 'crafting' && sub === 'resources') return 'Recursos';
  if (shop === 'crafting' && sub === 'refinedresources') return 'Materiales refinados';
  if (shop === 'consumables' && sub === 'food') return 'Alimentos';
  if (shop === 'consumables' && sub === 'potions') return 'Pociones';
  if (shop === 'gathering' && text(item['@uniquename']).includes('_TOOL_')) return 'Herramientas';
  return CATEGORY_BY_SHOP[shop] || null;
}
function tierFor(id, item) { const match = id.match(/^T(\d+)/i); return match ? Number(match[1]) : numberOrNull(item['@tier']) || ''; }
function enchantmentFor(id) { const match = id.match(/_LEVEL([1-4])$/i); return match ? `.${match[1]}` : 'Base'; }

export function normalizeCatalog(rawItems = [], formattedItems = []) {
  const names = new Map(formattedItems.filter(item => item?.UniqueName).map(item => [item.UniqueName, localName(item)]));
  const records = new Map();
  rawItems.forEach(item => {
    if (!item || typeof item !== 'object') return;
    const id = text(item['@uniquename']);
    const category = categoryFor(item);
    if (!id || !category || item['@showinmarketplace'] === 'false' || /_NONTRADABLE$/i.test(id)) return;
    records.set(id, { id, name: names.get(id) || id, category, tier: tierFor(id, item), enchantment: enchantmentFor(id), weightKg: numberOrNull(item['@weight']), maxQuality: numberOrNull(item['@maxqualitylevel']), historicalVolume: null, source: 'Albion Online Data Project' });
  });
  return [...records.values()].sort((a,b) => `${a.category}:${a.tier}:${a.name}`.localeCompare(`${b.category}:${b.tier}:${b.name}`));
}

export async function loadCatalog() {
  if (!catalogPromise) catalogPromise = Promise.all([requestJson(CATALOG_URLS.raw, {timeout:30000, retries:1}), requestJson(CATALOG_URLS.formatted, {timeout:30000, retries:1})]).then(([raw, formatted]) => {
    const groups = Object.entries(raw?.items || {}).filter(([key, value]) => !key.startsWith('@') && Array.isArray(value));
    return normalizeCatalog(groups.flatMap(([, items]) => items), Array.isArray(formatted) ? formatted : []);
  }).catch(() => FALLBACK_CATALOG);
  return catalogPromise;
}

export function catalogItem(itemId, catalog = []) { return catalog.find(item => item.id === itemId) || FALLBACK_CATALOG.find(item => item.id === itemId); }
export function catalogForCategories(catalog, categories = []) { const source = catalog?.length ? catalog : FALLBACK_CATALOG; const selected = new Set(categories); return source.filter(item => selected.has(item.category)); }
export function catalogBaseItems(catalog = []) { const source = catalog?.length ? catalog : FALLBACK_CATALOG; return source.filter(item => item.enchantment === 'Base'); }
export function catalogCategories(catalog = []) { return [...new Set((catalog?.length ? catalog : FALLBACK_CATALOG).map(item => item.category))]; }
