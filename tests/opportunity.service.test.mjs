import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOpportunity } from '../assets/js/services/opportunity.service.js';

const now = new Date().toISOString();
const settings = { capital: 10000, quantity: 10, saleTax: 5, orderFee: 1, transportCost: 100, minRoi: 0, maxAgeMinutes: 180, mountName: 'Montura de prueba', mountCapacityKg: 20 };
const catalog = [{ id: 'T4_TEST', name: 'Objeto de prueba', category: 'Recursos', tier: 4, enchantment: 'Base', weightKg: 2 }];
const quote = (city, sellPrice, buyPrice, volume = null) => ({ item_id: 'T4_TEST', city, region: 'west', quality: 1, sell_price_min: sellPrice, buy_price_max: buyPrice, sell_price_min_date: now, buy_price_max_date: now, validSell: true, validBuy: true, historicalVolume: volume });

test('calcula neto unitario, neto por kg y beneficio por viaje', () => {
  const opportunity = calculateOpportunity(quote('Bridgewatch', 100, 0), quote('Caerleon', 0, 150, 420), settings, catalog);
  assert.equal(opportunity.quantity, 10);
  assert.equal(opportunity.capitalRequired, 1000);
  assert.equal(opportunity.net, 310);
  assert.equal(opportunity.netPerUnit, 31);
  assert.equal(opportunity.netPerKg, 15.5);
  assert.equal(opportunity.tripQuantity, 10);
  assert.equal(opportunity.potentialProfitPerTrip, 310);
  assert.equal(opportunity.historicalVolume, 420);
});

test('deja N/D el cálculo por viaje sin capacidad de montura', () => {
  const opportunity = calculateOpportunity(quote('Bridgewatch', 100, 0), quote('Caerleon', 0, 150), {...settings, mountCapacityKg: 0}, catalog);
  assert.equal(opportunity.tripQuantity, null);
  assert.equal(opportunity.potentialProfitPerTrip, null);
  assert.equal(opportunity.netPerKg, 15.5);
});
