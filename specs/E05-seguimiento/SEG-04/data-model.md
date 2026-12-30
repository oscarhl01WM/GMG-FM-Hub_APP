# Modelo de datos propuesto: SEG-04

El modelo de envíos es de diseño y no acredita tablas de SEG-04 existentes. La corrección independiente del singleton ya cuenta con una migración y un script revisables, sin ejecutar. Usar `Guid`/tipos locales coherentes con el proyecto y definir columnas exactas en la migración de envíos. Nunca modificar migraciones o scripts aplicados. Valores de negocio y CRM solo con datos sintéticos hasta autorización.

## Entidades y relaciones

| Entidad | Identidad y atributos mínimos | Reglas y relaciones |
|---------|-------------------------------|---------------------|
| Asignación / resultado existentes | ID de estudiante/negocio, ID de asignación, versión, snapshot de criterio/campos y revisiones. | Una reasignación tiene identidad nueva. El resultado, revisión, intención y autorización de una operación de guardado y envío se aceptan en una sola transacción. |
| Correspondencia existente | El tipo conserva la propiedad principal; la actividad conserva su valor de opción de origen; el snapshot de asignación contiene propiedades especiales, tipo, nombre interno, origen y opciones. | Reutilizar el mapeo sin activar cada tipo por configuración. Validar la correspondencia y los metadatos vigentes de HubSpot al enviar; informar si la propiedad o sus opciones son incompatibles. Nunca inferir ni crear propiedades. |
| Solicitud de envío | ID de operación estable, asignación, negocio CRM resuelto en servidor, actor y fecha de aceptación, versión de resultado, versión de mapeo, estado, fechas, contexto mínimo de autorización y referencia a campos/valores congelados. | Cada fila de grupo crea su propia solicitud. Un ID de operación se vincula al actor y cuerpo original; repetición idéntica devuelve la operación, distinta produce conflicto. Nunca confiar en el ID CRM ni permiso recibidos del cliente. La política de retención y protección queda sujeta a SEG04-P03. |
| Datos congelados de envío | ID de campo del snapshot, propiedad CRM aprobada y valor serializado tipado mínimo, vinculados a solicitud. | Solo valores aprobados, sin secretos; conservar el conjunto exacto para evidencia. La marca de requerido para captura del snapshot determina elegibilidad, no convierte campos locales en propiedades enviables. |
| Despacho / resultado | ID de solicitud, fase, versión de transición, tiempos y clasificación sanitaria mínima. | Transiciones y barreras abajo. No almacenar token, cuerpo remoto completo ni datos personales innecesarios en logs. Una pérdida de respuesta no acredita fracaso ni éxito. |
| Confirmación | ID de solicitud/asignación, procedencia verificable, destino validado, campos efectivamente enviados y fecha si consta. | Solo el adaptador confiable en respuesta a una operación real autorizada puede crearla. Evidencia histórica inmutable; corrección posterior no acredita sincronización de los nuevos valores. |
| Verificación sin escritura | ID de solicitud/asignación, negocio validado, campos y opciones comprobados, procedencia y fecha de verificación. | Separada de confirmación de escritura; si todas las opciones ya existían y ninguna propiedad requiere cambio, permite mostrar «Ya estaba en HubSpot» sin afirmar envío. Si cambian los valores locales verificados, no afirmar que los actuales siguen comprobados. No elimina protecciones de confirmaciones previas. |
| Barrera de envío | Asignación y conjunto de claves cuenta/negocio/propiedad, solicitud y estado de protección. | Una solicitud activa/incierta por asignación; impedir solapamiento conflictivo también entre asignaciones del mismo negocio/campos. Mientras `queued`, `dispatching` o `unknown`, bloquear campos de aprobación y envío. |

## Estados y transiciones

```text
sin solicitud --aceptar atómicamente--> queued
queued --marcar despacho antes de HTTP--> dispatching
queued --lectura confiable, todas las opciones ya presentes y sin otros cambios--> already_present
queued --cancelar atómicamente al retirar antes de despachar--> cancelled
queued --validación previa no satisfecha, sin iniciar HTTP--> failed_not_applied
dispatching --éxito confiable + destino y evidencia válidos--> confirmed
dispatching --evidencia suficiente de no aplicación--> failed_not_applied
dispatching --timeout, caída o evidencia insuficiente--> unknown
unknown --conciliación SEG-05 aprobada--> resultado respaldado por evidencia
```

La transición de despacho se realiza una sola vez con exclusión durable; no reaplicar automáticamente por timeout de lease. Una caída entre marcar `dispatching` y llamar a HTTP puede no haber causado efecto, pero es `unknown` si no puede demostrarse. Una recuperación no autoriza que dos procesos puedan emitir la misma operación; un proceso anterior potencialmente vivo y su aislamiento deben resolverse antes de una conciliación/repetición autorizada. Éxito remoto seguido de fallo de guardado local también es `unknown` hasta que exista evidencia confiable; nunca fabricar confirmación.

- `queued` y `dispatching` se muestran como pendiente; `unknown` se presenta como resultado no confirmado, no como fracaso definitivo. Cada consulta reautoriza al lector.
- `already_present` muestra check «Ya estaba en HubSpot» y termina el bloqueo temporal después de registrar la verificación confiable; no produce confirmación de escritura ni elimina una protección anterior. Si la comprobación es insuficiente o el destino es ambiguo no se declara `already_present`.
- `cancelled` registra que se canceló antes de iniciar el despacho, en la misma operación coordinada de retiro; ningún procesador puede despachar esa solicitud. Si ya se marcó el despacho o no puede descartarse su inicio, el retiro espera a resolver el resultado y no se declara cancelación.
- `queued`, `dispatching` y `unknown` conservan bloqueo de criterio y campos a enviar; intentos directos o `correctionConfirmed` no lo eluden. Los campos exclusivamente locales ajenos al criterio se rigen por permisos y versión vigentes.
- En `confirmed`, aplicar la protección histórica y el flujo de corrección de SEG-01. En `failed_not_applied` se libera solo la protección temporal; cualquier confirmación anterior mantiene sus protecciones.
- Si una solicitud aceptada se encuentra pendiente al cerrar la pantalla, continúa; el usuario no puede crear otra para el mismo resultado. Revocar permisos tras aceptación no invalida esa solicitud, pero sí nuevas acciones y consultas.

## Coordinación y validación

El orden exacto de bloqueos se acuerda antes de implementar con `SqlRouteAuthorizationLocks`, `STUDENT → ACTIVITY_ASSIGNMENT → ACTIVITY_RESULT` y `SqlSyncCapabilityStateReader` de SEG-01, además de retiro y barreras nuevas; toda ruta debe respetarlo y probar ausencia de interbloqueos. No sostener transacción SQL durante HTTP. Por decisión del responsable se cancela y retira antes del despacho; después de su inicio, o si no se puede descartarlo, se espera hasta resolver el resultado. La validación de identidad/fusión de SEG04-P01 permanece pendiente: cambios externos y fusiones de CRM no quedan protegidos por bloqueos locales.

La capacidad solo puede declarar ausencia autoritativa si no existe vía de envío habilitada ni confirmaciones previas. El cambio a proveedor confiable, activación e importación se serializan con la guardia; estado no verificable falla cerrado. El esquema productivo, identificadores CRM, claves y retención se concretan tras D-03, D-04 y SEG04-P03; el esquema sintético no autoriza operaciones reales.

Como corrección preexistente incluida en estos cambios, la migración independiente `20261230005137_Seg01InitializeSyncCapability` y su script SQL equivalente `020-seg01-inicializacion-capacidad.sql` insertan la fila singleton `Id = 1`, `State = 1` si no existe; si ya existe conservan su estado. La inserción es idempotente y no ocurre como efecto lateral de una lectura. Como cualquier migración EF, no vuelve a ejecutarse automáticamente si ya consta en el historial; no repara una fila eliminada después de su aplicación. `State = 1` es el estado cerrado que usa el lector actual; inicializar la fila no envía ni consulta resultados en HubSpot y no significa que SEG-04 esté habilitado. El proveedor de evidencia de SEG-04 debe coordinar la transición y respetar confirmaciones reales sin interpretar una fila recreada como prueba suficiente de que nunca existieron. No modificar la migración o script 019 ya aplicados.

La inicialización y el reemplazo del lector deben desplegarse como una transición coordinada: impedir que una instancia con el lector antiguo interprete una fila recién creada como ausencia de evidencia mientras otra instancia puede enviar o existen confirmaciones. Antes de habilitar lectores y escritores, verificar con una fuente autoritativa el historial y las vías de envío; si no puede establecerse, el proveedor devuelve indisponibilidad en todos los estados, incluido `State = 1`. El lector cerrado anterior, que no consulta evidencia, tampoco declara ausencia. Permanecen pendientes las pruebas con instancias antiguas y ante fallas de despliegue. Este protocolo conserva la decisión de insertar `State = 1`; no transforma ese valor por sí solo en prueba histórica.

## Campos lógicos con restricciones

Los nombres siguientes son identificadores lógicos para trazabilidad, no obligan a crear una tabla por entidad ni fijan tipos de columna o longitudes no aprobados. Las reglas de la tabla de entidades y las transiciones anteriores también aplican.

| Campo lógico | Restricción y significado |
|--------------|--------------------------|
| `SendRequest.operationId` | Identificador no vacío y estable de la interacción explícita; repetición idéntica no crea otro despacho y reutilización con actor, asignación o contenido diferente es conflicto. |
| `SendRequest.assignmentId` | Identificador requerido de la asignación específica; no se hereda evidencia de una reasignación. |
| `SendRequest.businessCrmId` | Identificador del negocio vinculado, obtenido y validado por el servidor; nunca se acepta como autoridad del cliente. |
| `SendRequest.actorId` | Identificador del actor autenticado y autorizado al aceptar la solicitud. |
| `SendRequest.acceptedAt` | Fecha de aceptación registrada por el servidor. |
| `SendRequest.resultVersion` | Versión requerida del resultado, validada antes de aceptar o guardar y enviar. |
| `SendRequest.state` | Uno de `queued`, `dispatching`, `confirmed`, `already_present`, `failed_not_applied`, `unknown` o `cancelled`; solo se permiten las transiciones definidas arriba. |
| `SendRequest.frozenValues` | Datos mínimos y tipados de la versión aceptada, suficientes para preparar y atribuir el envío, sin secretos. |
| `FieldMapping.source` | Propiedad principal/opción de origen o propiedad especial del snapshot identificado; no inferir desde etiquetas visibles ni desde configuraciones ajenas. |
| `FieldMapping.internalName` | Nombre interno de una propiedad CRM existente y autorizada; los campos locales no tienen destino remoto. |
| `FieldMapping.propertyType` | Tipo de dato admitido y verificado; selección múltiple agrega opciones sin eliminar, los demás tipos admitidos reemplazan. La compatibilidad numérica debe implementarse; tipos no admitidos se rechazan. |
| `FieldMapping.isRequiredForCompletion` | Marca del snapshot que condiciona completitud y elegibilidad, tanto en campos locales como vinculados; no habilita por sí misma escritura. |
| `FieldMapping.value` | Valor validado contra el tipo y snapshot; campo opcional ausente se omite sin borrar el remoto; `0` y `false` explícitos no son ausencia. |
| `Dispatch.operationId` | Referencia requerida a la solicitud; un despacho marcado nunca se repite automáticamente por expiración de lease. |
| `Dispatch.state` | La fase y sus cambios deben obedecer las transiciones de `SendRequest.state`, con evidencia para confirmar, fallar sin efecto o declarar incertidumbre. |
| `SyncEvidence.assignmentId` | Asignación de la confirmación o lectura autoritativa; debe coincidir con la solicitud. |
| `SyncEvidence.sentFieldIds` | Conjunto exacto de campos efectivamente enviados y confirmados; los comprobados sin escritura no se agregan a este conjunto. |
| `SyncEvidence.confirmedAt` | Fecha de confirmación si la evidencia la contiene; no inventar una fecha remota. |
| `PresenceEvidence.checkedFields` | Campos y opciones verificados por lectura confiable, distintos de una confirmación de escritura; una modificación local posterior invalida la afirmación sobre los valores actuales. |
| `SendBarrier.assignmentId` | Una sola solicitud activa o incierta por asignación; la barrera protege criterio y campos designados contra cambios concurrentes. |
| `SendBarrier.resourceKeys` | Identidades cuenta/negocio/propiedad para impedir operaciones solapadas de asignaciones distintas; la incertidumbre conserva la barrera. |
| `NumericField.value` | Valor numérico tipado para propiedades admitidas, sin inferir rangos o precisión comerciales pendientes de P-07; `0` es valor presente. |
| `SyncCapability.id` | Identificador singleton requerido, siempre `1`; la inicialización crea una sola fila si falta y no modifica una existente. |
| `SyncCapability.state` | Estado de capacidad: `Unknown = 0`, `ClosedWithoutConfirmations = 1`, `SendingEnabled = 2` o `ConfirmationsImported = 3`. Por decisión del responsable, insertar `1` solo si falta la fila y conservar cualquier estado existente; la gestión de evidencia real de SEG-04 debe coordinarse sin perder historial. |
