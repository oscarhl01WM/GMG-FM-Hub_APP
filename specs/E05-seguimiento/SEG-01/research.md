# Investigación: SEG-01 y SEG-02

**Fecha**: 2026-12-29. Diseño de trabajo basado en inspección local; no se ejecutaron pruebas ni se aprobaron datos reales.

## R1. Captura y evaluación de asignaciones

**Decisión**: Crear un agregado de resultados por `ActivityAssignment.Id`, conservar la configuración capturada por la asignación y evaluar en servidor en cada previsualización y guardado. **Motivo**: `ActivityAssignment` conserva `CriterionSnapshot` y `TemplateSnapshot`; no existe persistencia de resultados en el modelo actual. **Alternativas**: evaluar desde catálogo actual cambiaría la interpretación histórica; persistir únicamente un estado sin valores impediría correcciones y recálculo.

## R2. Campos requeridos

**Decisión**: Utilizar el indicador existente `isRequiredForCompletion`, denominado requerido para captura, tanto para completar como para habilitar el futuro envío. El guardado parcial local sigue disponible si faltan valores. **Motivo**: aclaración posterior del responsable para SEG-P01; una sola marca cubre ambos usos. Las asignaciones conservan el indicador de su snapshot, sin inferirlo desde `isLocal` ni copiar la configuración actual; si el snapshot no contiene un valor válido, informar configuración inválida sin suponer un valor. **Alternativas**: crear una segunda marca o aplicar reglas actuales retrospectivamente agregaría distinciones no autorizadas. La marca no hace que un campo local se envíe a HubSpot.

## R3. Autorización y concurrencia

**Decisión**: Resolver identidad y contexto desde la caché común y revalidar autorización dentro de la transacción de mutación; seguir el protocolo y orden de bloqueo de RUT-03, incluyendo negocio antes de mutar asignaciones. Usar token de versión por resultado, unicidad por asignación y condición de ausencia para la primera escritura; coordinar guardado con retiro y cambios de permiso. **Motivo**: `ActivityAssignmentRow` no tiene `rowversion`; el de `ROUTE_ASSIGNMENT` no protege el resultado. `SqlRouteAssignmentMutationAuthorizer` y `ManualRouteLinkRepository` contienen patrones transaccionales existentes. **Alternativa**: confiar en `canEdit`, revisión previa o versión de ruta no garantiza permisos ni evita carreras.

## R4. Historial y auditoría

**Decisión**: Conservar revisiones inmutables con identidad de asignación, actor, fecha y datos necesarios para reconstruir valores; mostrar la última nota en seguimiento. No poner calificaciones en logs ni en eventos genéricos. **Motivo**: constitución II y RF-011; los eventos `SecurityEvent` existentes no constituyen historial de notas. **Alternativa**: conservar solo el valor actual contradice la aclaración acordada. **SEG-P02 actualizado**: el responsable amplió la consulta del historial a Coordinación para sus propios estudiantes y para carteras bajo cobertura vigente, además de Super admin. Aclaración posterior del responsable: la cobertura vigente también permite consultar el historial de la cartera cubierta. Identificar cartera mediante el contexto de coordinación vigente en la caché autorizada y revalidar sesión, pertenencia y cobertura en servidor; si no son determinables, denegar a Coordinación. El permiso de edición transversal por sí solo no extiende este acceso. La consulta ordinaria devuelve solo el valor vigente.

## R5. Sincronización futura y corrección

**Decisión**: Consumir únicamente una confirmación confiable de SEG-04 que identifique asignación y conjunto efectivamente enviado; sin proveedor operativo no fabricar estados ni permitir que el cliente declare sincronización. Diseñar la comprobación de corrección explícita en el servidor y mantener el último envío como hecho histórico, sin aviso de corrección pendiente tras guardar. **Motivo**: RF-007–RF-010 y decisiones del responsable. **Alternativa**: generar confirmaciones simuladas en producción o utilizar la versión actual como si fuera evidencia de CRM. Las pruebas usan un proveedor sintético aislado. Mientras la instalación no tenga ninguna vía habilitada de envío ni datos de confirmación previos, una capacidad de producción explícitamente cerrada puede declarar de forma autoritativa que no hay confirmación; esa declaración deja de ser válida si se habilita SEG-04 o se incorporan datos de envíos. El contrato de activación exige detección autoritativa y bloqueo seguro en cada lectura o mutación y ante cualquiera de esas transiciones, incluso concurrentes, o si su estado es desconocido; el registro de dependencias no puede mantener el proveedor cerrado como fuente de ausencia en esas condiciones. Si el proveedor debería existir y no responde, el estado es desconocido y no equivale a ausencia. Sin SEG-04, no se puede demostrar un envío real ni habilitar datos externos.

## R6. Entrada a seguimiento

**Decisión**: Agregar una proyección de asignaciones por negocio y acceso individual desde la ficha, incluidas actividades directas. **Motivo**: `StudentRouteQuery` devuelve unidades y nombres, pero no ID de asignación ni lista completa de asignaciones directas; `student-profile.tsx` aún no muestra resultados. **Alternativa**: inferir identidad por nombre o limitar el flujo a unidades de ruta excluiría asignaciones y produciría asociaciones incorrectas.

## R7. Rango, criterios y precisión

**Decisión**: Notas obtenidas de 0–100 con hasta dos decimales, sin redondeo silencioso; comparar con el mínimo de la copia de la asignación. Un criterio de módulos exige todos aprobados; un módulo reprobado da resultado de criterio reprobado y uno faltante no aprueba. La completitud requiere criterio aprobado y campos exigidos. Por aclaración A2, texto vacío o solo con espacios y selección múltiple vacía no satisfacen un campo requerido; 0/false explícitos sí, sin modificar el texto almacenado. **Motivo**: aclaración del responsable y TIP-02, con la excepción de completitud posterior documentada en spec. **Alternativa**: aplicar el mínimo como nota o interpretar `false`/0 como ausencia. Validaciones de otros campos siguen sujetas a P-07; no inventarlas.

## R8. Interfaz, accesibilidad y selección

**Decisión actualizada**: Al guardar, obtener evaluación previa sin mutar; si cumple, abrir un diálogo con tres botones: envío identificado como predeterminado y deshabilitado hasta SEG-04, guardado local y cancelación. Revalidar en el servidor al guardar. La captura se abre en una página independiente; al guardar muestra confirmación y actualiza los datos en esa página, y al cerrar vuelve a la ficha.

## R9. Límites de validación

**Decisión**: Reutilizar xUnit/Jest, datos sintéticos y guías funcionales manuales; las pruebas SQL o comprobaciones autorizadas son evidencia separada, sin crear suites nuevas de integración o extremo a extremo mientras la estrategia institucional siga pendiente. **Alternativa**: probar con datos reales o declarar verificada una integración que no existe. No se necesita investigación web: el proyecto fija tecnologías y las decisiones se contrastaron contra el código y sus fuentes locales.
