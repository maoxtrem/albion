# Arquitectura

La aplicación es un sitio estático de módulos ES6.

```text
index.html
  └─ app.js
      ├─ core/api.js          Fetch, timeout, abort y reintentos
      ├─ core/database.js     IndexedDB versionada
      ├─ core/router.js       Navegación por hash
      ├─ services/            Catálogo, mercado, oro, oportunidades, logística, patrimonio, recolector
      └─ modules/             Renderizado de cada vista
```

## Persistencia y migración

IndexedDB v3 conserva únicamente configuración y datos personales: `settings`, `watchlist`, `saved_opportunities`, `gold_transactions`, `silver_transactions`, `savings_goals`, `price_alerts` y los almacenes logísticos personales existentes. La migración desde versiones anteriores convierte `portfolio_transactions` a movimientos de oro/plata cuando es posible y elimina los almacenes de precios, históricos y logs de recolección. Las cotizaciones y capturas históricas de la API viven solo en memoria mientras la pestaña está abierta. `localStorage` se limita a la ruta activa de la interfaz.

## Flujo de mercado

1. `catalog.service.js` descarga los dos archivos públicos del Albion Online Data Project, los combina y normaliza en memoria. Clasifica solo los objetos comercializables solicitados y conserva peso, tier, encantamiento y nombre.
2. `api.js` compone el host por región y consulta `/prices/{items}.json` con `locations` y `qualities`, en lotes secuenciales de 25 IDs.
3. `market.service.js` normaliza la respuesta, añade región y hora de consulta, y entrega los datos al estado en memoria sin persistirlos.
4. `opportunity.service.js` agrupa por producto/calidad, cruza ciudades distintas y calcula capital, ganancia neta total y por unidad, ganancia por kilogramo cuando existe peso, capacidad de montura, ganancia por viaje cuando existe capacidad, ROI, antigüedad y volumen histórico sin tratarlo como disponibilidad.
5. Las vistas solo representan texto con `textContent` indirectamente mediante valores controlados del catálogo y HTML estructural; no se ejecuta contenido de la API.

## Logística y profundidad

La vista `modules/logistics.js` mantiene una interfaz deliberadamente pequeña: dos selectores de ciudad y un intercambio de sentido. Filtra las oportunidades que ya produjo `opportunity.service.js` para mostrar las conexiones A → B y B → A en tablas independientes. La ordenación por ganancia neta o ROI ocurre en memoria y no repite llamadas a la API. La vista conserva la antigüedad y confianza de las dos cotizaciones, y aclara que disponibilidad, seguridad y cantidad suficiente no están garantizadas.

`logistics.service.js` y sus almacenes personales se conservan para los servicios compartidos, simulaciones y futuras ampliaciones; no forman parte de la interfaz simplificada ni se crean nuevos almacenes de IndexedDB.

El endpoint `orderbook` se solicita bajo demanda para el producto y ciudades elegidos. El simulador consume múltiples niveles de venta y compra, calcula precio promedio ponderado, impuestos, rentabilidad y disponibilidad observada. Cuando solo hay cotización sin cantidad, el resultado queda marcado como disponibilidad desconocida.

## Oro

`gold.service.js` procesa las transacciones en orden cronológico con costo promedio ponderado. Cada compra aumenta el costo restante por importe efectivo más comisión; cada venta retira el costo promedio de las unidades vendidas y reconoce la diferencia como ganancia o pérdida realizada. La valoración no realizada usa el precio de referencia de la API, separado del precio efectivo introducido por el usuario.

## Persistencia

La base `osp-albion-market` usa índices por región/ciudad, producto, fecha, tipo y estado de alerta cuando aplica. Los respaldos JSON contienen solo estos almacenes personales y de configuración, incluyendo monturas, rutas favoritas, operaciones y órdenes manuales.
