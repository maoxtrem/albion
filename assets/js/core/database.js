const DB_NAME = 'osp-albion-market';
const DB_VERSION = 3;

export const STORES = {
  settings: 'settings',
  watchlist: 'watchlist',
  saved_opportunities: 'saved_opportunities',
  gold_transactions: 'gold_transactions',
  silver_transactions: 'silver_transactions',
  savings_goals: 'savings_goals',
  price_alerts: 'price_alerts',
  mounts: 'mounts',
  favorite_routes: 'favorite_routes',
  trade_operations: 'trade_operations',
  logistics_settings: 'logistics_settings',
  manual_orders: 'manual_orders'
};

const LEGACY_STORES = ['items','market_prices','market_history','gold_history','portfolio_transactions','collector_logs'];
let connection;

const request = requestObject => new Promise((resolve, reject) => {
  requestObject.onsuccess = () => resolve(requestObject.result);
  requestObject.onerror = () => reject(requestObject.error);
});

const transaction = (storeName, mode = 'readonly') => {
  if (!connection.objectStoreNames.contains(storeName)) throw new Error(`Almacén no disponible: ${storeName}`);
  return connection.transaction(storeName, mode).objectStore(storeName);
};

const id = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const isDate = value => value && !Number.isNaN(new Date(value).getTime());
const isFiniteNumber = value => Number.isFinite(Number(value));

function validateRecord(storeName, value) {
  if (!value || typeof value !== 'object') throw new Error(`Registro inválido en ${storeName}`);
  if (storeName === STORES.settings && typeof value.key !== 'string') throw new Error('Configuración inválida');
  if (storeName === STORES.watchlist && (!value.id || typeof value.itemId !== 'string' || !/^[A-Z0-9_]+$/.test(value.itemId) || typeof value.city !== 'string' || value.city.length > 80 || !/^(west|europe|east)$/.test(value.region) || !isFiniteNumber(value.targetBuy) || !isFiniteNumber(value.targetSell))) throw new Error('Elemento de vigilancia inválido');
  if (storeName === STORES.saved_opportunities && !value.id) throw new Error('Oportunidad guardada inválida');
  if (storeName === STORES.gold_transactions && (!value.id || !['buy','sell'].includes(value.side) || !isFiniteNumber(value.quantity) || Number(value.quantity) <= 0 || !isFiniteNumber(value.unitPriceSilver) || Number(value.unitPriceSilver) < 0 || !isFiniteNumber(value.commissionSilver) || Number(value.commissionSilver) < 0 || !isDate(value.date))) throw new Error('Transacción de oro inválida');
  if (storeName === STORES.silver_transactions && (!value.id || !['income','expense'].includes(value.side) || !isFiniteNumber(value.amount) || Number(value.amount) <= 0 || !isDate(value.date))) throw new Error('Transacción de plata inválida');
  if (storeName === STORES.savings_goals && (!value.id || !isFiniteNumber(value.targetGold) || Number(value.targetGold) <= 0)) throw new Error('Meta de ahorro inválida');
  if (storeName === STORES.price_alerts && (!value.id || !value.watchId || !['buy','sell'].includes(value.side) || !isFiniteNumber(value.targetPrice))) throw new Error('Alerta de precio inválida');
  if (storeName === STORES.mounts && (!value.id || typeof value.name !== 'string' || !isFiniteNumber(value.capacityKg) || Number(value.capacityKg) < 0 || !isFiniteNumber(value.gallopPercent))) throw new Error('Montura inválida');
  if (storeName === STORES.favorite_routes && (!value.id || !value.origin || !Array.isArray(value.stops) || value.stops.length < 2)) throw new Error('Ruta favorita inválida');
  if (storeName === STORES.trade_operations && (!value.id || !isDate(value.date) || !isFiniteNumber(value.netProfit))) throw new Error('Operación comercial inválida');
  if (storeName === STORES.logistics_settings && value.key !== 'default') throw new Error('Configuración logística inválida');
  if (storeName === STORES.manual_orders && (!value.id || !value.itemId || !value.city || !['buy','sell'].includes(value.side) || !isFiniteNumber(value.price) || Number(value.price) <= 0 || !isFiniteNumber(value.amount) || Number(value.amount) <= 0 || !isDate(value.observedAt))) throw new Error('Orden manual inválida');
  return value;
}

function createStore(db, transactionObject, name, options, indexes = []) {
  const store = db.objectStoreNames.contains(name) ? transactionObject.objectStore(name) : db.createObjectStore(name, options);
  indexes.forEach(([index, path, config]) => { if (!store.indexNames.contains(index)) store.createIndex(index, path, config); });
  return store;
}

function migrateLegacyPortfolio(transactionObject) {
  if (!transactionObject.objectStoreNames.contains('portfolio_transactions')) return;
  const legacyStore = transactionObject.objectStore('portfolio_transactions');
  const goldStore = transactionObject.objectStore(STORES.gold_transactions);
  const silverStore = transactionObject.objectStore(STORES.silver_transactions);
  legacyStore.getAll().onsuccess = event => {
    for (const legacy of event.target.result || []) {
      const date = legacy.date || new Date().toISOString();
      const goldDelta = Number(legacy.goldDelta) || 0;
      const silverDelta = Number(legacy.silverDelta) || 0;
      if (goldDelta !== 0) {
        const quantity = Math.abs(goldDelta);
        const totalSilver = Math.abs(silverDelta);
        goldStore.put({id:`legacy-gold-${legacy.id || id()}`, side:goldDelta > 0 ? 'buy' : 'sell', date, quantity, unitPriceSilver:quantity ? totalSilver / quantity : 0, commissionSilver:0, totalSilver, apiReferencePrice:0, notes:`Migrado: ${legacy.note || legacy.type || 'movimiento antiguo'}`, migrated:true});
      }
      if (silverDelta !== 0) silverStore.put({id:`legacy-silver-${legacy.id || id()}`, side:silverDelta > 0 ? 'income' : 'expense', date, amount:Math.abs(silverDelta), category:legacy.type || 'legacy', notes:`Migrado: ${legacy.note || ''}`.trim(), migrated:true, pairedGold:goldDelta !== 0});
    }
  };
}

export async function initDatabase() {
  if (connection) return connection;
  connection = await new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      const upgradeTransaction = open.transaction;
      createStore(db, upgradeTransaction, STORES.settings, {keyPath:'key'});
      createStore(db, upgradeTransaction, STORES.watchlist, {keyPath:'id'}, [['region_city',['region','city'],{unique:false}],['itemId','itemId',{unique:false}],['updatedAt','updatedAt',{unique:false}]]);
      createStore(db, upgradeTransaction, STORES.saved_opportunities, {keyPath:'id'}, [['savedAt','savedAt',{unique:false}],['itemId','itemId',{unique:false}]]);
      createStore(db, upgradeTransaction, STORES.gold_transactions, {keyPath:'id'}, [['date','date',{unique:false}],['side','side',{unique:false}]]);
      createStore(db, upgradeTransaction, STORES.silver_transactions, {keyPath:'id'}, [['date','date',{unique:false}],['side','side',{unique:false}]]);
      createStore(db, upgradeTransaction, STORES.savings_goals, {keyPath:'id'}, [['active','active',{unique:false}],['createdAt','createdAt',{unique:false}]]);
      createStore(db, upgradeTransaction, STORES.price_alerts, {keyPath:'id'}, [['watchId','watchId',{unique:false}],['triggered','triggered',{unique:false}],['triggeredAt','triggeredAt',{unique:false}]]);
      createStore(db, upgradeTransaction, STORES.mounts, {keyPath:'id'}, [['name','name',{unique:false}],['updatedAt','updatedAt',{unique:false}]]);
      createStore(db, upgradeTransaction, STORES.favorite_routes, {keyPath:'id'}, [['savedAt','savedAt',{unique:false}],['origin','origin',{unique:false}]]);
      createStore(db, upgradeTransaction, STORES.trade_operations, {keyPath:'id'}, [['date','date',{unique:false}],['routeId','routeId',{unique:false}]]);
      createStore(db, upgradeTransaction, STORES.logistics_settings, {keyPath:'key'});
      createStore(db, upgradeTransaction, STORES.manual_orders, {keyPath:'id'}, [['itemId','itemId',{unique:false}],['city','city',{unique:false}],['observedAt','observedAt',{unique:false}]]);
      if (open.oldVersion < 2) migrateLegacyPortfolio(upgradeTransaction);
      LEGACY_STORES.filter(name => name !== 'portfolio_transactions').forEach(name => { if (db.objectStoreNames.contains(name)) db.deleteObjectStore(name); });
    };
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
    open.onblocked = () => reject(new Error('La base local está abierta en otra pestaña. Ciérrala y vuelve a cargar.'));
  });
  return connection;
}

export async function get(storeName, key) { return request(transaction(storeName).get(key)); }
export async function getAll(storeName) { return request(transaction(storeName).getAll()); }
export async function put(storeName, value) { validateRecord(storeName, value); return request(transaction(storeName, 'readwrite').put(value)); }
export async function putMany(storeName, values) { values.forEach(value => validateRecord(storeName, value)); if (!values.length) return; const store = transaction(storeName, 'readwrite'); values.forEach(value => store.put(value)); return new Promise((resolve,reject) => { store.transaction.oncomplete = resolve; store.transaction.onerror = () => reject(store.transaction.error); }); }
export async function remove(storeName, key) { return request(transaction(storeName, 'readwrite').delete(key)); }
export async function clearStore(storeName) { return request(transaction(storeName, 'readwrite').clear()); }
export async function getSetting(key, fallback) { const item = await get(STORES.settings, key); return item?.value ?? fallback; }
export async function saveSetting(key, value) { return put(STORES.settings, {key, value, updatedAt:new Date().toISOString()}); }
export async function exportDatabase() { const data = {}; for (const name of Object.values(STORES)) data[name] = await getAll(name); return data; }
export async function importDatabase(data) { for (const name of Object.values(STORES)) if (Array.isArray(data?.[name])) await putMany(name, data[name]); }
export async function clearPersonalData() { for (const name of Object.values(STORES)) await clearStore(name); if (connection.objectStoreNames.contains('portfolio_transactions')) await clearStore('portfolio_transactions'); }
export { id };
