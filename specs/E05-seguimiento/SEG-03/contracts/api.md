# Contrato propuesto: consulta de seguimiento SEG-03

**Estado:** diseño para implementación; no afirma que el endpoint ni la fuente real de resultados existan. Una sola operación de lectura; el frontend utiliza `credentials: include`, la sesión existente y el cliente común. La autorización se aplica en el servidor a la acción y cada negocio en cada solicitud, antes de exponer opciones, filas o totales.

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

Forma JSON propuesta (valores ilustrativos y sintéticos):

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

La fuente de SEG-01 recibe asignaciones y parejas `(assignmentId, fieldId)` ya autorizadas. En esta etapa solo devuelve resultado y estado; los valores de campos especiales permanecen indisponibles. La integración posterior de campos debe usar la pareja y la plantilla capturada de cada asignación, sin inferir valores por nombre ni mezclarlos entre una asignación retirada y su reasignación.

Los identificadores locales de asignación y estudiante viajan en el contrato para construir el enlace al seguimiento individual; no se presentan como columnas ni son identificadores de HubSpot. Solo se entregan para filas autorizadas y la pantalla de destino vuelve a comprobar acceso y pertenencia de la asignación al estudiante. La fuente consulta los resultados de SEG-01 y evalúa el snapshot de cada asignación con sus reglas; si la guardia compartida no está en `ClosedWithoutConfirmations`, o una fila no puede interpretarse, sus resultados y estados se consideran indisponibles. Los valores de campos especiales quedan pendientes. La validación funcional con datos reales no se deduce de las pruebas sintéticas.

Con el filtro de estado activo, solo coinciden estados reales evaluados; no se interpreta `unavailable` como pendiente. El filtro de resultado compara la presentación visible, incluido `-` cuando la ausencia está confirmada, pero excluye `unavailable` y no interpreta «No disponible» como resultado. Los controles permanecen habilitados sin advertencia adicional por falta de fuente, según SEG03-D08; puede aparecer el estado habitual «sin coincidencias». Para otros filtros se usa la presentación visible. Los demás avisos de caché de HUB-01-CACHE conservan sus reglas.

`page` es la página efectiva y `totalItems`/`totalPages` se calculan sobre las asignaciones autorizadas que cumplen todos los filtros, antes de paginar. Si el conjunto es vacío, `page=1`, `totalPages=0`, `items=[]`; si una página solicitada dejó de existir, devolver la última página válida con `pageAdjusted=true`. Orden: nombre de estudiante, nombre de actividad, ID de asignación, de forma estable para un conjunto invariable. Las operaciones entre solicitudes no forman una instantánea; el cliente cancela solicitudes anteriores al cambiar filtros, impide que respuestas obsoletas sobrescriban la selección y conserva filtros al paginar. Ante datos de caché parciales, las opciones, totales y filtros también son parciales y la interfaz lo informa.

## Otros estados HTTP

- `202` con `Retry-After`: primera carga de caché o resolución inicial en curso; la vista permanece cargando sin advertencia durante la carga inicial.
- `400`: estado, parámetro, enum o referencia mal formados; no exponer valores internos en el mensaje.
- `401`: sesión ausente o inválida. `403`: cuenta o rol no habilitado; no filtrar ni exponer datos de otros negocios.
- `409 coordination_reference_stale` o `route_reference_stale`: una opción seleccionada ya no identifica un grupo/ruta autorizada; actualizar opciones y solicitar nueva selección.
- `503`: fuente esencial de identidades/asignaciones inaccesible, autorización no evaluable o caché necesaria sin copia utilizable. Error comprensible y reintento; no presentar lista vacía como prueba de ausencia. La falta exclusiva de la fuente de resultados no produce `503` de la tabla.

No hay llamadas remotas de HubSpot para la consulta. No se envían credenciales, IDs CRM, motivos de retiro, correos ni datos ajenos a la lista. La integración de resultado y estado lee únicamente asignaciones autorizadas; la validación funcional completa de SEG-01 permanece pendiente.
