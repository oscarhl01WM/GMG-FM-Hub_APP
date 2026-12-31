# Contrato HTTP propuesto: REP-04

> **Indicación posterior del responsable:** la consulta y exportación no requieren una instantánea coherente ante cambios concurrentes y permiten bloqueos breves de lectura, sin bloqueos globales. El diseño serializable y las comprobaciones de instantánea global que aparecen abajo son antecedentes, no requisitos actuales; la estrategia de lectura sigue en definición. Se mantienen las verificaciones de acceso habituales.

El controlador compartido implementa la descarga descrita abajo. Base autenticada `/api/v1/reports`, HTTPS, controles y respuestas privadas existentes. Las tres rutas GET originales conservan su compatibilidad y sus filtros documentados en REP-01, REP-02 y REP-03.

## Catálogo

El catálogo cerrado se define en la API y sus opciones se presentan en cada pantalla. Los campos adicionales proceden de las fuentes existentes; las columnas originales permanecen visibles por defecto. REP-02 solo incluye datos agregados.

Valores predeterminados, en orden de pantalla actual:

- **student-route-progress:** Estudiante, Identificación, Especialidad, Coordinación, Período de permanencia, Estado del negocio, Ruta, Avance, Estado de seguimiento.
- **activity-tracking:** Ruta, Actividad, Tipo de actividad, Asignados, En curso, Completados.
- **student-activity-results:** Estudiante, Cédula, Período, Estado del negocio, Coordinación, Actividad, Criterio, Ruta, Resultado, Captura, Actividad completada, Campos especiales.

Los GET existentes conservan sus propiedades y agregan los campos opcionales de identidad y negocio a las consultas individuales, usando la autorización de lectura actual. La selección vive en cada pantalla y determina las columnas enviadas a la exportación.

## Exportación

`POST /api/v1/reports/{report}/export` con sesión y protección CSRF aplicable del Hub; validar identidad y permisos del actor en servidor. Cuerpo JSON:

```json
{
  "filters": { "businessState": "Activo", "period": null, "coordination": "all", "route": null, "trackingStatus": null },
  "columns": ["student", "identification"],
  "acceptPartial": false
}
```

Ejemplo sintético para REP-01. `filters` utiliza exactamente los nombres, valores, omisiones y reglas del GET correspondiente salvo `page` y `pageSize`, que se rechazan. Para REP-02 son `period`, `routeId`, `withoutRoute`, `activityTypeId`, `coordinatorId`; para REP-03 son `businessState`, `period`, `coordination`, `route`, `activity`. Rechazar campos desconocidos, duplicados en JSON, columnas duplicadas o vacías y referencias inválidas; nunca interpretar un ID de columna como nombre arbitrario de propiedad. El orden aplicable es el orden estable del reporte; no se introducen ordenamientos nuevos. Toda selección se verifica contra el catálogo y permisos actuales; la selección previa no concede acceso.

**Preparación:** seleccionar todas las filas autorizadas y confirmadas que cumplen filtros, en orden estable, antes de paginar; cargar también datos y resultados de todas las filas y no solo la página visible. Después de generar el libro y antes de iniciar la respuesta, revalidar sesión, cuenta y permisos de filas y columnas; si se revocaron, descartar el libro sin descargarlo. `acceptPartial=false` es el valor inicial y obligatorio en el primer intento de la interfaz; si el resultado completo preparado es parcial se devuelve `409 { "code": "export_partial_confirmation_required", "message": "..." }` sin archivo. Tras advertir antes de descargar, continuar repite solicitud con filtros y columnas congelados y `acceptPartial=true`: se reconstruye el resultado y revalidan permisos. El aviso se basa en toda la captura, no solo página actual; REP-01 distingue parcialidad de opciones y de filas. REP-02 y REP-03 conservan sus señales de parcialidad vigentes. La nueva captura puede variar por cambios concurrentes: es la que se exporta, con la autorización existente, usando los filtros, orden y columnas fijados al pulsar Exportar. Con cero filas confirmadas y estado parcial, se permite libro con encabezados tras advertencia; vacío confirmado se devuelve como `409 export_empty`.

**Respuesta 200:** `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Content-Disposition: attachment; filename="consulta.xlsx"` o nombre seguro equivalente, `Cache-Control: private, no-store`. El cuerpo es un XLSX generado íntegramente antes de comenzar la respuesta. Filas autorizadas una vez cada una; columnas visibles en orden de la solicitud, sin columnas auxiliares. Cada hoja repite encabezados si hay división; campos compuestos, texto literal, nulos y límites según [modelo](../data-model.md).

**Otros estados:**

| HTTP | Código o comportamiento | Acción de la interfaz |
|------|-------------------------|-----------------------|
| 202 | `loading`, `Retry-After` | Esperar o reintentar con cancelación; no descargar JSON. |
| 400 | `invalid_export_request` | Informar error y conservar filtros/selección. |
| 401/403 | Sesión o permiso inválido; comprobación falla cerrada. | No descargar; respetar flujo de sesión. |
| 409 | `export_partial_confirmation_required`, `export_empty`, referencias de filtro caducadas existentes o `export_snapshot_changed`. | Advertir parcialidad y permitir continuar; para vacío informar; para referencias actualizar selección. |
| 422 | `export_value_not_representable` por límite de Excel. | Informar que no se puede generar sin pérdida. |
| 503 | Fuente o capacidad no disponibles; `Retry-After` cuando aplique. | Informar y permitir reintentar; no entregar archivo parcial. |

Los errores no contienen valores de datos personales ni trazas. No registrar filtros sensibles, filas ni binarios. Si falla generación, cancelación o revalidación no se inicia una respuesta 200 ni se conserva archivo persistente. El responsable confirmó el uso de campos existentes y descartó la captura serializable global.
