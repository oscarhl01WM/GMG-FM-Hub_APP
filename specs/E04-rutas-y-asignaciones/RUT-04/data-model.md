# Modelo de datos de diseño — RUT-04

**Fecha de revisión**: 2026-12-30. [Ajuste aprobado](ajuste-alcance.md): asignación adicional con historial funcional, revisión transitoria y nueva selección manual tras error. Implementado usando el esquema actual; EF confirmó igualdad con el snapshot el 2026-12-31. Ver [verificación](verificacion.md).

## Persistencia existente reutilizada

| Entidad / tabla actual | Uso en la asignación adicional |
|------------------------|--------------------------------|
| `StudentRecord` / `STUDENT` | Identidad local del negocio, asociada a contacto. No resolver identidades por nombre. |
| `ActivityAssignment` / `ACTIVITY_ASSIGNMENT` | Guardar las nuevas asignaciones activas con identidad propia, negocio, actividad/tipo, actor, fecha, `CriterionSnapshot` y `TemplateSnapshot`. Las retiradas conservan su identidad e historial. |
| `RouteAssignment` / `ROUTE_ASSIGNMENT` | Consultar la ruta vigente, cuando exista. No crear, reemplazar ni reactivar una ruta. Actualizar su raíz/revisión solo al agregar vínculos. |
| `RouteVersion` y unidades | Consultar concretas y espacios guardados, incluso de una versión ya inactiva; conservar plantilla y posiciones. |
| `ROUTE_UNIT_LINK` | Guardar vínculos de asignaciones nuevas con concretas o espacios pendientes de la ruta vigente. Mantener pertenencia por negocio/ruta/unidad y unicidad. |
| `ROUTE_ACTIVITY_EXCLUSION` | Leer y respetar exclusiones; no eliminarlas ni crearlas al quitar elementos de la selección. |
| `SECURITY_EVENT` | Registrar creación y decisión de autorización con actor, destino, instante y base de autorización; guardar auditoría de éxito junto al cambio. |
| Resultados y revisiones existentes | Conservarlos por identidad de asignación. Este flujo no crea ni modifica resultados. |

Se conservan los índices filtrados que permiten una sola actividad activa por negocio y las claves compuestas de vínculos. No agregar `IsExtra`: la relación se deriva de la ruta y vínculo vigentes. El historial de asignaciones no se sustituye por un historial de lotes.

## Estados y reglas de identidad

- Actividad ya activa: devolver `already_assigned`; conservar identidad, configuración, resultados y vínculo o ausencia de él. No crear vínculos automáticos para esa activa ni otro evento de creación.
- Actividad solo retirada: crear una asignación nueva, sin resultados; no reactivar ni sobrescribir la anterior.
- Nueva con concreta pendiente: vincular primero a esa concreta si no hay exclusión.
- Nuevas restantes: distribuir espacios pendientes compatibles por orden visible de selección y posiciones guardadas de unidades. Cada actividad/unidad participa a lo sumo en un vínculo.
- Nueva sin vínculo: `extra` si hay ruta vigente; `without_route` si se verificó que no la hay. Una lectura fallida no prueba ausencia.
- Una exclusión permite conservar/crear una extra, pero impide su vínculo automático. El levantamiento sigue siendo una acción manual separada.

## Datos transitorios de selección y revisión

Estos son DTO y estructuras de memoria, sin tablas nuevas:

| Dato | Contenido y vida útil |
|------|----------------------|
| Selección | IDs explícitos de negocios y array ordenado de actividades. Memoria de la pantalla; se pierde al recargar o cerrar. |
| `ActivitySelection` | `activityId` y `expectedCatalogVersion` al confirmar, en orden visible. No admite IDs repetidos o vacíos. |
| `BusinessReview` | `studentId`, elegibilidad/motivo, ruta vigente o ausencia verificada, propuesta por actividad y `reviewVersion` opaca si es elegible. Respuesta del cálculo; no tiene ID de recurso persistido. |
| Propuesta | Por actividad: posición, `create/already_assigned`, asignación existente si corresponde, relación y unidad propuesta. El servidor la calcula sin aceptar vínculos como autoridad del cliente. |
| `reviewVersion` | Comparación optimista de lo revisado con el estado actual. Se recalcula desde actor/negocio, actividades y orden, versiones de catálogo y estado relevante de negocio/asignaciones/ruta/unidades/vínculos/exclusiones/propuesta. No incluye notas ni resultados, ni concede autorización. No se almacena ni sirve para recuperar un intento. |
| Resultado inmediato | Actividades creadas o ya existentes por negocio procesado, errores y señal de detención del intento. Solo en memoria de la solicitud/respuesta y pantalla; no se consulta después por ID de operación. |

Construir la revisión con lecturas coherentes; obtener una base común de catálogo para el grupo y verificarla antes de responder. El escritor recalcula estado/propuesta bajo protección SQL y compara las versiones antes de guardar. Una discrepancia rechaza el conjunto del negocio y exige revisión nueva. La versión es una precondición de concurrencia, no una firma o prueba de que una persona vio la pantalla.

No se usan `ROUTE_ASSIGNMENT_SELECTION` ni sus recursos persistidos desde RUT-04: se reutilizan el directorio y sus fuentes para calcular filtros, pero la selección adicional vive en la pantalla. RUT-03 conserva su selector persistido y su workflow sin cambios de comportamiento.

## Captura de configuración e historial

Usar `ActivityAssignmentSnapshotFactory` vigente, la misma que se utiliza al crear actividades de una ruta. Captura `principalSource` dentro de `TemplateSnapshot`; no reconstruir la plantilla desde el navegador ni exponer ese origen privado. Validar catálogo y capturar los valores protegidos dentro de la transacción. No exigir activación de envío ni evidencia de sincronización para crear asignaciones.

La auditoría puede incorporar `SecurityEventAction.ActivityAssignmentCreated`, anexada al enum sin renumerar valores existentes. El mapeo actual de `SECURITY_EVENT` admite la acción sin cambio de esquema. Una activa conservada no se audita como creación; una denegación conserva el patrón de seguridad existente sin guardar resultados de operación.

## Modelo de lectura compartido

Ampliación aditiva de `StudentActivityAssignmentsResult`: `canAssignActivities` calculado en servidor incluso sin ruta ni actividades. Ampliación de `StudentActivityAssignmentView`: `activityId` y `relation` para activas (`route`, `extra`, `without_route`); relación actual nula en retiradas, manteniendo campos históricos.

La capacidad no sustituye autorización al guardar. Conservar los campos actuales, `canRetire`, lista vigente, historial y guardias de consistencia. REP-02 sigue consumiendo las asignaciones/vínculos comunes sin otro flag.

## Esquema y repositorios afectados

No se prevén tablas, columnas, restricciones ni índices nuevos. Se eliminan del diseño las cinco tablas `DIRECT_ACTIVITY_ASSIGNMENT_*`, sus repositorios de previews/operaciones/resultados y el candidato SQL 023. Nunca se generaron ni aplicaron, por lo que no corresponde una migración de reversión.

Backend y frontend contienen la implementación local; DB permanece como referencia sin cambios y no necesita un PR de esquema. La base observada termina en `20261230180759_Rep02CachePeriod`, scripts hasta 022. Las migraciones 020–022 pertenecen a otras features y se conservan. EF confirmó modelo igual al snapshot el 2026-12-31; si aparece una necesidad real de esquema, justificarla antes de añadir una migración y seguir el README DB.

## Campos canónicos para tareas

Índice de las restricciones ya descritas arriba y en [HTTP/OpenAPI](contracts/api.md), para que las tareas citen cada campo sin redefinir sus reglas. Los nombres de DTO conservan la forma JSON del contrato; las entidades existentes conservan sus identificadores .NET. Este índice no añade columnas ni entidades persistidas.

| Campo canónico | Definición aplicable |
|----------------|----------------------|
| `Selection.studentIds` | Conjunto explícito no vacío de IDs de negocios distintos y no vacíos; solo memoria de pantalla/solicitud. |
| `Selection.activityIds` | Lista no vacía de IDs de actividades distintos y no vacíos, en orden visible; cambiarla exige revisar otra vez. |
| `ActivitySelection.activityId` | Identidad elegida; aplicar las restricciones y el orden de `Selection.activityIds`. |
| `ActivitySelection.expectedCatalogVersion` | Versión opaca no vacía de la actividad revisada, comparada con catálogo protegido al confirmar. |
| `BusinessReview.studentId` | Identidad del destinatario revisado; en individual coincide con la URL. No prueba permiso. |
| `BusinessReview.eligible` | Decisión actual para la propuesta; no concede autorización futura. |
| `BusinessReview.code` | Nulo en elegible; motivo controlado en omisión, sin datos ajenos. |
| `BusinessReview.reviewVersion` | Opaca y no vacía para elegible; nula en omisión. Comparación optimista del estado/propuesta relevante, sin notas/resultados ni persistencia. |
| `BusinessReview.currentRoute` | Ruta/versiones autorizadas o ausencia verificada; una omisión no describe el estado de ruta y una fuente fallida no equivale a ausencia. |
| `BusinessReview.activities` | Propuestas en orden visible; vacías en omisión, sin vínculos aplicables suministrados por cliente. |
| `ProposedActivity.activityId` | Identidad seleccionada, sin resolver por nombre. |
| `ProposedActivity.position` | Posición positiva, contigua y única dentro de la lista revisada, preservada al confirmar. |
| `ProposedActivity.disposition` | `create` o `already_assigned`, según el estado activo actual. |
| `ProposedActivity.assignmentId` | Identidad de la activa en `already_assigned`; nula en `create` hasta guardar. |
| `ProposedActivity.relation` | `route`, `extra` o `without_route`, derivada del vínculo/ruta y nunca de aprobación o resultado. |
| `ProposedActivity.unit` | Unidad concreta/espacio de la misma ruta y negocio si hay vínculo; nula en extra/sin ruta. Respetar exclusiones y unicidad. |
| `SingleConfirmationInput.expectedReviewVersion` | Precondición de la revisión individual, comparada con `BusinessReview.reviewVersion` recalculada; sin recuperación de una respuesta histórica. |
| `BusinessConfirmationInput.studentId` | Negocio explícito del grupo; sin duplicados y sujeto a autorización individual. |
| `BusinessConfirmationInput.expectedReviewVersion` | Precondición de ese negocio, con la misma semántica de revisión transitoria individual. |
| `ActivityAssignment.Id` | Nueva identidad no vacía en cada creación/reasignación; conservar la de una activa y la historia retirada. |
| `ActivityAssignment.StudentId` | Negocio autorizado al que pertenece la asignación. |
| `ActivityAssignment.ActivityId` | Actividad de catálogo elegida; conservar la unicidad activa existente por negocio/actividad. |
| `ActivityAssignment.Status` | Nueva asignación activa; no reactivar ni sobrescribir una retirada. |
| `ActivityAssignment.AssignedByUserId` | Actor de sesión, nunca del cuerpo HTTP. |
| `ActivityAssignment.AssignedAtUtc` | Instante UTC del servidor. |
| `ActivityAssignment.CriterionSnapshot` | Configuración válida protegida y serializada por la factory común. |
| `ActivityAssignment.TemplateSnapshot` | Plantilla válida de la misma captura, incluido `principalSource`; no reconstruida desde cliente. |
| `ActivityAssignmentRow.TypeId` | Tipo vigente de la actividad protegida, coherente con la asignación capturada. |
| `RouteUnitLinkRow.StudentId` | Mismo negocio de asignación y ruta. |
| `RouteUnitLinkRow.RouteAssignmentId` | Ruta vigente del negocio, sin crear ni reemplazar una ruta desde adicionales. |
| `RouteUnitLinkRow.RouteVersionId` | Versión asignada de esa ruta; puede haber dejado de estar activa como plantilla. |
| `RouteUnitLinkRow.ActivityAssignmentId` | Identidad activa a vincular; adicionales solo crean vínculos para asignaciones nuevas. |
| `RouteUnitLinkRow.ActivityId` | Misma actividad de la asignación. |
| `RouteUnitLinkRow.TypeId` | Mismo tipo de la asignación y compatible con la unidad. |
| `RouteUnitLinkRow.ConcreteUnitId` | Unidad concreta compatible cuando corresponda; mutuamente excluyente con espacio y bajo unicidad existente. |
| `RouteUnitLinkRow.RequirementUnitId` | Espacio pendiente compatible cuando corresponda; mutuamente excluyente con concreta y bajo unicidad existente. |
| `StudentActivityAssignmentsResult.canAssignActivities` | Capacidad aditiva calculada por servidor incluso sin ruta/asignaciones; no sustituye autorización al guardar. |
| `StudentActivityAssignmentView.activityId` | Identidad de catálogo aditiva conservando los campos actuales de lectura. |
| `StudentActivityAssignmentView.relation` | Relación vigente de activa; nula en retirada. No inventar extra/sin ruta ante una lectura fallida o incoherente. |
| `ConfirmationResult.status` | `applied` si hubo una creación o `already_assigned` si todas seguían activas sin cambios. |
| `ConfirmationResult.activities` | Efectos por actividad en orden revisado, con identidad y vínculo coherentes; solo informar éxito tras commit. |
| `BatchBusinessResult.status` | `applied`, `already_assigned`, `skipped` o `failed`; `skipped` incluye omisión de datos aislada antes de mutar y `failed` exige rollback confirmado. Ninguno determina por sí solo continuar: usar el alcance de la falla de [HTTP](contracts/api.md); commit incierto no es `failed`. |
| `BatchBusinessResult.activities` | Efectos de éxitos procesados; vacíos en omisión/fallo. Solo respuesta actual, sin resultado durable. |
| `BatchConfirmationResult.items` | Resultados de negocios procesados; no atribuir éxito a los no procesados ni reconstruir pendientes. |
| `BatchConfirmationResult.stopped` | Señala detención del intento síncrono actual, sin estado persistente ni proceso en segundo plano. |
| `BatchConfirmationResult.stopCode` | Causa controlada del corte cuando existe; nullable conforme al contrato. |
| `Error.outcome` | Opcional y referido a toda la solicitud: `not_applied` solo si ningún negocio guardó cambios, o `unknown` si hubo un posible guardado y no puede darse resultado fiable. El rollback de un negocio no borra commits previos. Nunca provoca reenvío automático. |
