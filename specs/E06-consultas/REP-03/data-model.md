# Modelo de datos: REP-03

Modelo lógico de lectura; no propone nuevas tablas ni transiciones de escritura. Fuentes y límites: [research.md](research.md), [contrato](contracts/reporte.md) y [spec.md](spec.md).

## Negocio y contacto

- `businessId` y `contactId` son identidades distintas; el contacto puede relacionarse con varios negocios y no se fusionan. Solo negocios autorizados del pipeline SoyCambio configurado y no archivados según política existente. Histórico no equivale a archivado.
- Nombre y cédula provienen del contacto; estado, período de permanencia y coordinación provienen del negocio/caché y propietario asociado. Un estado es Activo, Egresado, Excluido o Retiro voluntario. El filtro inicial es Activo; permite cada uno y todos.
- Período conserva valor, vacío confirmado o no disponible; nunca sustituirlo con el período de otro negocio ni convertir un fallo en vacío. El filtro compara el valor de permanencia exacto y excluye períodos vacíos cuando se escoge uno. Sin filtro, se incluyen negocios sin período confirmado.
- La coordinación se selecciona mediante referencia opaca ligada al actor y se autoriza de nuevo; nombre o token no son identidad ni permiso. Coordinaciones con el mismo nombre producen opciones seleccionables separadas con etiquetas iguales y referencias distintas; cada referencia filtra solo su propia coordinación. Con estado de coordinación desconocido mostrar ausencia o indisponibilidad según evidencia, sin inferir por nombre.

## Asignación y ruta

- `assignmentId`, `businessId`, `activityId`, tipo, nombre, estado y snapshots de criterio/plantilla identifican una asignación. Una fila por asignación vigente autorizada; las retiradas no aparecen aunque conserven resultados. Un negocio sin actividad vigente no produce fila. Distintas asignaciones/negocios no se fusionan, incluso con etiquetas idénticas.
- La ruta de la fila es la ruta vigente del negocio (identidad/version/nombre) independientemente del vínculo de la actividad; la misma fuente alimenta el filtro. Sin ruta vigente: «Sin ruta»; si la fuente falla: «No disponible». La consulta nunca crea, retira o cambia asignaciones ni rutas.

## Resultado y completitud

- Un resultado vigente se asocia por `assignmentId`; sus valores contienen criterio, módulos por `moduleId` y campos por `fieldId`, siempre relacionados con su snapshot. El historial de revisiones no forma parte de la consulta.
- Cada resultado/campo conserva estado `available`, `missing` o `unavailable`. `missing` exige evidencia de ausencia; `unavailable` cubre guardia, fuente, snapshot o lectura no verificables. Cero y falso explícitos son valores; texto vacío o solo espacios y selección múltiple vacía son ausencia.
- **Criterio**: aprobado, reprobado, en progreso o pendiente, conforme al evaluador propietario; no es completitud de captura. **Captura**: completa cuando todos los campos marcados requeridos para captura tienen valor, incompleta si falta alguno, no disponible si no puede evaluarse. Con ningún campo requerido la captura está completa. **Actividad completada**: criterio aprobado Y captura completa (`WouldComplete`); si no puede evaluarse cualquiera, no disponible.
- Los campos se presentan por tipo y configuración conservada. Cada campo local o especial aplicable tiene nombre, valor/estado y marca de requerido; módulos conservan su nombre y resultado/estado cuando el criterio de la asignación los utiliza. Sin resultado guardado y evidencia válida, usar los valores vacíos de la configuración; un resultado ilegible no se interpreta como vacío.
- Si el período y estado coinciden en dos negocios de la misma persona, esas etiquetas pueden coincidir visualmente; mantener filas y claves independientes y no inventar un identificador visible.

## Proyección de página

- Opciones de filtro se construyen desde el universo autorizado elegible, antes de paginar. Aplicar estado, período, coordinación, ruta y actividad con AND; un origen incompleto no constituye un vacío completo y debe informarse. Orden estable por estudiante, actividad y desempate por identidad de asignación; aplicar paginación tras filtros. Conserva página, tamaño, total y estatus parcial/antigüedad.
- La consulta es de solo lectura sobre datos de negocio: no crea transiciones ni revisiones, ni modifica CRM. Las lecturas pueden programar trabajos y escrituras técnicas de caché y ejecutar el refresco existente, con sus lecturas externas autorizadas y reglas de frescura.

## Referencia de campos del modelo lógico

Este índice identifica los campos de los apartados anteriores para la trazabilidad de tareas. Los nombres son lógicos y no exigen cambios de esquema.

| Entidad.campo | Definición y restricciones existentes |
|--------------|--------------------------------------|
| `Negocio.businessId` | Identidad del negocio; las filas de negocios distintos no se fusionan. |
| `Negocio.contactId` | Identidad del contacto asociado, distinta de la del negocio; un contacto puede tener varios negocios. |
| `Negocio.businessState` | Activo, Egresado, Excluido o Retiro voluntario; Activo inicial, con opción de todos. |
| `Negocio.period` | Período de permanencia con valor, vacío confirmado o no disponible; filtro exacto. |
| `Negocio.coordination` | Coordinación de negocio con referencia opaca ligada al actor; no identifica ni autoriza por nombre. Opciones homónimas conservan identidades distintas aunque sus etiquetas sean iguales. |
| `Negocio.scope` | Negocios autorizados del pipeline SoyCambio configurado y no archivados conforme a la política vigente. |
| `Asignacion.assignmentId` | Identidad de asignación; una fila por asignación vigente autorizada. |
| `Asignacion.businessId` | Negocio de la asignación, sin fusión por contacto. |
| `Asignacion.activityId` | Identidad de actividad asociada a la asignación. |
| `Asignacion.status` | La consulta incluye vigentes y excluye retiradas. |
| `Asignacion.snapshots` | Criterio y plantilla conservados de la asignación, sin sustitución por el catálogo actual. |
| `Ruta.current` | Ruta vigente del negocio para columna y filtro; distinguir ausencia de indisponibilidad. |
| `Resultado.assignmentId` | Asocia cada resultado vigente a su propia asignación; no incluye revisiones históricas. |
| `Resultado.moduleId` | Identifica módulo de la plantilla capturada, sin inferencia por nombre. |
| `Resultado.fieldId` | Identifica campo de la plantilla capturada, sin inferencia por nombre. |
| `Resultado.valueState` | `available`, `missing` o `unavailable`; cero y falso son valores. |
| `Resultado.criterion` | Aprobado, reprobado, en progreso o pendiente según evaluador propietario. |
| `Resultado.capture` | Completa solo si todos los campos requeridos tienen valor; distinguible de indisponible. |
| `Resultado.activityCompletion` | Actividad completada solo si el criterio está aprobado y la captura completa. |
| `Pagina.filters` | Estado, período, coordinación, ruta y actividad combinados; opciones del universo autorizado. |
| `Pagina.page` | Página válida tras aplicar filtros y orden estable. |
| `Pagina.pageSize` | 10, 25 o 50, con 25 inicialmente. |
| `Pagina.totalItems` | Número de filas autorizadas que coinciden, antes de paginar. |
| `Pagina.dataStatus` | Debe comunicar datos parciales y antigüedad, sin presentarlos como completos. |
