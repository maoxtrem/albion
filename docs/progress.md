# Progreso de implementación

## Completado

- Fase 1: arquitectura modular, navegación responsive, tema oscuro, catálogo inicial, configuración regional y tabla de mercado.
- Fase 2: motor de oportunidades con filtros, antigüedad, inversión, impuestos, tarifa, transporte, ganancia neta, ROI y confianza.
- Fase 3: IndexedDB versionada con almacenes personales, respaldo JSON, importación, CSV y recolector periódico.
- Fase 4: dashboard y gráficas de oro e histórico temporal de productos durante la sesión.
- Fase 5: banco personal manual, saldo de plata/oro, precio medio, patrimonio y meta de ahorro.
- Fase 6 inicial: documentación, validación de sintaxis de todos los módulos y prueba HTTP local.
- Empaquetado Docker: `Dockerfile`, Nginx, `docker-compose.yml`, healthcheck y puerto configurable mediante `ALBION_PROXY_PORT`.
- Refactor de persistencia: IndexedDB v2 con `watchlist`, `saved_opportunities`, `gold_transactions`, `silver_transactions`, `savings_goals` y `price_alerts`; precios e históricos externos solo en memoria.
- Módulo de oro con costo promedio ponderado, ventas parciales, comisiones, P&L realizado/no realizado, precio de recuperación y precio objetivo.
- Lista de vigilancia con alertas visuales durante la sesión y validación de antigüedad.
- Integración del catálogo oficial publicado por Albion Online Data Project, con 11 categorías comerciales, pesos y nombres localizados en memoria.
- Selector de categorías, consultas de precios por lotes secuenciales y métricas de transporte: neto por unidad/kg, capital, por viaje, capacidad, ROI, antigüedad y volumen histórico no disponible cuando la fuente no lo entrega.
- Servicios logísticos conservados en IndexedDB v3, con monturas Buey T3/T5, órdenes manuales, profundidad REST bajo demanda, simulador por múltiples niveles y rutas circulares dirigidas.
- Pruebas de logística para órdenes escalonadas, límites de capital/carga, impuestos y rentabilidad circular.
- Simplificación de rutas: dos ciudades, intercambio A/B y tablas direccionales reutilizando el motor de oportunidades, sin solicitudes API adicionales.

## Decisiones

- Se trabaja como sitio estático sin backend y sin publicación.
- Los precios se excluyen del cálculo si son cero o tienen fecha inválida.
- Las respuestas de API no se retienen después de cerrar o recargar la sesión; solo se conserva la información personal respaldable.
- El volumen disponible y el riesgo de transporte se muestran como desconocidos, no como certezas.

## Pendientes

- Añadir pruebas automatizadas de navegador y fixtures de API.
- Conectar un consumidor externo NATS en una futura arquitectura con backend; el navegador no abre conexiones NATS y actualmente ofrece registro manual de órdenes.
- Verificar con fuentes actuales las tarifas exactas del juego antes de ofrecer presets; por ahora son parámetros editables.
