# OSP Albion Market Intelligence

Aplicación local de inteligencia comercial para Albion Online. Consulta precios reales desde Albion Online Data Project, compara ciudades, calcula arbitraje, mantiene un histórico temporal en memoria y permite llevar un registro manual del patrimonio.

## Ejecutar

### Docker Compose

```bash
docker compose up -d --build
```

Abre <http://localhost>. El proxy inverso escucha en el puerto 80 y reenvía a la aplicación dentro de la red Docker. Para usar otro puerto del host si el 80 está ocupado:

```bash
ALBION_PROXY_PORT=8090 docker compose up -d --build
```

Comprobar estado y logs:

```bash
docker compose ps
docker compose logs -f albion-market
```

Detener el servicio:

```bash
docker compose down
```

Pruebas financieras:

```bash
node --test tests/*.test.mjs
```

La arquitectura usa dos servicios: `proxy` expone el puerto 80 y `albion-market` sirve los archivos estáticos con Nginx en la red interna. La aplicación continúa consultando la API pública desde el navegador y mantiene sus datos en IndexedDB del navegador.

### Servidor Python

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Abre <http://127.0.0.1:8080>. No requiere compilación, backend ni claves API. La primera consulta necesita conexión a Internet para acceder a la API regional.

## Alcance actual

- Dashboard con estado de API, precio de oro, métricas y gráfico local.
- Catálogo de Albion Online Data Project con armas, armaduras, monturas, herramientas, alimentos, pociones, bolsas, capas, recursos, materiales refinados y artefactos.
- Selección de categorías y consulta de precios secuencial por lotes, sin descargar todo el mercado en una sola solicitud.
- Motor de oportunidades entre ciudades usando `sell_price_min` como compra inmediata y `buy_price_max` como venta inmediata.
- Ganancia neta por unidad y kilogramo, capital necesario, ganancia potencial por viaje, capacidad de montura, ROI, volumen histórico cuando la fuente lo entrega y antigüedad de cotizaciones.
- Módulo de rutas simplificado: selecciona Ciudad A y Ciudad B, intercambia el sentido y consulta dos tablas independientes de oportunidades rentables.
- Simulador de órdenes escalonadas que consume primero los precios más bajos y permite registrar órdenes observadas manualmente.
- Impuestos, tarifa de órdenes, transporte, capital, cantidad, ROI mínimo, antigüedad y capacidad de montura configurables.
- IndexedDB versionada, respaldo JSON, importación validada, CSV de mercado y retención de históricos.
- Recolector automático mientras la pestaña permanezca activa.
- Banco personal manual para movimientos de plata/oro y metas de ahorro.
- Lista de vigilancia por producto, ciudad, región, calidad y precios objetivo, con alertas mientras la aplicación está abierta.
- Contabilidad de oro con costo promedio ponderado, ventas parciales, comisiones y separación entre precio efectivo y referencia de API.

IndexedDB v3 conserva estos almacenes personales: `watchlist`, `saved_opportunities`, `gold_transactions`, `silver_transactions`, `savings_goals`, `price_alerts`, `mounts`, `favorite_routes`, `trade_operations`, `logistics_settings` y `manual_orders`, además de la configuración. Los precios de mercado, oro e históricos de la API no se guardan allí.

## Limitaciones importantes

Los datos provienen de órdenes observadas por Albion Online Data Project. El endpoint de profundidad devuelve niveles agregados por precio y cantidad, pero puede estar vacío. Cuando la profundidad no está disponible, la aplicación marca la disponibilidad como desconocida y no inventa cantidades. El volumen histórico, cuando aparece, no se interpreta como inventario actual y el riesgo de transporte no se clasifica como seguro sin información externa.

La interfaz usa CDN para Bootstrap, Bootstrap Icons y Chart.js. Para un entorno completamente desconectado habría que descargar esas dependencias y servirlas localmente. IndexedDB conserva solo datos personales y preferencias de configuración; los precios e históricos de la API no se duplican en la base local.

En `Logística y rutas`, las dos tablas reutilizan `state.opportunities`, calculado por el motor común de oportunidades. Cambiar ciudades u ordenar por ganancia neta/ROI solo filtra y ordena esos datos en memoria; no genera consultas adicionales. Se muestran la compra (`sell_price_min`) y venta (`buy_price_max`), cargos, ganancia después de impuestos, antigüedad y confianza de ambas cotizaciones. La cantidad disponible, la seguridad del trayecto y la existencia de mercancía suficiente no se asumen.

Consulta las decisiones y pendientes en [docs/progress.md](docs/progress.md) y la arquitectura en [docs/architecture.md](docs/architecture.md).
