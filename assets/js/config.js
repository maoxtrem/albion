export const REGION_CONFIG = {
  west: { label: 'América', short: 'AMÉRICA', host: 'https://west.albion-online-data.com/api/v2/stats' },
  europe: { label: 'Europa', short: 'EUROPA', host: 'https://europe.albion-online-data.com/api/v2/stats' },
  east: { label: 'Asia', short: 'ASIA', host: 'https://east.albion-online-data.com/api/v2/stats' }
};

export const CITIES = ['Bridgewatch','Caerleon','Fort Sterling','Lymhurst','Martlock','Thetford','Brecilien','Black Market'];

export const MARKET_CATEGORIES = ['Armas','Armaduras','Monturas','Herramientas','Alimentos','Pociones','Bolsas','Capas','Recursos','Materiales refinados','Artefactos'];

export const BASE_ITEM_CATALOG = [
  ...['WOOD','ORE','HIDE','FIBER','ROCK'].flatMap(type => [2,3,4,5,6,7,8].map(tier => ({ id:`T${tier}_${type}`, name:`${type === 'WOOD' ? 'Madera' : type === 'ORE' ? 'Mineral' : type === 'HIDE' ? 'Piel' : type === 'FIBER' ? 'Fibra' : 'Piedra'} T${tier}`, category:type === 'WOOD' ? 'Madera' : type === 'ORE' ? 'Mineral' : type === 'HIDE' ? 'Piel' : type === 'FIBER' ? 'Fibra' : 'Piedra', tier, enchantment:'Base' }))),
  ...['PLANKS','METALBAR','LEATHER','CLOTH','STONEBLOCK'].flatMap(type => [2,3,4,5,6,7,8].map(tier => ({ id:`T${tier}_${type}`, name:`${type === 'PLANKS' ? 'Tablones' : type === 'METALBAR' ? 'Lingotes' : type === 'LEATHER' ? 'Cuero' : type === 'CLOTH' ? 'Tela' : 'Bloques de piedra'} T${tier}`, category:'Refinados', tier, enchantment:'Base' })))
];

export const ENCHANTMENTS = [{suffix:'',label:'Base'},{suffix:'_LEVEL1',label:'.1'},{suffix:'_LEVEL2',label:'.2'},{suffix:'_LEVEL3',label:'.3'},{suffix:'_LEVEL4',label:'.4'}];
export const ITEM_CATALOG = BASE_ITEM_CATALOG.flatMap(base => ENCHANTMENTS.map(enchantment => ({...base,id:`${base.id}${enchantment.suffix}`,name:enchantment.label === 'Base' ? base.name : `${base.name} ${enchantment.label}`,enchantment:enchantment.label})));
export const ITEM_MAP = new Map(ITEM_CATALOG.map(item => [item.id, item]));
export const ENCHANTMENT_SUFFIX = new Map(ENCHANTMENTS.map(item => [item.label,item.suffix]));
export const resolveItemId = (baseId, enchantment = 'Base') => `${baseId}${ENCHANTMENT_SUFFIX.get(enchantment) || ''}`;

export const DEFAULT_SETTINGS = {
  region: 'west', intervalMinutes: 5, monitoredItems: ['T4_WOOD','T4_ORE','T4_HIDE','T4_FIBER','T4_ROCK','T5_WOOD','T5_ORE','T5_HIDE','T5_FIBER','T5_ROCK','T4_PLANKS','T4_METALBAR','T4_LEATHER','T4_CLOTH','T4_STONEBLOCK'],
  marketCategories: ['Recursos','Materiales refinados'], cities: ['Bridgewatch','Caerleon','Fort Sterling','Lymhurst','Martlock','Thetford'], premium: false, autoCollect: false, saleTax: 4.5, orderFee: 2.5, transportCost: 0, capital: 100000, quantity: 100, minRoi: 5, maxAgeMinutes: 180, retentionDays: 90, savingsGoal: 1000, mountName: '', mountCapacityKg: 0, goldSaleFeePercent: 0, desiredGoldRoi: 10
};

export function normalizeSettings(raw = {}) { const safe={...DEFAULT_SETTINGS,...raw}; const items=(Array.isArray(safe.monitoredItems)?safe.monitoredItems:DEFAULT_SETTINGS.monitoredItems).filter(item=>ITEM_MAP.has(item)); const cities=(Array.isArray(safe.cities)?safe.cities:DEFAULT_SETTINGS.cities).filter(city=>CITIES.includes(city)); const categories=(Array.isArray(safe.marketCategories)?safe.marketCategories:DEFAULT_SETTINGS.marketCategories).filter(category=>MARKET_CATEGORIES.includes(category)); return {...safe, region:REGION_CONFIG[safe.region] ? safe.region : DEFAULT_SETTINGS.region, intervalMinutes:Math.max(1,Number(safe.intervalMinutes)||5), monitoredItems:items.length?items:DEFAULT_SETTINGS.monitoredItems, marketCategories:categories.length?categories:DEFAULT_SETTINGS.marketCategories, cities:cities.length?cities:DEFAULT_SETTINGS.cities, autoCollect:Boolean(safe.autoCollect), capital:Math.max(0,Number(safe.capital)||0), quantity:Math.max(1,Number(safe.quantity)||1), saleTax:Math.max(0,Number(safe.saleTax)||0), orderFee:Math.max(0,Number(safe.orderFee)||0), transportCost:Math.max(0,Number(safe.transportCost)||0), minRoi:Math.max(0,Number(safe.minRoi)||0), maxAgeMinutes:Math.max(1,Number(safe.maxAgeMinutes)||180), retentionDays:Math.max(1,Number(safe.retentionDays)||90), savingsGoal:Math.max(1,Number(safe.savingsGoal)||1), mountName:String(safe.mountName || '').slice(0,100), mountCapacityKg:Math.max(0,Number(safe.mountCapacityKg)||0), goldSaleFeePercent:Math.min(99.99,Math.max(0,Number(safe.goldSaleFeePercent)||0)), desiredGoldRoi:Math.max(0,Number(safe.desiredGoldRoi)||0)}; }

export const ROUTE_TITLES = { dashboard:'Resumen de mercado', market:'Mercado', watchlist:'Lista de vigilancia', opportunities:'Oportunidades comerciales', logistics:'Logística y rutas', portfolio:'Banco personal', history:'Histórico', settings:'Configuración' };
