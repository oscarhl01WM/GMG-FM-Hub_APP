# Contrato HTTP propuesto: REP-03

Contrato a acordar antes de desarrollar frontend y backend; no es una afirmación de implementación existente. Ver [modelo](../data-model.md) y [reporte de investigación](../research.md).

## Solicitud

`GET /api/v1/reports/student-activity-results` — sesión activa con rol SuperAdmin o Coordination, con verificación de acción y cada negocio por solicitud (ACC-02/03). Respuesta privada sin almacenamiento en caché compartida; no incluye historial de calificaciones ni modifica datos de negocio o CRM. Las lecturas pueden programar y ejecutar refrescos de caché y sus escrituras técnicas conforme a la política vigente. La autorización se aplica antes de generar filas, opciones y totales. Revalidar cuenta, sesión y permisos; los identificadores o referencias de filtros no autorizan registros.

| Parámetro | Semántica |
|-----------|-----------|
| `businessState` | `Activo` por defecto; `Egresado`, `Excluido`, `Retiro voluntario` o `all`. |
| `period` | Opcional; período de permanencia del negocio, coincidencia exacta del valor devuelto entre opciones. Omitido: todos, incluidos períodos vacíos confirmados. |
| `coordination` | Opcional; `all` por defecto o `ref:<referencia>` opaca ligada al actor y renovable. No se recibe ID de propietario ni se identifica por nombre. |
| `route` | Opcional; omitido: todas; `none`: sin ruta vigente; en otro caso referencia de ruta vigente ofrecida por el servidor. Filtra la misma ruta mostrada en cada fila. |
| `activity` | Texto opcional buscado parcialmente en el nombre visible de actividad, sin distinguir mayúsculas ni acentos y considerando equivalentes las formas Unicode compuestas y descompuestas; la ñ es distinta de n. Esta normalización no se aplica a identidades ni permisos. |
| `page`, `pageSize` | Entero desde 1 y tamaño 10/25/50; defecto 1/25. Un cambio de filtro vuelve a página 1. |

Se combinan por AND. Parámetros desconocidos o inválidos y valores de opciones no válidos se rechazan con 400; las referencias caducadas de coordinación o ruta devuelven 409 y código estable para recuperar opciones y pedir nueva selección, sin ampliar automáticamente la selección. El resultado total no depende de paginar negocios por adelantado.

## Respuesta 200

El cuerpo contiene:

| Campo | Tipo y significado |
|-------|---------------------|
| `items` | Lista de filas de asignaciones vigentes autorizadas. |
| `page`, `pageSize`, `totalItems`, `totalPages`, `pageAdjusted` | Paginación tras filtrar. Si la página excede el último índice, se devuelve la última válida; con cero filas se devuelve página 1, totalPages 0, lista vacía y ajuste cuando aplique. |
| `filters.periods`, `filters.routes`, `filters.coordinations` | Opciones visibles del universo autorizado elegible, sin derivarlas solo de la página. Períodos son valores no vacíos confirmados; ruta y coordinación usan identidad, no nombres como clave. Las referencias de coordinación devueltas y la selección renovada corresponden a la misma respuesta. Las coordinaciones homónimas se devuelven como opciones separadas con igual `label` y referencias `value` diferentes; cada referencia selecciona únicamente la coordinación correspondiente. |
| `selectedCoordination` | `all` o referencia opaca vigente; no amplía la autorización. |
| `dataStatus` | `partial`, `outdated`, `oldestAffectedAtUtc` opcional; representan límites de cobertura/frescura que afectan datos, filtros y totales. |

Cada elemento tiene `rowId` estable de asignación (clave técnica, no visible), `student`, `identification`, `businessState`, `period`, `coordination`, `activity` (nombre y tipo), `route`, `criterion`, `capture`, `activityCompletion`, `result`, `modules` y `fields`. Cada dato potencialmente ausente o no consultable emplea `{ state: "available" | "missing" | "unavailable", value?: ... }`; el valor solo acompaña `available`. Un campo confirmado vacío es `missing`, una fuente no verificable es `unavailable`. `route.state` admite adicionalmente `none`; allí no se envía un nombre. No se devuelve el contacto ni el negocio CRM como identificador visible.

- `criterion`: `pending`, `in_progress`, `approved` o `failed` cuando está disponible; expresa evaluación, no completitud.
- `capture`: `complete` o `incomplete` cuando está disponible. `activityCompletion`: `completed` o `not_completed` cuando se pueden evaluar criterio y captura. Ambos pueden estar `unavailable`. No se implica aprobación por captura completa.
- `result`: valor legible del criterio según tipo. `modules`: elementos del snapshot que corresponden al criterio modular, con nombre y valor/estado propios. `fields`: elementos locales y especiales del snapshot, con nombre, `required` y valor/estado. No se devuelven opciones ajenas al snapshot ni nombres inventados; cero y falso no son `missing`.
- Si la colección de módulos o campos no puede determinarse, cada colección lleva estado `unavailable`, no lista vacía que afirme que no existen. Si se confirma que no hay elementos, estado `available` y lista vacía. No se incluyen claves CRM ni valores de otras asignaciones.

Las filas se ordenan establemente por nombre de estudiante y actividad, con desempate por identidad de asignación. Los filtros se aplican antes de paginar. Datos no disponibles que impidan evaluar un filtro no se hacen pasar por coincidencia ni por ausencia: informar respuesta parcial y sus límites, o 503 si no existe cobertura suficiente para una respuesta confiable.


### Forma de respuesta y ejemplo sintético

Todas las opciones usan `{ value, label }`, con valores que se aceptan en el filtro correspondiente. `routes` usa `value` de referencia de la ruta vigente; `coordinations` usa `value` con prefijo `ref:` y token protegido. Las opciones «todas» y «sin ruta» son valores reservados del contrato, no identidades por nombre. Las propiedades `modules` y `fields` son objetos `{ state, items }`; cada elemento de módulo tiene `name` y `result`, cada campo `name`, `required` y `value`. Los valores de presentación de `result` y de campo son texto legible derivado del tipo; no se convierten a vacío las representaciones explícitas de cero o falso. En estado `unavailable` la colección carece de elementos y no declara ausencia.

```json
{
  "items": [
    {
      "rowId": "00000000-0000-0000-0000-000000000001",
      "student": { "state": "available", "value": "Estudiante de prueba" },
      "identification": { "state": "missing" },
      "businessState": "Activo",
      "period": { "state": "available", "value": "Período de prueba" },
      "coordination": { "state": "available", "value": "Coordinación de prueba" },
      "activity": { "name": "Actividad de prueba", "type": "Curso" },
      "route": { "state": "none" },
      "criterion": { "state": "available", "value": "approved" },
      "capture": { "state": "available", "value": "incomplete" },
      "activityCompletion": { "state": "available", "value": "not_completed" },
      "result": { "state": "available", "value": "85" },
      "modules": { "state": "available", "items": [] },
      "fields": { "state": "available", "items": [
        { "name": "Campo requerido", "required": true, "value": { "state": "missing" } }
      ] }
    }
  ],
  "page": 1, "pageSize": 25, "totalItems": 1, "totalPages": 1, "pageAdjusted": false,
  "filters": {
    "periods": [{ "value": "Período de prueba", "label": "Período de prueba" }],
    "routes": [],
    "coordinations": [{ "value": "ref:token-opaco", "label": "Coordinación de prueba" }]
  },
  "selectedCoordination": "all",
  "dataStatus": { "partial": false, "outdated": false, "oldestAffectedAtUtc": null }
}
```

## Estados y errores

- `202` con `Retry-After` y `{ "status": "loading" }`: carga inicial de caché; no representa cero resultados.
- `400`: filtros o paginación inválidos; sin datos personales en error.
- `401` sin sesión válida; `403` sin rol/permiso, cuenta desactivada o sesión rechazada por la política vigente.
- `409`: referencia protegida caducada/no recuperable, con código `coordination_reference_stale` o `route_reference_stale`; solicitar una selección nueva conservando los demás filtros.
- `503`: caché o fuente indispensable no disponible; permitir reintentar sin devolver resultados vacíos como confirmados.
- `200` con `dataStatus.partial`/`outdated`: advertir datos parciales o antiguos; la antigüedad sigue la política de caché y no se inferirá frescura de datos ausentes.

No exponer excepciones, secretos, identificadores CRM innecesarios ni filtros con datos personales en registros. Las lecturas CRM se realizan desde caché; su refresco sigue los controles existentes. Coordinar este contrato con [interfaz.md](interfaz.md) y preservar los contratos de REP-02 y SEG-03.
