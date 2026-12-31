---
description: "Tareas de implementación para REP-01"
---

# Tasks: REP-01 — Consulta de avance de ruta

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contrato HTTP](contracts/reporte.md), [interfaz](contracts/interfaz.md) y [quickstart.md](quickstart.md).

**Pruebas**: la especificación y la constitución exigen pruebas unitarias de comportamiento, errores y límites con datos sintéticos. Escribir las pruebas de cada historia antes de la implementación correspondiente y comprobar que detectan el comportamiento faltante. Las validaciones de concurrencia usan SQL Server de pruebas y no seleccionan una herramienta general nueva de integración o extremo a extremo.

**Formato**: `[P]` identifica trabajo simultáneo sobre archivos distintos y sin dependencias incompletas dentro de la etapa indicada; `[USn]` identifica la historia.

**Rutas**: las rutas de frontend son relativas a `GMG-FM-Hub_APP`; las de backend son relativas al repositorio hermano `../GMG-FM-BackEndHub_APP`. Todas las referencias de campos apuntan a [data-model.md, referencias canónicas](data-model.md#referencias-canónicas-de-campos-para-implementación).

## Phase 1: Setup

**Objetivo**: preparar decisiones de integración y propiedad de archivos, sin cambiar dependencias ni crear proyectos.

- [X] T001 Revisar requisitos, rutas y contratos de REP-01 y registrar en `specs/E06-consultas/REP-01/quickstart.md` las precondiciones concretas de ambiente de pruebas y la propiedad de archivos compartidos de `specs/E06-consultas/REP-01/plan.md`.
- [X] T002 Documentar en `specs/E06-consultas/REP-01/spec.md` y `specs/E06-consultas/REP-01/plan.md` la consistencia solicitada con REP-03 y la exclusión ya decidida de archivados en HUB-01.

## Phase 2: Foundational

**Objetivo**: fijar contratos, acceso seguro y fuentes antes de cualquier historia. No exponer un endpoint o datos desprotegidos.

- [X] T003 [P] Verificar que `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheService.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/StudentCrmCacheRecord.cs` ofrecen cobertura `IndividualResults` para estados, contacto, permanencia y propietario; documentar evidencia y faltantes en `specs/E06-consultas/REP-01/quickstart.md`.
- [X] T004 [P] Revisar la capacidad por lote, reautorización, sesión, guardia y bloqueo de `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/SqlRouteProgressSource.cs` contra `specs/E06-consultas/REP-01/research.md`; registrar dependencias y plan de evidencia en `specs/E06-consultas/REP-01/contracts/reporte.md`, sin modificar su semántica.
- [X] T005 Definir DTO de solicitud y respuesta en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentRouteProgressReportContracts.cs` y alinear `specs/E06-consultas/REP-01/contracts/reporte.md`; implementar las restricciones de [data-model.md](data-model.md#referencias-canónicas-de-campos-para-implementación) para `ReportQuery.businessState`, `ReportQuery.period`, `ReportQuery.coordination`, `ReportQuery.route`, `ReportQuery.trackingStatus`, `ReportQuery.page` y `ReportQuery.pageSize`.
- [X] T006 Definir en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentRouteProgressReportContracts.cs` la representación y nulabilidad canónicas de [data-model.md](data-model.md#referencias-canónicas-de-campos-para-implementación) para `FieldValue.state`, `FieldValue.value`, `CurrentRoute.status`, `CurrentRoute.versionId`, `CurrentRoute.versionNumber`, `RouteProgress.status`, `RouteProgress.completed`, `RouteProgress.total`, `RouteProgress.percentage` y `RouteSummary.trackingStatus`.
- [X] T006A Crear primero pruebas del límite de autorización por acción y negocio en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentRouteProgressAuthorizationTests.cs`: rechazar permisos denegados o no verificables antes de leer caché o datos.
- [X] T007 Establecer en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentRouteProgressReportService.cs` el límite seguro común: autorizar acción y negocios con `ReportAuthorization` antes de caché, opciones, proyecciones y totales; reusar la fuente de avance que revalida sesión y permisos, fallar cerrado ante autorización no verificable y conservar guardias de RUT-06. Ninguna ruta accesible omite este paso.

**Checkpoint**: contratos acordados y control seguro común listo; las pruebas independientes usan datos sintéticos y permisos explícitos.

## Phase 3: User Story 1 — Consultar la situación y avance (P1)

**Objetivo**: visualizar por negocio autorizado la ruta y sus indicadores en una consulta de solo lectura.

**Prueba independiente**: con negocios sintéticos con ruta, sin ruta y con fuente no disponible, contrastar cada fila con RUT-06, incluir dos negocios del mismo contacto y comprobar que no aparecen operaciones ni resultados individuales.

### Pruebas unitarias

- [X] T008 [P] [US1] Crear pruebas en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentRouteProgressReportServiceTests.cs` para identidad por negocio, ausencia de ruta, ruta sin unidades, fuente indisponible, caché y proyección de indicadores sin notas.
- [X] T009 [P] [US1] Crear pruebas en `frontend/src/app/shared/queries/student-route-progress/student-route-progress-screen.test.tsx` para tabla, valores de avance, etiquetas accesibles, ausencia de controles operativos y filas del mismo contacto.
- [X] T010 [P] [US1] Crear pruebas del controlador en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentRouteProgressReportControllerTests.cs` para contrato de lectura, carga 202 y errores 401/403/503 sin exponer detalles.

### Implementación

- [X] T011 [US1] Implementar universo y proyección en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentRouteProgressReportService.cs`, con una fila por negocio autorizado, sin depender de asignaciones; aplicar [data-model.md](data-model.md#referencias-canónicas-de-campos-para-implementación) a `StudentIdentity.Id`, `StudentCrmCacheRecord.Pipeline`, `StudentCrmCacheRecord.Archived`, `StudentCrmCacheRecord.State`, `StudentCrmCacheRecord.Period` y `StudentCrmCacheRecord.CoordinatorId`, respetando identidad de caché y estados válidos.
- [X] T012 [US1] Integrar `IRouteProgressSource.ReadAsync` en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentRouteProgressReportService.cs`; proyectar los campos canónicos `CurrentRoute.status`, `CurrentRoute.versionId`, `CurrentRoute.versionNumber`, `RouteProgress.status`, `RouteProgress.completed`, `RouteProgress.total`, `RouteProgress.percentage` y `RouteSummary.trackingStatus` de [data-model.md](data-model.md#referencias-canónicas-de-campos-para-implementación), sin duplicar cálculo ni suprimir guardias.
- [X] T013 [US1] Exponer `GET /api/v1/reports/student-route-progress` y errores sanitizados en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentRouteProgressReportController.cs`; registrar el servicio en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` conforme a `specs/E06-consultas/REP-01/contracts/reporte.md`.
- [X] T014 [P] [US1] Crear el cliente tipado y tratamiento de carga y fallos en `frontend/src/app/shared/queries/student-route-progress/student-route-progress-client.ts` según `specs/E06-consultas/REP-01/contracts/reporte.md`.
- [X] T015 [P] [US1] Crear estilos de tabla accesible y responsiva en `frontend/src/app/shared/queries/student-route-progress/student-route-progress.module.css`, tomando como referencia visual `frontend/src/app/shared/students/students.module.css`.
- [X] T016 [US1] Crear la tabla de lectura en `frontend/src/app/shared/queries/student-route-progress/student-route-progress-screen.tsx`, usando cliente y estilos de T014–T015 y las representaciones de [data-model.md](data-model.md#referencias-canónicas-de-campos-para-implementación) para `FieldValue.state`, `CurrentRoute.status`, `RouteProgress.status`, `RouteProgress.completed`, `RouteProgress.total`, `RouteProgress.percentage` y `RouteSummary.trackingStatus`; usar texto, color y aproximación accesible.
- [X] T017 [US1] Añadir sin configuración manual de habilitación o deshabilitación la ruta de página en `frontend/src/app/shared/queries/student-route-progress/page.tsx` y entrada accesible al menú en `frontend/src/shared/components/session-navigation/session-navigation.tsx`; ampliar `frontend/src/shared/components/session-navigation/session-navigation.test.tsx` para enlaces, roles, estado activo y teclado.

**Checkpoint**: la consulta básica se puede validar con datos sintéticos y requiere controles de autorización de T007; no habilitar producción antes de completar US3 y las dependencias abiertas.

## Phase 4: User Story 2 — Filtrar y recorrer resultados (P1)

**Objetivo**: aplicar filtros consistentes y paginar coincidencias confirmadas, con señalización de resultados parciales.

**Prueba independiente**: con datos sintéticos de varios períodos, coordinaciones homónimas, rutas y estados, combinar filtros, limpiar y cambiar páginas; contrastar conjuntos y totales incluso con valores indeterminados.

### Pruebas unitarias

- [X] T018 [P] [US2] Crear pruebas en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentRouteProgressReportServiceTests.cs` para intersección ternaria, identificadores homónimos, filtros por versión y período, vacío parcial, opciones y paginación posterior.
- [X] T019 [P] [US2] Crear pruebas en `frontend/src/app/shared/queries/student-route-progress/student-route-progress-filters.test.tsx` para valores iniciales, ambos estados, filtros combinados, limpiar, 10/25/50, referencia caducada y solicitudes obsoletas.

### Implementación

- [X] T020 [US2] Implementar validación y selección exacta en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentRouteProgressReportService.cs`, conforme a [data-model.md](data-model.md#referencias-canónicas-de-campos-para-implementación) para `ReportQuery.businessState`, `ReportQuery.period`, `ReportQuery.coordination`, `ReportQuery.route` y `ReportQuery.trackingStatus`, y referencias protegidas del contrato.
- [X] T021 [US2] Integrar lógica AND ternaria, opciones del universo autorizado y avisos por datos no evaluables en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentRouteProgressReportService.cs`; generar opciones de ruta desde ruta vigente por negocio y conservar opciones homónimas separadas conforme a `StudentCrmCacheRecord.CoordinatorId` en [data-model.md](data-model.md#referencias-canónicas-de-campos-para-implementación).
- [X] T022 [US2] Implementar orden estable, ajuste de página y totales de coincidencias confirmadas en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentRouteProgressReportService.cs`, aplicando `ReportQuery.page` y `ReportQuery.pageSize` de [data-model.md](data-model.md#referencias-canónicas-de-campos-para-implementación) después de todos los filtros.
- [X] T023 [US2] Conectar filtros, limpieza, paginación, referencias caducadas y cancelación de solicitudes en `frontend/src/app/shared/queries/student-route-progress/student-route-progress-screen.tsx` y `frontend/src/app/shared/queries/student-route-progress/student-route-progress-client.ts`, según `specs/E06-consultas/REP-01/contracts/interfaz.md`; distinguir vacío completo y vacío parcial.

**Checkpoint**: los filtros se verifican con el servicio y datos sintéticos sin acceso a datos reales; conservar US1 y sus permisos.

## Phase 5: User Story 3 — Proteger los datos (P1)

**Objetivo**: comprobar y completar el control de acceso por acción y negocio, incluidos opciones, totales y revocaciones.

**Prueba independiente**: consultar con ambos roles, sesión inválida, permisos revocados y datos fuera de cartera; no se filtran datos no autorizados ni se devuelven notas.

### Pruebas unitarias y de concurrencia

- [X] T024 [P] [US3] Cubrir acceso y privacidad en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentRouteProgressReportSecurityTests.cs`, `StudentRouteProgressAuthorizationTests.cs`, `StudentRouteProgressReportServiceTests.cs` y las pruebas compartidas `ReportAuthorizationTests.cs`: denegaciones, fallo cerrado, referencias de otro actor, opciones, totales y exclusión de resultados individuales.
- [ ] T025 [P] [US3] Añadir pruebas específicas con SQL Server de pruebas en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentRouteProgressReportConcurrencyTests.cs` para revocación durante lectura, consistencia de ruta y resultados, orden de bloqueo y fallas de guardia/evidencia sin inferir datos; documentar requisitos de ejecución en `specs/E06-consultas/REP-01/quickstart.md`.

### Implementación

- [X] T026 [US3] Completar y verificar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentRouteProgressReportService.cs` la autorización por acción y registro antes de filas, opciones y totales, el rechazo ante revocación o verificación fallida y la minimización de datos, preservando T007 y la reautorización de `SqlRouteProgressSource`.
- [X] T027 [US3] Aplicar políticas de sesión, errores sin datos sensibles y respuesta privada en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentRouteProgressReportController.cs`; verificar referencias de coordinación ligadas al actor y códigos 409 sin ampliar permisos según `specs/E06-consultas/REP-01/contracts/reporte.md`.
- [X] T028 [US3] Verificar navegación y ausencia de enlaces o controles de edición con sesiones autorizadas y no autorizadas en `frontend/src/app/shared/queries/student-route-progress/student-route-progress-screen.test.tsx` y `frontend/src/shared/components/session-navigation/session-navigation.test.tsx`.

**Checkpoint**: las tres historias se validan con autorización por negocio y comportamiento seguro de fallas.

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T029 Ejecutar pruebas focalizadas y comandos de build, lint y pruebas de `specs/E06-consultas/REP-01/quickstart.md` en frontend y backend; registrar resultados y límites reales en `specs/E06-consultas/REP-01/quickstart.md`.
- [ ] T030 Ejecutar en SQL Server de pruebas los escenarios de T025 y medir SC-005 con hasta 1.000 negocios sintéticos, documentando latencias y contención en `specs/E06-consultas/REP-01/quickstart.md`; si falla, coordinar optimización de `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/SqlRouteProgressSource.cs` sin relajar permisos, guardias ni consistencia y repetir medición.
- [ ] T031 Validar accesibilidad, móvil, estados parciales y regresiones de Estudiantes, REP-02 y REP-03 conforme a `specs/E06-consultas/REP-01/contracts/interfaz.md`; registrar evidencia en `specs/E06-consultas/REP-01/quickstart.md`.
- [ ] T032 Conciliar RUT06-D03 / PRO-16 con responsables de seguimiento y reportes y registrar resultado o bloqueo en `specs/E06-consultas/REP-01/plan.md` y `specs/E06-consultas/REP-01/quickstart.md`; validar cobertura histórica REP01-INT-01 antes de habilitar datos reales.

## Dependencies & Execution Order

- **Setup → Foundational**: T001 precede T003–T007; T003 y T004 pueden ejecutarse simultáneamente sobre archivos de evidencia distintos. T005–T006 y las pruebas T006A preceden T007.
- **US1**: depende de T003–T007. T008–T010 se escriben primero y pueden hacerse en paralelo; T011 → T012 → T013; T014 y T015 pueden realizarse en paralelo y preceden T016; T017 integra la navegación.
- **US2**: pruebas T018–T019 pueden prepararse tras contratos de T005–T006, pero T020–T023 integran el servicio y pantalla de US1 y no editan esos archivos simultáneamente con T011–T016.
- **US3**: controles mínimos de T007 son obligatorios desde US1. T024–T025 pueden prepararse en archivos propios tras T005–T007; T026–T028 dependen de las implementaciones US1 y US2 y se ejecutan sin conflictos de archivo.
- **Cierre**: T029–T032 dependen de historias correspondientes; T002 registra la regla vigente de históricos no archivados. RUT06-D03 / PRO-16 y REP01-INT-01 bloquean habilitación afectada con datos reales.

## Parallel Example: User Story 1

Tras completar la base, preparar en paralelo T008, T009 y T010 en archivos de prueba distintos. Tras definir el contrato, T014 y T015 pueden avanzar en paralelo; T016 comienza después de ambos.

## Parallel Example: User Story 2

Preparar en paralelo T018 y T019, cada una en su archivo. Una vez T020 está listo, coordinar la integración secuencial T021–T023 para evitar escrituras simultáneas sobre servicio o pantalla.

## Parallel Example: User Story 3

Preparar en paralelo T024 y T025, en archivos distintos. Integrar T026–T028 después de US1 y US2; las pruebas de seguridad se ejecutan sobre el resultado integrado.

## Implementation Strategy

1. Completar preparación, controles de acceso y US1 como MVP demostrable con datos sintéticos.
2. Incorporar US2 y verificar filtros y resultados parciales de forma independiente.
3. Completar US3 y las comprobaciones de revocación y concurrencia antes de cualquier habilitación.
4. Ejecutar cierre y resolver las dependencias aplicables; registrar evidencia y límites sin declarar validación real no realizada.

## Notes

- No se propone migración; si se identifica una necesidad de esquema, actualizar el plan y coordinar migración, metadatos y script idempotente según las reglas del repositorio.
- No incluir tareas de exportación, modificación de estudiantes ni escritura CRM. La actualización técnica de caché sigue su política vigente.
