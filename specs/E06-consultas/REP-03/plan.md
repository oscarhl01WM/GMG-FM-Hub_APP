# Implementation Plan: REP-03 — Consulta de resultados por estudiante y actividad

**Branch Git observada**: `OH_REP-03_Consulta_resultados_estudiante` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: `specs/E06-consultas/REP-03/spec.md`. La carpeta de la feature es independiente del nombre de la rama Git. Base revisada al iniciar: frontend `fb80275` con los artefactos y reglas de REP-03 de esta sesión; backend `7fbfc91` y DB `bd5907c`, ambos limpios; las tres ramas Git son `OH_REP-03_Consulta_resultados_estudiante`. Contratos y propiedad de archivos fijados en esta carpeta antes de integrar.

## Summary

Crear en «Consultas» un reporte individual de solo lectura, visualmente basado en SEG-03. Consultar asignaciones vigentes autorizadas de negocios activos e históricos, inicialmente filtrando Activo, con período de permanencia, estado del negocio y ruta vigente. El contrato propio distingue evaluación del criterio, completitud de captura y actividad completada, usa resultados y campos del snapshot por asignación, e informa fallos y datos parciales. El backend amplía la cobertura de caché para históricos y proyecta valores de campos especiales; la consulta está disponible sin una opción de habilitación manual; la interfaz no ofrece acciones operativas ni exportación. Detalles: [investigación](research.md), [modelo](data-model.md), [API](contracts/reporte.md) e [interfaz](contracts/interfaz.md).

## Technical Context

- **Lenguajes/versiones:** C#/.NET 10, TypeScript 6 y Node >=24 <27; Next.js 16.5.3 y React 19.3.1 según el repositorio.
- **Dependencias:** ASP.NET Core, EF Core SQL Server, `Gmg.Common.Core` 1.1.6, React/Next.js; xUnit y Jest/React Testing Library. No se añaden servicios ni dependencias por defecto.
- **Almacenamiento:** SQL Server y caché común existentes; `StudentCrmCacheRecord` ya contempla período y cobertura. Nuevo ámbito de lectura lógico para todos los estados de REP-03, sin alterar REP-02. La verificación de T007/T008 confirma que ya existen período, cobertura, contacto y propietario en la caché y su refresco; el nuevo ámbito no requiere migración ni modificación de esquema.
- **Plataforma y tipo:** aplicación web y API separada; lectura de datos CRM desde caché y de resultados locales mediante fuentes autorizadas. Sin escritura CRM, IA, despliegue ni telemetría nueva.
- **Rendimiento:** SC-005: 95 % de primeras páginas en menos de 5 segundos para hasta 1.000 filas elegibles, con datos sintéticos y condiciones de prueba documentadas. La autorización y proyección deben hacerse por lote sin paginar negocios antes de formar filas; medir consulta, memoria y número de solicitudes sin límite silencioso. Respetar orden de bloqueo y guardias de evidencia existentes al optimizar; no desactivar protección para cumplir el objetivo.
- **Alcance:** consulta individual, filtros de estado, período, ruta, actividad y coordinación, 10/25/50 filas, condiciones de captura y errores; no cubre REP-01/02/04, historial de notas, escritura, operaciones masivas ni métricas.
- **Restricciones:** autorización por registro antes de datos y opciones; ámbito SoyCambio y reglas de archivados; snapshots por asignación; distinguir datos faltantes y no disponibles; no datos reales sin autorización. Preservar contratos de seguimiento y agregado.

## Constitution Check

**Versión revisada**: 4.3.0. Las comprobaciones son sobre el diseño; la ejecución de pruebas y validaciones institucionales aún no ocurrió.

| Tema y principio | Solución o evidencia y referencias | Antes de investigación | Después del diseño |
|------------------|------------------------------------|------------------------|--------------------|
| Alcance y trazabilidad (I) | REP-03-AC01–04, CON-07/09; decisiones del responsable en [spec.md](spec.md); REP-04 fuera. | Cumple | Cumple en diseño; ruta, población y filtro inicial trazados. |
| Datos y reglas de negocio (II) | [data-model.md](data-model.md); identidad negocio/asignación, snapshots, evaluador y período; caché histórica aislada de REP-02. | Cumple sujeto a verificación de fuentes | Cumple en diseño; nuevas proyecciones y cobertura requieren pruebas. |
| Seguridad y privacidad (III) | [reporte.md](contracts/reporte.md): sesión, roles, permisos por registro, opciones/total autorizados, no-store y datos sintéticos. | Cumple | Cumple en diseño; HUB-01-D02 aprobada por el responsable. |
| Arquitectura y límites (IV) | API/Business/Repositories, consulta propia y frontend separado; esquema existente salvo evidencia de cambio coordinado. | Cumple | Cumple en diseño; no se aprueba excepción ni mutación de datos de negocio; la caché conserva sus refrescos técnicos autorizados. |
| HubSpot, IA y efectos externos (IV–V) | Caché para lecturas CRM; no escritura, IA ni llamadas directas desde consulta. | Cumple | Cumple en diseño; validación de fuente real sigue pendiente. |
| Interfaz y accesibilidad (VI) | [interfaz.md](contracts/interfaz.md), navegación, etiquetas, teclado, estados y ancho reducido. | Cumple | Cumple en diseño; probar con teclado y condiciones de ancho. |
| Pruebas y documentación (VII) | [quickstart.md](quickstart.md), unitarias de fuentes, reglas, caché, autorización y UI. | Cumple | Cumple en diseño; ejecución corresponde a implementación. |

No hay excepción constitucional propuesta. Las puertas institucionales y técnicas siguientes no impiden planificar el trabajo independiente; bloquean exclusivamente las activaciones o comportamientos identificados.

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o conflicto | Responsable | Impacto técnico y trabajo bloqueado | Trabajo independiente | Condición de desbloqueo | Estado / resolución |
|-------------|----------------------|-------------|--------------------------------------|-----------------------|-------------------------|---------------------|
| REP03-D01 / CON-09 | Período de permanencia; activos e históricos; asignaciones retiradas excluidas. | Responsable del Hub | Define FR-002/007 y pruebas; no inferir período de ruta. | Diseño e implementación sintética. | No requiere otra decisión para ese alcance. | Resuelta en [spec.md](spec.md). |
| REP03-CACHE-01 / `StudentCacheService` | `Report` solo garantiza período y propietario para activos y no requiere contacto. | Equipos de caché y REP-03 | Sin cobertura para históricos no se debe presentar período, contacto o coordinación como completos. | Nuevo ámbito con estados y pruebas sintéticas; preservar consumidores. | Cobertura, frescura, asociación y fallas verificadas para todos los estados; no modificar el ámbito actual de forma regresiva. | Dependencia técnica; solución propuesta en investigación. |
| REP03-RESULT-01 / `SqlActivityTrackingResultsSource` | SEG-03 no proyecta valores de campos especiales ni captura completa. | Equipos de resultados y REP-03 | Impide entregar FR-004/005 solo reutilizando SEG-03; no tratar la fuente vacía como dato faltante. | Implementar lectura por IDs y snapshot, preservando guardia y comportamiento existente. | Integración de valores y pruebas de evidencia, parciales, datos inválidos y completitud. | Dependencia técnica, sin nueva decisión de negocio. |
| HUB-01-D02 / constitución | Lectura CRM, propiedad y asociaciones. | Responsable del Hub; TI y administración CRM para las verificaciones | Decisión aprobada; REP-03 no depende de una habilitación manual. | La consulta está disponible con los controles de autorización existentes. | Comprobación técnica de propiedad, permisos, alcance y operación pendiente de ejecución, sin bloquear la habilitación por esta decisión. | Aprobada por el responsable el 2026-12-30. |
| REP03-D02 / SEG03-PROJ-01 | Coordinaciones homónimas en REP-03: mostrar ambas opciones seleccionables con igual etiqueta, sin agrupar identidades. | Responsable del Hub | Las referencias protegidas deben ser diferentes y cada selección filtrar solo su coordinación; no exponer IDs CRM. | Diseñar, implementar y probar el filtro y las demás funciones. | Decisión de REP-03 aprobada; no requiere atributo adicional. | Resuelta para REP-03 el 2026-12-30; la desambiguación visual transversal de otras pantallas sigue pendiente. |
| Estado histórico indistinguible / aclaración REP-03 | Negocios de la misma persona pueden compartir período y estado. | Responsable del Hub | Dos filas pueden ser visualmente iguales en esos atributos; no mezclar resultados ni añadir identificador visible contrario a la elección. | Conservar claves de asignación independientes y probar coincidencias. | Si se desea resolver la ambigüedad visual, nueva decisión funcional. | Limitación registrada en especificación; la elección del responsable no añade identificador visible. |

## Project Structure

### Documentation (this feature)

`specs/E06-consultas/REP-03/`: `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/reporte.md`, `contracts/interfaz.md` y `quickstart.md`. `tasks.md` corresponde a la fase posterior.

### Source Code (repository root)

- **Frontend nuevo:** `frontend/src/app/shared/queries/student-activity-results/{page.tsx,student-activity-results-screen.tsx,student-activity-results-client.ts,student-activity-results.module.css}` y pruebas junto a estos archivos.
- **Navegación compartida:** `frontend/src/shared/components/session-navigation/session-navigation.tsx` y `session-navigation.test.tsx`. Coordinar cambios con REP-02 y no alterar la ruta existente.
- **Backend nuevo:** `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentActivityResultsReportController.cs`; `Hub.Business/Reports/StudentActivityResultsReport{Contracts,Service}.cs` y proyección propia; `Hub.Repositories/Reports/StudentActivityResultsReportQuery.cs`. Registrar servicios en `Hub.Api/Program.cs` tras acordar contrato.
- **Backend compartido a coordinar:** `Hub.Business/Students/StudentCacheService.cs` (nuevo ámbito y reglas de cobertura); posibles ajustes de repositorio/caché y pruebas `Students/StudentCacheScopeTests.cs`; fuentes de `Hub.Business/ActivityTracking/`, `Hub.Repositories/ActivityTracking/SqlActivityTrackingResultsSource.cs` y `Hub.Business/ActivityResults/` para extracción común sin regresiones. Reutilizar `ActivityResultEvaluator` y protección de sincronización, preservando orden de bloqueo de escritores. No modificar migraciones existentes.
- **Pruebas backend:** nuevas pruebas bajo `backend/tests/Hub.UnitTests/Reports/`, junto con pruebas existentes de `ActivityTracking/` y `Students/`. Cubrir el contrato y validación de permisos, snapshots, caché y guardia.
- **DB si fuera necesaria:** `../GMG-FM-HubDatabase_DB/` con migración EF, metadatos, snapshot y script SQL idempotente incremental en una modificación coordinada; no se anticipa cambio de esquema.

**Structure Decision:** contrato HTTP y fuentes fijados en esta carpeta antes de trabajo paralelo. El backend es propietario de la proyección y contrato; el frontend de página y presentación; cualquier cambio a caché, navegación, registro de servicios o evaluador compartido se coordina y verifica contra consumidores existentes. Revisar la base efectiva de las tres ramas antes de implementar.

## Complexity Tracking

No se propone una excepción constitucional. Una proyección de reporte separada y un ámbito de caché adicional son necesarios porque SEG-03 y REP-02 tienen granos, datos y coberturas distintos; extenderlos sin preservar sus contratos introduciría regresiones. Reutilizar evaluadores, autorización y caché existentes evita duplicar reglas.
