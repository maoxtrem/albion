import test from 'node:test';
import assert from 'node:assert/strict';
import { orderBookKey, simulateTrade, calculateLogistics } from '../assets/js/services/logistics.service.js';

const now = new Date().toISOString();
const catalog = [
  {id:'T4_TEST', name:'Objeto de prueba', category:'Recursos', tier:4, enchantment:'Base', weightKg:2},
  {id:'T4_OTHER', name:'Otro objeto', category:'Recursos', tier:4, enchantment:'Base', weightKg:1}
];
const baseState = {settings:{region:'west', orderFee:0}, catalog, marketRows:[], manualOrders:[], orderBooks:{}};

test('consume múltiples órdenes de venta empezando por la más barata', () => {
  const state = {...baseState, orderBooks:{
    [orderBookKey('west','T4_TEST','Bridgewatch',1)]: {sell:[{price:100,amount:3},{price:120,amount:10}],buy:[]},
    [orderBookKey('west','T4_TEST','Caerleon',1)]: {sell:[],buy:[{price:200,amount:10}]}
  }};
  const result = simulateTrade({itemId:'T4_TEST',origin:'Bridgewatch',destination:'Caerleon',capital:500,capacityKg:10,taxRate:8,transportCost:0,travelMinutes:30,state,catalog});
  assert.equal(result.quantity,4);
  assert.equal(result.investment,420);
  assert.equal(result.averageBuyPrice,105);
  assert.equal(result.net,316);
  assert.equal(result.availabilityKnown,true);
});

test('respeta simultáneamente capital y carga disponible', () => {
  const state = {...baseState, orderBooks:{
    [orderBookKey('west','T4_TEST','Bridgewatch',1)]: {sell:[{price:100,amount:100}],buy:[]},
    [orderBookKey('west','T4_TEST','Caerleon',1)]: {sell:[],buy:[{price:200,amount:100}]}
  }};
  const result = simulateTrade({itemId:'T4_TEST',origin:'Bridgewatch',destination:'Caerleon',capital:10000,capacityKg:5,taxRate:0,state,catalog});
  assert.equal(result.quantity,2);
  assert.equal(result.investment,200);
});

test('calcula una ruta circular de dos ciudades con ganancia por hora', () => {
  const quote = (item_id, city, buy, sell) => ({item_id, city, region:'west', quality:1, sell_price_min:buy, buy_price_max:sell, sell_price_min_date:now, buy_price_max_date:now, validSell:true, validBuy:true});
  const state = {settings:{region:'west',orderFee:0},catalog,marketRows:[
    quote('T4_TEST','Bridgewatch',100,200), quote('T4_TEST','Caerleon',100,200),
    quote('T4_OTHER','Bridgewatch',100,200), quote('T4_OTHER','Caerleon',100,200)
  ],manualOrders:[],orderBooks:{},logisticsSettings:{currentCity:'Bridgewatch',allowedCities:['Bridgewatch','Caerleon'],capital:10000,reserveSilver:0,capacityKg:100,inventoryWeightKg:0,minRoi:5,maxQuoteAgeMinutes:180,travelMinutes:30,premium:false,taxNoPremium:8,taxPremium:4,transportCost:0}};
  const result = calculateLogistics(state);
  assert.equal(result.routes.length,1);
  assert.equal(result.routes[0].stops.join('>'),'Bridgewatch>Caerleon>Bridgewatch');
  assert.equal(result.routes[0].legs.length,2);
  assert.equal(result.routes[0].totalMinutes,60);
  assert.ok(result.routes[0].profitPerHour > 0);
});
