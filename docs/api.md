# API de Albion Online Data Project

La aplicación usa los servidores regionales documentados por el proyecto:

- América: `https://west.albion-online-data.com/api/v2/stats`
- Europa: `https://europe.albion-online-data.com/api/v2/stats`
- Asia: `https://east.albion-online-data.com/api/v2/stats`

Endpoints usados:

- `GET /prices/{item_ids}.json?locations=...&qualities=1`
- `GET /gold.json?count=30`
- `GET /orderbook/{item_id}.json?locations=...&qualities=1`

Catálogo usado en memoria:

- `https://raw.githubusercontent.com/ao-data/ao-bin-dumps/master/items.json` aporta categoría, tier, peso y disponibilidad para el mercado.
- `https://raw.githubusercontent.com/ao-data/ao-bin-dumps/master/formatted/items.json` aporta nombres localizados.

El precio se consulta en lotes de 25 identificadores, en serie, con una pausa conservadora entre lotes. La documentación actual del proyecto indica un límite de 100 solicitudes por minuto y 300 por cinco minutos; el cliente evita paralelizar lotes y reintenta de forma limitada ante fallos. Si el usuario selecciona muchas categorías, la actualización puede tardar más.

La documentación pública indica que cada servidor tiene documentación, límites de frecuencia y ubicaciones propias. Los campos de precios se interpretan así:

- `sell_price_min`: compra inmediata observada.
- `buy_price_max`: venta inmediata observada.
- `sell_price_min_date` y `buy_price_max_date`: fechas independientes que deben validarse.

El endpoint `orderbook` está integrado bajo demanda en Logística. Devuelve niveles agregados con precio y cantidad (`amount`) para `sell` y `buy`; la respuesta puede contener listas vacías. Las órdenes se ordenan por precio y el simulador consume primero las ventas más baratas y las compras de destino más altas. No se convierten cotizaciones sin cantidad en inventario disponible.

La aplicación aplica timeout, cancelación, hasta dos reintentos controlados y evita solicitudes concurrentes duplicadas mediante el recolector. El endpoint histórico puede servir series de precios, pero no se confunde con inventario disponible; el volumen queda en `N/D` cuando la respuesta consultada no lo proporciona. NATS queda preparado como futura integración externa, pero no se conecta desde el navegador para conservar la arquitectura sin backend.

Las respuestas de precios y oro no se persisten en IndexedDB. Se mantienen en memoria durante la sesión para dashboard, comparaciones, alertas e histórico temporal; al cerrar o recargar la pestaña se vuelven a consultar.
