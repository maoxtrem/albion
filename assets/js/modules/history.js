import { $, formatSilver, ageLabel } from '../core/utils.js';
import { catalogForCategories } from '../services/catalog.service.js';
let chart; let itemId='T4_WOOD'; let city='Bridgewatch';
export function renderHistory(state) { const root=$('#historyView'); const items=[...new Map([...catalogForCategories(state.catalog,state.settings.marketCategories),...state.marketRows.map(row=>({id:row.item_id,name:row.item_id}))].map(item=>[item.id,item])).values()]; if(!items.some(item=>item.id===itemId))itemId=items[0]?.id || 'T4_WOOD'; const history=state.marketHistory.filter(row => row.item_id===itemId && row.city===city).sort((a,b)=>new Date(a.capturedAt)-new Date(b.capturedAt)); root.innerHTML=`<div class="section-header"><div><h2>Histórico local</h2><p>Solo se dibujan puntos descargados o recolectados; no se interpolan datos ausentes.</p></div><div class="toolbar"><select class="form-select" id="historyItem">${items.map(item=>`<option value="${item.id}" ${item.id===itemId?'selected':''}>${item.name}</option>`).join('')}</select><select class="form-select" id="historyCity">${state.settings.cities.map(item=>`<option ${item===city?'selected':''}>${item}</option>`).join('')}</select></div></div><div class="row g-3"><div class="col-xl-8"><div class="card-panel"><div class="panel-header"><h3>Precio observado · ${itemId} · ${city}</h3><span class="badge-soft badge-yellow">${history.length} puntos</span></div><div class="panel-body"><div class="chart-box"><canvas id="historyChart"></canvas></div></div></div></div><div class="col-xl-4"><div class="card-panel h-100"><div class="panel-header"><h3>Sobre los datos</h3></div><div class="panel-body"><div class="stat-line"><span>Fuente</span><strong>Memoria de sesión</strong></div><div class="stat-line"><span>Producto</span><strong>${itemId}</strong></div><div class="stat-line"><span>Ciudad</span><strong>${city}</strong></div><div class="stat-line"><span>Último punto</span><strong>${history.length ? ageLabel(history.at(-1).capturedAt) : '—'}</strong></div><p class="small-note mt-3 mb-0">Estas capturas desaparecen al cerrar o recargar la pestaña. No se duplican en IndexedDB ni sustituyen al histórico oficial de la API.</p></div></div></div></div>`; $('#historyItem').addEventListener('change',e=>{itemId=e.target.value;renderHistory(state)}); $('#historyCity').addEventListener('change',e=>{city=e.target.value;renderHistory(state)}); draw(history); }
function draw(rows) {
  const canvas = $('#historyChart');
  if (!canvas || !window.Chart) return;
  chart?.destroy();
  chart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: rows.map(row => ageLabel(row.capturedAt)),
      datasets: [
        {label:'Compra inmediata', data:rows.map(row=>row.sell_price_min||null), borderColor:'#48d39b', tension:.3, spanGaps:false},
        {label:'Venta inmediata', data:rows.map(row=>row.buy_price_max||null), borderColor:'#67a7ff', tension:.3, spanGaps:false}
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {mode:'index', intersect:false},
      plugins: {
        legend: {labels:{color:'#9aa8ba',font:{size:11}}},
        tooltip: {callbacks:{label:ctx=>`${ctx.dataset.label}: ${formatSilver(ctx.parsed.y)}`}}
      },
      scales: {
        x: {grid:{display:false},ticks:{color:'#718094',maxTicksLimit:8,font:{size:10}}},
        y: {grid:{color:'#273446'},ticks:{color:'#718094',callback:value=>formatSilver(value,true),font:{size:10}}}
      }
    }
  });
}
