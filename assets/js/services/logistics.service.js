import { get, getAll, put, remove, STORES, id } from '../core/database.js';
import { fetchOrderBook } from '../core/api.js';
import { ageMinutes, validPrice, validQuoteDate } from '../core/utils.js';
import { catalogItem } from './catalog.service.js';

export const DEFAULT_MOUNTS = [
  {id:'mount-ox-t3', name:'Buey T3', capacityKg:1503, gallopPercent:60, builtIn:true},
  {id:'mount-ox-t5', name:'Buey T5', capacityKg:1901, gallopPercent:80, builtIn:true}
];

export const DEFAULT_LOGISTICS_SETTINGS = {
  key:'default', currentCity:'Bridgewatch', capital:100000, reserveSilver:0, mountId:'mount-ox-t3', capacityKg:1503,
  inventoryWeightKg:0, allowedCities:['Bridgewatch','Caerleon','Fort Sterling','Lymhurst','Martlock','Thetford'],
  minRoi:5, maxQuoteAgeMinutes:180, travelMinutes:30, premium:false, taxNoPremium:8, taxPremium:4, transportCost:0
};

export const orderBookKey = (region, itemId, city, quality = 1) => `${region}:${itemId}:${city}:${quality}`;

export async function getLogisticsSettings() { return {...DEFAULT_LOGISTICS_SETTINGS, ...(await get(STORES.logistics_settings, 'default') || {})}; }
export async function saveLogisticsSettings(input) { const value={...DEFAULT_LOGISTICS_SETTINGS,...input,key:'default',updatedAt:new Date().toISOString()}; return put(STORES.logistics_settings,value); }
export async function getMounts() { return getAll(STORES.mounts); }
export async function ensureDefaultMounts() { const mounts=await getMounts(); if(!mounts.length) await Promise.all(DEFAULT_MOUNTS.map(mount=>put(STORES.mounts,{...mount,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}))); return getMounts(); }
export async function saveMount(input) { if(!input.name || Number(input.capacityKg) < 0) throw new Error('Nombre y capacidad de montura son obligatorios.'); return put(STORES.mounts,{id:input.id || id(),name:String(input.name).trim().slice(0,80),capacityKg:Number(input.capacityKg)||0,gallopPercent:Math.max(0,Math.min(200,Number(input.gallopPercent)||0)),createdAt:input.createdAt || new Date().toISOString(),updatedAt:new Date().toISOString()}); }
export async function deleteMount(mountId) { return remove(STORES.mounts,mountId); }
export async function getFavoriteRoutes() { return getAll(STORES.favorite_routes); }
export async function saveFavoriteRoute(route) { return put(STORES.favorite_routes,{...route,id:route.id || id(),savedAt:route.savedAt || new Date().toISOString()}); }
export async function getTradeOperations() { return getAll(STORES.trade_operations); }
export async function saveTradeOperation(operation) { return put(STORES.trade_operations,{...operation,id:operation.id || id(),date:operation.date || new Date().toISOString()}); }
export async function getManualOrders() { return getAll(STORES.manual_orders); }
export async function saveManualOrder(order) { return put(STORES.manual_orders,{...order,id:order.id || id(),price:Number(order.price),amount:Number(order.amount),observedAt:order.observedAt || new Date().toISOString(),createdAt:order.createdAt || new Date().toISOString()}); }
export async function deleteManualOrder(orderId) { return remove(STORES.manual_orders,orderId); }

function finite(value) { return Number.isFinite(Number(value)) ? Number(value) : null; }
function normalizeLevel(level) { const price=finite(level?.price ?? level?.unit_price); const amount=finite(level?.amount ?? level?.quantity ?? level?.count); return price && price > 0 ? {price,amount:amount !== null && amount > 0 ? amount : null,updatedAt:level?.updated_at || null} : null; }
export function normalizeOrderBooks(rows = []) { return rows.map(row => ({...row,sell:(row.sell || []).map(normalizeLevel).filter(Boolean).sort((a,b)=>a.price-b.price),buy:(row.buy || []).map(normalizeLevel).filter(Boolean).sort((a,b)=>b.price-a.price)})); }
export async function collectOrderBook({region,itemId,cities,quality=1,signal}) { return normalizeOrderBooks(await fetchOrderBook({region,itemId,cities,quality,signal})); }

function manualLevels(manualOrders, region, itemId, city, side, maxAgeMinutes) {
  return manualOrders.filter(order => (order.region || region) === region && order.itemId === itemId && order.city === city && order.side === side && ageMinutes(order.observedAt) <= maxAgeMinutes).map(order => ({price:Number(order.price),amount:Number(order.amount),updatedAt:order.observedAt,manual:true})).sort((a,b)=>side === 'sell' ? a.price-b.price : b.price-a.price);
}
function apiLevels(orderBooks, region, itemId, city, quality, side) { return orderBooks?.[orderBookKey(region,itemId,city,quality)]?.[side] || []; }
function levelsFor({state,region,itemId,city,quality,side,maxAgeMinutes}) { const manual=manualLevels(state.manualOrders || [],region,itemId,city,side,maxAgeMinutes); return manual.length ? manual : apiLevels(state.orderBooks,region,itemId,city,quality,side); }
function fallbackLevel(row, side) { const price=side === 'sell' ? Number(row?.sell_price_min) : Number(row?.buy_price_max); const date=side === 'sell' ? row?.sell_price_min_date : row?.buy_price_max_date; return validPrice(price) && validQuoteDate(date) ? [{price,amount:null,updatedAt:date,unknownAvailability:true}] : []; }

export function fillLevels(levels, {capital,capacityKg,weightKg,maxUnits=Infinity}) {
  let spent=0, quantity=0, weighted=0, availabilityKnown=true;
  for (const level of levels) {
    if (quantity >= maxUnits) break;
    const byCapital=Math.floor((capital-spent)/level.price); const byWeight=weightKg ? Math.floor(Math.max(0,capacityKg - quantity*weightKg)/weightKg) : Infinity; const room=Math.min(maxUnits-quantity,byCapital,byWeight);
    if (room <= 0) break;
    const amount=level.amount === null ? room : Math.min(room,Math.floor(level.amount)); if (level.amount === null) availabilityKnown=false; if (amount <= 0) continue;
    quantity+=amount; spent+=amount*level.price; weighted+=amount*level.price;
  }
  return {quantity,spent,averagePrice:quantity ? weighted/quantity : 0,availabilityKnown};
}
export function sellLevels(levels, quantity) { let sold=0, gross=0, availabilityKnown=true; for (const level of levels) { if(sold>=quantity)break; const amount=level.amount === null ? quantity-sold : Math.min(quantity-sold,Math.floor(level.amount)); if(level.amount === null)availabilityKnown=false; if(amount<=0)continue; sold+=amount;gross+=amount*level.price; } return {quantity:sold,gross,averagePrice:sold ? gross/sold : 0,availabilityKnown}; }

function quoteRow(rows, itemId, city, quality, side) { return rows.find(row => row.item_id === itemId && row.city === city && Number(row.quality || 1) === Number(quality || 1) && (side === 'sell' ? row.validSell : row.validBuy)); }
function ageFor(row, side) { return ageMinutes(side === 'sell' ? row?.sell_price_min_date : row?.buy_price_max_date); }

export function simulateTrade({itemId,origin,destination,region='west',quality=1,capital=0,capacityKg=0,inventoryWeightKg=0,maxQuoteAgeMinutes=180,minRoi=0,taxRate=8,orderFee=0,transportCost=0,travelMinutes=30,quantity=Infinity,state,catalog=[]}) {
  const item=catalogItem(itemId,catalog); const weightKg=finite(item?.weightKg); const usableCapacity=Math.max(0,Number(capacityKg || 0)-Number(inventoryWeightKg || 0)); const originRow=quoteRow(state.marketRows || [],itemId,origin,quality,'sell'); const destinationRow=quoteRow(state.marketRows || [],itemId,destination,quality,'buy');
  const originLevels=levelsFor({state,region,itemId,city:origin,quality,side:'sell',maxAgeMinutes:maxQuoteAgeMinutes}); const destinationLevels=levelsFor({state,region,itemId,city:destination,quality,side:'buy',maxAgeMinutes:maxQuoteAgeMinutes}); const buys=originLevels.length ? originLevels : fallbackLevel(originRow,'sell'); const sells=destinationLevels.length ? destinationLevels : fallbackLevel(destinationRow,'buy');
  if(!buys.length || !sells.length) return null;
  const saleCapacity=sells.reduce((total,level)=>total + (level.amount === null ? Infinity : level.amount),0); const maxUnits=Math.min(Number(quantity) || Infinity, saleCapacity); const purchase=fillLevels(buys,{capital:Math.max(0,Number(capital) || 0),capacityKg:usableCapacity,weightKg,maxUnits}); if(!purchase.quantity) return null; const sale=sellLevels(sells,purchase.quantity); if(!sale.quantity) return null;
  const quantityUsed=Math.min(purchase.quantity,sale.quantity); const investment=quantityUsed ? purchase.spent * quantityUsed/purchase.quantity : 0; const gross=sale.gross * quantityUsed/sale.quantity; const tax=gross*(Number(taxRate)||0)/100; const fee=gross*(Number(orderFee)||0)/100; const net=gross-investment-tax-fee-(Number(transportCost)||0); const roi=investment ? net/investment*100 : 0; if(roi < Number(minRoi || 0)) return null;
  const depthKnown=originLevels.length > 0 && destinationLevels.length > 0 && purchase.availabilityKnown && sale.availabilityKnown; const quoteAge=Math.max(ageFor(originRow,'sell'),ageFor(destinationRow,'buy')); return {id:`${region}:${itemId}:${origin}:${destination}:${quality}`,itemId,name:item?.name || itemId,category:item?.category || 'Otros',origin,destination,region,quality,weightKg,quantity:quantityUsed,investment,gross,tax,fee,transportCost:Number(transportCost)||0,net,netPerUnit:net/quantityUsed,netPerKg:weightKg ? net/quantityUsed/weightKg : null,roi,averageBuyPrice:purchase.averagePrice,averageSellPrice:sale.averagePrice,availableAtOrigin:purchase.availabilityKnown ? purchase.quantity : null,demandAtDestination:sale.availabilityKnown ? sale.quantity : null,availabilityKnown:depthKnown,quoteAge,stale:quoteAge > Number(maxQuoteAgeMinutes || 180),travelMinutes:Number(travelMinutes)||0,profitPerHour:Number(travelMinutes) > 0 ? net/(Number(travelMinutes)/60) : null,capitalRequired:investment};
}

function validLeg(leg, settings) { return leg && leg.net > 0 && !leg.stale && leg.roi >= Number(settings.minRoi || 0); }
export function calculateLogistics(state) {
  const settings=state.logisticsSettings || DEFAULT_LOGISTICS_SETTINGS; const cities=[settings.currentCity,...(settings.allowedCities || [])].filter((city,index,array)=>city && array.indexOf(city)===index); const rows=state.marketRows || []; const grouped=new Map(); rows.forEach(row=>{const group=`${row.item_id}:${row.quality || 1}`; if(!grouped.has(group))grouped.set(group,{itemId:row.item_id,quality:row.quality || 1});}); const taxRate=settings.premium ? settings.taxPremium : settings.taxNoPremium; const capital=Math.max(0,Number(settings.capital||0)-Number(settings.reserveSilver||0)); const capacity=Number(settings.capacityKg||0);
  const bestLeg=(origin,destination)=>{let best=null; for(const {itemId,quality} of grouped.values()){const leg=simulateTrade({itemId,origin,destination,region:state.settings.region,quality,capital,capacityKg:capacity,inventoryWeightKg:settings.inventoryWeightKg,maxQuoteAgeMinutes:settings.maxQuoteAgeMinutes,minRoi:settings.minRoi,taxRate,orderFee:state.settings.orderFee,transportCost:settings.transportCost,travelMinutes:settings.travelMinutes,state,catalog:state.catalog}); if(validLeg(leg,settings) && (!best || leg.net > best.net))best=leg;} return best;};
  const graphEdges=[]; for(const origin of cities)for(const destination of cities)if(origin!==destination){const leg=bestLeg(origin,destination);if(leg)graphEdges.push(leg);}
  const edgeMap=new Map(graphEdges.map(edge=>[`${edge.origin}|${edge.destination}`,edge])); const routes=[]; const origin=settings.currentCity; const others=cities.filter(city=>city!==origin); const addRoute=(stops,legs)=>{if(legs.every(Boolean)){const investment=legs.reduce((sum,leg)=>sum+leg.investment,0),net=legs.reduce((sum,leg)=>sum+leg.net,0),minutes=legs.reduce((sum,leg)=>sum+leg.travelMinutes,0);routes.push({id:`${origin}:${stops.join('>')}`,origin,stops,legs,investment,net,roi:investment ? net/investment*100 : 0,totalMinutes:minutes,profitPerHour:minutes ? net/(minutes/60) : null,availabilityKnown:legs.every(leg=>leg.availabilityKnown),stale:legs.some(leg=>leg.stale)});}};
  for(const city of others)addRoute([origin,city,origin],[edgeMap.get(`${origin}|${city}`),edgeMap.get(`${city}|${origin}`)]);
  for(const first of others)for(const second of others.filter(city=>city!==first))addRoute([origin,first,second,origin],[edgeMap.get(`${origin}|${first}`),edgeMap.get(`${first}|${second}`),edgeMap.get(`${second}|${origin}`)]);
  return {graphEdges,routes:routes.sort((a,b)=>b.profitPerHour-a.profitPerHour)};
}
