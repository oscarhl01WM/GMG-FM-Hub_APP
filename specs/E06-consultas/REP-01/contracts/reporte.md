# Contrato HTTP propuesto: REP-01

Contrato para acordar entre frontend y backend antes de implementar; no representa un endpoint existente. Respuesta privada sin caché compartida. Fuente de indicadores y reglas: [modelo](../data-model.md) y RUT-06. Lecturas pueden provocar únicamente refrescos técnicos autorizados de caché.

## Solicitud

`GET /api/v1/reports/student-route-progress`: sesión activa, rol SuperAdmin o Coordination, autorización de acción y de cada negocio. Sin datos de resultados individuales.

| Parámetro | Contrato |
|-----------|----------|
| `businessState` | `Activo` por defecto; `Egresado`, `Excluido`, `Retiro voluntario` o `all`. |
| `period` | Opcional; coincidencia exacta de permanencia incluida en opciones; omitido incluye todos, incluso ausencias confirmadas. |
| `coordination` | `all` por defecto o `ref:<token>` protegido y ligado al actor, emitido por la consulta. |
| `route` | Omitido: todas; `none`: ausencia confirmada; `ref:<guid>`: versión vigente ofrecida por servidor, conforme a RUT-06. Referencia no concede permiso. |
| `trackingStatus` | Omitido: todos; uno de `green`, `yellow`, `orange`, `red`, `no_results`, `insufficient_results`, `no_route`; selección exacta. `unavailable` no es opción. |
| `page`, `pageSize` | Entero ≥ 1 y 10/25/50; valores iniciales 1/25. |

Parámetros inválidos, duplicados, desconocidos o fuera de opciones: 400, salvo referencias obsoletas: 409. Autorización antes de obtener filas, opciones y totales; revalidación de sesión y permisos en fuente de indicadores. Si la autorización no se puede verificar, fallar cerrado; una referencia no demuestra autorización.

## Respuesta 200

`items` contiene una fila por negocio confirmado, con `rowId` local opaco estable, `student`, `identification`, `specialty`, `coordination`, `period`, `businessState`, `currentRoute`, `routeProgress` y `trackingStatus`. Campos personales opcionales usan `{state: "available"|"missing"|"unavailable", value?: string}`; valor solo si disponible. No devolver identidad CRM ni resultados individuales.

`currentRoute` y `routeProgress` siguen estados y campos de RUT-06, documentados en [modelo](../data-model.md); `trackingStatus` usa sus códigos, incluido `unavailable`. Los conteos y porcentaje no se recomputan en el cliente.

`page`, `pageSize`, `totalItems`, `totalPages`, `pageAdjusted`: paginación después de todos los filtros; página fuera de rango se ajusta a última válida, con página 1 y cero páginas si no hay confirmados. Orden por nombre de estudiante y desempate por identidad local.

`filters.periods`, `filters.routes`, `filters.coordinations`: listas `{value,label}` del universo autorizado elegible, no solo página. Períodos no vacíos confirmados; ruta por versión, coordinación por identidad protegida; homónimos permanecen separados aunque compartan etiqueta. `selectedCoordination` devuelve `all` o referencia renovada. Opciones «todas» y «sin ruta» tienen valores reservados y no usan nombres como identidad.

`dataStatus` incluye `partial`, `resultsPartial`, `outdated`, `oldestAffectedAtUtc` y señales `routeFilterPartial`, `trackingFilterPartial`, `periodFilterPartial`, `coordinationFilterPartial`, `routeOptionsPartial`, `periodOptionsPartial`, `coordinationOptionsPartial`. Cada señal de filtro indica candidatos autorizados potencialmente coincidentes para los que ese filtro activo no pudo evaluarse; señales de opciones indican opciones que pueden faltar. `partial` es verdadero ante cualquiera de esas situaciones o cobertura parcial. `resultsPartial` indica cobertura parcial de filas o candidatos indeterminados; la falta de opciones por sí sola no lo activa. Totales representan solo confirmados y se indican parciales cuando `resultsPartial` es verdadero; no exponen cantidad de registros no autorizados.

Regla AND ternaria: predicado falso descarta, incluso si otro es indeterminado; sin falsos y con uno o más indeterminados, omitir de confirmados y marcar cada filtro indeterminado. Con cero confirmados y candidatos indeterminados devolver vacío parcial, no ausencia definitiva. Una fuente no evaluable sin filtro activo puede producir celda `unavailable` sin excluir la fila.

## Errores

- `202` con `Retry-After` y `{ "status": "loading" }`: carga inicial.
- `400`: solicitud inválida sin valores personales en el mensaje.
- `401` / `403`: sesión, rol o autorización no verificables o denegados, conforme a controles existentes.
- `409`: referencia vencida o irrecuperable; `coordination_reference_stale` o `route_reference_stale`; pedir nueva selección.
- `503`: caché o dependencia indispensable indisponible sin cobertura confiable. No presentar una falla como cero resultados.
- `200` con indicadores parciales o antiguos: conservar advertencias de cobertura y política CACHE-D01.

No registrar filtros con datos personales ni secretos. La implementación debe mantener coherencia de autorización entre la proyección del reporte y `SqlRouteProgressSource`; una revocación entre ambas fases falla cerrado y no revela datos.
