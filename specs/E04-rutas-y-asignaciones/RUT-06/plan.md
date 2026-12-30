# Plan de implementación: RUT-06 — avance y estado de seguimiento

**Estado del artefacto**: completado. El plan fue aprobado y la implementación realizada; la persona usuaria confirmó el funcionamiento general de las tres columnas y la coordinación con HUB-02. Las tareas y coordinaciones pendientes se detallan en [tasks.md](tasks.md) y [quickstart.md](quickstart.md).
**Especificación**: [spec.md](spec.md). **Conciliación entre funcionalidades**: [conciliacion.md](conciliacion.md).  
**Entrada**: decisiones de la persona usuaria y requisitos RF-001–RF-013 de RUT-06. La autorización posterior cubre código y pruebas necesarios; no implica despliegue ni modificaciones documentales de otras funcionalidades.

## Resumen y fuentes

Agregar las columnas «Avance» y «Estado» a la tabla existente de Estudiantes, con filtro inclusivo de Avance y filtro desplegable de Estado antes de paginar. Si cualquiera de los indicadores necesario para un filtro activo es indisponible para candidatos potencialmente coincidentes, mostrar las coincidencias confirmadas y advertir que la lista y el total son parciales. La API obtiene una proyección autorizada por negocio de la versión vigente, unidades, vínculos y resultados; calcula ambos indicadores con las reglas confirmadas en [spec.md](spec.md), sin exponer calificaciones. El [contrato](contracts/estudiantes.md) documenta los parámetros, campos y códigos implementados y las coordinaciones pendientes.

| Fuente | Autoridad y aplicación |
|---|---|
| `.specify/memory/constitution.md` 4.3.0 y `AGENTS.md` | Constitución aprobada e instrucciones vigentes del repositorio: límites de capas, seguridad, caché, pruebas y Spec Kit. |
| [RUT-06](spec.md) | Reglas y encabezados expresamente confirmados por la persona usuaria, incluidas las decisiones RUT06-D04–D07; no acredita implementación. |
| [RUT-03 integraciones](../RUT-03/contracts/integraciones.md) y [SEG-01](../../E05-seguimiento/SEG-01/spec.md) | Contratos y antecedentes con una decisión posterior RUT06-D03 que sustituye la regla anterior para Avance; conciliación aún pendiente y registrada exclusivamente en [conciliacion.md](conciliacion.md). |
| [HUB-02 lista](../../E03-acceso-y-estudiantes/HUB-02/contracts/students-list.md) | Contrato documentado propuesto, con reglas de lista y paginación; se confronta con el código actual y se debe acordar su ampliación. |
| `.specify/templates/plan-template.md` | Plantilla disponible en el repositorio y usada como guía de estructura; no se encontró constancia separada de aprobación de la plantilla. La ubicación `specs/[epica]/[tarea]/plan.md` sí consta en convenciones. |
| `docs/insumos/reglas-negocio-y-decisiones-tecnicas.md` | Insumo institucional con reglas y antecedentes; las aclaraciones posteriores de la persona usuaria sobre RUT-06 prevalecen para el alcance confirmado, sin presumir conciliados los documentos externos a `specs`. |

## Estado actual comprobado

- `frontend/src/app/shared/students/students-list.tsx` presenta las columnas Avance y Estado, sus filtros y los avisos de parcialidad; mantiene el filtro independiente de estado del negocio y la paginación.
- En `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/CachedStudentDirectoryService.cs`, el directorio autoriza por negocio, lee caché, filtra y después pagina; actualmente usa páginas de 20. Por tanto, calcular solo los indicadores de la página no permite aplicar correctamente el filtro al conjunto anterior a la paginación.
- `Hub.Models/RouteAssignments/RouteAssignment.cs` distingue ruta activa e histórica y `RouteUnitLink.cs` identifica unidad, clase y asignación vinculada. La implementación de lectura debe validar pertenencia y vigencia; una relación existente por sí sola no demuestra que sea de la ruta vigente.
- `Hub.Business/ActivityResults/ActivityResultEvaluator.cs` evalúa el criterio con prioridad de fallo modular, pero su `IsComplete` actual requiere criterio aprobado y campos obligatorios presentes. La regla de RUT-06 cuenta la aprobación aunque falten esos campos: no reutilizar `IsComplete` como indicador de avance sin conciliar y adaptar su contrato. `Hub.Repositories/ActivityResults/StudentActivityAssignmentQuery.cs` proyecta el estado almacenado, `IsComplete` y un vínculo existente; se debe comprobar vigencia, consistencia y alcance antes de usar esa proyección.
- El README del backend documenta captura local de resultados y una guardia de capacidad de sincronización que falla cerrada si no se verifica. El plan no presume que la lectura agregada pueda omitir autorización ni las garantías aplicables a esa guardia. La habilitación institucional y las validaciones descritas allí siguen pendientes.

## Alcance y límites

**Incluye** cálculo diferenciado por negocio; actividades concretas y espacios como unidades aditivas; aprobación sin exigir campos de sincronización para Avance; fallo modular inmediato; exclusión de complementarias, retiradas e históricas; textos para ausencia y fallos; columnas, intervalo inclusivo y filtro desplegable de Estado, resultados parciales advertidos y compatibilidad con filtros existentes. Los porcentajes visibles tendrán hasta dos decimales y las comparaciones usarán la proporción exacta. El filtro numérico no debe depender del valor formateado.

**No incluye** capturar resultados, asignar o retirar actividades, cambiar rutas, sincronizar a HubSpot, habilitar IA ni construir REP-01. RUT-06 sí debe coordinar con los propietarios de esas funcionalidades y sus consumidores; no reescribe silenciosamente la semántica de `IsComplete` ni resultados históricos. La existencia de un negocio sin ruta se muestra con Avance 0 % y Estado «Sin ruta»; una versión asignada sin unidades se presenta «No disponible» como inconsistencia. El contrato propuesto usa conteos `null` y porcentaje 0 para ausencia confirmada de ruta; requiere validación de compatibilidad antes de implementación.

## Diseño propuesto por componentes

| Componente existente o destino | Responsabilidad y cambio previsto | Coordinación |
|---|---|---|
| `backend/src/Hub.Business/Students/CachedStudentDirectoryService.cs`, `StudentContracts.cs` | Incorporar la proyección de indicadores al conjunto autorizado y aplicar el intervalo antes de `Skip`/`Take`; preservar filtro de negocio, coordinación, texto y cálculo de totales. | Propietarios HUB-02/HUB-01-CACHE; contrato compartido. |
| `backend/src/Hub.Api/Controllers/StudentsController.cs` | Validar y transmitir el filtro según contrato acordado; mantener autorización, caché y semántica de errores existentes. | API y clientes HUB-02. |
| `backend/src/Hub.Business/ActivityResults/ActivityResultEvaluator.cs` y contratos de resultados | Usar una fuente verificable del estado de criterio de la asignación y de la presencia de resultados; separar aprobación, campos faltantes y elegibilidad de sincronización. Evitar que la marca histórica de completitud determine Avance. | SEG-01/SEG-02 y SEG-04: acordar si se ajusta el evaluador compartido o se expone una proyección separada, con compatibilidad de consumidores. |
| `backend/src/Hub.Models/RouteAssignments/` y `backend/src/Hub.Repositories/RouteAssignments/` | Consultar ruta vigente, composición de su versión y vínculo activo del mismo negocio. Se propone una lectura agregada por lote o consulta equivalente; su ubicación y nombres concretos se deciden con el diseño aprobado. | RUT-02/RUT-03/RUT-05; validar integridad, historial y cambios concurrentes. |
| `frontend/src/app/shared/students/students-list.tsx`, `students.module.css`, `frontend/src/shared/utils/students-api/students-api.ts` | Mostrar columnas, textos, controles, filtro de Avance y filtro desplegable de Estado, mantener accesibilidad y el filtro separado del estado del negocio; consumir el contrato acordado. | HUB-02; coordinar el contrato y preservar el comportamiento de los filtros existentes. |
| Pruebas existentes de directorio, resultados y tabla | Ampliar pruebas de las capas afectadas e incluir límites, filtros, disponibilidad, permisos y escenarios de cambios de ruta y resultado. | Coordinar archivos compartidos; no fijar archivos nuevos antes del diseño. |

La implementación utiliza el esquema existente y no requiere migraciones. Las garantías pendientes de lectura y concurrencia se registran en quickstart.

## Datos, cálculo y contrato

El detalle y ejemplos están en [data-model.md](data-model.md). Para cada negocio autorizado con ruta válida, contar todas las concretas y espacios de la versión asignada. Una unidad cuenta en el numerador si existe un vínculo válido a una asignación activa cuya evaluación de criterio sea `passed`, incluso con campos de sincronización faltantes. Para el estado, usar las asignaciones activas vinculadas a la ruta vigente con criterio evaluable; un módulo fallido produce `failed` inmediatamente. Distinguir resultado ausente de resultado parcial sin criterio evaluable.

La fuente del resultado debe identificarse por asignación y snapshot; no se consultan configuraciones actuales para reevaluar asignaciones históricas. Deben evitarse lecturas N+1 que amplifiquen por fila la carga o los bloqueos de `StudentActivityAssignmentQuery`; medir con datos sintéticos representativos. La implementación usa `SERIALIZABLE`, bloqueos ordenados de negocio y lectura bloqueada de guardia. Se probaron ambos órdenes de guardado, retiro, desvinculación, reemplazo y revocación en SQL sintético con `SNAPSHOT` deshabilitado; la medición puntual y sus límites constan en quickstart. Las lecturas de negocio y contacto siguen pasando por la caché existente.

El [contrato de estudiantes](contracts/estudiantes.md) registra el enfoque funcional aprobado y los parámetros, campos, códigos y parcialidad implementados; la persona usuaria confirmó la coordinación con HUB-02. Mantener la autorización por negocio, no incluir notas individuales ni exponer identificadores o detalles innecesarios de otras asignaciones; distinguir una fuente no disponible de una ausencia confirmada. Las reglas finales de acceso a indicadores agregados y las garantías aplicables a la guardia de sincronización requieren verificación con los equipos propietarios.

## Chequeo de constitución

**Versión revisada**: 4.3.0. La tabla conserva la evaluación realizada al aprobar el diseño; la evidencia posterior de código y pruebas consta en quickstart.

| Tema | Evidencia o solución propuesta | Antes | Después del diseño propuesto |
|---|---|---|---|
| Alcance y trazabilidad (I) | RF-001–RF-013 y decisiones posteriores de RUT-06; RUT06-D03 se concilia con SEG-01/SEG-02 y SEG-03. | Bloqueado: integración y conciliación pendientes. | Bloqueado: contrato compartido y conciliación deben acordarse antes de habilitar. |
| Datos y reglas (II) | Unidad por versión, vínculo activo y resultado por asignación; fórmulas y excepciones en data-model. | Bloqueado: fuentes y coherencia pendientes. | Bloqueado: no se han verificado lecturas concurrentes ni consistencia de datos. |
| Seguridad y privacidad (III) | Autorización de lectura por negocio; datos agregados mínimos y fallo cerrado ante autorización no verificable. | Bloqueado: integración de lectura y guardia sin validar. | Bloqueado: revisión de acceso agregado y fuentes requeridas pendiente. |
| Arquitectura y límites (IV) | API .NET por capas, frontend Next.js, EF/SQL si se necesita persistencia; contrato propuesto sin nueva dependencia. | Cumple para diseño; no acredita implementación. | Cumple como propuesta sujeta a contrato y ubicación final. |
| HubSpot y efectos (IV–V) | Caché para datos CRM; ningún envío, cola, llamada ordinaria directa ni uso de IA. | Cumple para alcance. | Cumple para diseño; activación real sigue su propio proceso. |
| Interfaz y accesibilidad (VI) | Dos columnas, filtro desplegable de Estado separado, texto además de color, teclado, avisos y adaptación móvil; conservar filtros. | Cumple para intención. | Bloqueado: implementación, revisión accesible y contrato compartido no validados. |
| Pruebas y documentación (VII) | Unitarias y validación sintética previstas en quickstart; no se define nueva suite de integración/E2E. | Bloqueado: pruebas aún no ejecutadas. | Bloqueado: evidencia y revisión humana pendientes. |

## Decisiones y dependencias

| ID / fuente | Estado e impacto | Condición antes de habilitar | Trabajo independiente |
|---|---|---|---|
| RUT06-D03, PRO-16 y SEG01-D02 | Decisiones funcionales confirmadas; `IsComplete` existente y documentos de SEG-01 reflejan la condición anterior, mientras SEG-03 usa la clasificación de preparación para su simulación. | Conciliar propietarios, contrato, indicadores y consumidores de SEG-01/SEG-03; validar aprobación, preparación y envío como conceptos distintos sin alterar historia ni la protección existente. | Diseñar cálculo y pruebas con dobles. |
| PRO-20, RUT06-D02 y RUT06-D06 | Universo y mensajes confirmados: ningún valor capturado es «Sin resultados»; algún valor sin criterio elegible es «Sin resultados suficientes». | Validar vínculo a ruta vigente, fuentes y presencia de valores, incluidos `0` y `false`. | Modelar escenarios y preparar UI con datos sintéticos. |
| RUT06-D01 | Dos decimales, empate hacia arriba y comparación exacta; si se muestra tasa de fallos redondeada sobre un límite, explicar aproximación. | Probar límites, UI y contrato sin usar el valor formateado para comparar. | Diseñar proporciones y escenarios de frontera. |
| PRO-13 | «No disponible» confirmado para ruta vacía; gestión operativa de inconsistencia no definida. | Distinguir ausencia, inconsistencia e indisponibilidad y acordar diagnóstico sin datos sensibles. | Calcular rutas válidas. |
| HUB-02, RF-010 y RUT06-D04–D07 | La persona usuaria confirmó la coordinación con HUB-02 y el funcionamiento general de las tres columnas; la lista advierte datos parciales. | La actualización del documento externo y la comprobación de OpenAPI no se acreditan como realizadas. | Mantener el registro de coordinación en [conciliacion.md](conciliacion.md). |
| AUTH-02, RUT-03, SEG-01 y guardia de sincronización | Las fuentes y permisos existen parcialmente en código; el acceso agregado, guardia y datos reales no están validados para esta integración. | Verificar la autorización y configuración aplicables, lectura consistente y validación institucional correspondiente; no inferir habilitación de producción. | Diseño, unitarias y datos sintéticos. |
| SEG04-D01 / P-07 | Mapeo, permisos y envío real; algunas validaciones de resultados siguen pendientes. | SEG-04 requiere sus decisiones propias para enviar; RUT-06 no habilita esa capacidad. | Avance/estado sobre resultados evaluables ya autorizados, sujeto a las demás dependencias. |

## Secuencia de trabajo propuesta

1. Revisar con los propietarios el contrato técnico propuesto de lista, aplicando el tratamiento parcial aprobado; revisar el impacto de RUT06-D03 en contratos, pantallas, evaluador y consumidores de SEG-01 y SEG-03.
2. Verificar la consulta por lotes y la estrategia implementada `SERIALIZABLE`, identidad y consistencia de ruta/vínculo/resultado y acceso por negocio; completar la evaluación de guardia, costo y bloqueos. Si alguna garantía no se valida, documentar y verificar una alternativa o mantener indisponible el indicador afectado.
3. Implementar la proyección y el cálculo en las capas correspondientes, con validación de datos y errores explícitos; preservar snapshots y criterios por asignación.
4. Integrar filtro y paginación en servidor, manteniendo totales correctos y compatibilidad del cliente; incorporar columnas y controles en la tabla con etiquetas accesibles.
5. Actualizar y ejecutar las pruebas y verificaciones descritas en [quickstart.md](quickstart.md); registrar evidencia real y límites. Gestionar conciliación de documentación externa a `specs` en un trabajo autorizado posterior, sin modificarla en esta solicitud.
6. La persona usuaria autorizó posteriormente la implementación y las pruebas. La persona usuaria confirmó una revisión visual y funcional general; la coordinación institucional y las verificaciones no cubiertas siguen pendientes.

## Validación prevista y riesgos

Casos verificables, escenarios y comandos documentados están en [quickstart.md](quickstart.md). En particular: 1/3, espacios repetidos, retiros y reemplazos, ausencia/indisponibilidad, módulo fallido con otro pendiente, aprobación con campos faltantes, los cuatro límites de color, filtro inclusivo antes de paginar, permisos y datos consistentes durante cambios. Los porcentajes mostrados pueden redondearse a un límite aunque la proporción exacta quede en el siguiente rango; la presentación no debe comunicar un color incompatible sin explicación.

Riesgos principales: resultados distintos entre lista y ficha por la antigua `IsComplete`; sumar unidades o asignaciones históricas; filtrar solo la página; devolver totales incompletos como exactos; autorización débil en agregados; alto costo o bloqueos por lecturas individuales; interpretar la guardia como señal de ausencia; y cambios concurrentes que mezclen versiones. Las alternativas y mitigaciones pendientes constan en [research.md](research.md). La evidencia automatizada y los límites actuales constan en quickstart.

## Alternativas y reversión

Calcular en el cliente solo los indicadores de la página se descarta como solución completa porque infringe el filtrado previo a paginar. Se implementó lectura por lotes con `SERIALIZABLE`, bloqueos por negocio y guardia; se midió el costo en un conjunto sintético y se probaron carreras controladas; la evaluación operativa y los casos no cubiertos siguen pendientes. No cambiar el sistema conserva la tabla actual y deja sin resolver RUT-06.

La funcionalidad propuesta es de lectura y no requiere una modificación de datos ya aprobada. La estrategia de retirada o reversión de una versión y cualquier migración eventual se acordarán con TI antes del despliegue; no se promete reversión automática ni se autoriza despliegue en este plan.
