# Contrato de API: seguimiento y edición masiva SEG-03

**Estado:** SEG-03 se registró como completa por decisión del responsable; las verificaciones y decisiones pendientes constan en [quickstart.md](../quickstart.md) y [tasks.md](../tasks.md). El frontend utiliza `credentials: include`, la sesión existente y el cliente común. La autorización se aplica en el servidor por acción y negocio, antes de exponer opciones, filas o totales.

## `GET /api/v1/activity-tracking`

Parámetros opcionales; todo valor inválido produce `400` con código seguro, sin datos internos. El frontend usa codificación estándar de parámetros.

| Parámetro | Tipo y regla |
|-----------|-------------|
| `businessState` | `Activo` por defecto; uno de `Activo`, `Egresado`, `Excluido`, `Retiro voluntario`. |
| `page` | Entero desde 1; valor inicial 1. Tamaño de página fijo para esta entrega: 20 asignaciones. |
| `includeRetired` | Booleano, predeterminado `false`; `true` incluye vigentes y retiradas. |
| `coordination` | Omitido: filtro inicial según rol; `all`: todas las coordinaciones autorizadas; `ref:<token>`: referencia opaca protegida del grupo. No enviar ID de propietario de HubSpot. |
| `route` | Omitido: todas las rutas; `none`: negocios sin ruta vigente; `ref:<guid>`: versión local de ruta vigente. Valida pertenencia a opciones autorizadas. |
| `activityState` | Omitido o uno de `pending`, `in_progress`, `approved`, `failed`. No incluye `unavailable` como estado real. |
| `student`, `identification`, `activity`, `result`, `specialFields` | Texto libre; eliminar espacios exteriores y buscar coincidencia parcial sin distinguir mayúsculas ni acentos, conservando `ñ` como distinta de `n`. `activity` compara tipo o actividad; `specialFields` compara nombres y valores visibles; `result` compara presentación disponible, sin tratar «No disponible» como resultado. |

Las opciones de coordinación se forman con grupos de propietarios presentes en negocios autorizados. Además, para una persona de Coordinación se incluye siempre la coordinación propia resuelta para la sesión desde la caché, aunque no tenga negocios en la cartera o no haya filas disponibles. La referencia de la coordinación propia es válida mientras corresponda a esa coordinación de la sesión y pueda verificarse desde la caché, sin exigir que exista un negocio asociado. Para las demás coordinaciones se comprueba que el grupo siga presente entre los negocios autorizados.

Por grupo, `ref` es una referencia opaca protegida mediante ASP.NET Core Data Protection, que vincula la identidad interna del propietario al actor y a una vigencia limitada. El servidor valida la referencia y reevalúa las condiciones anteriores en cada solicitud. Si vence, no puede validarse o deja de cumplir las condiciones aplicables, devuelve `409 coordination_reference_stale` y la interfaz vuelve a cargar opciones sin reutilizarla. Las identidades de coordinaciones homónimas se mantienen separadas; el texto o dato que permitirá distinguirlas visualmente está pendiente como decisión transversal `SEG03-PROJ-01`. No se presupone un dato de apoyo autorizado ni se revelan identificadores CRM. El servidor no confía en la referencia como prueba de autorización. El selector permite `all` u otra referencia y, al limpiar, restaura la coordinación propia para Coordinación. Las opciones y los totales no exponen negocios no autorizados. Coordinar con TI la operación y custodia del mecanismo de protección requerido por la aplicación; no incluir llaves en archivos versionados.

En cada respuesta `200`, `selectedCoordination` es `all` o `ref:<token>` y, en este último caso, el token DEBE coincidir exactamente con el `ref` de una entrada de `coordinationOptions` de esa misma respuesta. El servidor resuelve la selección recibida por identidad, genera las opciones de la respuesta y devuelve la referencia de la opción correspondiente, aunque haya renovado el token. La interfaz actualiza opciones y selección juntas sin iniciar otra consulta solo por el cambio del token; conserva la coordinación elegida o `all` al paginar y modificar otros filtros. Una respuesta anterior no debe reemplazar una selección más reciente. Al limpiar, se vuelve al valor inicial correspondiente al rol.

Ante `409 coordination_reference_stale`, no se usa la referencia vencida para autorizar ni seleccionar datos. La interfaz conserva los demás filtros y obtiene opciones vigentes; si no es posible recuperar la selección anterior, solicita una nueva selección en lugar de asumir otra coordinación. La actualización de opciones respeta los estados de carga y falla de la caché.

Si la caché es parcial y por ello no se puede comprobar si una referencia de coordinación válida o una ruta seleccionada sigue existiendo en los negocios autorizados, se responde `503` y se permite reintentar; no se afirma que la selección quedó obsoleta ni se descartan filtros. Una referencia de coordinación que no puede validarse por su firma o vencimiento sigue produciendo `409`.

Si la coordinación propia está resuelta y no hay filas para los filtros aplicados, la respuesta es `200` con lista vacía y la coordinación propia seleccionada; la interfaz muestra el estado vacío. Si no se puede resolver la coordinación de la sesión, se aplican `202` o `503` según la política de caché, sin afirmar que la cartera está vacía.

El selector de ruta usa ID local de versión, revalidado entre las rutas vigentes asociadas a negocios autorizados. Su etiqueta incluye nombre y versión. `none` representa ausencia confirmada, no una fuente fallida. Las opciones de filtros se calculan sobre datos autorizados disponibles y no dependen de la página visible.

## Respuesta `200`

Forma JSON ilustrativa (valores sintéticos):

```json
{
  "items": [
    {
      "assignmentId": "0a8e405d-1c0c-46e5-a600-1abca399c589",
      "studentId": "b49a9e0a-e8da-4c8c-bb2f-b8532d81547f",
      "retired": false,
      "student": "Ana Ejemplo",
      "identification": "ID-sintetica",
      "coordination": "Coordinación A",
      "activityType": "Curso",
      "activity": "Actividad de ejemplo",
      "route": { "state": "available", "name": "Ruta A", "version": 2 },
      "activityState": { "state": "unavailable", "value": null },
      "result": { "state": "unavailable", "display": null },
      "specialFields": { "state": "available", "items": [
        { "name": "Comentarios", "state": "unavailable", "display": null }
      ] }
    }
  ],
  "page": 1,
  "pageSize": 20,
  "totalItems": 1,
  "totalPages": 1,
  "pageAdjusted": false,
  "coordinationOptions": [
    { "ref": "token-opaco-ilustrativo", "label": "Coordinación A" }
  ],
  "selectedCoordination": "ref:token-opaco-ilustrativo",
  "routeOptions": [
    { "ref": "fa6f7756-fba4-4b4a-8cc0-5a21a4d0819d", "name": "Ruta A", "version": 2 }
  ],
  "cache": { "partial": false, "outdated": false, "oldestAffectedAtUtc": null }
}
```

`route.state` es `available`, `none` o `unavailable`; solo `available` incluye `name` y `version`. `activityState.state` y `result.state` son `available`, `missing` (ausencia confirmada) o `unavailable`; la representación visual respeta RF-009/RF-016/RF-017/RF-019. `activityState.value` usa los códigos del filtro solo cuando la fuente puede evaluarlo. Un resultado conocido ausente puede dar estado `pending` y resultado `missing`; fuente ausente produce `unavailable` en ambos. En `specialFields`, el estado superior `unavailable` significa que no se pueden conocer las definiciones; `available` y `items: []` significa que no hay campos configurados. Cada campo de `items` usa `available` (con `display`), `missing` (fuente confirma ausencia) o `unavailable`. No se expone JSON crudo de plantilla ni valor actual para rellenar historial. `assignmentId` es local y opaco; solo se envían datos de negocios autorizados.

## Contrato interno de valores de campos especiales

La fuente de SEG-01 recibe asignaciones y parejas `(assignmentId, fieldId)` ya autorizadas y devuelve resultado, estado y valores de campos especiales disponibles. La lectura usa la pareja y la plantilla capturada de cada asignación, sin inferir valores por nombre ni mezclarlos entre una asignación retirada y su reasignación.

Los identificadores locales de asignación y estudiante viajan en el contrato para construir el enlace al seguimiento individual; no se presentan como columnas ni son identificadores de HubSpot. Solo se entregan para filas autorizadas y la pantalla de destino vuelve a comprobar acceso y pertenencia de la asignación al estudiante. La fuente consulta los resultados de SEG-01 y evalúa el snapshot de cada asignación con sus reglas. Si la guardia compartida no está en `ClosedWithoutConfirmations`, `SendingEnabled` o `ConfirmationsImported`, la evidencia no puede verificarse o una fila no puede interpretarse, sus valores se consideran indisponibles. Las pruebas reales informadas por el responsable y sus límites constan en [quickstart.md](../quickstart.md).

Con el filtro de estado activo, solo coinciden estados reales evaluados; no se interpreta `unavailable` como pendiente. El filtro de resultado compara la presentación visible, incluido `-` cuando la ausencia está confirmada, pero excluye `unavailable` y no interpreta «No disponible» como resultado. Los controles permanecen habilitados sin advertencia adicional por falta de fuente, según SEG03-D08; puede aparecer el estado habitual «sin coincidencias». Para otros filtros se usa la presentación visible. Los demás avisos de caché de HUB-01-CACHE conservan sus reglas.

`page` es la página efectiva y `totalItems`/`totalPages` se calculan sobre las asignaciones autorizadas que cumplen todos los filtros, antes de paginar. Si el conjunto es vacío, `page=1`, `totalPages=0`, `items=[]`; si una página solicitada dejó de existir, devolver la última página válida con `pageAdjusted=true`. Orden: nombre de estudiante, nombre de actividad, ID de asignación, de forma estable para un conjunto invariable. Las operaciones entre solicitudes no forman una instantánea; el cliente cancela solicitudes anteriores al cambiar filtros, impide que respuestas obsoletas sobrescriban la selección y conserva filtros al paginar. Ante datos de caché parciales, las opciones, totales y filtros también son parciales y la interfaz lo informa.

## Otros estados HTTP

- `202` con `Retry-After`: primera carga de caché o resolución inicial en curso; la vista permanece cargando sin advertencia durante la carga inicial.
- `400`: estado, parámetro, enum o referencia mal formados; no exponer valores internos en el mensaje.
- `401`: sesión ausente o inválida. `403`: cuenta o rol no habilitado; no filtrar ni exponer datos de otros negocios.
- `409 coordination_reference_stale` o `route_reference_stale`: una opción seleccionada ya no identifica un grupo/ruta autorizada; actualizar opciones y solicitar nueva selección.
- `503`: fuente esencial de identidades/asignaciones inaccesible, autorización no evaluable o caché necesaria sin copia utilizable. Error comprensible y reintento; no presentar lista vacía como prueba de ausencia. La falta exclusiva de la fuente de resultados no produce `503` de la tabla.

No hay llamadas remotas de HubSpot para la consulta. No se envían credenciales, IDs CRM, motivos de retiro, correos ni datos ajenos a la lista. La integración de resultados, estado y campos especiales lee únicamente asignaciones autorizadas; las verificaciones pendientes constan en [quickstart.md](../quickstart.md).


---

<a id="edicion-masiva"></a>

## Edición masiva

**Contrato implementado:** se conserva el lote y el `binding` de sesión; el servidor valida todas las identidades y criterios antes de mutar y procesa cada fila con una transacción independiente. El cliente proporciona por fila `requestSend` y, cuando es verdadero, un `operationId` único generado antes de confirmar. No envía destino, valores adicionales ni evidencia. La preevaluación devuelve `canRequestSend` para el valor propuesto; la respuesta de confirmación distingue `status` local, `sendStatus`, `sendFailureCode` y `operationId`. `queued` es aceptación, no confirmación remota. Las pruebas y limitaciones están en [quickstart.md](../quickstart.md).

El envío marcado utiliza SEG-04: valor idéntico y versión existente usan `saved`; un cambio usa `saveAndSend`. Un rechazo tipado de envío anterior al commit y devuelto tras la reversión permite reautorizar y guardar localmente en otro contexto con la misma versión; `503`, cancelación y excepciones no clasificadas son indeterminadas y no permiten fallback automático. La respuesta perdida no se atribuye a partir de una nota coincidente y nunca genera otra identidad automáticamente. La selección, grupo y sus resultados permanecen en memoria y no se restauran tras recarga; las solicitudes aceptadas usan la persistencia individual existente de SEG-04. En un ambiente que ya tenga el envío habilitado, confirmar filas marcadas puede generar escrituras reales conforme a la cola de SEG-04; este cambio no modifica la configuración de ese ambiente.

Las verificaciones y decisiones pendientes constan en [quickstart.md](../quickstart.md) y [tasks.md](../tasks.md). Ver también la [especificación](../spec.md), el [plan](../plan.md) y el [contrato individual de SEG-01](../../SEG-01/contracts/resultados.md).

Las operaciones usan autenticación del Hub y JSON; no aceptan entidades internas ni contactan HubSpot directamente. La autorización y guardia de SEG-01 se comprueban por cada asignación; las solicitudes aceptadas se procesan posteriormente mediante SEG-04.

| Operación | Entrada | Respuesta |
|-----------|---------|-----------|
| `POST /api/v1/activity-tracking/bulk/inspect` | `assignmentIds` y `binding` protegido opcional al recuperar selección. | `binding` protegido para la sesión e `items` con `assignmentId`, `status`, criterio, versión y actividad solo cuando la fila es editable. Una fila no verificable devuelve `unavailable` sin datos de terceros. |
| `POST /api/v1/activity-tracking/bulk/preview` | `binding`, `criterionKind`, `value`, y `rows` con `assignmentId` y versión opcional. | Evaluación por fila, versión, categoría, campos faltantes, corrección y `canRequestSend` para el valor propuesto; `sendStatus: already_synced` indica que el contenido equivale a un envío confirmado o ya presente con evidencia válida. No guarda. |
| `POST /api/v1/activity-tracking/bulk/save` | Igual que preevaluación, con versión, `requestSend` y `operationId` único por fila marcada, más `correctionConfirmed`. | `status` local `saved`, `unchanged`, omisión conocida o `indeterminate`; `sendStatus`, `sendFailureCode` y `operationId` cuando procedan. `queued` indica aceptación pendiente. El `simulate: true` anterior se rechaza. |

El `binding` está ligado mediante Data Protection al actor y a la sesión, se valida en cada preevaluación o guardado y no concede autorización. Sesión cambiada o vínculo inválido produce `409 selection_session_changed`. Identidades o `operationId` duplicados, criterio mixto o valor inválido producen `400` antes del guardado; sesión inválida produce `401`. La indisponibilidad de una fila no expone sus datos. La pérdida de respuesta o un `503` puede dejar resultados inciertos: el cliente consulta la identidad individual que conserva en memoria, sin repetir solicitudes, y muestra como indeterminados los resultados no recuperados. No hay identidad durable del guardado puramente local ni recuperación del resumen tras recarga; verificar individualmente antes de una operación posterior.

Las filas inciertas se conservan bloqueadas al abrir su detalle en la misma pestaña. Para volver a seleccionarlas, la persona confirma que revisó la actividad; la interfaz vuelve a consultar el detalle autorizado y exige identidad coincidente, edición permitida, ausencia de protección temporal y un estado de envío verificable que no sea pendiente ni desconocido. Esa confirmación no demuestra el resultado de la solicitud anterior ni realiza una escritura o envío. La preevaluación y el guardado posteriores vuelven a comprobar autorización, versión y protección de SEG-04.

La operación de guardado vuelve a leer cada resultado autorizado, compara la versión observada, construye el documento completo en el servidor y usa una transacción autorizada por fila. El mismo valor se identifica bajo bloqueo tras validar versión y guardia, sin crear otra revisión. Las filas sin envío seleccionado no crean cola ni solicitud remota. Los errores y revisiones se siguen evaluando según SEG-01; los campos no editados se preservan.

---

<a id="antecedentes-historicos-de-la-edicion-masiva"></a>

## Antecedentes históricos de la edición masiva

Esta propuesta anterior describe la simulación y no representa el contrato vigente de envío real. Se conserva para la trazabilidad de decisiones y pendientes.

### Principios compartidos

- La unidad es la identidad local de asignación y su negocio; el nombre visible no es identidad ni prueba de acceso. El servidor autentica y reautoriza por acción y registro, incluidas filas ocultas, la recuperación del estado y cada reintento. No incluir identificadores CRM ni revelar información de registros denegados.
- El cliente conserva identidades de selección temporales; no envía estados calculados, permisos ni configuraciones como autoridad. La lectura y la preevaluación se basan en el snapshot y valores de cada asignación y la guardia de SEG-01.
- Distinguir ausencia confirmada de resultado o campo de configuración inválida, datos no disponibles y permiso no verificable. Una ausencia confirmada de un campo requerido puede ser avance parcial; una dependencia inaccesible impide afirmar que la fila está lista o modificarla.

### Capacidades propuestas

| Capacidad | Entrada conceptual | Salida conceptual y límites |
|-----------|--------------------|-----------------------------|
| Revalidar selección | Identidades de asignaciones elegidas, incluidas las que no están en la página actual. | Por identidad autorizada: resumen mínimo, elegibilidad, tipo de criterio y datos suficientes para operación; omisiones con motivo seguro. La lectura y edición pueden tener permisos distintos. |
| Preevaluar | Identidades, tipo de criterio y valor explícito; no se aceptan campos especiales ni valores de módulos como mutaciones. | Por fila: versión opaca del resultado o ausencia, criterio evaluado, requeridos faltantes, completitud, protección y motivo seguro. Rechazar mezcla de tipos y completitud de módulos; no persistir cambios. |
| Confirmar | Referencia de la operación o selección, tipo y valor, versión por fila, intención de simulación por fila y confirmación explícita de corrección protegida cuando corresponda. | Resultados independientes por fila: guardado, mismo valor sin cambio, omitida con motivo o indeterminada; no exponer información de terceros. Cada fila confirma con su propia autorización y transacción. El servidor revalida tipo, permisos, snapshot, guardia, versión y completitud. |
| Consultar estado / reintentar | Identidad de operación y fila, o datos autorizados para revisar una omisión conocida. | Resultado inequívoco si existe evidencia suficiente; en conflicto mostrar el valor actual y propuesto solo tras autorizar. No reprocesar éxitos confirmados; no tratar un valor actual coincidente como prueba de que la operación anterior se aplicó. |

El servidor construye el documento completo requerido por SEG-01 a partir de valores vigentes protegidos y cambia solo el criterio; no confía en documentos parciales enviados por el navegador. Debe existir una vía sin nueva revisión para un valor idéntico que preserve las mismas verificaciones. La intención de simulación se procesa solo tras confirmar guardado o no-op autorizado; no crea confirmación, dato de envío, cola ni solicitud a HubSpot.

**Ejemplo conceptual, no formato definitivo:** la propuesta incluye una nota `80` y dos identidades autorizadas, cada una con su versión. La primera tiene mínimo 70 y campos requeridos presentes: la evaluación la clasifica en Completados y permite marcar simulación. La segunda tiene mínimo 85: la clasifica en Reprobados sin casilla. Al confirmar, ambas se guardan si siguen siendo elegibles; solo la primera se simula si permanece marcada. Si la segunda cambió de versión, se omite con motivo de conflicto y la primera puede guardarse. No se devuelve el detalle de una identidad cuya lectura no esté autorizada.

### Concurrencia, errores y recuperación

- Las versiones obsoletas, retiros, denegaciones, dependencia indisponible, validación y confirmación protegida ausente se reflejan por fila cuando sea seguro; cada una puede omitirse sin revertir éxitos independientes. La forma HTTP y códigos concretos se acordarán con SEG-01 y OpenAPI.
- Solicitudes duplicadas de la misma asignación o una mezcla de tipos no deben provocar escrituras ambiguas. La regla exacta de validación de la solicitud se acuerda en el contrato definitivo.
- Se propone identidad de operación por actor y fila con resultado atómico y recuperable para atribuir una respuesta perdida y evitar duplicados, incluida la operación sin cambio. La persistencia, igualdad de solicitudes, confidencialidad, retención, expiración y esquema se deben diseñar y aprobar antes de su implementación; RUT-05 aporta un patrón, no una garantía aplicable automáticamente.
- Hasta contar con atribución inequívoca, un resultado incierto permanece como tal: consultar el estado autorizado, no afirmar éxito ni repetir a ciegas. Una omisión conocida puede reintentarse tras volver a verificar y, en caso de conflicto, mostrar ambos valores para nueva confirmación.
- El progreso puede ser indeterminado; ninguna etapa se presenta como terminada hasta obtener evidencia correspondiente. La simulación se identifica expresamente como simulación.
