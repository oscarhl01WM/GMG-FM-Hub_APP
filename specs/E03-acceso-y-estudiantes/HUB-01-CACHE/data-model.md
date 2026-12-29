# Modelo de datos: caché de estudiantes

Este diseño se implementará en EF Core y SQL Server. Los nombres finales y longitudes de propiedades CRM se validarán antes de generar la migración; no autorizan incorporar campos adicionales. Mantener scripts y migraciones en el repositorio de BD.

## STUDENT: identidad existente

| Campo | Tipo / regla | Uso |
|-------|-------------|-----|
| `Id` | `uniqueidentifier`, clave existente | Identidad local utilizada en API y relaciones del Hub. |
| `HubspotDealId` | `nvarchar(450)`, obligatorio, índice único, collation binaria existente | Un negocio por estudiante; conservar comparación ordinal estricta al validar IDs devueltos. |
| `HubspotContactId` | `nvarchar(450)`, obligatorio, no único | Contacto asociado, que puede compartirse entre negocios. |
| `AssociationGeneration` | `bigint`, obligatorio, valor inicial fijo, incremento atómico ante cada cambio real del contacto | Distingue asociaciones en el tiempo, incluida A→B→A. No se incrementa cuando la sincronización comprueba que nada cambió. |

El cambio de contacto y el incremento de generación ocurren en la misma transacción que utiliza `StudentRepository.SynchronizeAsync`; no cambiar el `Id` ni eliminar vínculos locales. No alterar la regla única por negocio ni interpretar igualdad de SQL con espacios finales como identidad ordinal exacta.

## STUDENT_CRM_CACHE: proyección de negocio y contacto

| Campo / grupo | Tipo / regla | Uso |
|---------------|-------------|-----|
| `StudentId` | PK/FK a `STUDENT.Id`; un registro por negocio | Acceso y vinculación con identidad local. |
| `AssociationGeneration` | `bigint`, obligatoria en una publicación válida | Debe coincidir con la generación actual del estudiante, incluso al leer. |
| `ContactIdAtFetch` | `nvarchar(450)`, obligatorio en una publicación válida | Evidencia de la asociación leída; igualdad ordinal, no clave única. |
| Contacto | `firstname`, `lastname`, `cedula`, `email`, `telefono_celular`, nulos permitidos | Valores aprobados para lista/ficha. Un valor nulo validado no es fallo. |
| Negocio | `estado`, `pipeline`, `especialidad_tecnico`, `especialidad`, `coordinador_a_cargo`, `archived` (condición de archivado) | Filtrado, especialidad y vínculo al propietario; respetar la precedencia de especialidad vigente. |
| `DealFetchedAtUtc`, `ContactFetchedAtUtc` | `datetimeoffset`, nulos hasta el primer éxito | Antigüedad por origen, sin avanzar por una respuesta fallida. |
| `DealState`, `ContactState` | Estado explícito de lectura: sin dato, disponible, excluido confirmado o error; errores con categoría acotada | Distinguir ausencia inicial, nulo legítimo, exclusión confirmada y error; nunca tratar fallo de lote como borrado. |
| `DealLastFailureAtUtc`, `ContactLastFailureAtUtc`, `DealFailureCategory`, `ContactFailureCategory` | Nulos o valores operativos mínimos | Evidencia de indisponibilidad aplicable al dato; sin cuerpo de respuesta CRM ni PII. |

El perfil se arma solo con componentes coherentes y autorizados. Una ausencia confirmada del negocio del pipeline configurado, un archivado o una identidad inexistente se tratan de acuerdo con HUB-01; un objeto que falta en un lote no prueba exclusión. Para contactos archivados mantener el comportamiento vigente del adaptador y validar individualmente los casos ambiguos según la política de límites. Un cambio de asociación invalida inmediatamente el contacto del snapshot antiguo y el estado que dependa de esa asociación; no devolver el perfil viejo para el contacto nuevo.

Las longitudes de propiedades CRM se eligen con base en mapeos autorizados, sin truncamiento silencioso; validar el límite de cada propiedad de la cuenta antes de producción. Seleccionar índices después de medir; como mínimo PK por `StudentId`, índices útiles para trabajo pendiente y `CoordinatorId`, sin cambiar semántica de búsqueda de HUB-02.

## STUDENT_CRM_OWNER_CACHE: propietario mínimo

| Campo | Tipo / regla | Uso |
|-------|-------------|-----|
| `OwnerId` | Identificador único de propietario con comparación ordinal | Vincular `coordinador_a_cargo`; no intercambiar `id` y `userId`. |
| `Name`, `Email`, `Active` | Nombre/correo nulos permitidos; actividad `true`, `false` o desconocida | Presentación y reglas de cartera; conservar la condición de actividad. |
| `FetchedAtUtc` | `datetimeoffset`, nulo antes del primer éxito | Vigencia común de ocho horas y umbral de aviso de 24 horas. |
| `LastFailureAtUtc`, `FailureCategory`, `State` | Datos operativos mínimos | Distinguir consulta fallida, propietario no encontrado y valor legítimamente vacío. |

Resolver el propietario de la sesión por correo con comparación sin distinguir mayúsculas y con comprobación de coincidencia única, como el cliente actual. Un índice de búsqueda por correo no debe imponer unicidad ignorando datos remotos ambiguos: si hay más de una coincidencia, no resolver la cartera ni seleccionar una arbitrariamente. No cachear el catálogo completo; incluir solo propietarios requeridos por negocios o por la resolución autorizada de la sesión. Cuando no exista el propietario de sesión en caché, señalar un trabajo deduplicado por ID local de cuenta; el procesador autorizado obtiene el correo vigente de la cuenta, consulta HubSpot y aplica las mismas reglas de carga inicial: `202` mientras esté pendiente o en curso y `503` ante resultado terminal ausente, ambiguo o fallido cuando no se pueda resolver la coordinación necesaria. La clave y los eventos de la cola no contienen el correo. La ausencia del propietario o de su estado no concede por sí misma edición por cartera.

## STUDENT_CRM_OWNER_LOOKUP: resultado de búsqueda por cuenta

Esta proyección conserva el resultado de resolver el correo de una cuenta local autorizada, incluido un resultado definitivo sin coincidencias o con varias. No amplía el alcance al catálogo de propietarios ni almacena una decisión de autorización.

| Campo | Tipo / regla | Uso |
|-------|-------------|-----|
| `AccountId` | PK/FK a la cuenta local; una entrada por cuenta | Identificar la búsqueda sin usar el correo en la clave de cola o en eventos. |
| `LookupGeneration` | `bigint`, obligatoria y monotónica por cuenta | Rechazar resultados tardíos después de una invalidación o cambio de correo. |
| `Outcome` | Sin resultado, `Found`, `NotFound` o `Ambiguous` | Distinguir una búsqueda completada de una falla o de una carga pendiente. |
| `OwnerId` | Nulo salvo con `Found`; referencia al propietario mínimo | Asociar solo una coincidencia confirmada; no elegir entre coincidencias ambiguas. |
| `LookupAtUtc` | `datetimeoffset`, nulo hasta una búsqueda definitiva | Medir ocho horas desde una búsqueda completa, incluso sin coincidencias o con ambigüedad. |
| `LastFailureAtUtc`, `FailureCategory`, `NextRetryAtUtc` | Valores operativos mínimos y anulables | Aplicar reintentos acotados tras fallas sin renovar `LookupAtUtc`. |

Una respuesta CRM completa con cero o múltiples coincidencias se conserva como `NotFound` o `Ambiguous` durante la misma frecuencia configurada de ocho horas; durante ese período no se repite la consulta por cada solicitud y no se concede cartera propia a partir de ella. Cuando venza, se encola una única reevaluación compartida y se sigue el contrato de carga. Las fallas de red, `429`, respuestas incompletas o inválidas no son resultados negativos: conservan cualquier último éxito y usan `NextRetryAtUtc` y los límites de la cola; sin éxito previo se informa indisponibilidad cuando el intento termina en fallo. Un error no renueva `LookupAtUtc` ni cambia un `Found` previo a `NotFound`.

Las operaciones que cambien el correo de una cuenta deben invalidar el resultado anterior y avanzar la generación en la misma transacción que el cambio. Al iniciar una consulta se obtiene el correo vigente sin copiarlo a la proyección ni a la cola; al publicar, se comprueba atómicamente que la cuenta y la generación sigan vigentes. Una respuesta anterior no debe asociarse a otro correo, incluso si el trabajo se completó después del cambio. El código actual no expone un flujo de edición de correo; cualquier flujo que se incorpore debe cumplir esta invariante. El correo nunca se incluye en claves de deduplicación, logs ni respuestas operativas.

## STUDENT_CACHE_REFRESH_REQUEST: trabajo persistente acotado

| Campo | Tipo / regla | Uso |
|-------|-------------|-----|
| `Id`, `Kind`, `DeduplicationKey` | Clave local; tipo de barrido, estudiante o propietario; clave única para trabajo activo equivalente | Unificar solicitudes programadas y por acceso, sin colas ilimitadas. |
| `State` | Pendiente, en curso, completada, parcial o fallida | Carga inicial y recuperación. Los estados terminales se conservan según retención aprobada. |
| `RequestedAtUtc`, `StartedAtUtc`, `FinishedAtUtc`, `NextAttemptAtUtc` | UTC | Programación, reintentos y observación. |
| `AttemptCount`, `OutcomeCategory`, `ProcessedCount`, `SucceededCount`, `FailedCount` | Limitados, sin PII | Diagnóstico y política de reintentos. |
| `LeaseGeneration` | Generación monotónica adquirida por el procesador | Proteger publicación frente al propietario anterior del lease. |
| `LastProcessedTargetId` | GUID local del último objetivo confirmado; nulo antes del primer lote | Reanudar un barrido después del último lote confirmado sin duplicar conteos. No es un identificador externo ni un dato de contacto. |

Agrupar cargas dirigidas en lotes y limitar explícitamente el número de solicitudes pendientes, con coalescencia por identidad; si se alcanza la capacidad, reutilizar una señal de barrido existente o responder indisponibilidad temporal sin crear trabajo por cada petición. Una solicitud completada y una nueva solicitud de refresco son ejecuciones distintas. Registrar por separado los resultados de ejecución completa, parcial y fallida; no registrar cuerpos CRM, nombres, correos o identificaciones.

Registrar el inicio y cierre de cada ejecución en la misma persistencia. `ProcessedCount` cuenta únicamente objetivos procesados; `SucceededCount` y `FailedCount` son categorías excluyentes y su suma equivale a `ProcessedCount`. Los objetivos no procesados tras una interrupción no se cuentan. Una ejecución sin objetivos y sin errores puede terminar completada con conteos cero; si falla antes de procesar un objetivo, termina fallida con conteos cero y categoría operativa. Una búsqueda completa `NotFound` o `Ambiguous` actualiza `LookupAtUtc` por haber obtenido una respuesta válida, pero se cuenta como resolución fallida en la ejecución, sin registrar correo ni valores. Solo se declara completa si se procesaron todos los objetivos previstos sin errores. Tras agotar la recuperación, una ejecución con algún éxito y errores u objetivos sin procesar termina parcial; sin éxitos y con fallo termina fallida. Una interrupción recuperable conserva estado pendiente o en curso según el protocolo de recuperación. La recuperación idempotente no duplica conteos ni declara completo un trabajo interrumpido.

El procesador lee CRM fuera de las transacciones y confirma cada lote de hasta 100 perfiles, sus conteos y el cursor en una transacción breve bajo el lease. Si la API se interrumpe antes de confirmar, el lote queda pendiente; después de confirmar, la recuperación continúa a partir del cursor. El resultado de una búsqueda de propietario y su conteo se confirman juntos. Si ya no se encuentra el objetivo de cursor, la ejecución no se declara completa.

## STUDENT_CACHE_LEASE: coordinación entre instancias

Una sola fila lógica por ambiente para el proceso de caché: `Resource`, `HolderId`, `Generation` monotónica, `ExpiresAtUtc` y `RenewedAtUtc`. Adquisición, renovación y cambio de generación son atómicos usando hora SQL y transacciones cortas. El titular renueva mientras trabaje; si expira, otra instancia puede adquirir una generación mayor. Cada escritura de datos y resultado valida en la misma transacción que el titular y generación siguen vigentes y que la asociación no ha cambiado. Rechazar la escritura ante generación obsoleta, incluso si un proceso antiguo se reanuda después de perder conexión.

El estado de la cola sobrevive a reinicios. Al recuperar una ejecución vencida, devolver a pendiente únicamente trabajo idempotente con reintentos acotados. Los límites de simultaneidad y ritmo aplican a todos los tipos de trabajo de esta caché y no se presentan como límite global de otras aplicaciones que usan HubSpot.

## STUDENT_CACHE_SCHEDULE: próxima ejecución

Guardar por ambiente `NextScheduledAtUtc`, `IntervalHours` y la referencia temporal necesaria para preservar oportunidades separadas por ocho horas. El servicio alojado en la API comprueba el vencimiento y, en una transacción coordinada por el lease, crea o coalesce el trabajo y avanza la siguiente oportunidad. Una carga bajo demanda no reinicia el calendario periódico. Si todas las instancias se detienen, el horario queda persistido; al volver, recuperar como máximo una oportunidad vencida y calcular el próximo horario futuro, sin lanzar todas las pasadas atrasadas. No es posible ejecutar oportunidades mientras la API esté detenida; TI debe validar su disponibilidad.

Un recurso separado en esta tabla conserva también el instante mínimo de reanudación cuando HubSpot responde `429` con `Retry-After`. La adquisición del lease comprueba esa pausa compartida; actualizarla no modifica el próximo barrido de ocho horas.

## Estados y respuestas

| Situación | Decisión |
|-----------|----------|
| Sin valor y carga inicial pendiente o en curso | Lista permanece cargando con `202`; ficha sin datos válidos responde indisponibilidad temporal. |
| Sin valor y carga finalizada con fallo | Lista muestra los registros disponibles como parciales; sin ningún dato utilizable responde `503`. |
| Valor exitoso hasta ocho horas | Devolver dato en silencio; sin nueva lectura del objeto en HubSpot. |
| Valor anterior a ocho horas y refresco activo o pendiente | Devolver último valor en silencio y coordinar una señal de refresco. |
| Último éxito de más de 24 horas y fallo de HubSpot para ese dato | Devolver último valor y aviso de antigüedad e indisponibilidad, sin límite máximo mientras persista la falla. |
| Contacto o generación cambiaron | Nunca devolver snapshot anterior; encolar carga de identidad actual. |
| Campo presente como `null` en una lectura completa | Mostrar «No disponible» para ese campo; no confundirlo con fallo. |
| Propietario desconocido o ambiguo | No conceder edición por cartera a partir de ese propietario; aplicar otras reglas autorizadas. |
| Error de un componente durante actualización | Conservar último éxito y tiempo de ese componente; no escribir nuevos valores incompletos ni inferir exclusión. |

El aviso de 24 horas usa la edad de los componentes autorizados que intervienen en la página, sus filtros, opciones o totales y evidencia de falla del origen para esos componentes. Un proceso programado retrasado o un dato no utilizado en el resultado no basta para declarar HubSpot indisponible para todos. Las respuestas deben evitar filtrar conteos o edades de identidades no autorizadas.

## Integridad y migración

- El refresco no crea identidades ni cambia asociaciones; HUB-01 continúa siendo su origen local.
- Proteger claves y datos personales en SQL según TI; no introducir caducidad o borrado de PII por inferencia. La retención queda pendiente de aprobación.
- Agregar índices y restricciones que aseguren una publicación y señal activa por clave; validar el tamaño real y los bloqueos bajo datos sintéticos.
- Crear desde `main` la rama `OH_HUB-01_Cache` en `GMG-FM-HubDatabase_DB` al comenzar cambios de esquema. Generar nueva migración, `.Designer.cs`, snapshot y nuevo script incremental idempotente; revalidar numeración y nunca alterar migraciones aplicadas.
- Aplicar migraciones solo en base local de pruebas o ambientes expresamente autorizados. No aplicar cambios reales durante esta planificación.
