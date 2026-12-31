# Investigación: REP-01 — consulta de avance de ruta

## 1. Unidad de consulta y población

**Decisión**: una fila por negocio autorizado, incluidos negocios sin asignaciones y sin ruta. Construir el universo desde el directorio y la caché, no desde asignaciones de actividad.

**Fundamento**: FR-002 y CON-05; `StudentActivityResultsReportService` usa asignaciones como universo y dejaría fuera negocios que REP-01 debe mostrar. Se aplica pipeline SoyCambio, identidad local, estados y exclusión de archivados de la consulta individual.

**Alternativas**: copiar la consulta REP-03 perdería negocios sin asignaciones; reutilizar `GET /api/v1/students` sin cambios no ofrece período, todos los estados ni coordinación por identidad y modificar su semántica afectaría Estudiantes.

## 2. Caché y período

**Decisión**: reutilizar `StudentCacheService.ReadAsync` con `StudentCacheReadScope.IndividualResults`, verificando cobertura de negocio, contacto, período y propietario para activos e históricos. Filtrar por `StudentCrmCacheRecord.Period`, que corresponde a permanencia (EST-05).

**Fundamento**: REP-03 ya usa ese ámbito. Una opción de período ausente no restringe, incluso para valores vacíos confirmados. Primera carga 202, cobertura insuficiente 503 y datos parciales o antiguos con aviso según CACHE-D01.

**Alternativas**: acceso directo a CRM incumple caché común; el ámbito `Report` de REP-02 no garantiza contacto y cobertura histórica completos. No se prevé migración; verificar la cobertura efectiva antes de implementación.

## 3. Avance, seguridad y consistencia

**Decisión**: consumir por lote `IRouteProgressSource.ReadAsync(actorId, ids)` para negocios candidatos autorizados, conservando `SqlRouteProgressSource`, sus bloqueos ordenados, transacción serializable, comprobaciones de sesión, autorización, guardia y evidencia. Usar `RouteProgressCalculator` existente y sus valores como única fuente de ruta, avance y estado.

**Fundamento**: RUT-06 ya implementa numerador, denominador y estados, y distingue ausencia de indisponibilidad. La fuente vuelve a verificar autorización para el lote y puede rechazarlo si cambian permisos: fallar cerrado, nunca convertir el rechazo en datos parciales públicos.

**Alternativas**: calcular otra fórmula o leer resultados directamente duplica reglas y puede eludir protección. Reutilizar el controlador de Estudiantes también introduce semánticas de filtro distintas.

**Riesgo**: la fuente bloquea por negocio y consulta evidencia por asignación. Medir SC-005 con 1.000 negocios sintéticos, sin eliminar controles ni paginar antes del cálculo; optimizar por lote solo con evidencia de preservación de coherencia y autorización. La conciliación RUT06-D03 / PRO-16 sigue pendiente conforme a RUT-06.

## 4. Filtros, identidad y valores no evaluables

**Decisión**: nuevo contrato específico `GET /api/v1/reports/student-route-progress`. Aplicar autorización, filtros y orden antes de paginar. Período exacto, coordinación protegida ligada al actor, ruta vigente por versión, estado de negocio y estado de seguimiento exacto con selectores separados. Las opciones se obtienen del universo autorizado y no solo de la página.

**Fundamento**: REP-03 define coordinación homónima por identidad y selección inicial «Todas»; RUT-06 define la ruta por versión y el seguimiento por código exacto. REP-02 agrupa rutas para otro fin y no define la identidad apropiada para REP-01.

**Alternativas**: filtrar por etiqueta confunde coordinaciones homónimas; paginar primero pierde coincidencias y da totales incorrectos. La fuente de opciones de ruta de REP-03 depende de asignaciones y no cubre todo el universo de REP-01.

Para cada candidato evaluar AND ternario: un filtro falso descarta; si ninguno es falso y otro es desconocido, es indeterminado. Paginar solo coincidencias confirmadas; advertir parcialidad de lista, totales y opciones afectadas sin revelar datos no autorizados. Una ruta ausente confirmada es `none`, distinta de `unavailable`.

## 5. Interfaz y límites

**Decisión**: página de consulta separada basada visualmente en `students-list.tsx` y filtros de REP-03; reutilizar estilos/presentación compartida solo si no arrastra enlaces ni operaciones, con regresión sobre Estudiantes.

**Fundamento**: la fila operativa tiene enlace y acciones no autorizadas por esta consulta. El vacío parcial de REP-03 puede coexistir con un mensaje definitivo; REP-01 debe usar el comportamiento explícito de vacío parcial de Estudiantes.

**Alternativas**: copiar la pantalla de Estudiantes entera introduce operaciones y valores iniciales distintos; copiar REP-03 sin ajuste no cubre todas las garantías de parcialidad.

## Decisiones externas y alcance

REP01-D02 aplica la instrucción de consistencia: activos por defecto e históricos no archivados seleccionables, como REP-03; la exclusión de archivados está documentada en HUB-01. REP-04, edición, notas individuales, sincronización externa y cambios de esquema no forman parte del diseño. Las validaciones con datos reales y de seguridad institucional siguen sujetas a autorización y coordinación.
