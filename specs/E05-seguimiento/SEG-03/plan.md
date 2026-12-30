# Plan de implementación: SEG-03, vista de seguimiento

**Rama observada:** `MG_SEG-03_seguimiento-actividades` | **Fecha:** 2026-12-29 | **Especificación:** [spec.md](spec.md)

**Estado:** tabla y navegación individual implementadas; la etapa actual integra resultado y estado de SEG-01/SEG-02. Los valores de campos especiales, la validación funcional completa y la presentación de coordinaciones homónimas siguen pendientes. La actualización masiva queda fuera de esta etapa. Ver [quickstart.md](quickstart.md) y [tasks.md](tasks.md).

## Resumen

Crear una vista compartida de solo lectura, con una fila por asignación de actividad, ocho columnas, filtros y paginación. La API combina negocios autorizados y datos de la caché CRM con asignaciones, ruta vigente y resultados de SEG-01. El filtro de retiradas conserva cada asignación como una fila independiente. La ruta mostrada es la vigente del negocio, incluso para actividades retiradas o complementarias. Resultado y estado se evalúan desde el snapshot y valores de cada asignación; ante fuente o guardia indisponibles muestran «No disponible». Los valores de campos especiales permanecen pendientes fuera de la solicitud actual.

Esta fase excluye actualización masiva, selección para mutación y métricas superiores. Por decisión posterior del responsable, cada fila abre la pantalla existente de seguimiento individual de SEG-01; la tabla no implementa captura de resultados ni consulta directamente HubSpot. [Investigación](research.md), [modelo](data-model.md), [contrato](contracts/api.md) y [validación](quickstart.md).

## Contexto técnico

- **Lenguajes y plataforma:** TypeScript 6, Node.js >=24 <27 y C#/.NET 10; navegador y API ASP.NET Core.
- **Dependencias actuales:** Next.js 16.5.3, React 19.3.1, EF Core con SQL Server, `Gmg.Common.Core` 1.1.6 y componentes de autenticación y protección de datos de ASP.NET Core. El contrato de coordinación propone referencias protegidas mediante el mecanismo de Data Protection ya usado por la autenticación de cookies; no constituye autorización. Revisar disponibilidad de claves y operación del entorno con TI antes de producción.
- **Fuentes:** identidad y CRM desde `StudentCacheService`; asignaciones desde persistencia compartida de RUT-03/RUT-05; ruta vigente y versión desde asignaciones de ruta; configuración de asignación desde `TemplateSnapshot`/`CriterionSnapshot`; resultado y estado desde SEG-01 con su guardia de sincronización. La lectura de valores de campos especiales queda pendiente.
- **Identidad interna de campos:** la integración futura relaciona cada valor mediante ID de asignación e ID de campo tomado de la plantilla capturada de esa asignación. El nombre solo se presenta y filtra. Las asignaciones retiradas y reasignadas conservan sus propios valores; los identificadores no se muestran en la tabla. Una fuente o identidad no verificable se presenta como no disponible, no como ausencia confirmada.
- **Almacenamiento:** reutilizar el esquema existente. No se propone una tabla de resultados ni se presupone migración. Si la investigación de implementación identifica campos CRM faltantes u otro cambio de esquema, diseñarlo, revisar consumidores y coordinar migración EF con script SQL idempotente en `../GMG-FM-HubDatabase_DB/` antes de implementarlo; los cambios fuera de la carpeta de spec no forman parte de esta planificación.
- **Pruebas previstas:** xUnit en backend; Jest y React Testing Library en frontend. Las comprobaciones funcionales con datos sintéticos están en [quickstart.md](quickstart.md). La herramienta de integración y E2E permanece sin decidir según la constitución.
- **Rendimiento y escala:** sin requisito cuantitativo aprobado; medir con datos sintéticos de tamaño representativo antes de decidir optimizaciones. Proyección y filtros pueden seguir inicialmente el enfoque en memoria del directorio actual; no usar un límite silencioso ni paginar estudiantes antes de formar las filas. Mantener orden estable para datos invariables y error explícito si no es posible completar la consulta.
- **Coordinación inicial sin cartera:** incluir la coordinación propia resuelta para la sesión en el selector aun sin negocios asociados. Su referencia se valida contra el propietario de la sesión en caché; la tabla puede estar vacía y limpiar filtros restablece esa opción. Si no se puede resolver, aplicar carga o indisponibilidad de la caché sin confundirla con una cartera vacía.
- **Renovación de opciones de coordinación:** el servidor resuelve la selección recibida y devuelve la referencia renovada correspondiente a una opción de la misma respuesta; la interfaz actualiza ambas juntas y conserva el grupo o `all` al paginar y modificar otros filtros. Si no se puede recuperar una selección vencida o inválida, se recargan las opciones y se solicita una nueva elección sin perder los demás filtros.
- **Límites:** no inferir resultados, historial o valores de capturas desde la configuración, desde un nombre o desde el valor actual de CRM; sin mutaciones ni llamadas directas a HubSpot para consultar la vista; no se diseñan métricas ni la segunda fase.

## Comprobación de constitución

**Versión revisada:** 4.3.0. Se revisó antes y después del diseño. «Bloqueado» indica únicamente el comportamiento o la activación indicados, no el trabajo independiente.

| Tema y principio | Solución o evidencia | Antes de investigación | Después del diseño |
|------------------|----------------------|------------------------|--------------------|
| Alcance y trazabilidad (I) | RF-001–RF-019; tabla, filtros y paginación, con enlace al seguimiento individual existente; métricas y edición masiva excluidas. PRO-16/PRO-20 no se usan en el indicador individual. | Cumple | Cumple; agregados para fases posteriores. |
| Datos y reglas (II) | Identidad por asignación y negocio, ruta vigente por negocio, snapshots para configuración y lectura de resultados de SEG-01. | Cumple con dependencia SEG-01 | Resultado y estado integrados; valores especiales y validación funcional completos pendientes. |
| Seguridad y privacidad (III) | Autorización previa por negocio y solicitud; opciones y totales autorizados; tokens de coordinación no otorgan permisos; no datos reales en pruebas. | Cumple | Cumple en el diseño; validación institucional de datos reales pendiente HUB-01-D02. |
| Arquitectura y límites (IV) | Separación API/Business/Repositories/Models; frontend Next.js consume contrato propio, caché y datos locales. Cambios compartidos coordinados. | Cumple | Cumple; no hay esquema nuevo comprometido. |
| HubSpot, IA y efectos externos (IV–V) | RF-008 y RF-015: lectura CRM a través de caché, sin solicitudes directas de tabla ni escrituras; sin IA. | Cumple | Cumple; extensión de caché solo si se justifica. |
| Interfaz y accesibilidad (VI) | Sistema visual, teclado, información textual, guion con descripción accesible, tabla con desplazamiento localizado y sin controles de fase 2. | Cumple | Cumple en diseño; validación funcional pendiente. |
| Pruebas unitarias y documentación (VII) | Casos en quickstart; pruebas atómicas de filtros, seguridad, estados y errores; documentación y evidencias. | Cumple | Cumple en planificación; implementación y pruebas aún no ejecutadas. |

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o dependencia | Responsable | Impacto técnico y trabajo bloqueado | Trabajo independiente | Condición de desbloqueo | Estado |
|-------------|------------------------|-------------|--------------------------------------|-----------------------|-------------------------|--------|
| SEG-01 / SEG-02; SEG03-D08, D11 | Resultado y estado por asignación. | Equipo de seguimiento | Usar snapshots y evaluador propietario, sin tratar indisponibilidad como ausencia. | Consulta en lote de datos autorizados y validación sintética. | Verificación funcional con datos y entorno autorizados. | Implementado; validación funcional pendiente. |
| Identidad de campos especiales; decisión del responsable | Asociar cada valor por ID de asignación y por ID de campo de su plantilla capturada. | Responsable del Hub; equipo de SEG-01 para integración | Evita mezclar valores de reasignaciones o inferir asociaciones por nombre; los IDs no aparecen en la tabla. | Conservar el contrato sin exponer valores en esta etapa. | Definir y validar la integración de campos cuando se retome. | Pendiente; fuera de la solicitud actual. |
| SEG03-D05 / RF-015 | Verificar si algún campo CRM requerido falta en la caché. | Equipos caché y seguimiento | Afecta proyección, refresco, esquema y consumidores solo si se identifica un campo faltante. | La caché actual cubre nombre, cédula, estado y coordinación; diseñar la vista con ella. | Inventario de campo y origen; diseño y coordinación de cambio, si procede. | Extensión permitida, necesidad concreta no demostrada. |
| HUB-01-D02 / constitución | Aprobación de acceso y datos reales. | TI, Seguridad y administración CRM, propuestos | La validación institucional condiciona uso de datos reales y activación autorizada. | Implementación y validación sintética. | Validaciones de accesos, datos, asociaciones y operación en ambiente autorizado. | Pendiente. |
| PRO-16 / PRO-20 | Cálculo agregado de estado de seguimiento no incluido en esta fase. | Fundación Monge y Coordinación | Bloquea solo el agregado en las funciones que lo usan. | Estado individual de TIP-02 y tabla. | Decisión de negocio para ese cálculo en su fase. | Pendiente, fuera de esta entrega. |
| PRO-11 | Métricas superiores excluidas por el responsable. | Responsable del Hub y Coordinación | Las métricas y su universo no se implementan aquí. | Tabla y filtros. | Definición posterior en su fase. | Diferida. |
| SEG03-D08 / operación | Filtros de resultado habilitados sin aviso adicional aunque la fuente completa esté indisponible, para una versión previa a producción. | Responsable del Hub; TI para producción | Una búsqueda puede devolver cero coincidencias sin fuente; no presentar «No disponible» como resultado. | Implementación conforme a decisión y pruebas sintéticas; avisos de caché CRM siguen vigentes. | Revisar preparación y validaciones institucionales antes de producción. | Aprobada para la versión previa a producción; no es aprobación de producción. |
| Referencia de coordinación / contrato | Opciones homónimas, validez del token protegido y operación de claves para cookies y referencias. | Equipos de API y TI, propuestos | No identificar coordinaciones por nombre ni otorgar acceso por token; claves/operación deben ser compatibles con la instancia. | Diseño con Data Protection, límites, pruebas de expiración y reautorización. | Validación de operación y custodia para el ambiente requerido. | Diseño propuesto; no acredita configuración o aprobación de producción. |
| Coordinación inicial sin negocios; decisión del responsable | Conservar la coordinación propia seleccionable aunque no tenga cartera. | Responsable del Hub | La referencia propia se valida contra la sesión y la caché, sin exigir un negocio representante. | Implementar tabla vacía, cambio de coordinación y restablecimiento del filtro. | No aplica: comportamiento confirmado. | Resuelta por el responsable en esta sesión. |
| Renovación de coordinación; decisión del responsable | Mantener la selección lógica al renovar opciones y referencias protegidas. | Responsable del Hub | Contrato y frontend deben actualizar opción y selección en una misma respuesta, ignorar respuestas obsoletas y manejar referencias vencidas. | Diseñar y probar conforme al contrato. | No aplica: comportamiento confirmado. | Resuelta por el responsable en esta sesión. |
| SEG03-PROJ-01; decisión del responsable | Definir a nivel de proyecto cómo distinguir visualmente coordinaciones con el mismo nombre, también en otros selectores del Hub. | Responsable del Hub, Coordinación y responsables de datos, propuestos | Afecta la presentación y elección de opciones homónimas; la identidad técnica y los permisos siguen separados. | Avanzar con la tabla y los filtros independientes y registrar el caso para la coordinación transversal. | Definir el dato o presentación autorizado y su aplicación consistente en los flujos afectados. | Pendiente transversal; registrado en SEG-03 por la restricción de editar únicamente esta carpeta. |

## Estructura del proyecto

### Documentación de esta feature

```text
specs/E05-seguimiento/SEG-03/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/api.md
├── quickstart.md
└── checklists/requirements.md
```

`tasks.md` corresponde a la fase posterior de Spec Kit y no se genera aquí.

### Código propuesto para una implementación futura

Las rutas siguientes son candidatas concretas para tareas posteriores; no se modifican durante la planificación. Antes de repartir tareas se debe congelar [el contrato](contracts/api.md), acordar propiedad de archivos y verificar el estado de los repositorios hermanos.

- **Backend, consulta y contrato:** `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingContracts.cs`, `ActivityTrackingService.cs`, `ActivityTrackingResultsProjection.cs` e `IActivityTrackingQuery.cs`; proyección de resultados con el evaluador de SEG-01, sin exponer entidades EF.
- **Backend, persistencia:** `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityTracking/SqlActivityTrackingQuery.cs` y `SqlActivityTrackingResultsSource.cs`; leer asignaciones, ruta y resultados autorizados en lote, con la guardia de SEG-01. Reutilizar autorización y caché existentes, sin una consulta por cada fila.
- **Backend, HTTP y composición:** `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTrackingController.cs` nuevo; coordinar cambios en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` para registrar servicios y protección de referencias. Solo un responsable modifica ese archivo compartido.
- **Backend, pruebas:** `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/` con pruebas de consulta, proyección, filtros, seguridad, disponibilidad y controlador; detalles finales en tareas.
- **Frontend:** `frontend/src/app/shared/activity-tracking/page.tsx`, `activity-tracking-list.tsx`, `activity-tracking-client.ts` y `activity-tracking.module.css` nuevos; pruebas junto a componentes. Cada fila enlaza al seguimiento individual existente de SEG-01. Consultar la documentación Next instalada y `frontend/AGENTS.md` antes de escribir código.
- **Navegación compartida:** coordinar edición de `frontend/src/shared/components/session-navigation/session-navigation.tsx` y sus pruebas con una sola tarea propietaria; no confiar en ocultar el enlace para autorizar la API.
- **Caché y base de datos:** no se propone cambiar archivos todavía. Si faltan datos, coordinar `StudentContracts.cs`, `StudentCacheService.cs`, `StudentCacheRefreshEngine`, `HubSpotProfileClient`, mapeo EF y consumidores; si cambia el esquema, coordinar modelo, migración, snapshot y script en `../GMG-FM-HubDatabase_DB/`. Mantener la política de asociación/no regresión y frescura de HUB-01-CACHE.

## Secuencia de implementación propuesta

1. Revisar la rama y el estado de los tres repositorios; confirmar fuentes existentes, opciones de coordinación y el contrato de disponibilidad con sus propietarios. Acordar el contrato HTTP y los archivos compartidos antes de trabajo paralelo.
2. Implementar la consulta en lote y la autorización por negocio antes de leer datos, opciones o conteos; usar caché común y distinguir `Pending`, `Partial`, `Unavailable` y antigüedad conforme a HUB-01-CACHE. No hacer llamadas remotas en la consulta de seguimiento.
3. Unir asignaciones por identidad, nombre/tipo local y ruta vigente del negocio; leer el resultado y estado según los snapshots propios y conservar la indisponibilidad explícita de valores especiales. Aplicar filtros combinados y orden determinista antes de paginar; no truncar silenciosamente el conjunto autorizado.
4. Exponer el contrato HTTP y referencias de coordinación opacas, validadas y reautorizadas por solicitud; manejar selección explícita `all`, identidades homónimas separadas, vencimiento, caché parcial, errores y páginas. La presentación que permita distinguir opciones homónimas está pendiente en SEG03-PROJ-01. Congelar el contrato aplicable antes de integrar interfaz y backend.
5. Crear pantalla, filtros por columna, selector de estado separado, opción de retiradas, paginación, avisos CRM existentes, placeholders y navegación al seguimiento individual existente. No ofrecer edición en la tabla ni métricas. Resultado y estado permanecen filtrables sin aviso adicional cuando falte su fuente, por SEG03-D08.
6. Agregar pruebas unitarias relevantes de seguridad, proyección, valores ausentes/no disponibles, filtros antes de paginar, cambios de ruta, reasignaciones, estados, referencias vencidas y presentación responsiva/accesible. Ejecutar los comandos y validaciones apropiados descritos en quickstart cuando se implemente.
7. Integrar resultado y estado de SEG-01 por identidad de asignación. Verificar acceso e historial con datos sintéticos y en ambientes autorizados; no acreditar datos reales mediante dobles. Dejar la lectura de valores de campos especiales para una solicitud posterior.

## Revisión posterior al diseño y riesgos

La tabla lee resultado y estado desde SEG-01 con la configuración capturada de cada asignación y mantiene indisponibilidad cuando la guardia o los datos no son confiables. Los valores de campos especiales permanecen pendientes. Las opciones de coordinación se protegen y reautorizan; su presentación homónima y la operación de claves siguen pendientes. Los tiempos y el volumen se medirán; la proyección en memoria no debe ocultar datos ni totales parciales.

Las pruebas automatizadas cubren evaluación y filtros sintéticos; la consulta nueva de resultados se ejecutó en SQL Server local con un identificador sintético sin coincidencias. La revisión visual y la validación funcional completa con datos autorizados siguen pendientes; el detalle y las cifras constan en [quickstart.md](quickstart.md).

## Seguimiento de complejidad

| Complejidad | Por qué es necesaria | Alternativa considerada | Referencia |
|-------------|----------------------|-------------------------|------------|
| Consulta global por asignación y disponibilidad explícita | Los resultados se consultan por asignación y la indisponibilidad se distingue de una ausencia confirmada; la tabla pagina asignaciones. | Reutilizar lista paginada de estudiantes o convertir fuentes ausentes en valores vacíos produciría resultados incorrectos. | RF-002, RF-009; RUT-05 y SEG-01. |
| Referencia protegida para coordinación | Evita mezclar coordinaciones homónimas y revelar identificadores CRM. | Filtrar por nombre visible mezcla identidades distintas. | RF-001, RF-012, constitución III; mecanismo estándar del framework. |

No se propone excepción constitucional ni dependencia externa nueva. La implementación inicial conserva las dependencias anteriores; la solución visual para coordinaciones homónimas requiere resolver SEG03-PROJ-01. Las pruebas registradas no sustituyen las validaciones pendientes ni habilitan producción.
