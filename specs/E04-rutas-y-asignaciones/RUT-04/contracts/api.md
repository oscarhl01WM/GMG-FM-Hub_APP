# Contrato HTTP — asignación adicional RUT-04

**Revisión**: diseño 2, 2026-12-30, con precisiones A1/A2; `/api/v1`. Sustituye el contrato anterior de previews/operaciones durables conforme al [ajuste aprobado](../ajuste-alcance.md). Las siete operaciones están implementadas localmente y verificadas; ver [resultados](../verificacion.md). [OpenAPI](openapi.yaml) es su representación estructurada; DTO separados de entidades EF.

## Acceso y reglas comunes

Cookie existente `__Host-HubSession`, HTTPS, perfiles `SuperAdmin`/`Coordination`, actor y `sid` de sesión. POST exige `Origin` permitido por la política actual. Revalidar cuenta, sesión y permiso por negocio al guardar; la revisión y `canAssignActivities` no conceden permisos. Respuestas `Cache-Control: no-store`. Rol insuficiente: 403; sesión inválida: 401. Referencias no consultables no revelan información ajena.

GUID distintos de vacío, listas no vacías/sin duplicados y páginas positivas. El orden del array de actividades es la prioridad visible; no normalizarlo ni ordenar por ID. El orden de negocios no es una prioridad funcional. No se fija un máximo productivo de lote; coordinar capacidad antes de habilitación. El cliente no envía propietario, estado CRM, permisos, snapshots, resultados ni vínculos como autoridad.

La revisión no crea un recurso persistido ni tiene ID recuperable. Se devuelve 200 por cálculo, no 201 de creación. Cambiar negocios, actividades o su orden exige revisar nuevamente. No hay `OperationId`, `Idempotency-Key`, polling, replay, consulta de revisiones previas ni continuación.

## Selección de negocios en memoria

Reutilizar `GET /api/v1/route-assignment-candidates?search=&specialty=&coordination=&page=1`, con su contrato actual de página/opciones/caché. El flujo individual no requiere ese directorio ni permite cambiar destinatario.

Nueva lectura `GET /api/v1/activity-assignment-candidate-ids?search=&specialty=&coordination=`: 200 `{ studentIds: [...] }` con todas las coincidencias filtradas legibles/activas del instante de consulta, usando `RouteSelectionSource.FindAllFilteredAsync`; vacío es `[]`. Fallo de fuente es 503, no una lista vacía. Es una lectura sin selección persistida; sus IDs no autorizan una escritura.

La pantalla combina conjuntos manuales, filtrados y exclusiones para conservar selección entre páginas/filtros. Casilla «Seleccionar todo» agrega todas las coincidencias, no solo la página; desmarcar un negocio lo excluye. RUT-04 no llama a `POST/PUT/GET route-assignment-selections`; esos recursos y su store siguen perteneciendo al flujo existente de rutas.

## Catálogo operativo

`GET /api/v1/activity-assignment-catalog?search=texto&page=1&expectedCatalogRevision=opaco`

200: `{ items, page, pageSize: 20, totalCount, catalogRevision }`. Item: `{ activityId, name, typeId, typeName, presentationLabel }`, con etiqueta nullable «Opción n» para homónimos calculada sobre todo el catálogo elegible antes de buscar y paginar; se conserva entre filtros de la misma base. Solo visibles/configuración válida; no mostrar `SourceValue` ni IDs como criterio visual. Una actividad activa o retirada no se excluye por su historial: la revisión distingue cada negocio.

Búsqueda parcial sin distinguir mayúsculas/acentos, Unicode equivalente y `ñ` distinta de `n`; usar utilidades actuales. No aplicar esta normalización a identidades ni permisos. Primera página puede omitir revisión; siguientes consultas la envían para no mezclar conjuntos/etiquetas. Cambio: 409 `catalog_set_changed`, refrescar sin borrar silenciosamente la selección. Un vacío es 200 con `items: []`; indisponibilidad es 503.

## Calcular revisión transitoria

| Método/ruta | Entrada | Salida |
|-------------|---------|--------|
| `POST /api/v1/activity-assignment-reviews` | `{ studentIds, activityIds }` | 200 `ReviewView` grupal; IDs explícitos de la selección manual. |
| `POST /api/v1/students/{studentId}/activity-assignment-reviews` | `{ activityIds }` | 200 `ReviewView` con exactamente el negocio de URL. |

El servidor relee selección, catálogo y datos autorizados. `ReviewView`:

- `activities`: array ordenado de `{ activityId, position, name, typeName, presentationLabel, catalogVersion }`; versiones opacas vigentes capturadas de una base común de catálogo.
- `businesses`: array de `{ studentId, displayName, eligible, code, reviewVersion, currentRoute, activities }`. Nombre nullable y solo si está autorizado. Una omisión tiene código, `reviewVersion: null` y `activities: []`; no contiene propuesta aplicable ni datos de un recurso no consultable.
- `currentRoute`: nullable `{ routeAssignmentId, routeVersionId, versionNumber, version, name }`. Null significa ausencia verificada en un negocio legible; en una omisión no describe estado de ruta.
- Propuesta por actividad: `{ activityId, position, disposition, assignmentId, relation, unit }`; `disposition: create/already_assigned`; ID de asignación solo para una activa existente. `relation: route/extra/without_route`; `unit` nullable `{ unitId, kind: activity/requirement, name }`.
- `cacheNotice`: nullable `{ staleAfterFailure, oldestAffectedAtUtc }`, conforme a política común.

El motor conserva activas/vínculos/resultados, atiende concretas pendientes entre las nuevas, después espacios por orden visible y posiciones guardadas, sin levantar exclusiones. La revisión diferencia extras, sin ruta y omisiones.

`reviewVersion` es una precondición optimista ligada a actor/negocio, selección ordenada, catálogo y estado relevante/propuesta; se recalcula al guardar. No es autorización, firma ni referencia de recuperación. No se acepta la propuesta de vínculos del cliente. No se guarda ninguna revisión ni resultado de lote.

## Confirmar un negocio

`POST /api/v1/students/{studentId}/activity-assignments`

Entrada `SingleConfirmationInput`: `{ activities: [{ activityId, expectedCatalogVersion }], expectedReviewVersion }`. Las actividades mantienen exactamente el orden revisado. El servidor reautoriza, protege/relee catálogo y negocio y recalcula la propuesta completa antes de comparar versiones y guardar. No confía en el navegador para validar permisos o vínculos.

200 `ConfirmationResult`: `{ studentId, status: applied/already_assigned, code, message, activities }`. Cada efecto incluye `{ activityId, assignmentId, position, effect: created/already_assigned, relation, routeAssignmentId, unitId, unitKind }`, con referencias de vínculo coherentes/nulas. `applied` requiere al menos una creación; si todas seguían activas, `already_assigned` sin mutación/auditoría de creación. Guardado de asignaciones, vínculos y auditoría es atómico por negocio.

403 denegación; 404 no disponible; 409 catálogo o estado/propuesta cambiados; 503 indisponibilidad/fallo. `Error` tiene `code`, `message` y `outcome` opcional (`not_applied` solo con ausencia de commit comprobada; `unknown` si no se puede asegurar). Un timeout o pérdida de respuesta se trata como resultado desconocido, incluso si el cliente no recibió el cuerpo del error.

Repetir una petición no recupera la respuesta antigua; puede dar `business_changed`. Un intento manual nuevo consulta/revisa el estado actual: conserva activas y puede reasignar retiradas con identidad nueva. No hay semántica de confirmación exactamente una vez.

## Confirmar un grupo durante la solicitud

`POST /api/v1/activity-assignments/batches`

Entrada `BatchConfirmationInput`: `{ activities: [{ activityId, expectedCatalogVersion }], businesses: [{ studentId, expectedReviewVersion }] }`. Actividades comunes en orden y únicamente negocios elegibles de la revisión que la persona decidió confirmar. Validar forma/listas completas antes de comenzar; revalidar acceso de cada destinatario. Ninguna pertenencia al conjunto del cliente concede permisos.

Coordinación síncrona y transacción independiente por negocio, sin `OperationId` ni guardado de estado de lote. Se adopta la política de RUT-03:

- Denegación o conflicto propio: informar y continuar con otros elegibles. Una indisponibilidad de datos demostrablemente limitada al negocio, detectada antes de mutar, se informa como omisión `business_source_unavailable`; un fallo de guardado demostrablemente aislado con rollback confirmado se informa como `assignment_failed`. Ambos permiten continuar.
- Cambio compartido de catálogo: rollback del negocio detector y detener el resto de esta solicitud; conservar commits previos.
- Indisponibilidad de un proveedor compartido o infraestructura: `source_unavailable` y detener, aunque se haya confirmado el rollback del negocio detector. Si no se puede demostrar que una falla es aislada, se clasifica como compartida. Un rollback no prueba por sí solo que el grupo pueda continuar.
- Cancelación o commit desconocido: detener y no reintentar automáticamente. Puede perderse toda la respuesta; no afirmar que el lote no guardó nada.

200 `BatchConfirmationResult`: `{ items, stopped, stopCode, message }`. `items` contiene resultados de negocios procesados con `status: applied/already_assigned/skipped/failed`, código/mensaje y efectos solo para éxitos. `skipped` incluye omisiones antes de mutar, con su motivo específico; no implica siempre falta de permiso. `failed` exige rollback confirmado. Si se detiene por catálogo o fuente compartida y todos los desenlaces intentados son conocidos, devolver este resumen actual con `stopped: true`, `stopCode` y el resultado seguro del detector: `skipped` si no inició mutación o `failed` si se confirmó rollback. El estado del item no decide por sí solo si el grupo continúa; lo decide la clasificación de alcance siguiente. Negocios no procesados no se incluyen como éxitos ni reciben estado persistente de pendiente. 200 no significa éxito de cada negocio.

401/403 de sesión o perfil y 400 de forma inválida se rechazan antes de guardar. Una falla compartida antes de empezar a procesar negocios devuelve 503 con `Error.outcome: not_applied` solo si se comprobó que ninguno guardó cambios. Si algún commit es incierto o no se puede devolver un resumen fiable después de que algún negocio pudo guardarse, responder 503 con `Error.outcome: unknown` cuando la conexión lo permita; no fabricar un item `failed` para un commit desconocido. `Error.outcome` describe la solicitud completa: en un grupo, `not_applied` nunca se deduce únicamente del rollback del último negocio si otros ya guardaron cambios. Ante cancelación puede no haber respuesta. Una revocación global de sesión durante el grupo detiene el intento y conserva los commits anteriores. La persona consulta fichas y selecciona/revisa manualmente un intento nuevo, excluyendo el negocio problemático cuando corresponda.

## Clasificación de fallos y continuidad del grupo

La clasificación la establece el servidor a partir del origen comprobado, antes de convertir la falla a un resultado público. No se obtiene del cliente, del texto de una excepción ni únicamente de que hubo rollback. Es común al servicio individual y al coordinador grupal. La incertidumbre de commit prevalece sobre cualquier clasificación de origen: se informa `outcome_unknown`. Con desenlace conocido, cambio de catálogo o falla compartida detienen; solo las omisiones/fallas probadamente aisladas permiten continuar.

| Origen y evidencia | Código | Resultado del negocio / grupo |
|-------------------|--------|--------------------------------|
| Datos necesarios de ese negocio no disponibles, con proveedor compartido operativo y sin iniciar mutación. | `business_source_unavailable` | Individual: 503 y `not_applied`. Grupo: `skipped`, motivo de indisponibilidad y continuar; no presentarlo como denegación de permisos. |
| Fallo de guardado limitado al negocio, proveedor compartido operativo y rollback confirmado. | `assignment_failed` | Individual: 503 y `not_applied`. Grupo: `failed` y continuar. |
| Catálogo o infraestructura/proveedor compartido no disponible; también una falla cuyo aislamiento no se pudo demostrar. | `source_unavailable` | Detener siempre. Resumen 200 solo con desenlaces conocidos; 503 antes de procesar o si no puede devolverse resumen fiable, con `outcome` de la solicitud completa según las reglas anteriores. |
| Cambio autoritativo del catálogo elegido. | `catalog_changed`, `activity_hidden`, `activity_configuration_invalid` | Revertir detector y detener; conservar commits previos. No confundir indisponibilidad sin versión autoritativa con cambio de catálogo. |
| Commit incierto o imposibilidad de determinar si se guardó el negocio. | `outcome_unknown` | Detener; no clasificar como fallo aislado ni como `failed`. 503 con `unknown` si es posible responder. Consulta de fichas y selección manual nueva. |

En todos los casos se conserva lo confirmado previamente. Una indisponibilidad compartida detiene la solicitud actual, sin registrar una operación pendiente ni afectar el workflow de RUT-03.

## Lectura de ficha existente, ampliación aditiva

`GET /api/v1/students/{studentId}/activity-assignments` conserva actor, asignaciones, rutas e historial actuales. Añadir `canAssignActivities` calculado en servidor incluso sin ruta/asignaciones, y por fila `activityId` y `relation` (`route/extra/without_route` en activas, null en retiradas). Conservar `canRetire` y demás campos.

La relación se deriva de un estado coherente de ruta/vínculos; una fuente fallida no se convierte en «sin ruta» ni «extra». Esta consulta permite comprobar las asignaciones guardadas, pero no reconstruye el resultado de un lote anterior.

## Errores controlados

| Código | Ámbito / reacción |
|--------|-------------------|
| `invalid_input` | 400; sin comenzar la confirmación. |
| `permission_denied`, `business_ineligible` | Sin cambios del negocio; grupo puede continuar si la sesión sigue válida. |
| `business_changed` | 409 individual; conflicto propio en grupo. Revisar nuevamente antes de otro intento. |
| `catalog_changed`, `activity_hidden`, `activity_configuration_invalid` | 409 individual; detener grupo con rollback del detector. |
| `catalog_set_changed` | 409 en navegación de catálogo; refrescar conjunto. |
| `business_source_unavailable` | Datos faltantes solo del negocio antes de mutar: 503 individual o `skipped` grupal y continuar. |
| `assignment_failed` | Fallo aislado de guardado con rollback confirmado: 503 individual o `failed` grupal y continuar. |
| `source_unavailable` | Proveedor compartido/infraestructura o aislamiento no demostrado: detener; aplicar la matriz anterior para la respuesta. El rollback del detector no autoriza continuar. |
| `outcome_unknown` | Detener con resultado no concluyente: consultar fichas y seleccionar/revisar manualmente. No contar como éxito ni como fallo seguro. |

Mensajes sanitizados y contexto mínimo. La auditoría funcional/seguridad usa tablas existentes; no se registra el orden o estado del lote para dar soporte a recuperación.
