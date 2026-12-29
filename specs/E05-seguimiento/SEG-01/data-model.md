# Modelo de datos propuesto: SEG-01 y SEG-02

## Identidad y fuentes

- **Negocio**: `StudentId`, identidad local correspondiente al negocio SoyCambio; contacto y negocio son distintos. La información CRM y coordinación se obtiene de la caché autorizada y no se copia a revisiones de resultados.
- **Asignación de actividad**: `ActivityAssignment.Id`, `StudentId`, `ActivityId`, estado `Active/Retired`, `CriterionSnapshot` y `TemplateSnapshot`. Los snapshots existentes son históricos; no se leen criterios desde la actividad actual para evaluar una asignación anterior. Las asignaciones directas y vinculadas a ruta usan la misma identidad; una actividad retirada no se edita, y una reasignación crea identidad y resultados nuevos.
- **Configuración capturada**: criterio único (`minimumGrade`, `attendance`, `passFail`, `modules`), módulos identificados y su propio criterio, propiedades locales o vinculadas, opciones y campos locales. La versión actual 1 contiene `isRequiredForCompletion`, que indica requerido para captura y, por decisión del responsable, también requerido para habilitar el envío futuro. No se añade un indicador exclusivo de envío. Usar el valor conservado en el snapshot de cada asignación; si falta o no es válido, informar configuración inválida sin inventar un valor ni usar la configuración actual. Preservar opciones y datos históricos; la marca no autoriza enviar campos locales.

## Agregado de resultado

- **Resultado vigente**: una fila como máximo por asignación, identificador propio, FK restrictiva a asignación, versión de concurrencia, valor de criterio y valores por módulo y propiedad asociados a IDs del snapshot. La ausencia de fila y la representación de un valor son distintas de la comprobación de presencia: `0` y `false` explícitos son válidos; texto vacío o solo con espacios y selección múltiple vacía no satisfacen un campo requerido. Evaluar espacios no cambia el texto almacenado. Resultado inicial ausente usa token de ausencia controlado; índice único impide dos filas en primera creación.
- **Revisión de resultado**: secuencia inmutable por resultado, actor autenticado, instante y contenido suficiente para reconstruir valores; una corrección nunca destruye versiones anteriores. El historial de calificaciones puede ser consultado por Super admin autenticado y autorizado y por Coordinación para estudiantes de su propia cartera o bajo cobertura vigente; se deniega si la autorización no puede determinarse. El permiso de edición transversal por sí solo no otorga acceso a historiales de otras carteras (SEG-P02). No inventar política de retención. La revisión y el cambio vigente se confirman juntos o ninguno.
- **Valor tipado**: identidad estable del campo/módulo y clase validada contra la configuración capturada: nota decimal, respuesta explícita de asistencia o aprobación, texto, texto multilínea, teléfono, selección única o conjunto de opciones según el tipo aprobado. Rechazar IDs ajenos, tipos incompatibles, opciones no habilitadas como nuevos valores y claves duplicadas; conservar opciones históricas ocultas ya guardadas. Regla de edición de opciones ocultas no confirmada: P-07, no sustituir valores ni permitir selección nueva arbitraria.
- **Evidencia de envío**: interfaz/proyección futura de SEG-04 con ID de asignación, confirmación de éxito autenticada y conjunto de IDs concretos enviados; no hay proveedor ni tabla productiva actual y no se crea evidencia falsa. Para pruebas, un proveedor sintético separado. Un usuario no puede establecerla por petición. En una instalación sin ninguna vía habilitada de envío ni confirmaciones previas, una capacidad de producción explícitamente cerrada puede declarar de forma autoritativa que no hay evidencia; deja de ser válida al habilitar SEG-04 o incorporar confirmaciones. La condición autoritativa se revalida en cada lectura y mutación y se coordina con esas transiciones, incluso concurrentes. Si la evidencia confiable necesaria para calcular protección debería existir y es inaccesible, el estado es desconocido y no se permiten cambios que puedan eludirla.

## Reglas y transiciones

1. Validar la nota obtenida de 0 a 100 inclusive y máximo dos decimales; igual al mínimo aprueba. Asistencia y aprobado/reprobado requieren valor explícito. Módulos: todos aprobados → aprobado; alguno reprobado → reprobado; otros casos → pendiente o en progreso según existan resultados.
2. Todos los campos marcados como requeridos para captura deben tener valor para completar; texto vacío o solo con espacios y selección múltiple sin opciones se consideran ausentes, mientras `0` y `false` explícitos son válidos. Evaluar la presencia no modifica el texto guardado. Esa misma marca es condición para el envío futuro. La actividad es completa si y solo si el criterio está aprobado y esos campos están presentes. Campo requerido faltante y criterio se reportan por separado. P-07 rige validaciones no acordadas.
3. Evaluación previa no persiste ni aprueba por sí sola. El guardado validado de valores parciales o completos se confirma localmente, recalcula criterio y completitud, guarda revisión y responde nueva versión. El diálogo identifica el envío como predeterminado, pero su botón permanece deshabilitado; no se crea cola ni confirmación de envío.
4. Con evidencia de envío válida, proteger criterio de aprobación y campos efectivamente enviados, no todos los campos locales. Al editar campos protegidos se requiere acción explícita «Corregir», advertencia y validación por servidor. Después del guardado exitoso se restituye solo lectura; otro cambio requiere nueva acción. No crear un estado de corrección pendiente. La evidencia histórica no acredita los valores corregidos; tras corregir se presenta como «Último envío confirmado», con fecha solo si consta en la evidencia y sin crear estado pendiente.
5. Cambios locales de campos no protegidos no desencadenan envío; una modificación que afecte un dato requerido recalcula completitud. Sin confirmación real, no inventar sincronización. El estado de resultado, el de asignación y el hecho histórico de envío son distintos.
6. Transacción y bloqueo: aplicar orden compartido de RUT-03; revalidar estado y permisos locales bajo bloqueo, versión, configuración y evidencia de protección; guardar resultado y revisión atómicamente. Comprobar retiro concurrente, primera escritura simultánea y revocación de cobertura. El contexto CRM cacheado no es transaccional con HubSpot y se rige por la política de frescura existente.

## Esquema y migración

Proponer migración EF nueva con diseñador y snapshot actualizado en `../GMG-FM-HubDatabase_DB/Migraciones/`, más script SQL idempotente incremental en la raíz de ese repositorio. Determinar el siguiente número libre al implementar; no editar 013–016 ni asumir despliegue. Definir restricciones de FK, unicidad y token de concurrencia; cotejar migración/script y validar en SQL sintético autorizado. SEG-P01 quedó resuelto: reutilizar la marca de captura de cada snapshot. No agregar una marca separada de envío ni rellenar valores mal formados por suposición.

## Diccionario de campos para trazabilidad de tareas

Estos nombres identifican campos conceptuales o existentes para relacionar las tareas con sus reglas; no obligan a usar el mismo nombre físico en la implementación. La descripción completa y las transiciones anteriores prevalecen; P-07 mantiene bloqueadas las validaciones que no estén aprobadas.

| Campo | Definición y restricciones aplicables |
|-------|--------------------------------------|
| `ActivityAssignment.Id` | Identidad estable de la asignación; una reasignación tiene otra identidad. |
| `ActivityAssignment.StudentId` | Identidad del negocio asociado, no del contacto. |
| `ActivityAssignment.ActivityId` | Identidad de la actividad del catálogo; no se identifica por nombre. |
| `ActivityAssignment.Status` | `Active` o `Retired`; una asignación retirada no se edita. |
| `ActivityAssignment.CriterionSnapshot` | Copia del criterio efectivo al asignar; no se reevalúa contra el catálogo actual. |
| `ActivityAssignment.TemplateSnapshot` | Copia histórica de plantilla, módulos, campos y opciones aplicables. |
| `ActivityTemplate.schemaVersion` | Versión de la plantilla capturada; no interpretar plantillas no compatibles como válidas. |
| `ActivityTemplate.criterionKind` | Un criterio entre `minimumGrade`, `attendance`, `passFail` o `modules`. |
| `ActivityTemplate.modules` | Módulos identificados, cada uno con su criterio propio cuando se usa la evaluación modular. |
| `ActivityTemplate.fieldId` | Identidad de campo incluida en el snapshot; se rechazan identidades ajenas. |
| `ActivityTemplate.isRequiredForCompletion` | La marca existente de requerido para captura también condiciona el envío futuro; se respeta su valor en la asignación. |
| `ActivityTemplate.options` | Opciones configuradas; las ocultas históricas se preservan y no se aceptan como selecciones nuevas. |
| `ActivityResult.assignmentId` | Referencia restrictiva a la asignación; como máximo un resultado vigente por asignación. |
| `ActivityResult.version` | Versión opaca para concurrencia, incluida condición explícita de ausencia inicial. |
| `ActivityResult.values` | Valores vigentes tipados por criterio, módulo y campo; ausencia distinta de 0 y `false`. |
| `ActivityResultValue.fieldId` | Identificador estable del criterio, módulo o campo del snapshot; sin claves duplicadas ni identidades ajenas. |
| `ActivityResultValue.kind` | Tipo compatible con la configuración aprobada de la asignación. |
| `ActivityResultValue.grade` | Calificación obtenida entre 0 y 100 inclusive con hasta dos decimales, sin redondeo silencioso. |
| `ActivityResultValue.value` | Para un campo requerido, texto vacío o solo con espacios y selección múltiple vacía no satisfacen la presencia; `0` y `false` explícitos son válidos. La comprobación no modifica el texto almacenado. Las demás validaciones siguen sujetas a P-07. |
| `ActivityResultRevision.resultId` | Referencia al resultado al que pertenece la revisión inmutable. |
| `ActivityResultRevision.actorId` | Identidad de la persona autenticada que realizó la revisión. |
| `ActivityResultRevision.createdAt` | Instante de la revisión. |
| `ActivityResultRevision.values` | Contenido necesario para reconstruir los valores anteriores, protegido por las reglas de acceso al historial. |
| `SyncEvidence.assignmentId` | Asignación a la que corresponde la evidencia futura y confiable de SEG-04. |
| `SyncEvidence.success` | Confirmación de envío exitoso aportada por SEG-04; no se acepta como declaración del cliente. |
| `SyncEvidence.sentFieldIds` | Identidades de campos efectivamente enviados y protegidos; nunca se infieren de los campos presentes en la pantalla. |
