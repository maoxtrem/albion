import { $, escapeHtml } from '../core/utils.js';
import { CITIES } from '../config.js';
import { renderDirectionalOpportunityTable } from './opportunities.js';

const cityOptions = (selected = '') => CITIES
  .map(city => `<option value="${escapeHtml(city)}" ${city === selected ? 'selected' : ''}>${escapeHtml(city)}</option>`)
  .join('');

function positiveDirection(state, origin, destination) {
  return (state.opportunities || [])
    .filter(item => item.origin === origin && item.destination === destination && item.net > 0);
}

export function renderLogistics(state) {
  const root = $('#logisticsView');
  const cityA = state.routeCityA || state.settings.cities?.[0] || CITIES[0];
  const cityB = state.routeCityB || state.settings.cities?.find(city => city !== cityA) || CITIES[1];
  const sameCity = cityA === cityB;
  const opportunitiesAB = sameCity ? [] : positiveDirection(state, cityA, cityB);
  const opportunitiesBA = sameCity ? [] : positiveDirection(state, cityB, cityA);

  root.innerHTML = `
    <div class="section-header">
      <div>
        <h2>Rutas comerciales</h2>
        <p>Compara oportunidades rentables entre dos ciudades usando las cotizaciones ya consultadas.</p>
      </div>
      <span class="badge-soft ${state.connection === 'online' ? 'badge-green' : 'badge-yellow'}"><i class="bi bi-arrow-repeat"></i> Datos en memoria</span>
    </div>
    <div class="card-panel route-picker mb-3">
      <div class="panel-body">
        <div class="row align-items-end g-3">
          <div class="col-md-5"><label class="form-label" for="routeCityA">Ciudad A</label><select class="form-select" id="routeCityA">${cityOptions(cityA)}</select></div>
          <div class="col-md-2 text-center"><button class="btn-outline-custom route-swap" id="routeSwap" type="button" title="Intercambiar ciudades"><i class="bi bi-arrow-left-right"></i><span class="d-md-none ms-2">Intercambiar</span></button></div>
          <div class="col-md-5"><label class="form-label" for="routeCityB">Ciudad B</label><select class="form-select" id="routeCityB">${cityOptions(cityB)}</select></div>
        </div>
        <div class="small-note mt-3"><i class="bi bi-info-circle"></i> Se aplican los impuestos, cantidad, categorías, vigencia y capital de la configuración global. La disponibilidad y la seguridad de la ruta no se asumen.</div>
      </div>
    </div>
    ${sameCity ? `<div class="card-panel"><div class="empty-state"><i class="bi bi-signpost"></i><strong>Selecciona dos ciudades diferentes</strong><span>Elige una ciudad de origen y otra de destino para comparar ambos sentidos.</span></div></div>` : `
      ${renderDirectionalOpportunityTable({ title: `${cityA} → ${cityB}`, items: opportunitiesAB, state, sortId: 'routeSortAB', sortKey: state.routeSortAB || 'net' })}
      ${renderDirectionalOpportunityTable({ title: `${cityB} → ${cityA}`, items: opportunitiesBA, state, sortId: 'routeSortBA', sortKey: state.routeSortBA || 'net' })}
    `}
  `;

  $('#routeCityA')?.addEventListener('change', event => {
    const next = event.target.value;
    if (next === state.routeCityB) state.routeCityB = cityA;
    state.routeCityA = next;
    renderLogistics(state);
  });
  $('#routeCityB')?.addEventListener('change', event => {
    const next = event.target.value;
    if (next === state.routeCityA) state.routeCityA = cityB;
    state.routeCityB = next;
    renderLogistics(state);
  });
  $('#routeSwap')?.addEventListener('click', () => {
    [state.routeCityA, state.routeCityB] = [cityB, cityA];
    renderLogistics(state);
  });
  $('#routeSortAB')?.addEventListener('change', event => {
    state.routeSortAB = event.target.value;
    renderLogistics(state);
  });
  $('#routeSortBA')?.addEventListener('change', event => {
    state.routeSortBA = event.target.value;
    renderLogistics(state);
  });
}
