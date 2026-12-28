# Contrato HTTP propuesto: catálogo de actividades

**Estado**: lista, sincronización, detalle y guardado implementados para el incremento local. P-07 y la coordinación futura con asignaciones siguen pendientes. La estrategia para asignaciones y resultados se acuerda en sus propias features.

## Reglas comunes

- Base propuesta: `/api/v1/activities`; JSON, autenticación con la sesión existente del Hub y controles de origen/CSRF ya aplicables.
- Cada operación verifica en servidor sesión vigente y rol SuperAdmin. Se aplican controles por operación y actividad; los endpoints administrativos de TIP-01 siguen siendo SuperAdmin.
- Datos de HubSpot se obtienen solo en backend. No aceptar nombre, tipo o valor de origen enviados por el cliente como autoridad. No exponer secretos, trazas o respuesta cruda de HubSpot.
- En errores de aplicación, usar el patrón existente `{ code, message }` con mensaje seguro; sesión inexistente o inválida `401`, rol sin permiso `403`, actividad ausente `404`, entrada inválida `400/422` según validación, conflicto `409`. Un fallo de dependencia se comunica como tal; no se devuelve éxito para una edición cuya elegibilidad no se pudo verificar.

## Entregas del contrato

**Etapa independiente (US1)**: acordar y probar lista y sincronización usando dobles exclusivamente en pruebas. La persistencia y el esquema están implementados; se validaron con SQL sintético. No se ha ejecutado una sincronización real durante esta sesión.

**Etapa de configuración (US2/US3)**: El detalle y guardado permiten sobrescribir criterios básicos, Compañía y propiedades heredadas. No presentar valores fabricados, vacíos o predeterminados como configuración real cuando la fuente no esté disponible. La feature completa conserva FR-003, FR-005 y FR-007–FR-009.

## Contratos de la etapa independiente

Los nombres siguientes corresponden al incremento implementado de lista y sincronización. Los identificadores son UUID; las fechas usan formato ISO 8601 UTC. El detalle y el guardado incluyen la configuración disponible; la evaluación y los valores de P-07 siguen pendientes.

- **Actividad de lista**: `id`, `typeId`, `typeName`, `name`, `availableForSelection`, `createdBy`, `createdAt`, `lastEditedBy` y `lastEditedAt`. Los dos últimos son `null` antes de una primera edición; los identificadores de actor proceden de la sesión, no de la solicitud.
- **Resultado de sincronización**: `status` (`completed`, `completed_with_errors`, `failed` o `empty`), `processedTypes`, `updatedTypes`, `failedTypes` y `errors`. Cada error identifica typeId, typeName, code y un message sanitizado; el detalle no contiene respuestas crudas ni credenciales. Una respuesta sin tipos usa `empty`.
- **Errores comunes**: `code` y `message`; `401` sin sesión válida, `403` sin rol, `409` ante conflicto y `503` si la dependencia no está disponible. Se mantiene la estructura de errores HTTP existente, sin exponer detalles internos.
- Un cambio de sincronización conserva `createdBy` y `createdAt` y actualiza `lastEditedBy` y `lastEditedAt` solo si modifica datos de origen; repetición sin cambios y fallo conservan los valores. El historial detallado de eventos del catálogo queda fuera, sin eliminar eventos generales de seguridad aplicables.

## Listar catálogo

`GET /api/v1/activities`

Retorna actividades con identificador local, nombre, identificador/nombre de tipo y disponibilidad para nuevas selecciones. El catálogo puede mostrar actividades ocultas identificadas como tales; no deben ofrecerse para nuevas selecciones. La presentación, filtros y paginación detallados se cierran en diseño de UI sin asumir volúmenes.

`GET /api/v1/activities/{id}` — detalle de configuración implementado.

Retorna datos de origen, configuración local, criterios, propiedades especiales, Compañía, versión de concurrencia y usuario y fecha de creación y última edición; no concede permiso de editar por el mero hecho de devolver detalle. Los datos de creación y última edición son de solo lectura y no se aceptan del cliente como autoridad.

## Actualizar desde HubSpot

`POST /api/v1/activities/synchronizations`

Operación manual autorizada solo para SuperAdmin. Consulta propiedades principales configuradas; procesa cada tipo por separado y retorna resumen con estado `completed`, `completed_with_errors`, `failed` o `empty` si no hay tipos para procesar, cantidades procesadas y errores por tipo. Propiedad válida sin opciones no crea actividades; lista válida vacía, oculta explícita y ausentes siguen CAT-03; respuesta fallida, inválida, opciones externas o cambio del tipo de propiedad no modifica actividades de ese tipo.

Cada cambio confirmado en una actividad existente registra como última edición al usuario que inició la sincronización y la fecha del cambio; una repetición sin cambios o una consulta fallida no modifica estos datos. La creación registra al usuario y fecha de creación. La operación no garantiza continuar tras la desconexión; los tipos ya confirmados permanecen y puede repetirse sin duplicados. Cancelaciones o desconexiones no se interpretan como listas vacías. Las ejecuciones del mismo tipo usan una generación monotónica reservada atómicamente antes de consultar HubSpot y una comparación atómica al aplicar cambios: solo se aplica la generación más reciente. Si una ejecución posterior falla o se cancela, una respuesta anterior sigue siendo obsoleta y el estado previo se conserva. La consulta externa no mantiene una transacción SQL abierta. El protocolo definitivo requiere implementación y validación real antes de habilitarlo. Se preservan errores sin revelar información sensible. No ejecuta la sincronización de estudiantes ni de propiedades especiales.

## Guardar configuración local

`PUT /api/v1/activities/{id}/configuration`

Entrada propuesta: versión de concurrencia y configuración local de criterios, campos propios y Compañía. No aceptar cambios a identidad o etiqueta de HubSpot. Tipos de criterios: nota mínima, asistencia, aprobado/reprobado y módulos; tipos de campos propios: texto, multilínea, selección única y múltiple, con opciones configurables. Los nombres finales y esquema detallado de cada objeto, los valores de asistencia/módulos y las validaciones dependen de P-07 y PREDETERMINADOS; no usar este borrador como esquema completo de implementación.

Por autorización del responsable se habilita el guardado mientras asignaciones no existe. Antes de habilitar asignaciones debe verificarse en una misma coordinación transaccional con su creación que no exista asignación vigente. Se verifica la versión al guardar. Actualmente se rechaza con 409 una versión obsoleta. Cuando exista asignaciones, deberá rechazarse también una asignación vigente y fallar cerrado si su fuente no está disponible. Las referencias históricas y de ruta no bloquean por sí solas. Una edición local confirmada actualiza usuario y fecha de última edición en la misma operación; ante validación fallida se conservan la versión y los datos de edición anteriores. Los cambios confirmados por sincronización actualizan también los datos de última edición según TRAZA-SYNC.

El diseño concreto del protocolo transaccional y el contrato de asignaciones son prerequisitos: un chequeo seguido por guardado separado o un `rowversion` aislado no cumplen la garantía.

## Contrato entre features

- Asignaciones debe comprobar criterios efectivos y permisos; la ausencia de mapeo de escritura no la bloquea.
- Debe resolverse en RUT-02/RUT-03 si una ruta que ya contiene una actividad oculta se puede asignar nuevamente; no inferir esa regla aquí.
- Nueva asignación de una ruta captura la configuración vigente de cada actividad. Asignaciones y resultados históricos conservan su configuración y valores.
- El catálogo no requiere un historial detallado de eventos de sus cambios más allá del usuario y fecha de creación y última edición. Esto no elimina los eventos generales de seguridad aplicables; las features de asignación y completitud definirán su propia trazabilidad.
- La escritura a HubSpot, la captura/evaluación de resultados y la creación de rutas no forman parte de estos endpoints.


## Predeterminados del tipo

PUT /api/v1/activity-types/{id}/defaults guarda version, criteria y companyInternalName para actividades nuevas. Cada criterio tiene kind (minimumGrade, attendance, passFail o modules) y minimum solo para nota mínima (0–100). Las categorías sin parámetros conservan la intención de configuración; sus parámetros y evaluación se completarán en seguimiento. Cambios posteriores no alteran actividades existentes.
