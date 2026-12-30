# Investigación: REP-03 — Resultados por estudiante y actividad

**Fecha:** 2026-12-30. Investigación de los repositorios locales y las decisiones de [spec.md](spec.md); no se han ejecutado pruebas ni validado datos reales.

## 1. Consulta individual propia

- **Decisión:** ofrecer un contrato de lectura específico para REP-03 y reutilizar piezas verificadas de SEG-03, sin cambiar su comportamiento público ni el agregado REP-02.
- **Fundamento:** `ActivityTrackingService` y `SqlActivityTrackingQuery` ya filtran autorizaciones, leen asignaciones y resuelven la ruta vigente del negocio. La respuesta de SEG-03 fija 20 filas y carece de período, estado del negocio, captura y tamaño seleccionable; `ActivityTrackingReportService` de REP-02 solo cuenta negocios activos y devuelve agregados.
- **Alternativas:** usar directamente SEG-03 incumple FR-003/005/008; usar REP-02 mezcla granos y omite históricos. Extender sus contratos sin compatibilidad alteraría otras pantallas.

## 2. Fuente y semántica de período en históricos

- **Decisión:** extender la caché común con un ámbito específico de lectura de resultados individuales que exija cobertura de negocio, contacto, coordinación y período para todos los estados listados. Conservar intactos los alcances actuales y sus consumidores. El período es el de permanencia del negocio, no de la ruta; la comparación de filtro es exacta.
- **Fundamento:** `StudentCrmCacheRecord` ya tiene período y marca de lectura/frescura; el cliente CRM ya solicita `periodo_de_ingreso`. Sin embargo `StudentCacheReadScope.Report` exige período y propietario solo para activos y no exige contacto; no garantiza esos datos para REP-03. El motor conserva las marcas y errores del período.
- **Alternativas:** reutilizar `Report` sin cambios silencia faltantes históricos; leer HubSpot por petición viola la constitución. No se supone migración: verificar el esquema y la cobertura existente antes de modificarlo; si es necesaria, coordinar EF, snapshot y SQL incremental.

## 3. Resultados, módulos y campos de captura

- **Decisión:** leer en lote las asignaciones autorizadas con su snapshot y resultado vigente, respetar la guardia de capacidad y evidencia de sincronización de SEG-03 y proyectar por identificadores de asignación/campo/módulo. Reutilizar el evaluador propietario y distinguir criterio, captura y completitud de actividad.
- **Fundamento:** `ActivityResultEvaluator.Evaluate` produce `CriterionState`, `MissingRequiredFieldIds` y `WouldComplete`. `SqlActivityTrackingResultsSource` deja vacío el diccionario de campos especiales y `ActivityTrackingResultsProjection` descarta la completitud; el estado `approved` de SEG-03 indica criterio aprobado, no que la actividad esté completada. La configuración procede de `CriterionSnapshot` y `TemplateSnapshot`, no de la actividad actual.
- **Alternativas:** copiar el estado de SEG-03 como completitud o inferir campos por nombre confunde datos, versiones y reglas. Si la guardia/evidencia o el snapshot no se puede verificar, el dato es no disponible, no ausencia confirmada.

## 4. Ruta, permisos e identidad

- **Decisión:** usar la ruta vigente del negocio para columna y filtro aunque la actividad no esté vinculada; asignación vigente y negocio son la identidad de la fila. Super admin y Coordinación autenticados usan las reglas de lectura ACC-02/03 por solicitud y registro; filtros, opciones y totales derivan del universo autorizado.
- **Fundamento:** decisión expresa de aclaración y `SqlActivityTrackingQuery` une la ruta vigente por negocio. Las referencias de coordinación de `CoordinationReferenceService` están protegidas y ligadas al actor, pero no conceden permisos. Por decisión del responsable, REP-03 muestra y permite seleccionar opciones homónimas con etiquetas idénticas, conservando referencias separadas y filtrando cada identidad por separado. Negocio histórico no significa archivado: respetar la exclusión de archivados y el pipeline configurado.
- **Alternativas:** atribuir la ruta histórica de la asignación o agrupar por contacto incumple la especificación. Resolver coordinación por nombre o confiar solo en la interfaz es inseguro.

## 5. Tabla, filtros y respuesta

- **Decisión:** página propia de solo lectura en Consultas, filtros combinados, estado inicial Activo, todos/individuales para históricos, 25 filas por defecto con 10/25/50, ruta vigente y período visibles. Consultar primero todas las filas elegibles autorizadas, aplicar filtros antes de ordenar y paginar; opciones derivadas del universo autorizado, nunca de solo la página visible. Por defecto, coordinación es «Todas»; es una elección de presentación de REP-03 y no cambia permisos.
- **Fundamento:** la vista SEG-03 es referencia visual, mientras REP-02 ya implementa paginación, carga, reintento y tratamiento de caché. Eliminar casillas, enlaces operativos, retiro, guardado, envío y selección evita trasladar operaciones al reporte.
- **Alternativas:** copiar la UI o paginar estudiantes antes de generar asignaciones pierde filas; usar REP-02 para mostrar notas expone una semántica incorrecta. Si una fuente necesaria para decidir un filtro está incompleta, señalar parcialidad o fallar; nunca afirmar un vacío completo ni coincidencias inventadas.

## 6. Rendimiento y pruebas

- **Decisión:** medir SC-005 (95 % de primeras páginas bajo 5 s con hasta 1.000 filas y condiciones documentadas), sin ocultar recortes; usar consultas por lote y comprobar orden estable. Pruebas xUnit/Jest de fronteras, política de caché, lectura autorizada, evaluación y UI; medición reproducible con datos sintéticos.
- **Alternativas:** llamadas por fila y paginación previa hacen que el objetivo y la corrección dependan del tamaño; añadir infraestructura de telemetría o suites no aprobadas no está justificado. HUB-01-D02 fue aprobada por el responsable; la comprobación técnica con CRM real no se declara ejecutada.
