# Implementation Plan: REP-02 — Seguimiento agregado por actividad

**Branch**: `OH_REP-02_Consulta_seguimiento_agregado` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: `specs/E06-consultas/REP-02/spec.md`

**Estado**: Remediaciones del análisis incorporadas; revisión de base requerida antes de implementar. Los repositorios locales se observaron limpios en `main`: frontend `2f088a9`, backend `9ef2335` y base de datos `9afc121`. SEG-03 ya existe en la base y requiere conciliar sus contratos antes de integrar REP-02. Las validaciones institucionales y las pruebas se mantienen pendientes.

## Summary

Ofrecer a Super admin y Coordinación una consulta de seguimiento agregado por actividad, ruta o sin ruta, dentro del submenú «Consultas». Filtrar por período de permanencia, ruta, tipo y coordinación, y agregar asignaciones vigentes de negocios activos autorizados según criterio y campos requeridos de la configuración capturada. Ampliar la caché de negocio con período de permanencia y cobertura explícita; reusar autorización y evaluación, mantener avisos de datos parciales/antiguos y documentar API y UI. Las actividades vigentes desvinculadas y complementarias sin vínculo con la ruta vigente se agrupan junto con las directas bajo «Sin ruta · directa» (REP-02-P01). El reporte incluye filas con ceros para actividades concretas de versiones elegibles, combina versiones por identidad de ruta y utiliza el nombre de la versión incluida con mayor número (FR-012–014).

## Technical Context

- **Lenguajes/versiones**: C#/.NET 10; TypeScript, Node >=24 <27, Next.js 16.5.3 y React 19.3.1 según `frontend/package.json` local.
- **Dependencias**: ASP.NET Core, EF Core SQL Server y `Gmg.Common.Core` 1.1.6; React/Next.js, Jest/React Testing Library y xUnit ya declarados. No añadir bibliotecas o suites E2E sin necesidad y aprobación del proyecto.
- **Almacenamiento**: Asignaciones, rutas, resultados y caché existentes. Añadir a caché período y marca de lectura en esquema mediante migración EF, diseñador, snapshot y SQL idempotente incremental en repo hermano DB; no almacenar agregados derivados. La cobertura del período se solicita para REP-02 sin bloquear los ámbitos existentes que no lo requieren; distinguir valor, vacío confirmado y lectura no acreditada conforme al contrato validado del origen.
- **Plataforma**: Navegador y API separada; acceso mediante sesión, sin escritura CRM, IA o nueva integración externa.
- **Objetivos**: Los funcionales y de usabilidad son SC-001–004 del spec; no hay SLA de respuesta o volumen aprobado que deba inventarse. Las cantidades y opciones son consistentes con los datos y cobertura utilizados.
- **Restricciones**: Toda lectura ordinaria de valores CRM usa la caché común; se autorizan actor y registros por solicitud; conservar datos viejos y advertencias de CACHE-D01. No usar datos reales sin autorización; no agregar infraestructura, despliegue ni telemetría. Las actividades sin vínculo con la ruta vigente se cuentan en «Sin ruta · directa», sin inferir su origen (REP-02-P01).
- **Escala/alcance**: Una consulta paginada, cuatro filtros y submenú extensible; no incluye REP-01, REP-03 o exportación REP-04.

## Constitution Check

**Versión revisada**: 4.3.0. Evaluación antes de investigación y tras diseño; «Bloqueado» afecta solo el comportamiento indicado.

| Tema y principio | Solución o evidencia y referencias | Antes de investigación | Después del diseño |
|------------------|------------------------------------|------------------------|--------------------|
| Alcance y trazabilidad (I) | REP-02 AC01–03, CON-06, PRO-19; [research.md](research.md), REP-02-P01. | Cumple para diseño; clasificación pendiente | Cumple en diseño: REP-02-P01 resuelta; conciliar las fuentes afectadas al integrar. |
| Datos y reglas (II) | Negocio activo, identidad, snapshots, cálculo de resultados y caché por [data-model.md](data-model.md). | Pendiente verificar atribución y período | Cumple en diseño: agrupación de asignaciones sin vínculo definida; extensión de caché y pruebas pendientes de implementación. |
| Seguridad y privacidad (III) | Sesión/rol y autorización por registro, mínimas columnas, sin datos sensibles; [reporte.md](contracts/reporte.md). | Cumple | Cumple en diseño; autorización real y datos institucionales sujetos a sus validaciones. |
| Arquitectura y límites (IV) | API en capas, EF/SQL y frontend separado; contrato versionado y cambios coordinados. | Cumple | Cumple en diseño; migración y script deben revisarse juntos. |
| HubSpot, IA y efectos externos (IV–V) | Caché común ampliada, política de cobertura y fallas; no hay escritura CRM ni IA. | Cumple | Cumple en diseño; validación CRM/TI pendiente HUB-01-D02. |
| Interfaz y accesibilidad (VI) | Submenú y tabla con patrones existentes; [interfaz.md](contracts/interfaz.md). | Cumple | Cumple en diseño, sujeto a pruebas de accesibilidad. |
| Pruebas unitarias y documentación (VII) | Casos del [quickstart.md](quickstart.md), pruebas xUnit/Jest, conciliación documental. | Cumple | Cumple en diseño; ejecución pendiente al implementar. |

No se solicita excepción constitucional. REP-02-P01 quedó resuelta y las puertas afectadas se reevaluaron. La validación institucional y las pruebas no se presumen realizadas.

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o conflicto | Responsable | Impacto técnico y trabajo bloqueado | Trabajo independiente | Condición de desbloqueo | Estado / resolución |
|-------------|----------------------|-------------|--------------------------------------|-----------------------|-------------------------|---------------------|
| REP-02-P01 / RUT-03 RF-016/019 y REP-02-D01 | Las actividades vigentes complementarias y desvinculadas sin vínculo a ruta vigente se agrupan con las directas en «Sin ruta · directa». | Responsable de producto | Calcular pertenencia por vínculo vigente, sin inferir origen ni duplicar asignaciones. | Desarrollar y probar agrupación, seguridad, caché y UI con datos sintéticos. | Conciliar documentación afectada y probar reemplazo, desvinculación y nueva vinculación. | Resuelto por el responsable durante esta conversación. |
| REP-02-C01 / Clarifications, FR-012–014 | Incluir actividades concretas aunque sus conteos sean cero; incluir versiones activas y versiones inactivas con ruta vigente de un negocio activo; combinar versiones por ruta y actividad y usar el nombre de mayor versión incluida. | Responsable de producto | Formar el universo de filas desde catálogo y asignaciones; aplicar filtros de negocio a conteos, no eliminar filas en cero; evitar duplicados. | Diseñar la unión y probar versiones, nombres, filtros y estados de caché. | Implementar y validar con datos sintéticos; conciliar reglas del proyecto al integrar. | Resuelto mediante cinco aclaraciones de esta sesión. |
| REP-02-D01–D03 / spec | Definidos conteos, período/solo activos y acceso a todas las carteras de ambos roles. | Responsable de producto | Fijan cálculos, alcance y permisos. | Diseñar con esos criterios. | Pruebas y coordinación de reglas. | Resuelto en la especificación. |
| HUB-01-D02 / HUB-01-CACHE / INT-01A | Validar acceso real a datos CRM y uso de período; el campo no existe actualmente en la caché. | TI y administración CRM (propuestos) | No habilitar datos reales sin validación ni omitir caché. | Extender cadena y probar con datos sintéticos. | Validar propiedad, permisos, disponibilidad y datos reales institucionalmente. | Dependencia pendiente. |
| RUT-03 / SEG-01–02 / HUB-01-CACHE | El diseño utiliza vínculos, snapshots, evaluación, autorización y caché. La inspección más reciente encontró los tres repositorios limpios en `main` e incluyó SEG-03; la referencia previa a cambios no confirmados de SEG-04 ya no describe esa base. | Equipos responsables | Fijar revisiones integradas antes de desarrollar y coordinar archivos compartidos; no inferir que los cambios actuales estén en otra rama. | Contratos y pruebas aisladas. | Base integrada e interfaces verificadas; pruebas de integración y concurrencia donde correspondan. | Dependencia técnica. |
| Migración EF y SQL / repositorio DB | Añadir período y cobertura sin reinterpretar caché anterior. | Equipo de backend y base de datos; TI para ambientes compartidos | Coordinar snapshot y script incremental; no modificar migraciones ya aplicadas. | Diseño, generación y revisión sin aplicación. | Base descartable autorizada y revisión del cambio; TI para ambientes compartidos. | Pendiente de implementación. |

## Cambio de base detectado antes de implementar

En el backend actual, `Hub.Business/ActivityTracking/IActivityTrackingQuery.cs` expone identificadores de asignación, estudiante y versión de ruta, pero no la identidad de actividad ni la de ruta padre necesarias para REP-02. Además, `ActivityTrackingResultsProjection.cs` convierte `CriterionState = passed` en `approved` sin usar `WouldComplete`; REP-02 exige además todos los campos requeridos. SEG-03 presenta la ruta vigente del negocio, mientras REP-02 atribuye únicamente por vínculo vigente de actividad. No reutilizar esos DTO o estados como si fueran equivalentes: verificar reutilización segura de componentes comunes y añadir pruebas de estos tres casos antes de implementar la integración. Las referencias de coordinación de SEG-03 son opacas y ligadas al actor; revisar compatibilidad del contrato de REP-02 sin exponer identificadores CRM. Este cambio de base modifica los supuestos y pruebas del plan; requiere revisión del candidato antes de ejecutar código.

## Project Structure

### Documentation (this feature)

```text
specs/E06-consultas/REP-02/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/reporte.md
├── contracts/interfaz.md
└── tasks.md  # fase posterior; no crear durante plan
```

### Source Code (repository root)

```text
../GMG-FM-BackEndHub_APP/backend/
├── src/Hub.Api/Controllers/ActivityTrackingReportController.cs  # nuevo, HTTP
├── src/Hub.Api/Students/HubSpotProfileClient.cs                 # coordinar ampliación CRM
├── src/Hub.Api/Program.cs                                       # registro compartido
├── src/Hub.Business/Reports/                                    # nuevo: contratos y caso de uso
├── src/Hub.Business/Students/StudentContracts.cs                # proyección compartida
├── src/Hub.Business/Students/StudentCacheRefreshEngine.cs       # refresco compartido
├── src/Hub.Business/Students/StudentCacheService.cs             # cobertura de período y fallas
├── src/Hub.Business/ActivityResults/ActivityResultEvaluator.cs  # reutilizar; coordinar si cambia
├── src/Hub.Models/Students/StudentCrmCacheRecord.cs               # valor y cobertura
├── src/Hub.Repositories/Reports/                                # nueva consulta
├── src/Hub.Repositories/Persistence/HubDbContext.cs              # configuración compartida
└── tests/Hub.UnitTests/{Reports,Students}/                      # pruebas

frontend/
├── src/shared/components/session-navigation/session-navigation.tsx  # submenú compartido
├── src/shared/components/session-navigation/session-navigation.test.tsx
├── src/app/shared/queries/activity-tracking/page.tsx                # página nueva
├── src/app/shared/queries/activity-tracking/                         # pantalla, cliente, estilos y pruebas
└── src/shared/utils/api-client/api-client.ts                         # reutilizar

../GMG-FM-HubDatabase_DB/
├── Migraciones/                 # nueva migración, diseñador y snapshot
└── <siguiente>-rep-02-cache-periodo.sql  # SQL idempotente nuevo
```

**Structure Decision**: Nombres de nuevos archivos son propuesta de diseño; acordar DTO HTTP, filtros, estados y permisos antes de paralelizar. Un responsable por archivo compartido (`Program.cs`, caché, `HubDbContext.cs`, snapshot y navegación) y coordinación con SEG-04 y equipo DB. No crear `src/features` ni pasar lógica a controladores o componentes. Leer `frontend/AGENTS.md` y guía Next.js local al implementar.

## Coordinación de archivos compartidos

Responsable único de integración durante esta implementación: implementador de REP-02 en la sesión actual. Coordina contratos HTTP y DTO, caché, navegación, HubDbContext, Program.cs y snapshot EF; los cambios en archivos transversales se realizan secuencialmente. La revisión con responsables de los repositorios afectados y las validaciones institucionales continúan pendientes.

## Fases de implementación previstas

1. Conciliar la decisión REP-02-P01 en fuentes de reglas y especificaciones afectadas. Acordar contrato HTTP/UI, semántica de parcialidad y revisión integrada de dependencias; no crear tareas en esta fase.
2. Extender lectura CRM y cadena de caché con cobertura de período, migración y SQL equivalente; pruebas de preexistentes, vacíos, concurrencia y errores sin acceso real.
3. Construir el universo de filas desde actividades concretas de versiones elegibles y actividades efectivamente vinculadas, unir conteos autorizados por identidad de ruta/actividad, incluir ceros, seleccionar nombre por mayor versión elegible y aplicar filtros y paginación como define el contrato. Implementar evaluación y pruebas unitarias; rechazar datos inconsistentes o señalar explícitamente parcialidad.
4. Implementar desde el MVP el submenú, pantalla y paginación funcional, incluyendo vacío sin páginas; ofrecer en OpenAPI solo los parámetros disponibles. Agregar filtros en US2 y ejecutar sus pruebas con accesibilidad y avisos de estado.
5. Ejecutar los comandos y escenarios de [quickstart.md](quickstart.md), revisar documentación y fuentes y registrar evidencia efectiva. La creación de `tasks.md` corresponde a una fase posterior.

## Complexity Tracking

| Complejidad | Por qué se requiere | Alternativa descartada | Referencia |
|-------------|---------------------|-------------------------|------------|
| Marca de cobertura del período | Diferenciar caché previa al nuevo campo de una lectura exitosa con valor vacío. | Un nulo por defecto haría que el reporte excluya datos sin advertir. | EST-05, INT-01A, CACHE-D01. |
| Agregación por vínculo y snapshot | Evita contar historia, duplicar unidades y cambiar resultados al editar el catálogo. | Repetir conteos por ruta o usar configuraciones actuales cambia el significado. | RUT-03, SEG-03, PRO-19. |

No se ha ejecutado implementación, migración ni pruebas de aceptación durante la planificación.


## Estado de ejecución y límites

Las ramas locales de los tres repositorios contienen la implementación de REP-02 y los artefactos Spec Kit. La API registra el reporte; ActivityTrackingReport:Enabled permanece falso por defecto, con una excepción habilitada en User Secrets para este usuario de Development a solicitud del usuario. El script 022 de Rep02CachePeriod se aplicó una vez a HubFM en .\SQLEXPRESS y se verificaron sus columnas e historial. La API local se recompiló y reinició para cargar esta versión; la aplicación HTTPS también se reinició. La evidencia automatizada y los pendientes se detallan en quickstart.md y tasks.md. Siguen pendientes las comprobaciones con SQL descartable autorizado, la revisión visual y de teclado, SC-004 con participantes y la validación institucional HUB-01-D02. No se ha hecho despliegue ni merge.
