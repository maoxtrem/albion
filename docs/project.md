# Proyecto

## Propósito

OSP Albion Market Intelligence ayuda a decidir qué comprar, dónde comprar, dónde vender y cuánto podría dejar una ruta, con datos observados y parámetros editables.

## Principios

1. No presentar como garantizado aquello que la API no mide: volumen, ejecución o riesgo de transporte.
2. Mantener separadas las fechas de la cotización original y la captura local.
3. Validar precios mayores que cero y rechazar fechas `0001-01-01`.
4. Guardar datos en IndexedDB; `localStorage` no se usa para históricos.
5. No pedir credenciales ni ejecutar acciones en el cliente de Albion.

## Próximos incrementos

- Catálogo de ítems localizado a partir de los metadatos oficiales del proyecto.
- Comparador de históricos de múltiples ciudades.
- Tests de integración con una respuesta de API fijada y verificación de tarifas del juego.
- Paginación y virtualización si el catálogo monitorizado crece significativamente.
