# Contrato HTTP: RUT-05

**Estado**: endpoint y consulta histórica implementados sobre la persistencia de RUT-03, con autorización desde la caché común. Las pruebas realizadas y pendientes están en [quickstart.md](../quickstart.md); la consulta futura de calificaciones corresponde a SEG-01. Base /api/v1.

## Retirar una asignación

**Ruta aprobada**: `POST /api/v1/activity-assignments/{assignmentId}/retirements`.

La UI pide confirmación antes de enviar la solicitud. La API autentica la sesión; actor, negocio, estado, propietario y permiso se resuelven en servidor. El cliente envía el ID opaco de la asignación, una clave idempotente y un motivo opcional. No envía identidad del actor, estado de negocio, resultados ni vínculo de ruta.

Por RUT05-D04, la acción se presenta en la ficha del estudiante junto a cada actividad asignada activa y está disponible únicamente con permiso para el negocio activo. La ficha obtiene actividad, resultado disponible y vínculo de fuentes autorizadas; la confirmación identifica negocio y actividad e informa de la unidad pendiente cuando corresponda. La visibilidad del control no sustituye la autorización de la API; las fuentes y su contrato de lectura se coordinan en T033.

Por RUT05-D09 y RUT05-AT05, la ficha combina lecturas autorizadas de asignaciones activas e historial de RUT-03 con resultados vigentes e históricos de la funcionalidad propietaria por identidad de asignación. Tras el retiro, el resultado permanece asociado a la asignación retirada; una reasignación nueva no lo copia. La interfaz distingue carga, resultado disponible, ausencia confirmada e indisponibilidad sin revelar datos fuera del permiso de lectura. La ruta y el contrato de consulta de resultados pertenecen a su funcionalidad propietaria y siguen por coordinar; el endpoint de retiro no los implementa ni el cliente proporciona resultados como autoridad.

La operación debe revalidar que la asignación esté activa y que el negocio siga activo y autorizado. Por RUT05-D06, una sola transacción confirma la asignación retirada, la eliminación del vínculo vigente si existe, la auditoría de éxito y el resultado recuperable. Un fallo antes del commit revierte todos esos cambios; una respuesta perdida después del commit se recupera con la misma clave según RUT05-D01. La denegación se registra de forma durable por separado sin mutación de dominio. No se informa éxito antes del commit ni se borra resultados, cambia la definición de ruta o escribe en HubSpot.

Por RUT05-D08 y RUT05-AT01, la API y el servicio usan una operación de retiro coordinada sobre la fuente de asignaciones compartida con RUT-03 y cambian el estado del registro existente. Si esa fuente necesaria no está disponible, devolver indisponibilidad sin confirmar el retiro. Después del commit, las consultas activas deben reflejarlo; una lectura de historial autorizada por negocio debe incluir la misma asignación retirada. Su contrato y componentes se coordinan con RUT-03 y no se presumen implementados por el endpoint de retiro. Los resultados se consultan en su funcionalidad propietaria por identidad de asignación.

### Solicitud

- Método y ruta: POST /api/v1/activity-assignments/{assignmentId}/retirements.
- Cuerpo: `{ "reason": "..." }`, con `reason` opcional, de texto y máximo 500 valores escalares Unicode válidos; puede omitirse o dejarse vacío. Por RUT05-AT04, cliente y servidor aplican el mismo conteo: un carácter suplementario cuenta uno y una letra más acento combinado cuenta dos. El servidor rechaza Unicode inválido o más de 500 valores con `400 invalid_input`, sin truncar ni aplicar el retiro. El motivo se conserva en un campo propio asociado al evento, distinto del código de razón de autorización; se muestra en el historial autorizado y no se incluye en logs técnicos. Para reintentos, el motivo omitido y el motivo vacío se comparan como contenidos distintos.
- Encabezado `Idempotency-Key`: obligatorio; identifica la operación del actor. El cliente conserva la misma clave y contenido para reintentar la misma confirmación. El servidor compara asignación y contenido, incluido el motivo; el mecanismo de persistencia debe coordinarse con RUT-03.

### Respuestas

El `204` de retiro confirmado y el `409` para una nueva operación sobre una asignación retirada forman parte de la decisión aprobada. Los demás códigos concretos y sus mensajes permanecen sujetos a coordinación técnica.

| HTTP | Código | Semántica |
|------|------------------|-----------|
| 204 | — | Retiro confirmado; ningún detalle de resultados se devuelve. El reintento autorizado de esa operación devuelve el resultado confirmado. |
| 400 | invalid_input | ID o forma de solicitud inválida. |
| 401 | unauthenticated | Sesión ausente o inválida. |
| 403 | permission_denied | Actor autenticado sin permiso para mutar ese negocio. |
| 404 | not_found | Asignación inexistente o no visible para el actor, sin revelar recursos de otro negocio. |
| 409 | assignment_already_retired | Una operación nueva solicita retirar una asignación que ya estaba retirada; informar y pedir actualizar la vista. |
| 409 | idempotency_conflict | El mismo actor reutiliza una clave con otra asignación o contenido, incluido el motivo. |
| 409 | business_changed | El negocio dejó de estar activo u otro cambio impide aplicar el retiro. |
| 409 | conflict | Los datos pertinentes cambiaron y la operación ya no cumple sus condiciones; pedir actualizar y revisar. El código concreto se coordina con la funcionalidad afectada. |
| 503 | assignment_source_unavailable | Fuente necesaria no disponible; no asumir estado ni autorizar. |

### Repeticiones y concurrencia

**RUT05-D01 aprobada**: identificar la operación por actor y clave, vinculada a la asignación y al contenido. Antes de tratar una asignación retirada como una operación nueva, buscar un resultado confirmado del mismo actor y clave: si el contenido coincide, revalidar sesión y acceso para consultar el resultado y devolver el mismo resultado de éxito, sin aplicar otra mutación ni emitir otro evento exitoso. La clave no concede acceso y no se devuelve el resultado de otra persona. Un replay consulta el resultado; no exige que la asignación siga activa ni ejecuta una nueva mutación.

Una clave nueva sobre una asignación ya retirada devuelve `409 assignment_already_retired`; la misma clave del actor con otra asignación o contenido devuelve `409 idempotency_conflict`. RUT05-AT03 aprueba un registro durable coordinado con RUT-03 para vincular actor, clave, asignación y contenido. Para solicitudes concurrentes con la misma clave, coordinar la operación incluso si aún no existe fila previa para que como máximo una confirme y el resto recupere su resultado; si aún se procesa, el tratamiento temporal y su respuesta se acuerdan con RUT-03 sin declarar éxito anticipado. Guardar resultado durable, mutación y auditoría de éxito en la misma transacción, y comunicar éxito solo después del commit. Ante rollback no registrar un resultado exitoso. Un conflicto no cambia asignación, resultados ni vínculo. La igualdad del contenido, incluido motivo omitido o vacío, el diseño físico, retención y recuperación tras caída se acuerdan técnicamente sin fijar una purga no aprobada. No se presume que el mecanismo de RUT-03 ya soporte el retiro.

Por RUT05-D07, si una edición de resultado de la misma asignación confirma antes que el retiro, el resultado se conserva; si el retiro confirma primero, el escritor de resultados rechaza el guardado sobre la asignación retirada y solicita actualizar. RUT05-AT02 aprueba un protocolo compartido de protección y revalidación entre el retiro y los escritores afectados. Las operaciones concurrentes de asignación, vínculo y configuración revalidan sus condiciones y comunican el conflicto si dejan de cumplirse. Los recursos, orden físico, contratos y participación de esas otras operaciones deben coordinarse con sus equipos y validarse en SQL aislado; esta API no implementa sus endpoints ni demuestra por sí sola su integración.

### Interacción con la ruta y CRM

Si la asignación estaba vinculada a una unidad de la ruta vigente, se elimina ese vínculo y la unidad queda pendiente en el denominador; no se reemplaza en esa operación por otra actividad existente. Conforme a RUT05-D03 y RUT05-AT04, los datos estructurados asociados al evento de auditoría identifican negocio, asignación de ruta y versión, unidad y clase, actividad y asignación de actividad anteriores; se confirman en la misma transacción que el retiro y se consultan con permiso de historial. No se alteran vínculos de rutas históricas. El mapeo físico del evento y su consulta se coordinan con RUT-03/RUT-06 y auditoría. Una asignación complementaria o de un negocio sin ruta puede retirarse sin crear ni modificar unidades; en ese caso no se inventa una relación anterior.

HubSpot no participa en la transacción. Según RUT05-D12, si un resultado ya fue reflejado externamente, la API no escribe, modifica ni revierte datos en HubSpot y no reporta que fueron corregidos. El procedimiento separado para revisar una posible discrepancia sigue pendiente de definición con Fundación Monge, administración CRM y TI; no se presume que exista una notificación o registro automático de excepción ni se autoriza revertir datos de HubSpot.

## Errores y seguridad

Aplicar autenticación y autorización del Hub por acción y negocio. Revalidar actor, negocio activo y permiso al confirmar; no confiar en estado, propietario, actividad, resultados ni permisos enviados por el cliente. El estado y propietario del negocio se consultan mediante la caché común conforme a HUB-01-CACHE, no directamente en HubSpot para cada retiro; el último valor disponible sigue la política de antigüedad y fallos de esa funcionalidad y conserva la ventana hasta el refresco. Mantener respuestas de error seguras, sin traza ni contenido CRM. Registrar denegaciones de forma durable sin retiro. Una decisión permitida no demuestra que la mutación se confirmó; cambio y auditoría de éxito se confirman juntos.

RUT05-D10 aprueba reutilizar las bases y reglas de AUTH-02–AUTH-03, no crear una política alternativa: cartera propia, cobertura vigente, permiso transversal y Super admin se evalúan con los datos requeridos. Si la coordinación no se resuelve válidamente, no se concede cartera propia ni cobertura; Super admin y transversal se evalúan de forma independiente y requieren negocio activo y demás fuentes necesarias. El mapeo de EST-07 y la validación real de estado y propietario siguen pendientes. Obtener el contexto de la caché antes de mantener bloqueos SQL y aplicar la política vigente de HUB-01-CACHE; la validación SQL no elimina la ventana hasta el refresco remoto.

**Alternativa considerada**: DELETE podría sugerir eliminación del recurso. La decisión aprobada usa POST para registrar el retiro y conservar la asignación.
**Distribución aprobada**: un controlador de asignaciones de actividad recibe la solicitud; un servicio de negocio aplica las reglas y utiliza la persistencia compartida con RUT-03. La ficha del estudiante muestra la acción y la confirmación, y un cliente HTTP envía la solicitud. Coordinar nombres y propiedad de archivos y las garantías compartidas con RUT-03.

## Implementación disponible

`GET /api/v1/students/{studentId}/activity-assignments` devuelve las asignaciones activas e históricas autorizadas con estado, permiso de retiro, motivo y antecedente de unidad cuando corresponda. No devuelve calificaciones inventadas. `POST /api/v1/activity-assignments/{assignmentId}/retirements` exige una clave de hasta 200 unidades UTF-16 y el actor procede de la sesión. La fuente futura de calificaciones se integra bajo SEG-01. Los resultados de validación y límites se registran en [quickstart.md](../quickstart.md).

La consulta de asignaciones incluye `typeName`, obtenido del tipo asociado a cada asignación. La ficha presenta ese tipo y, cuando existen nombres repetidos entre las asignaciones consultadas, muestra también `assignmentId` como referencia estable en la lista, la confirmación y el historial. Una respuesta `assignment_already_retired` informa el estado y solicita actualizar la ficha; no representa la recuperación exitosa de una operación anterior.

La lectura devuelve además `actorId`, derivado de la sesión autenticada, para aislar la recuperación local por actor. La pestaña conserva solo la clave y las identidades opacas de actor y asignación en `sessionStorage`; no almacena el motivo. Tras navegar o recargar, la persona introduce nuevamente el motivo exacto y el cliente vuelve a enviar la misma clave. La API reautoriza la consulta de un éxito previo y compara el contenido; un motivo distinto produce `idempotency_conflict` sin modificar el retiro. Si el almacenamiento de la pestaña no está disponible, no se inicia una operación nueva que no se podría recuperar. Cerrar definitivamente la pestaña puede eliminar esta recuperación local; no se considera que `sessionStorage` sobreviva al cierre del navegador.

Para la ficha unificada, la lectura de ruta incluye `linkedActivityAssignmentId` y `isExplicitlyExcluded` por unidad. La lectura de asignaciones incluye fecha y cuenta actual de asignación y retiro, además de las asignaciones de ruta con fecha y cuenta, y `currentRoute` con la identidad y versión observadas; estas lecturas requieren autorización por negocio. La interfaz comprueba que ambas lecturas coincidan en identidad y versión y relaciona registros por identificador, no por nombre. Oculta una unidad concreta retirada sin alterar los datos de la ruta o su cálculo de avance, y conserva como visibles los espacios reservados pendientes. La cuenta mostrada es la identificada actualmente en el Hub para el actor registrado; no se reconstruye una dirección histórica anterior.
