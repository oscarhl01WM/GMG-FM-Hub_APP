# Plan de implementación: SEG-01 y SEG-02 — guardar y evaluar avance

**Rama**: `OH_SEG-01_SEG-02_Guardar-completar-actividad` | **Fecha**: 2026-12-29 | **Especificación**: [spec.md](spec.md)

**Estado**: Diseño preparado; SEG-P01 y SEG-P02 resueltos. P-07 y SEG04-D01 siguen bloqueando únicamente las reglas y efectos externos no aprobados. Las recomendaciones de análisis fueron incorporadas; no se ejecutaron pruebas ni cambios de código, BD o servicios durante la planificación.

## Resumen

Agregar seguimiento individual por asignación: capturar y conservar avances, evaluar automáticamente criterio y campos marcados como requeridos para captura, que también son obligatorios para el envío futuro, y calcular completitud. En una página independiente, un diálogo ofrece tres botones: envío identificado como predeterminado y deshabilitado, guardado local y cancelación. Al guardar se muestra confirmación y se actualiza la pantalla; cerrar vuelve a la ficha. Para una confirmación futura verificable de SEG-04, proteger campos de aprobación y efectivamente enviados, exigir «Corregir» con advertencia, registrar versiones y volver a bloquear tras guardar. No enviar, encolar ni fabricar confirmaciones. El acceso debe partir de la ficha e incluir actividades de ruta y directas.

La asignación ya conserva snapshots de criterio y plantilla; el backend no implementa resultados ni confirmaciones de envío y la ficha no expone IDs de todas las asignaciones. El diseño añade persistencia y proyección específicas, una evaluación previa sin efectos y revalidación transaccional del guardado. El indicador existente de captura también rige el envío; el historial de calificaciones es consultable por Super admin y Coordinación para estudiantes de su propia cartera o bajo cobertura vigente.

## Contexto técnico

- **Lenguajes y versiones**: C#/.NET 10; TypeScript y Node.js >=24 <27; frontend Next.js/React según `frontend/package.json`.
- **Dependencias**: ASP.NET Core, EF Core SQL Server, `Gmg.Common.Core` 1.1.6; Next.js, React; usar componentes y cliente del proyecto.
- **Almacenamiento**: SQL Server con migración EF, diseñador, snapshot y script idempotente incremental coordinado en `../GMG-FM-HubDatabase_DB/`; preservación de snapshots y revisiones.
- **Pruebas**: xUnit y Jest/React Testing Library; verificaciones SQL sintéticas autorizadas y validación manual. La estrategia de suites nuevas de integración/E2E sigue pendiente; no seleccionarla en esta feature.
- **Plataforma**: navegador y API separada; móvil, tableta y escritorio. La API es el límite de seguridad y acceso a datos.
- **Rendimiento y volumen**: no hay objetivo o cifras aprobadas específicos; no se inventan. Listados deben poder paginarse según el contrato acordado durante implementación.
- **Restricciones**: sin envíos/cola CRM, sin efectos remotos, sin IA, sin datos reales en pruebas; sin cambios de arquitectura, despliegue ni telemetría no aprobados. Las lecturas CRM ordinarias usan caché compartida y los permisos se revalidan por solicitud.
- **Alcance**: resultado individual por asignación, incluida la directa; configuración por snapshot, criterio único y módulos, completitud, campos obligatorios, protección y corrección con evidencia futura, historial y manejo de errores.

## Chequeo de constitución

**Versión revisada**: 4.3.0. Revisión antes de investigación y después del diseño; «Bloqueado» limita solo el comportamiento indicado, no es aprobación de producción ni bloquea diseño independiente.

| Tema y principio | Solución o evidencia y referencias | Antes de investigación | Después del diseño |
|------------------|------------------------------------|------------------------|--------------------|
| Alcance y trazabilidad (I) | RF-001–RF-016; SEG01-D02 sustituye parcialmente TIP-06/TIP-08. [research.md](research.md), [quickstart.md](quickstart.md). | Cumple | Cumple para diseño; coordinar fuentes afectadas antes de integrar. |
| Datos y reglas (II) | Resultado vinculado a asignación, snapshots, revisiones y evaluación; [data-model.md](data-model.md). | Bloqueado P-07 y SEG-P01 para datos/reglas desconocidos | SEG-P01 resuelto; P-07 bloquea solo reglas no aprobadas. Los snapshots existentes conservan su propia marca de captura. |
| Seguridad y privacidad (III) | Autorización transaccional por negocio, protección de campos e historial sin logs sensibles; SEG-P02. | Bloqueado SEG-P02 para consulta de historial | Cumple en diseño: consulta por Super admin o Coordinación de cartera propia o bajo cobertura vigente, con sesión, pertenencia y vigencia de cobertura revalidadas en servidor; denegación si la autorización es desconocida. |
| Arquitectura y límites (IV) | API en capas, EF/SQL, frontend separado; [contracts/resultados.md](contracts/resultados.md). | Cumple | Cumple si se implementa el protocolo coordinado con RUT-03. |
| HubSpot, IA y efectos externos (IV–V) | Sin escritura ni cola; solo evidencia futura confiable de SEG-04; pruebas sintéticas. | Cumple | Cumple; habilitación real bloqueada por SEG04-D01. IA no aplica. |
| Interfaz y accesibilidad (VI) | [contracts/interfaz.md](contracts/interfaz.md); opción predeterminada deshabilitada con alternativa accesible, foco y marca. | Cumple | Cumple en el diseño; validar funcionalidad y accesibilidad al implementar. |
| Pruebas y documentación (VII) | Unitarias de cada método, incluidos controladores, reglas, límites, permisos, versiones y fallos; guía y actualización de fuentes; sin suites de integración/E2E nuevas. | Cumple | Cumple en el plan; evidencia de ejecución pendiente. |

No se solicita ni se presume excepción constitucional. La definición de presencia de campos requeridos quedó aprobada; P-07 permanece bloqueado para las demás reglas no aprobadas y SEG04-D01 para efectos externos; SEG-P01 y SEG-P02 están resueltos.

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o conflicto | Responsable | Impacto técnico y trabajo bloqueado | Trabajo independiente | Condición de desbloqueo | Estado / resolución |
|-------------|----------------------|-------------|--------------------------------------|-----------------------|-------------------------|---------------------|
| SEG-P01 / RF-003 / código TIP-02 y RUT-03 | Se consultó cómo tratar una presunta marca separada para envío ausente en snapshots. | Responsable del producto | La marca existente `isRequiredForCompletion` define tanto la completitud como la elegibilidad futura de envío; no crear marca nueva ni reemplazar valores históricos por configuración actual. | Aplicar la marca existente y conservar guardado parcial. | Verificar la validez de la marca en cada snapshot; datos mal formados no se infieren. | Resuelto: una única marca de requerido para captura rige ambos usos. |
| SEG-P02 / RF-011 / roles actuales | Se consultó quién puede acceder al historial de calificaciones. | Responsable del producto | Permitir historial a Super admin y a Coordinación de la cartera propia o bajo cobertura vigente; el permiso transversal por sí solo no extiende ese acceso. Revalidar identidad, cartera y cobertura en servidor. | Conservar revisiones y mostrar solo la nota vigente en seguimiento ordinario. | Implementar y probar la validación en servidor. | Resuelto: Super admin y Coordinación para su cartera propia o bajo cobertura vigente. |
| P-07 / spec y reglas | Definir los demás campos por actividad, valores y validaciones no aprobadas. La nota obtenida de 0–100 con hasta dos decimales y la regla general de presencia para texto, selección múltiple, 0 y false sí están acordadas. | Fundación Monge y Coordinación | Bloquea validaciones o campos de negocio no definidos; no inferirlos de ejemplos. | Diseñar motor y casos con configuración aprobada o sintética. | Decisiones por tipo y campo. | Parcialmente resuelto. |
| SEG04-D01 / RF-007–RF-010 | No hay proveedor de confirmación ni mapeo de propiedades enviadas. | Fundación Monge, administración HubSpot y TI | Bloquea envío real y evidencia productiva; contrato debe coordinarse con SEG-04. | UI deshabilitada y pruebas unitarias con proveedor sintético no registrable en producción. | Confirmación confiable, mapeos, autorización y reglas de SEG-04 aprobados. | Pendiente; fuera del envío de esta feature. |
| SEG01-D01 / constitución II / TIP-02 | Historial de notas frente a afirmación anterior de conservar solo última nota. | Responsable del producto | Conservar versiones; coordinar documentación histórica. | Conservar revisiones y habilitar consulta para Super admin y Coordinación de cartera propia o bajo cobertura vigente conforme a SEG-P02. | Actualizar referencias afectadas en la implementación. | Resuelto: última nota visible; anteriores consultables por Super admin y Coordinación de cartera propia o bajo cobertura vigente. |
| SEG01-D02 / TIP-06, TIP-08 y RUT-06 | Requisitos de captura y envío ahora impiden completitud si faltan. | Responsable del producto | Actualizar reglas, modelo y consumidores que antes contaban actividad aprobada como completa. | Motor y validación con datos sintéticos. | Conciliar TIP-02, reglas, RUT-06, REP y SEG-04 antes de integración. | Resuelto por responsable; conciliación documental y técnica pendiente. |
| RUT-03 / AUTH / HUB-01-CACHE | Asignaciones, bloqueos, autorización y caché son proveedores con habilitación y validación propias. | Equipos responsables de cada componente | Sin proveedor seguro no habilitar lectura/mutación productiva. | Contratos y pruebas aisladas. | Integración, revisión de carreras y validación institucional con CRM/TI. | Dependencia; evidencia existente parcial, no extrapolar. |

## Estructura del proyecto

### Documentación de esta feature

```text
specs/E05-seguimiento/SEG-01/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── resultados.md
│   └── interfaz.md
└── tasks.md  # fase posterior; no se crea en este plan
```

### Código afectado y propiedad

```text
../GMG-FM-BackEndHub_APP/backend/
├── src/Hub.Api/Controllers/ActivityResultsController.cs            # nuevo, HTTP
├── src/Hub.Business/ActivityResults/                               # nuevo, reglas y contratos
├── src/Hub.Models/ActivityResults/                                 # nuevo, entidades sin dependencia a Business
├── src/Hub.Repositories/ActivityResults/                           # nuevo, implementación y transacción
├── src/Hub.Repositories/Persistence/HubDbContext.cs                # mapeo transversal; coordinar
├── src/Hub.Api/Program.cs                                          # composición transversal; coordinar
├── src/Hub.Business/Activities/ActivityContracts.cs                # configuración y versión de plantilla
├── src/Hub.Business/ActivityTypes/ActivityTypeContracts.cs         # contrato de obligatoriedad
├── src/Hub.Business/RouteAssignments/ActivityAssignmentSnapshotFactory.cs  # snapshot
├── src/Hub.Repositories/RouteAssignments/                          # protocolo común con retiro
└── tests/Hub.UnitTests/ActivityResults/                            # pruebas nuevas

frontend/
├── src/app/shared/students/[id]/student-profile.tsx                # punto de entrada
├── src/app/shared/students/[id]/activity-results/                  # componentes y cliente nuevos
├── src/app/shared/activities/activities-client.ts                  # configuración transversal
├── src/app/admin/activity-types/                                   # reutilizar atributo de captura existente
└── src/shared/utils/api-client/api-client.ts                       # reutilizar; no editar sin necesidad

../GMG-FM-HubDatabase_DB/
├── Migraciones/                                                    # migración, diseñador y snapshot nuevos
└── <siguiente>-seg-01-resultados.sql                               # script incremental idempotente
```

Los nombres de archivos nuevos son reservas del plan y se ajustan en tareas si el código lo requiere. `HubDbContext`, `Program.cs`, modelos de plantilla, API compartida y snapshot EF son archivos transversales: asignar una sola persona responsable por archivo, acordar contratos/versionado antes de paralelizar y coordinar con RUT-03, TIP-02 y SEG-04. Consultar `frontend/AGENTS.md` y la guía instalada relevante de Next.js antes de editar código. No trasladar lógica de negocio a controladores ni componentes.

## Fases y coordinación

1. Aplicar SEG-P01 y SEG-P02 ya resueltos; verificar en servidor la autorización de Super admin y Coordinación de cartera propia o bajo cobertura vigente para el historial de calificaciones. Coordinar las reglas nuevas y sus efectos con TIP-02, RUT-06 y reportes.
2. Fijar contratos de lectura, preevaluación y guardado y la fuente de evidencia SEG-04; verificar compatibilidad de la marca de captura en snapshots existentes. Coordinar cualquier cambio necesario a plantillas y asignaciones, conservando la marca de captura de cada snapshot; no agregar un indicador separado de envío.
3. Implementar modelo de resultados, revisiones, reglas y mutaciones transaccionales con versión y permisos; migración EF y SQL equivalentes. Escribir antes de la implementación las pruebas de límites del evaluador. Probar ausencia, decimales, módulos, obligatorios, autorización, primera escritura, retiro, correcciones y errores con dependencias aisladas.
4. Implementar proyección de asignaciones y ficha individual, preevaluación, elección accesible, guardado local y protección de campos; el MVP entregable comprende US1 y US2, y la demostración aislada de US1 no habilita la funcionalidad completa. Añadir pruebas unitarias. Proveedor sintético de envío solo en pruebas; ningún endpoint público acepta sincronización ficticia.
5. Verificar comandos y escenarios de [quickstart.md](quickstart.md), incluida la prueba de uso con al menos cinco personas y la guardia ante activación de SEG-04 o importación de confirmaciones; registrar resultados reales y pendientes. La creación de tareas es una fase posterior.

## Comprobación de proveedores para T002

En las tres carpetas de trabajo la rama activa es `OH_SEG-01_SEG-02_Guardar-completar-actividad`. La composición actual de `backend/src/Hub.Api/Program.cs` registra `BusinessAuthorizationService`, `CoverageAuthorizationReader`, `StudentCacheService`, el contexto de autorización del estudiante y `SqlRouteAssignmentMutationAuthorizer`. `ActivityAssignmentSnapshotFactory` conserva criterio y plantilla; `StudentRouteQuery` aún no expone todas las asignaciones por identidad ni existe un proveedor de resultados. Son evidencias de código local, no acreditan validación institucional ni integración de esta feature. El contexto de HubSpot puede permanecer desactualizado hasta el refresco de la caché; los permisos locales se revalidan dentro de la transacción. La instancia de `Hub.Api` en ejecución bloqueó una compilación de línea base; se conservará y se usará una salida separada para pruebas.

## Seguimiento de complejidad

| Decisión | Motivo | Alternativa descartada | Referencia |
|----------|--------|------------------------|------------|
| Revisiones inmutables y versión de resultado | Preservar historial y evitar sobrescrituras y carreras. | Guardar solamente estado o confiar en `rowversion` de ruta no protege el resultado. | Constitución II; RF-007, RF-011. |
| Preevaluación y guardado revalidado | Permitir elección antes de guardar sin tratar la lectura previa como autoridad. | Confiar en el navegador permitiría estado o permisos desactualizados. | RF-003, RF-006, RF-012. |
| Evidencia SEG-04 desacoplada | Los campos protegidos dependen de un envío real y aún no existe proveedor. | Marcar sincronizado desde cliente o datos sintéticos productivos falsifica el estado. | RF-007–RF-010, SEG04-D01. |

### Estado de implementación y dependencias posteriores

Se prepararon captura, evaluación, revisiones, historial autorizado y la interfaz de corrección con evidencia sintética. El envío real y el proveedor de confirmaciones corresponden a SEG-04 y no se habilitaron. La guardia de capacidad se crea sin afirmar ausencia de confirmaciones; requiere verificación institucional autoritativa antes de habilitar captura en una instalación concreta y debe coordinar toda transición futura de envío o importación bajo el mismo bloqueo. Las reglas P-07 no aprobadas siguen pendientes y no se inventaron.

Las suites y la compilación local constan en `quickstart.md`. Permanecen pendientes las pruebas aisladas señaladas en `tasks.md`, la ejecución idempotente y las carreras en SQL descartable autorizado, revisión manual de accesibilidad y la prueba de uso SC-006 con cinco personas. Por solicitud posterior se aplicaron las migraciones pendientes en la base local `HubFM`; siguen pendientes las carreras en SQL descartable. El responsable confirmó las condiciones de la guardia para esa instalación local y se configuró su estado cerrado; otras instalaciones requieren su propia verificación autoritativa. No se crearon confirmaciones ficticias.
