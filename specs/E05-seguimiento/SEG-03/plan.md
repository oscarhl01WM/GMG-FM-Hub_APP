# Plan de implementación: SEG-03, vista de seguimiento

**Rama observada:** `MG_SEG-03_seguimiento-actividades` | **Fecha:** 2026-12-29 | **Especificación:** [spec.md](spec.md)

**Estado:** implementación inicial de la primera fase realizada tras autorización del responsable. Las pruebas automatizadas y la compilación pasaron; permanecen pendientes la validación visual, la consulta real de resultados y valores históricos, y la presentación de coordinaciones homónimas. Ver [quickstart.md](quickstart.md) y [tasks.md](tasks.md).

## Resumen

Crear una vista compartida de solo lectura, con una fila por asignación de actividad, ocho columnas, filtros y paginación. Una consulta propia de la API combinará negocios autorizados y sus datos de la caché CRM con asignaciones y ruta vigente. El filtro de retiradas conserva cada asignación como una fila independiente. La ruta mostrada es la vigente del negocio, incluso para actividades retiradas o complementarias. La fuente de resultados todavía no existe: se proyectará «No disponible» sin bloquear la entrega y los filtros seguirán habilitados, como indicó el responsable. Los campos especiales se identificarán mediante la configuración capturada por asignación y sus valores solo se mostrarán cuando una fuente autorizada pueda acreditarlos.

Esta fase excluye actualización masiva, selección para mutación, ver detalle y métricas superiores. No consulta directamente HubSpot ni implementa captura de resultados. [Investigación](research.md), [modelo](data-model.md), [contrato](contracts/api.md) y [validación](quickstart.md).

## Contexto técnico

- **Lenguajes y plataforma:** TypeScript 6, Node.js >=24 <27 y C#/.NET 10; navegador y API ASP.NET Core.
- **Dependencias actuales:** Next.js 16.5.3, React 19.3.1, EF Core con SQL Server, `Gmg.Common.Core` 1.1.6 y componentes de autenticación y protección de datos de ASP.NET Core. El contrato de coordinación propone referencias protegidas mediante el mecanismo de Data Protection ya usado por la autenticación de cookies; no constituye autorización. Revisar disponibilidad de claves y operación del entorno con TI antes de producción.
- **Fuentes:** identidad y CRM desde `StudentCacheService`; asignaciones desde persistencia compartida de RUT-03/RUT-05; ruta vigente y versión desde asignaciones de ruta; configuración de asignación desde `TemplateSnapshot`/`CriterionSnapshot`; resultados y valores especiales desde la futura fuente de SEG-01, inicialmente no disponible.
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
| Alcance y trazabilidad (I) | RF-001–RF-019; tabla, filtros y paginación; métricas, detalle y edición masiva excluidos. PRO-16/PRO-20 no se usan en el indicador individual. | Cumple | Cumple; agregados para fases posteriores. |
| Datos y reglas (II) | Identidad por asignación y negocio, ruta vigente por negocio, snapshots solo para configuración; fuente de resultados explícitamente no implementada. | Cumple con dependencia SEG-01 | Cumple para primera fase; integración real bloqueada hasta proveedor autorizado. |
| Seguridad y privacidad (III) | Autorización previa por negocio y solicitud; opciones y totales autorizados; tokens de coordinación no otorgan permisos; no datos reales en pruebas. | Cumple | Cumple en el diseño; validación institucional de datos reales pendiente HUB-01-D02. |
| Arquitectura y límites (IV) | Separación API/Business/Repositories/Models; frontend Next.js consume contrato propio, caché y datos locales. Cambios compartidos coordinados. | Cumple | Cumple; no hay esquema nuevo comprometido. |
| HubSpot, IA y efectos externos (IV–V) | RF-008 y RF-015: lectura CRM a través de caché, sin solicitudes directas de tabla ni escrituras; sin IA. | Cumple | Cumple; extensión de caché solo si se justifica. |
| Interfaz y accesibilidad (VI) | Sistema visual, teclado, información textual, guion con descripción accesible, tabla con desplazamiento localizado y sin controles de fase 2. | Cumple | Cumple en diseño; validación funcional pendiente. |
| Pruebas unitarias y documentación (VII) | Casos en quickstart; pruebas atómicas de filtros, seguridad, estados y errores; documentación y evidencias. | Cumple | Cumple en planificación; implementación y pruebas aún no ejecutadas. |

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o dependencia | Responsable | Impacto técnico y trabajo bloqueado | Trabajo independiente | Condición de desbloqueo | Estado |
|-------------|------------------------|-------------|--------------------------------------|-----------------------|-------------------------|--------|
| SEG-01 / SEG-02; SEG03-D08, D10, D11 | Fuente de resultados y valores especiales por asignación, también históricos, aún no integrada. | Equipo de seguimiento, propuesto | No afirmar datos reales ni usar `-` sin ausencia confirmada. | Tabla con proveedor explícito no implementado; plantillas conocidas, indicadores «No disponible», filtros y pruebas con dobles. | Contrato propietario, almacenamiento y lecturas autorizadas reales disponibles e integrados. | Entrega parcial de fuente autorizada por responsable; integración pendiente. |
| Identidad de campos especiales; decisión del responsable | Asociar cada valor por ID de asignación y por ID de campo de su plantilla capturada. | Responsable del Hub; equipo de SEG-01 para integración | Evita mezclar valores de reasignaciones o inferir asociaciones por nombre; los IDs no aparecen en la tabla. | Diseñar contrato interno y probar con dobles sin crear persistencia de resultados. | Fuente propietaria capaz de resolver y validar ambas identidades para integrar valores reales. | Enfoque confirmado; fuente real pendiente. |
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

- **Backend, consulta y contrato:** `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingContracts.cs`, `ActivityTrackingService.cs` e `IActivityTrackingQuery.cs` nuevos; fuente explícita no implementada `UnavailableActivityTrackingResultsSource.cs` y contrato por asignación en la misma carpeta. Proyección, filtro y presentación comparten reglas sin exponer entidades EF.
- **Backend, persistencia:** `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityTracking/SqlActivityTrackingQuery.cs` nuevo; leer asignaciones, versiones de ruta y configuración capturada en lote. Reutilizar contratos de autorización y caché existentes; no reutilizar el endpoint paginado por estudiante como origen de la tabla ni hacer una consulta por cada fila.
- **Backend, HTTP y composición:** `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTrackingController.cs` nuevo; coordinar cambios en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` para registrar servicios y protección de referencias. Solo un responsable modifica ese archivo compartido.
- **Backend, pruebas:** `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/` con pruebas de consulta, proyección, filtros, seguridad, disponibilidad y controlador; detalles finales en tareas.
- **Frontend:** `frontend/src/app/shared/activity-tracking/page.tsx`, `activity-tracking-list.tsx`, `activity-tracking-client.ts` y `activity-tracking.module.css` nuevos; pruebas junto a componentes. Reutilizar la experiencia de `frontend/src/app/shared/students/students-list.tsx` sin copiar su navegación al detalle. Consultar la documentación Next instalada y `frontend/AGENTS.md` antes de escribir código.
- **Navegación compartida:** coordinar edición de `frontend/src/shared/components/session-navigation/session-navigation.tsx` y sus pruebas con una sola tarea propietaria; no confiar en ocultar el enlace para autorizar la API.
- **Caché y base de datos:** no se propone cambiar archivos todavía. Si faltan datos, coordinar `StudentContracts.cs`, `StudentCacheService.cs`, `StudentCacheRefreshEngine`, `HubSpotProfileClient`, mapeo EF y consumidores; si cambia el esquema, coordinar modelo, migración, snapshot y script en `../GMG-FM-HubDatabase_DB/`. Mantener la política de asociación/no regresión y frescura de HUB-01-CACHE.

## Secuencia de implementación propuesta

1. Revisar la rama y el estado de los tres repositorios; confirmar fuentes existentes, opciones de coordinación y el contrato de disponibilidad con sus propietarios. Acordar el contrato HTTP y los archivos compartidos antes de trabajo paralelo.
2. Implementar la consulta en lote y la autorización por negocio antes de leer datos, opciones o conteos; usar caché común y distinguir `Pending`, `Partial`, `Unavailable` y antigüedad conforme a HUB-01-CACHE. No hacer llamadas remotas en la consulta de seguimiento.
3. Unir asignaciones por identidad, nombre/tipo local y ruta vigente del negocio; leer plantillas capturadas y asociar valores especiales mediante ID de asignación e ID de campo, sin usar el nombre como clave. Entregar disponibilidad explícita de resultados y valores especiales sin fuente. Aplicar filtros combinados y orden determinista antes de paginar; no truncar silenciosamente el conjunto autorizado.
4. Exponer el contrato HTTP y referencias de coordinación opacas, validadas y reautorizadas por solicitud; manejar selección explícita `all`, identidades homónimas separadas, vencimiento, caché parcial, errores y páginas. La presentación que permita distinguir opciones homónimas está pendiente en SEG03-PROJ-01. Congelar el contrato aplicable antes de integrar interfaz y backend.
5. Crear pantalla, filtros por columna, selector de estado separado, opción de retiradas, paginación, avisos CRM existentes, placeholders y navegación. No ofrecer edición, detalle ni métricas. Resultado y estado permanecen filtrables sin aviso adicional cuando falte su fuente, por SEG03-D08.
6. Agregar pruebas unitarias relevantes de seguridad, proyección, valores ausentes/no disponibles, filtros antes de paginar, cambios de ruta, reasignaciones, estados, referencias vencidas y presentación responsiva/accesible. Ejecutar los comandos y validaciones apropiados descritos en quickstart cuando se implemente.
7. Coordinar la futura integración de SEG-01 por identidad de asignación. Verificar acceso e historial reales cuando exista una fuente y se autoricen los ambientes; hasta entonces no acreditar la consulta ni preservación reales mediante dobles.

## Revisión posterior al diseño y riesgos

El diseño cubre una entrega de tabla sin proveedor real de resultados. Las instantáneas actuales conservan configuración, no evidencian valores históricos; esto se refleja como indisponibilidad y no bloquea la tabla por decisión del responsable. Las opciones de coordinación se protegen y reautorizan; el acceso a las claves y su operación deben validarse según las reglas de TI. Los filtros de resultados pueden devolver cero filas mientras la fuente no existe: es el comportamiento acordado para la versión previa a producción, con celdas «No disponible» cuando se muestran. Los tiempos y el volumen se medirán; la proyección en memoria no debe ocultar datos ni totales parciales.

La implementación inicial se verificó con pruebas unitarias, lint y compilaciones; la consulta de asignaciones se probó con EF Core InMemory, no contra SQL Server. La revisión visual quedó pendiente por el bloqueo de acceso local del navegador. No se ha validado la integración de resultados reales ni la vista contra CRM; el detalle y las cifras constan en [quickstart.md](quickstart.md).

## Seguimiento de complejidad

| Complejidad | Por qué es necesaria | Alternativa considerada | Referencia |
|-------------|----------------------|-------------------------|------------|
| Consulta global por asignación y fuente explícita no disponible | Los resultados y valores históricos no existen aún y deben distinguirse de ausencia; la tabla pagina asignaciones. | Reutilizar lista paginada de estudiantes o convertir fuentes ausentes en valores vacíos produciría resultados incorrectos. | RF-002, RF-009, RF-014; RUT-05 y SEG-01. |
| Referencia protegida para coordinación | Evita mezclar coordinaciones homónimas y revelar identificadores CRM. | Filtrar por nombre visible mezcla identidades distintas. | RF-001, RF-012, constitución III; mecanismo estándar del framework. |

No se propone excepción constitucional ni dependencia externa nueva. La implementación inicial conserva las dependencias anteriores; la solución visual para coordinaciones homónimas requiere resolver SEG03-PROJ-01. Las pruebas registradas no sustituyen las validaciones pendientes ni habilitan producción.
