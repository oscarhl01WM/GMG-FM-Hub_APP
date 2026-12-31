# Investigación y decisiones de diseño — RUT-04

**Revisión**: 2026-12-30. El [ajuste de alcance](ajuste-alcance.md) sustituye el diseño anterior de control durable. Diseño implementado localmente el 2026-12-31 sin efectos externos; evidencia y límite de zoom nativo en [verificacion.md](verificacion.md).

## Evidencia y estado preservado

Base al implementar: frontend `87e0be98573943f67670adbf732ab6bcca08bc17`, backend `6709c29535016434ad37b8a909acf14ba2d3bca7`, DB `bd5907c86e05f678e6a411e8ebd1a6d9c9d56a3f`; ramas `JS_RUT-04_Actividades-complementarias`. Ver [actualización de main](actualizacion-main-2026-12-30.md), con resultados históricos de 1.884 pruebas. El contraste inicial de 68 pruebas permanece en [validacion-patrones-existentes.md](validacion-patrones-existentes.md).

Antes de cambiar los doce artefactos locales se respaldaron en `/private/tmp/rut04-antes-ajuste-m8nf6xkv/`, con hashes. Los archivos de producto y las migraciones publicadas se conservan. La investigación original partió de frontend `ee57df3`, backend `c062a3a` y DB `9f0f060`; esa base no se presenta como la actual.

## D01 — Persistir las asignaciones y su historial usando el modelo actual

**Decisión**: reutilizar `ActivityAssignment`, `ActivityAssignmentRow`, `RouteUnitLinkRow`, exclusiones, ruta/versiones y eventos actuales. Retirar las cinco tablas de revisión/operación/resultado del plan anterior.

**Fundamento**: la persona responsable excluyó el control completo del lote. `ACTIVITY_ASSIGNMENT` ya guarda identidad por negocio/actividad, estado, actor, instante y snapshots; los vínculos y el historial permanecen en las estructuras de RUT-03/RUT-05. Extra se deriva de la relación con la ruta vigente, sin `IsExtra` persistido.

**Alternativas descartadas**: persistir el mismo workflow en JSON/tabla genérica, usar las tablas de operaciones de rutas para actividades adicionales o sustituir el historial funcional. Esas alternativas reincorporan el alcance excluido.

## D02 — Reutilizar la creación de actividades de rutas, con extracción acotada

**Decisión**: usar `ActivityAssignmentSnapshotFactory` y las entidades actuales directamente. Extraer el staging de filas nuevas y vínculos desde `RouteAssignmentRepository` a `ActivityAssignmentStaging`, con consumidores reales de rutas y adicionales. Cada llamador conserva validación/autorización/bloqueos de su intención y commit único.

**Código contrastado**: [RouteAssignmentRepository](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/RouteAssignmentRepository.cs) crea `ActivityAssignmentRow`, `RouteUnitLinkRow` y exige transacción. Su `StageAsync` completo también exige una ruta nueva, concretas completas y puede historizar la ruta previa: no puede llamarse para una adicional sin introducir efectos ajenos. [ActivityAssignmentSnapshotFactory](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/RouteAssignments/ActivityAssignmentSnapshotFactory.cs) ya captura criterios/plantilla y `principalSource` sin crear rutas.

**Alcance de extracción**: staging con transacción SQL vigente, pertenencia del negocio e identidades válidas, mapeos comunes y ausencia de `SaveChanges`; los snapshots deben corresponder al catálogo protegido por el llamador. No mover reglas de reemplazo, exclusiones ni workflow al helper. Conservar y probar los invariantes originales de rutas.

**Alternativas descartadas**: duplicar la serialización de snapshots; invocar el repositorio de ruta completa; llamar automáticamente al vínculo manual, que levanta exclusiones; refactorizar todos los workflows para justificar reutilización.

## D03 — Selección y revisión transitorias

**Decisión**: selección de negocios/actividades en memoria de pantalla. Reutilizar `RouteSelectionSource.FindPageAsync` por el endpoint de candidatos actual y `FindAllFilteredAsync` por una lectura de IDs filtrados. No usar el store/endpoints persistentes de selecciones para RUT-04.

Revisión calculada por servidor y devuelta como DTO, sin ID recuperable. Versiones de catálogo comunes al grupo y `reviewVersion` opaca por negocio permiten comparar el estado relevante y la propuesta recalculada al guardar. No se almacena la revisión ni se confía en vínculos/nombres enviados por cliente. Cambiar selección u orden exige revisar otra vez.

**Fundamento**: la constitución exige mostrar lo que se agregará, pero no exige historial de revisiones. Una precondición optimista es suficiente para detectar efectos distintos de los mostrados durante el intento. La versión no concede permiso ni reemplaza autorización actual.

**Alternativas descartadas**: mantener previews en SQL o un registro de operaciones en memoria del servidor como recuperación; utilizar almacenamiento de sesión del navegador; aceptar el plan de vínculos del cliente sin recalcular.

## D04 — Motor adicional y prioridad previamente aprobada

**Decisión**: conservar activas sin mover sus vínculos; una retirada seleccionada recibe identidad nueva. Para nuevas: atender todas las concretas pendientes, después espacios compatibles por orden visible de actividades y orden guardado de unidades, respetando exclusiones; el resto queda extra/sin ruta.

**Fundamento**: RF-008–RF-013/RF-019–RF-020. [RouteMatchingService](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/RouteAssignments/RouteMatchingService.cs) conserva su asignación inicial de rutas y deja espacios pendientes. El motor adicional es necesario para las reglas confirmadas de RUT-04; reutilizar no cambia esa asignación inicial ni añade selección manual implícita.

**Alternativas descartadas**: tratar todas las adicionales como extras aunque cubran unidades, reutilizar una activa para completar un espacio automáticamente, ordenar por nombre/ID o imponer que exista ruta.

## D05 — Grupo con comportamiento de rutas y resultado inmediato

**Decisión**: coordinador síncrono, transacción independiente por negocio, resultado acumulado solo en memoria de la solicitud. Denegaciones/conflictos individuales, omisiones de datos exclusivas del negocio antes de mutar y fallos aislados de guardado con rollback confirmado permiten continuar; cambio de catálogo o indisponibilidad de un proveedor compartido detienen los negocios restantes. La [matriz HTTP](contracts/api.md) reserva `source_unavailable` para proveedor compartido/aislamiento no demostrado; `business_source_unavailable` distingue la omisión local y `assignment_failed` el guardado aislado. Commit incierto prevalece como `outcome_unknown`; hacer rollback no demuestra aislamiento. Conservar commits previos. No almacenar resultados de operación ni ofrecer polling/continuación.

**Código contrastado**: [BatchRouteAssignmentService](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/RouteAssignments/BatchRouteAssignmentService.cs), `ConfirmAsync`, continúa ante `BatchBusinessException` y se detiene ante `StopRemaining`; las operaciones y resultados que usa son durables. [SqlBatchRouteAssignmentProcessor](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/SqlBatchRouteAssignmentProcessor.cs) clasifica cambios compartidos de catálogo.

Se adopta su política, sin llamar el servicio completo ni su starter/store, porque requiere `OperationId`, `PreviewId`, clave y resultado durable. La creación de actividades se comparte en el nivel D02. Una falla compartida detiene incluso con rollback confirmado del detector. Si todos los desenlaces intentados son conocidos se puede devolver el resumen actual con corte; ante commit desconocido no se fabrica un resultado de fallo, se devuelve 503/unknown si se puede responder. La cancelación puede impedir toda respuesta. Ninguno de esos casos provoca reintento automático.

## D06 — Nueva selección manual y límite de las garantías

**Decisión**: ante interrupción o error, mostrar el resultado disponible o indicar que se desconoce; consultar fichas y efectuar selección/revisión nueva. Sin claves de idempotencia ni reproducción de la respuesta antigua. El índice activo y los bloqueos evitan duplicados de actividades aún activas; no son una identidad de lote.

Una selección nueva puede incluir actividades ya guardadas: se conservan y se informa `already_assigned`. Si una actividad se retiró después, seleccionarla de nuevo puede crear otra identidad según la regla de reasignación. Se acepta no reconstruir qué pasó en el lote anterior. El aviso específico de resultado desconocido solo existe mientras la pantalla conserve el intento. Después de recargar o en una primera visita se muestra la misma orientación general condicional, sin afirmar un fallo anterior ni guardar un marcador de intento.

**Alternativas descartadas**: recuperación de respuestas perdidas, selección automática de pendientes, reenvío al reconectar, una cadena de sucesores o promesa de ejecución exactamente una vez del lote.

## D07 — Autorización y concurrencia por negocio se conservan

**Decisión**: obtener contexto desde caché antes de SQL, proteger cuenta/cobertura y luego sesión, proteger catálogo/tipos y versión de ruta opcional en orden estable, después negocio/ruta/asignaciones/vínculos/exclusiones. Recalcular y comparar propuesta; guardar nuevas filas y auditoría juntos. No exigir `RouteVersion.IsActive`, aprobación o evidencia de sincronización para añadir una actividad elegible.

Reutilizar fuentes de contexto/propietario, `BusinessAuthorizationService`, `SqlRouteAuthorizationLocks` y auditoría transaccional. El autorizador completo de rutas también conoce denegaciones durables y su variante simple marca cualquier callback como mutación: usar una envoltura adicional pequeña con sus componentes, que distinga no cambios y no cree operaciones de rutas.

SEG-04 lee catálogo/tipo desde solicitud/despacho después de bloquear negocio/asignación. Validar modos y compatibilidad real mediante R04-S13, sin afirmar un interbloqueo probado. La ausencia de persistencia de lote no elimina esta coordinación. Ver [protocolo](contracts/integraciones.md).

## D08 — Interfaz compartida sin acoplar workflows

**Decisión**: mismas entradas grupal/individual y extracción presentacional de tabla/filtros/resumen de negocios. Rutas mantienen su transporte/store/recuperación actual; adicionales usan IDs en memoria. ASI-01 exige casilla «Seleccionar todo» en la extracción, con regresión de rutas.

Ficha con `canAssignActivities`, `activityId` y relación calculados por servidor, incluso sin ruta/asignaciones. Sin inferir permisos por filas existentes. Mantener lista vigente, historial y guardias de consistencia. Reutilizar tokens/marca y comportamiento accesible/responsivo; no `src/features` ni promoción innecesaria a shared global.

## D09 — Compatibilidad con main y ausencia de nueva migración

**Decisión**: mantener búsqueda `TextSearch.Contains` y `containsSearch`/`normalizeSearch`: parcial, sin mayúsculas/acentos, Unicode equivalente y `ñ` distinta de `n`; no aplicar esa normalización a identidades/permisos. Preservar snapshots con `principalSource` y la lectura agregada de REP-02 sobre asignaciones/vínculos comunes. Período sigue siendo propio del scope `Report`, no requisito de asignación.

Último esquema `20261230180759_Rep02CachePeriod`, script 022. El nuevo alcance no requiere cambiarlo: retirar migración `Rut04DirectActivityAssignments` y candidato 023, nunca generados/aplicados. No se reserva ese consecutivo ni se revierten scripts de otras features. Verificar igualdad modelo/snapshot al implementar y justificar cualquier necesidad nueva antes de ampliar esquema.

## Cierre

No quedan aclaraciones funcionales abiertas tras adoptar el comportamiento grupal de rutas solicitado. [Plan](plan.md), [modelo](data-model.md), [API](contracts/api.md), [interfaz](contracts/interfaz.md) y [quickstart](quickstart.md) reflejan la revisión. Las garantías transaccionales y regresiones aún deben implementarse/verificarse; las pruebas históricas no las acreditan.
