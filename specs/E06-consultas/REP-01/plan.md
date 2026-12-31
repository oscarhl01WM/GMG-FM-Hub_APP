# Implementation Plan: REP-01 — Consulta de avance de ruta

**Branch**: `main` (rama Git actual; funcionalidad activa `REP-01`) | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: especificación [REP-01](spec.md) y su aclaración sobre los dos filtros de estado.

## Summary

Crear una consulta individual de solo lectura, disponible sin configuración manual de activación, dentro de Consultas, con una fila por negocio autorizado, presentación basada en Estudiantes y filtros coherentes con REP-03. Un servicio de reporte propio construirá el universo autorizado desde directorio y caché histórica, usará por lote la fuente existente de RUT-06 para ruta, avance y estado, aplicará filtros antes de paginar y expondrá un contrato independiente. Ver [investigación](research.md), [modelo](data-model.md), [HTTP](contracts/reporte.md) e [interfaz](contracts/interfaz.md).

## Technical Context

**Language/Version**: TypeScript / Node.js 24; C# / .NET 10.

**Primary Dependencies**: Next.js 16, React 19, ASP.NET Core, Entity Framework Core y Gmg.Common.Core 1.1.6; servicios, evaluadores y autorización existentes.

**Storage**: SQL Server y caché CRM compartida existentes. Sin cambio de esquema previsto; si investigación de implementación demuestra necesidad de cambio, seguir flujo constitucional de migración y script coordinados.

**Testing**: Jest y React Testing Library para interfaz; xUnit para lógica y controladores. SQL Server de pruebas para lectura, bloqueos y concurrencia. Guía en [quickstart.md](quickstart.md).

**Target Platform**: navegador y API separada.

**Project Type**: consulta web de lectura.

**Performance Goals**: SC-005: 95 % de primeras páginas en menos de 5 s con hasta 1.000 negocios elegibles, condiciones documentadas; medir sin eludir permisos, guardias ni lectura consistente.

**Constraints**: autorización de acción y registro previa a opciones y resultados; caché común; pipeline SoyCambio; sin resultados individuales ni operaciones de negocio; no agregar despliegue, contenedores o telemetría. Preservar transacción, orden de bloqueo, guardia y evidencia de RUT-06.

**Scale/Scope**: una fila por negocio, incluso sin ruta; filtros por estado de negocio, permanencia, ruta, coordinación y estado de seguimiento, más paginación. No REP-04 ni cambios en Estudiantes o reglas de cálculo.

## Constitution Check

**Versión de la constitución revisada**: 4.3.0. Los bloqueos indicados afectan habilitación o comportamiento específico, no impiden diseñar y verificar componentes independientes.

| Tema y principio | Solución o evidencia y referencias | Antes de investigación | Después del diseño |
|------------------|------------------------------------|------------------------|--------------------|
| Alcance y trazabilidad (I) | REP-01, CON-05, CON-09 y [spec](spec.md); REP-04 y buzones fuera. REP01-D02 aplica la consistencia solicitada con REP-03 y la regla de archivados de HUB-01. | Cumple | Cumple |
| Datos y reglas de negocio (II) | Negocio como identidad, permanencia, ruta vigente e indicadores RUT-06; sin recalcular ni alterar historial. [modelo](data-model.md), RUT06-D03 / PRO-16. | Cumple para diseño; integración pendiente | Cumple para diseño; Bloqueado para habilitación afectada por conciliación RUT06-D03 / PRO-16 |
| Seguridad, permisos y privacidad (III) | `ReportAuthorization` antes de filas, opciones y totales; fuente vuelve a autorizar y revalidar sesión; no exponer notas, datos no autorizados ni secretos. [HTTP](contracts/reporte.md). | Cumple para diseño | Cumple para diseño; validación institucional de seguridad pendiente |
| Arquitectura y límites (IV) | API, Business, Repositories y frontend separados; contrato propio; persistencia existente; no se propone migración. | Cumple | Cumple |
| HubSpot, IA y efectos externos (IV–V) | Caché `IndividualResults` y política CACHE-D01; sin escritura CRM ni IA. Efectos de refresco técnico siguen la política vigente. | Cumple | Cumple; cobertura real sujeta a validación |
| Interfaz y accesibilidad (VI) | Tabla de lectura, controles identificados, teclado, texto y color, adaptación móvil y estados claros. [interfaz](contracts/interfaz.md). | Cumple | Cumple para diseño; validación accesible pendiente |
| Pruebas unitarias y documentación (VII) | Guía de pruebas unitarias, fallas, permisos y concurrencia con datos sintéticos; no se declara ejecutada. [quickstart](quickstart.md). | Cumple para diseño | Cumple para diseño; ejecución pendiente de implementación |

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o conflicto | Responsable | Impacto técnico y trabajo bloqueado | Trabajo independiente | Condición de desbloqueo | Estado / resolución |
|-------------|----------------------|-------------|--------------------------------------|-----------------------|-------------------------|---------------------|
| REP01-D01 / CON-09 / solicitud | Período es permanencia. | Responsable funcional | Filtrado y opciones usan atributo del negocio, sin período de ruta. | Diseño y pruebas sintéticas. | Ninguna adicional para diseño. | Resuelta en spec. |
| REP01-D02 / CON-09 / REP-03 | Se interpreta consistencia como Activo inicial e históricos seleccionables. | Responsable funcional | Plan y contrato usan dicha población; una decisión distinta cambiaría cobertura y pruebas. | Diseño y pruebas aisladas con datos sintéticos. | Consistencia con REP-03 solicitada por el responsable. | Activos por defecto e históricos no archivados seleccionables; archivados excluidos conforme a HUB-01. |
| RUT06-D03 / PRO-16 / SEG-01 y RUT-06 | Conciliación entre aprobación, campos de sincronización y consumidores. | Equipos de seguimiento y reportes; responsable funcional | Afecta integración y habilitación de indicadores con datos reales. | Interfaz, contratos y pruebas sintéticas con reglas RUT-06. | Conciliación de contratos y validación de integración. | Pendiente heredada; no se redefine aquí. |
| REP01-INT-01 / RUT-06 y caché | Verificar cobertura histórica de `IndividualResults`, correspondencia identidad-caché y capacidad de `IRouteProgressSource` para los candidatos autorizados. | Equipos de caché, autorizaciones y rutas | Falta de cobertura o permisos impide presentar resultados completos o habilitar datos reales. | Contratos y pruebas de proyección sintéticas. | Evidencia con estados, fallas, revocaciones y cobertura autorizada. | Dependencia técnica de implementación. |
| REP01-PERF-01 / SC-005 | Fuente existente toma bloqueos por negocio y consulta evidencia por asignación. | Equipos backend y datos | Puede impedir meta de 1.000 negocios o generar contención; no desactivar controles. | Pantalla y pruebas de lógica independientes. | Medición y, si falla, optimización validada conservando bloqueo, guardias y permisos. | Pendiente de medición. |

## Project Structure

### Documentation (this feature)

```text
specs/E06-consultas/REP-01/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   ├── reporte.md
│   └── interfaz.md
└── quickstart.md
```

`tasks.md` se genera en la siguiente fase, no en este plan.

### Source Code (repository root)

Los siguientes archivos nuevos son el destino propuesto; los existentes son puntos de integración y deben coordinarse antes de editarlos.

```text
../GMG-FM-BackEndHub_APP/backend/
├── src/Hub.Api/Controllers/StudentRouteProgressReportController.cs     [nuevo]
├── src/Hub.Api/Program.cs                                              [registro compartido]
├── src/Hub.Business/Reports/StudentRouteProgressReportService.cs        [nuevo]
├── src/Hub.Business/Reports/StudentRouteProgressReportContracts.cs      [nuevo]
├── src/Hub.Business/Reports/ReportAuthorization.cs                      [reutilizar]
├── src/Hub.Business/Students/StudentCacheService.cs                      [reutilizar; cambio solo si se demuestra necesario]
├── src/Hub.Business/RouteAssignments/RouteProgressSource.cs              [contrato existente]
├── src/Hub.Repositories/RouteAssignments/SqlRouteProgressSource.cs       [reutilizar; optimización coordinada solo si se justifica]
└── tests/Hub.UnitTests/                                                  [pruebas nuevas de reporte]

frontend/
├── src/app/shared/queries/student-route-progress/
│   ├── page.tsx                                                         [nuevo]
│   ├── student-route-progress-screen.tsx                                [nuevo]
│   ├── student-route-progress-client.ts                                 [nuevo]
│   └── student-route-progress.module.css                                [nuevo]
├── src/shared/components/session-navigation/session-navigation.tsx       [agregar opción]
├── src/shared/components/session-navigation/session-navigation.test.tsx  [regresión]
└── src/app/shared/students/students-list.tsx                            [referencia visual y de indicadores]

../GMG-FM-HubDatabase_DB/                                                [sin cambios previstos]
```

**Structure Decision**: contratos de [reporte](contracts/reporte.md) e [interfaz](contracts/interfaz.md) son el punto de coordinación previo a implementación. Backend es propietario del servicio, autorización y registro; frontend de página y menú. Cualquier extracción de presentación compartida o modificación de caché, fuente de progreso, registro o esquema exige coordinar consumidores y pruebas de regresión antes de editar. No paginar el universo antes de autorización y filtros.

## Complexity Tracking

| Complexity or approved exception | Why Needed | Simpler Alternative Rejected Because | Approval / Reference |
|----------------------------------|------------|--------------------------------------|----------------------|
| Contrato de consulta separado | Maneja período, históricos, identidad de coordinación y estado de seguimiento sin cambiar Estudiantes. | `GET /students` tiene paginación, coordinación y estados distintos. | FR-005–FR-009; [research](research.md). |
| Lectura consistente de indicadores antes de paginar | El estado de seguimiento participa en el filtro; se conservan guardias y autorización. | Leer solo una página produce filtros y totales incorrectos. | RUT-06 y FR-006/FR-010; medir REP01-PERF-01. |

No se propone ninguna excepción a la constitución.
