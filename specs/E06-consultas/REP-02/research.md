# Investigación — REP-02

**Estado**: Investigación técnica completa; REP-02-P01 quedó resuelta. Fuentes de código observadas en las carpetas de trabajo actuales; verificar la base integrada antes de implementar.

## Agregación y estados

**Decisión**: Agregar por actividad e identidad de ruta sumando versiones incluidas, o por actividad en el grupo sin ruta conforme a REP-02-P01. Solo se procesan asignaciones de actividad Active de negocios autorizados y activos del pipeline configurado; Retired e históricos quedan fuera. Se cuentan asignaciones, no filas de unidades ni versiones históricas. Completada exige criterio aprobado y campos requeridos presentes; en curso es asignada menos completada. No basar completitud en sincronización CRM. Usar los snapshots de la asignación y la semántica de `ActivityResultEvaluator`, con valores vacíos construidos según los módulos/campos del snapshot cuando no hay resultado. Validar y aislar datos inválidos sin inferir aprobación ni completar ceros silenciosos.

**Justificación**: REP-02-D01 y SEG-03; `Hub.Business/ActivityResults/ActivityResultEvaluator.cs` ya implementa la semántica, y `ActivityAssignment` contiene snapshots. La proyección actual `ActivityTrackingResultsProjection.cs` de SEG-03 traduce `CriterionState=passed` a `approved` sin utilizar `WouldComplete`: no usar ese estado como completitud de REP-02. RUT-03 conserva vínculos históricos, actividades complementarias y una sola ruta vigente.

**Alternativas descartadas**: Repetir conteos de ruta por fila (PRO-19); calcular usando catálogo vigente; inferir completitud del envío; contar cada vínculo y duplicar una asignación; suponer origen directo por falta de vínculo.

## Filas con cero y versiones

**Decisión**: El universo base contiene las actividades concretas de todas las versiones activas y de versiones inactivas con al menos una asignación de ruta vigente de negocio activo. Para cada identidad de ruta y actividad, unir las actividades definidas en versiones elegibles con las actividades efectivamente vinculadas de asignaciones elegibles; un espacio reservado sin actividad vinculada no fabrica una actividad. Combinar las versiones de la misma ruta en una sola fila por actividad, sumar asignaciones sin duplicar y usar el nombre de la versión incluida con número más alto en tabla y filtro. Una actividad definida muestra ceros aun si ningún negocio satisface los filtros de período o coordinación; estos filtros afectan las asignaciones contadas. Las rutas y tipos restringen filas. El grupo sin ruta solo aparece para asignaciones elegibles existentes. No presentar cero como confirmado cuando falta información.

**Justificación**: Cinco respuestas del responsable en Clarifications; FR-012–014. Las versiones tienen identidad de ruta común y nombres propios (RUT-02); no es válido unir por nombre.

**Alternativas descartadas**: Generar filas únicamente desde asignaciones; mostrar cada versión por separado; incluir versiones inactivas vinculadas solo a negocios históricos; convertir espacios reservados sin actividad en filas ficticias.

## Atribución de asignaciones

**Decisión**: Vinculación a ruta por `RouteUnitLink` de la `RouteAssignment` vigente; unidades concretas o requisitos dan como máximo una atribución por asignación. Las asignaciones vigentes sin vínculo con una ruta vigente, incluidas directas, desvinculadas y complementarias, se agrupan en «Sin ruta · directa» por decisión REP-02-P01. Si una asignación se vincula a una ruta vigente, pasa a esa fila y sale del grupo sin ruta. La etiqueta es una categoría del reporte, no prueba del origen.

**Justificación**: `SqlStudentActivityAssignmentsQuery.cs`, RUT-03 RF-016/RF-019: reemplazo y desvinculación conservan la asignación activa; el modelo no identifica de forma fiable su origen directo.

**Alternativas descartadas**: Atribuir una asignación sin vínculo vigente a una ruta histórica, crear una categoría separada o excluirla. El responsable eligió reunirla en «Sin ruta · directa» sin afirmar que se originó como directa.

## Caché y período de permanencia

**Decisión**: Ampliar lectura, proyección, caché, persistencia y refresco común para `periodo_de_ingreso` de negocio (EST-05), con marca de cobertura/generación que distinga dato válido vacío de registro previo sin leer el nuevo campo. Antes de un primer refresco completo o fallido, respetar pendiente/parcial/no disponible; no tratar nulo por migración como ausencia confirmada. Con filtro, comparar el valor estable del período seleccionado con el valor vigente en caché; sin filtro incluir también negocios activos con período confirmado vacío. No crear catálogo local de períodos de ruta.

**Justificación**: `StudentDealProjection`, `HubSpotProfileClient`, `StudentCacheRefreshEngine` y `StudentCrmCacheRecord` no proyectan el período. INT-01A/constitución II y V requieren caché compartida para lecturas ordinarias, no consultas directas por solicitud. Una lectura completa con período vacío no equivale a una falla. La cobertura del período se exige al consumidor REP-02 sin bloquear por sí sola los ámbitos existentes que no usan el campo; la propiedad omitida se interpreta solo conforme al contrato validado de HubSpot.

**Alternativas descartadas**: Llamada CRM por reporte; asumir un nulo antiguo como valor realmente vacío; filtrar solo los perfiles disponibles presentando el conjunto como completo; almacenar período en ruta.

## Autorización, disponibilidad y coherencia

**Decisión**: Rol autorizado, cuenta/sesión vigentes y autorización de lectura por negocio antes de usar información en caché o contar; revalidar cada solicitud y registrar denegaciones de lectura según política existente. Super admin y Coordinación pueden ver todas las carteras, sin filtrar automáticamente a la propia ni conceder edición. Procesar solo registros autorizados y no exponer IDs de negocios/estudiantes ni resultados individuales. Respetar la política vigente de refresco, pendiente y parcialidad; advertir recuentos/opciones parciales si falla una primera carga; si hay datos previos y HubSpot falla durante más de 24 horas, mostrarlos con aviso de antigüedad. Cuando no sea posible calcular de modo seguro y coherente, responder indisponibilidad; no tratar fallo como cero.

**Justificación**: REP-02-D03; `BusinessBatchAuthorizationService`, `CachedStudentDirectoryService`, `StudentCacheService`, CACHE-D01 y HUB-01-CACHE FR-009/017. La proyección de resultados respeta autorizaciones por acción y registro.

**Alternativas descartadas**: Filtrar solo en el navegador; usar como universo la cartera propia por defecto de la pantalla de estudiantes; confundir datos incompletos con ceros exactos.

## Navegación, contrato y pruebas

**Decisión**: Incorporar un submenú «Consultas» en `session-navigation.tsx`, siguiendo el patrón accesible de Administración, y una página compartida y cliente propios. Definir endpoint GET versionado de consulta y opciones; ordenar establemente antes de paginar 10/25/50 con 25 por defecto. Reutilizar el cliente HTTP, labels/tablas y los avisos actuales. Prever opciones futuras sin implementarlas. Ver [contrato HTTP](contracts/reporte.md) y [contrato de interfaz](contracts/interfaz.md).

**Justificación**: Decisión del responsable, patrones de `frontend/src/shared/components/session-navigation/` y `frontend/src/app/shared/students/`. No reutilizar página de estudiante para exponer datos individuales en este reporte.

**Alternativas descartadas**: Enlace fuera de «Consultas»; componentes shared para uso exclusivo; datos simulados como resultados; nuevas plataformas o suites E2E sin decisión del proyecto.

## Persistencia y verificación

**Decisión**: Extender esquema existente para cubrir la nueva propiedad y marca de cobertura, mediante migración EF, diseñador y snapshot y script idempotente incremental coordinados en el repositorio de base de datos. No se crea tabla de reportes ni se persisten agregados. No ejecutar cambios de esquema ni usar datos reales durante planificación. Validar evaluación, autorización, caché, filtros, paginación, avisos y UI con pruebas unitarias; la ejecución real se registra al implementar.

**Alternativas descartadas**: Tratar un valor de período no leído como vacío, modificar una migración aplicada, o almacenar agregados que puedan quedar obsoletos.
