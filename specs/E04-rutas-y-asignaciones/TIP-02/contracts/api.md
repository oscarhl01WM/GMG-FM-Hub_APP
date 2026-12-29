# Contrato HTTP propuesto: TIP-02

**Estado**: propuesta para implementación coordinada entre frontend y API. Base `/api/v1`; sesión del Hub y rol `SuperAdmin` verificados en servidor. DTO separados de entidades. Las rutas de consulta de propiedades de HubSpot conservan sus errores y validaciones TIP-01.

## Formatos comunes

Criterio: `null` o `{ "kind": "minimumGrade", "minimum": 70 }`; `kind` también admite `attendance`, `passFail` y `modules`, todos con `minimum: null`. Nota decimal entre 0 y 100 y máximo dos decimales. Los módulos no aceptan `modules`.

Plantilla de tipo (representación de lectura):

```json
{
  "schemaVersion": 1,
  "specialProperties": [
    { "id": "4c87d072-b676-447f-9a34-6905e6c9405a", "name": "Empresa", "isLocal": true, "propertyType": "text", "internalName": null, "isRequiredForCompletion": false, "options": null }
  ]
}
```

Plantilla de actividad: `{ "schemaVersion": 1, "specialProperties": [], "modules": [{ "id": "UUID", "name": "Módulo 1", "criterion": { "kind": "attendance", "minimum": null } }], "localFields": [{ "id": "UUID", "name": "Notas", "propertyType": "text", "isRequiredForCompletion": false }] }`. Los UUID se generan y preservan como identidades estables; el servidor valida duplicados y estructura. Se conserva el nombre de indicador `isRequiredForCompletion` para compatibilidad semántica de datos. La falta de ese valor se muestra por separado y no cambia la evaluación del criterio; según la decisión posterior de SEG-01/SEG-02, todos los campos requeridos deben tener valor para completar la actividad y para el envío futuro.

Las propiedades especiales en creación y edición distinguen solicitud de representación: el cliente envía `isLocal`, `isRequiredForCompletion`, y para local `name` y `propertyType`; para remota `internalName`. En edición incluye `id` para propiedades existentes; el servidor asigna ID a nuevas propiedades y valida que no se reutilicen IDs ajenos. Metadatos de origen y opciones se obtienen en servidor para propiedades remotas, no se aceptan como autoridad del cliente. Para los tipos locales y opciones admitidas en propiedades de tipo siguen vigentes las reglas de TIP-01; la restricción de texto aplica a campos añadidos directamente a una actividad.

## Crear y consultar tipo

- `POST /activity-types`: recibe `{ "internalName": "...", "defaultCriterion": null, "isPlaceholder": false, "typeTemplate": { "schemaVersion": 1, "specialProperties": [] } }`. `defaultCriterion` es opcional y `null` expresa ausencia. `isPlaceholder` es booleano y si se omite al crear vale `false`; edición de configuración completa lo envía explícitamente. El indicador se utilizará en el futuro para crear espacios reservados de ese tipo en rutas; no modifica las reglas actuales de sincronización, asignación o vinculación a HubSpot. Devuelve `201` con ubicación y detalle completo.
- `GET /activity-types` mantiene lista resumida. `GET /activity-types/{id}` devuelve `id`, `name`, `internalName`, `propertyType`, `typeTemplate`, `defaultCriterion`, `isPlaceholder` y `version`.
- Las validaciones de nombres, duplicados, datos remotos, reservas y errores `400`, `404`, `409`, `422`, `502` y `503` respetan TIP-01.

## Editar tipo y plantilla

`PUT /activity-types/{id}/configuration` recibe `{ "version": "base64-rowversion", "defaultCriterion": null, "isPlaceholder": false, "typeTemplate": { "schemaVersion": 1, "specialProperties": [] } }`; reemplaza la configuración completa del tipo con validación y reservas atómicas. Conserva datos del origen y no cambia actividades existentes. `204` guardado; `400` estructura o criterio inválido; `404` tipo o propiedad remota ausente (códigos distintos); `409` versión desactualizada o propiedad reservada (códigos distintos); `422` tipo remoto no soportado; `502/503` error o indisponibilidad remota. El endpoint anterior `/defaults` se retira al desplegar ambos consumidores coordinadamente.

## Consultar y configurar actividad

`GET /activities/{id}` incluye datos de origen existentes, `criterion`, `activityTemplate`, `configurationStatus` (`ready` o `pending_configuration`), `configurationIssues` (códigos y mensajes), `availableForSelection`, versión y auditoría. El estado de configuración es independiente de disponibilidad; para una asignación futura ambos deben permitirla.

`PUT /activities/{id}/configuration` recibe `{ "version": "base64-rowversion", "criterion": { "kind": "modules", "minimum": null }, "activityTemplate": { "schemaVersion": 1, "specialProperties": [], "modules": [{ "id": "UUID", "name": "Módulo 1", "criterion": { "kind": "attendance", "minimum": null } }], "localFields": [] } }`. Se permite ajustar configuración local heredada conforme a reglas, pero el servidor rechaza cambios no autorizados de metadatos remotos. Criterio obligatorio; validar módulos, nombre y campos locales. `204` guardado, `400` configuración inválida con código y mensaje por campo, `404` no encontrada, `409` versión obsoleta o asignación vigente cuando exista integración. Si la comprobación futura de asignaciones no está disponible, la funcionalidad de asignación no se habilita sin mecanismo atómico.

## Sincronización de actividades

`POST /activities/synchronizations` conserva la ruta y estados existentes (`completed`, `completed_with_errors`, `failed`, `empty`). Agrega `skippedTypes` y `skipped`, lista de `{ "typeId": "UUID", "typeName": "...", "code": "missing_default_criterion", "message": "..." }`. Las omisiones no son fallas remotas; se presentan incluso si no se procesó ningún tipo. Si se omitieron todos, usar `empty` con `skippedTypes > 0`; el cliente distingue este caso de un catálogo sin tipos. Las respuestas existentes conservan contadores y errores. Una ejecución procesada más omisiones puede ser `completed`; fallos remotos se reflejan en los estados de error existentes. Revalidar criterio y generación al aplicar; un cambio concurrente se informa con código `type_changed` como conflicto por tipo, conservando datos y permitiendo reintento.

Una actividad creada con criterio `modules` y sin módulos devuelve `pending_configuration` y no se puede asignar. Los tipos sin criterio se omiten, sin modificar u ocultar actividades existentes. Ninguna sincronización escribe en HubSpot.

## Errores comunes y seguridad

`401` sesión inválida, `403` rol insuficiente, `404` recurso ausente, `400` entrada inválida, `409` concurrencia o reserva, `502/503` dependencia no disponible o respuesta inválida. Los cuerpos siguen `{ "code": "...", "message": "..." }` y opcionalmente detalles de campo seguros; no incluir secretos, respuestas crudas ni trazas. Las respuestas muestran conflictos y no sustituyen validación del lado del servidor.
