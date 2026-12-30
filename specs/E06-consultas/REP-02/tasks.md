---
description: Lista de tareas de implementación para REP-02
---

# Tasks: REP-02 — Seguimiento agregado por actividad

**Entrada**: specs/E06-consultas/REP-02/spec.md, plan.md, research.md, data-model.md, contracts/reporte.md, contracts/interfaz.md y quickstart.md.

**Pruebas**: La constitución y la especificación requieren pruebas unitarias de comportamientos, límites y errores. Escribir primero las pruebas de cada fase; ejecutar los escenarios sintéticos y las validaciones manuales de quickstart.md. No crear suites de integración/E2E ni elegir herramientas para ellas sin decisión posterior.

**Rutas**: Los caminos son relativos a GMG-FM-Hub_APP; los repositorios hermanos están en ../GMG-FM-BackEndHub_APP/ y ../GMG-FM-HubDatabase_DB/. Los nombres nuevos son propuestas del plan. Los artefactos residen en la rama `OH_REP-02_Consulta_seguimiento_agregado` del proyecto; las tres ramas parten de sus respectivos `main`.

**Formato**: [P] indica tareas que pueden ejecutarse simultáneamente con otras [P] de su mismo grupo, tras completar sus prerrequisitos y sin editar archivos comunes. [USn] identifica la historia. Las tareas compartidas y cada fase conservan el orden de dependencia indicado abajo.

## Phase 1: Setup (preparación y coordinación)

- [X] T001 Revisar las decisiones, fuentes y contratos en specs/E06-consultas/REP-02/spec.md, specs/E06-consultas/REP-02/plan.md y specs/E06-consultas/REP-02/contracts/reporte.md; registrar en specs/E06-consultas/REP-02/quickstart.md las bases integradas verificadas de RUT-03, SEG-01/02, AUTH-02 y HUB-01-CACHE y comprobar la base limpia `main` observada en frontend `2f088a9`, backend `9ef2335` y base de datos `9afc121`; volver a verificar antes de implementar.
- [X] T002 Conciliar REP-02-P01 y las cinco aclaraciones con docs/insumos/reglas-negocio-y-decisiones-tecnicas.md, sin sustituir CON-03 ni definir reglas para otros reportes; asignar propietarios únicos para contratos, caché, navegación, HubDbContext, Program y snapshot en specs/E06-consultas/REP-02/plan.md.
- [X] T003 Revisar frontend/AGENTS.md, las guías locales de Next.js en frontend/node_modules/next/dist/docs/ y las instrucciones de migración en ../GMG-FM-HubDatabase_DB/README.md; registrar restricciones aplicables en specs/E06-consultas/REP-02/quickstart.md.

## Phase 2: Foundational (prerrequisitos compartidos y bloqueantes)

**Objetivo**: Fijar DTO y autorización mínima segura y extender la caché común para que ninguna historia use una consulta CRM directa por solicitud. Completar esta fase antes de habilitar el reporte.

### Pruebas unitarias primero

- [X] T004 [P] Crear pruebas de lectura batch e individual del período en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/HubSpotProfileClientTests.cs, incluyendo valor presente, vacío confirmado y lectura no acreditada o fallida; determinar el significado de propiedad omitida únicamente según el contrato validado de HubSpot.
- [X] T005 [P] Crear pruebas de registro antiguo sin cobertura, período vacío confirmado, publicación monotónica y fallos sin renovación de vigencia en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheRecordTests.cs y ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheRefreshEngineTests.cs.
- [X] T006 [P] Crear pruebas de primera carga, parcialidad, antigüedad mayor a 24 horas y ausencia de consulta directa en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheServiceTests.cs, ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheFailureTests.cs y ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheScopeTests.cs; probar que lista, ficha y autorización que no necesitan período no se bloquean por falta de su cobertura.
- [X] T007 [P] Crear pruebas de rechazo sin sesión, actor inactivo y denegación por negocio antes de leer o contar en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ReportAuthorizationTests.cs.

### Contratos y componentes compartidos

- [X] T008 Definir parámetros, DTO y contratos de lectura en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ActivityTrackingReportContracts.cs conforme a specs/E06-consultas/REP-02/contracts/reporte.md y data-model.md: ReportRow.RouteId, ReportRow.ActivityId, ReportRow.Assigned, ReportRow.InProgress, ReportRow.Completed, ReportPage.Page, ReportPage.PageSize, ReportPage.TotalRows, ReportPage.TotalPages, ReportPage.Partial, ReportPage.HubspotOutdated y ReportPage.OldestFetchedAtUtc.
- [X] T009 Extender StudentDealProjection en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentContracts.cs para transportar Cache.Period y el estado de lectura según specs/E06-consultas/REP-02/data-model.md: distinguir valor leído, vacío confirmado y lectura no acreditada o fallida; no presumir el significado de una propiedad omitida sin validar el contrato de HubSpot.
- [X] T010 Extender la caché en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/StudentCrmCacheRecord.cs para Cache.Period, Cache.PeriodRead y Cache.LastSuccessfulAtUtc según specs/E06-consultas/REP-02/data-model.md; conservar la semántica de publicación y no regresión.
- [X] T011 Añadir la propiedad de negocio periodo_de_ingreso a las lecturas batch e individual y su proyección en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Students/HubSpotProfileClient.cs, usando Cache.Period de specs/E06-consultas/REP-02/data-model.md y sin activar lecturas directas para el reporte.
- [X] T012 Propagar el período y la cobertura de lectura en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheRefreshEngine.cs y gestionar recarga de registros antiguos en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheService.cs según Cache.Period, Cache.PeriodRead y Cache.LastSuccessfulAtUtc de specs/E06-consultas/REP-02/data-model.md y CACHE-D01; exigir cobertura para REP-02 sin bloquear los ámbitos existentes de lista, ficha y autorización que no requieren período.
- [X] T013 Mapear y persistir el período y su cobertura en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs y ../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Students/StudentCacheRepository.cs conforme a Cache.Period y Cache.PeriodRead de specs/E06-consultas/REP-02/data-model.md.
- [X] T014 Generar una nueva migración Rep02CachePeriod con diseñador y actualizar ../GMG-FM-HubDatabase_DB/Migraciones/HubDbContextModelSnapshot.cs; generar el siguiente script incremental idempotente libre en ../GMG-FM-HubDatabase_DB/ siguiendo ../GMG-FM-HubDatabase_DB/README.md, sin editar migraciones aplicadas y preservando Cache.PeriodRead de specs/E06-consultas/REP-02/data-model.md.
- [X] T015 Implementar el adaptador de autorización por actor y negocio en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ReportAuthorization.cs reutilizando la política existente: validar sesión/rol, autorizar antes de leer o contar, fallar cerrado y permitir ambas carteras sin conceder edición.
- [X] T016 Ejecutar las pruebas de T004–T007 y registrar resultados y limitaciones en specs/E06-consultas/REP-02/quickstart.md; no aplicar migraciones ni habilitar datos reales sin sus validaciones autorizadas.

**Checkpoint**: Caché y autorización compartida preparadas y probadas sintéticamente; el trabajo en historias puede iniciar conforme al grafo, sin omitir seguridad en el MVP.

## Phase 3: User Story 1 — Comparar seguimiento de actividades (P1)

**Objetivo**: Consultar el agregado por actividad y ruta combinada o «Sin ruta · directa», incluidos ceros, y llegar a él desde «Consultas».

**Prueba independiente**: Con datos sintéticos, comparar manualmente dos actividades de la misma ruta, una actividad directa y versiones activas/inactivas; validar criterios, retiros, ceros, sumas y nombre de mayor versión incluida, sin datos individuales.

### Pruebas unitarias primero

- [ ] T017 [P] [US1] Crear pruebas de unión de actividades concretas y vínculos, inclusión de versiones, nombres diferentes, ceros, ausencia de filas para espacios vacíos, no duplicación y respuestas coherentes frente a cambios concurrentes en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ActivityTrackingAggregationTests.cs y probar aisladamente los métodos de la consulta en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ActivityTrackingReportQueryTests.cs.
- [X] T018 [P] [US1] Crear pruebas del cálculo por snapshots, campos obligatorios, criterio aprobado con campos requeridos faltantes, notas reprobadas, ausencia de resultado, retiros, negocios históricos, directas y relink en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ActivityTrackingEvaluationTests.cs.
- [ ] T019 [P] [US1] Crear pruebas del contrato GET del MVP, paginación 10/25/50, parámetros inválidos y rechazo explícito de filtros aún no implementados, y estados 200, 202, 400, 401/403 y 503 sin datos individuales en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ActivityTrackingReportControllerTests.cs conforme a la entrega incremental de specs/E06-consultas/REP-02/contracts/reporte.md.
- [ ] T020 [P] [US1] Crear pruebas de submenú accesible en frontend/src/shared/components/session-navigation/session-navigation.test.tsx para ambos roles, navegación con teclado, expansión, página activa y sesión sin acceso.
- [X] T021 [P] [US1] Crear pruebas de filas, ceros, carga/error, avisos y paginación del MVP, incluido el cambio de una página posterior a cero páginas sin bucle, en frontend/src/app/shared/queries/activity-tracking/activity-tracking-screen.test.tsx; probar por separado los métodos del cliente en frontend/src/app/shared/queries/activity-tracking/activity-tracking-client.test.ts según specs/E06-consultas/REP-02/contracts/interfaz.md.

### Implementación

- [X] T022 [US1] Construir la consulta de rutas, versiones, unidades, asignaciones y resultados en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Reports/ActivityTrackingReportQuery.cs aplicando Business.State, Business.Pipeline, Business.Archived, RouteVersion.Status, RouteVersion.Number, RouteAssignment.Status y ActivityAssignment.Status de specs/E06-consultas/REP-02/data-model.md, tras autorización por negocio, asegurando una lectura coherente de asignaciones, vínculos y resultados durante la consulta; no usar la ruta de presentación de SEG-03 como prueba de vínculo vigente ni su DTO sin las identidades de ruta y actividad.
- [X] T023 [US1] Implementar unión del catálogo y asignaciones, suma por identidad de ruta/actividad, selección de nombre, grupo sin ruta y cálculo con snapshots en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ActivityTrackingReportService.cs según Result.IsComplete, ReportRow.RouteId, ReportRow.ActivityId, ReportRow.Assigned, ReportRow.InProgress y ReportRow.Completed de specs/E06-consultas/REP-02/data-model.md; propagar los estados de datos parciales y antiguos desde el inicio; no interpretar el estado `approved` de SEG-03 como completitud sin verificar los campos requeridos.
- [X] T024 [US1] Exponer GET versionado del MVP con validación y paginación navegable 10/25/50, rechazar con 400 los filtros aún no admitidos y traducir estados de autorización, carga y fallos en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTrackingReportController.cs conforme a specs/E06-consultas/REP-02/contracts/reporte.md; no incluir nombres de estudiantes, calificaciones ni total general de asignaciones.
- [X] T025 [US1] Registrar consulta, servicio y autorización en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs y documentar en OpenAPI únicamente los parámetros del MVP conforme a specs/E06-consultas/REP-02/contracts/reporte.md; coordinar el archivo con SEG-04.
- [X] T026 [US1] Crear el cliente de consulta en frontend/src/app/shared/queries/activity-tracking/activity-tracking-client.ts reutilizando frontend/src/shared/utils/api-client/api-client.ts y los tipos de specs/E06-consultas/REP-02/contracts/reporte.md.
- [X] T027 [US1] Construir tabla, paginación navegable 10/25/50, carga, cero, vacío, error y avisos de datos parciales o antiguos sin presentar filtros aún no implementados en frontend/src/app/shared/queries/activity-tracking/activity-tracking-screen.tsx y frontend/src/app/shared/queries/activity-tracking/activity-tracking.module.css conforme a specs/E06-consultas/REP-02/contracts/interfaz.md.
- [X] T028 [US1] Crear la página frontend/src/app/shared/queries/activity-tracking/page.tsx con AppShell y agregar «Consultas» > «Seguimiento agregado» en frontend/src/shared/components/session-navigation/session-navigation.tsx sin incluir reportes futuros.
- [ ] T029 [US1] Ejecutar las pruebas T017–T021 y validar el escenario independiente de US1 con datos sintéticos documentando el resultado en specs/E06-consultas/REP-02/quickstart.md.

**Checkpoint**: Vista mínima con conteos y navegación; depende de la autorización de Phase 2. No habilitar su uso con datos reales hasta completar US3 y las aprobaciones aplicables.

## Phase 4: User Story 3 — Proteger la consulta (P1)

**Objetivo**: Verificar integralmente la autorización y privacidad, incluidas denegaciones y todas las carteras para ambos perfiles.

**Prueba independiente**: Ejercitar el adaptador con actor y negocios sintéticos de distintas carteras, cuentas inactivas y denegaciones; verificar acceso/omisión y auditoría sin depender de la pantalla.

### Pruebas unitarias primero

- [X] T030 [P] [US3] Crear pruebas de ambos roles, sesión ausente, cambio de contraseña obligatorio, desactivación y denegación de solicitudes directas en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ReportAuthorizationTests.cs y ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ActivityTrackingReportControllerTests.cs.
- [X] T031 [P] [US3] Crear pruebas de reautorización por negocio antes del acceso a caché, exclusión de no autorizados, auditoría de lectura denegada y ausencia de nombres/notas en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ReportAuthorizationTests.cs y ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ActivityTrackingReportServiceTests.cs.

### Implementación y verificación

- [X] T032 [US3] Completar registro seguro de denegaciones, revalidación por solicitud y tratamiento de actor o contexto no evaluable en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ReportAuthorization.cs usando la política AUTH-02 sin registrar secretos ni resultados individuales.
- [X] T033 [US3] Verificar que la proyección y serialización de ../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ActivityTrackingReportContracts.cs y ../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTrackingReportController.cs nunca exponen negocio, estudiante ni calificaciones y que ambos perfiles consultan todas las carteras.
- [X] T034 [US3] Ejecutar T030–T031 y documentar en specs/E06-consultas/REP-02/quickstart.md los resultados de acceso, denegación y privacidad; mantener bloqueado el acceso a datos reales hasta validar HUB-01-D02 con TI y administración CRM.

**Checkpoint**: Seguridad verificable con pruebas aisladas; el punto de integración usa la autorización obligatoria establecida en Phase 2 y el endpoint de US1.

## Phase 5: User Story 2 — Acotar y recorrer la consulta (P2)

**Objetivo**: Combinar filtros, conservar las filas con cero aplicables y recorrer páginas con estados coherentes.

**Prueba independiente**: Preparar actividades y negocios de varias rutas, tipos, períodos y coordinaciones; probar filtros y páginas contra un conjunto sintético, incluidos ceros y ninguna coincidencia de ruta/tipo.

### Pruebas unitarias primero

- [X] T035 [P] [US2] Crear pruebas del contrato completo de filtros, incluido el rechazo de valores inválidos, filtros AND, período/coordinación sobre conteos sin suprimir ceros, tipo/ruta sobre filas, grupo sin ruta y elegibilidad de versiones en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ActivityTrackingReportFilterTests.cs.
- [X] T036 [P] [US2] Crear pruebas con filtros de orden estable, páginas fuera de rango y tamaños 10/25/50, incluido el paso de página posterior a cero páginas en ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ActivityTrackingReportPaginationTests.cs.
- [X] T037 [P] [US2] Crear pruebas de interacción, reinicio de página, peticiones obsoletas y avisos parcial/antiguo en frontend/src/app/shared/queries/activity-tracking/activity-tracking-filters.test.tsx.

### Implementación y verificación

- [X] T038 [US2] Implementar filtros y opciones en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ActivityTrackingReportService.cs y ../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Reports/ActivityTrackingReportQuery.cs según Business.State, Business.Pipeline, Business.Archived y Cache.Period de specs/E06-consultas/REP-02/data-model.md y specs/E06-consultas/REP-02/contracts/reporte.md.
- [X] T039 [US2] Ampliar la validación del MVP para los parámetros de filtros y conservar orden, paginación y metadatos en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ActivityTrackingReportService.cs y ../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTrackingReportController.cs conforme a ReportPage.Page, ReportPage.PageSize, ReportPage.TotalRows y ReportPage.TotalPages de specs/E06-consultas/REP-02/data-model.md; actualizar OpenAPI en ../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs para anunciar los filtros ya implementados.
- [X] T040 [US2] Integrar los cuatro selectores y sus combinaciones preservando la paginación existente en frontend/src/app/shared/queries/activity-tracking/activity-tracking-screen.tsx y frontend/src/app/shared/queries/activity-tracking/activity-tracking-client.ts, preservando ceros y descartando respuestas obsoletas.
- [X] T041 [US2] Conservar avisos de carga, parcialidad y antigüedad al combinar filtros y páginas en frontend/src/app/shared/queries/activity-tracking/activity-tracking-screen.tsx conforme a ReportPage.Partial, ReportPage.HubspotOutdated y ReportPage.OldestFetchedAtUtc de specs/E06-consultas/REP-02/data-model.md y sin mostrar ceros parciales como confirmados.
- [X] T042 [US2] Ejecutar T035–T037 y el escenario independiente de filtros y paginación; registrar resultados en specs/E06-consultas/REP-02/quickstart.md.

**Checkpoint**: Filtros y paginación probados sin alterar los conteos ni debilitar la autorización ya existente.

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T043 Revisar con datos sintéticos el uso por teclado, foco, avisos, nombres, navegación y tabla en móvil/escritorio según frontend/src/app/shared/queries/activity-tracking/activity-tracking-screen.tsx y documentar hallazgos en specs/E06-consultas/REP-02/quickstart.md.
- [ ] T044 Preparar y ejecutar la evaluación de SC-004 con al menos 10 personas representativas cuando estén disponibles; registrar método, tiempos y resultado en specs/E06-consultas/REP-02/quickstart.md sin usar información real no autorizada.
- [ ] T045 Comparar la migración, su diseñador, el snapshot ../GMG-FM-HubDatabase_DB/Migraciones/HubDbContextModelSnapshot.cs y el script incremental generado de ../GMG-FM-HubDatabase_DB/README.md; ejecutar dos veces solo en SQL descartable autorizado y registrar evidencia en specs/E06-consultas/REP-02/quickstart.md.
- [ ] T046 Ejecutar restauración, compilación, pruebas unitarias y lint descritos en specs/E06-consultas/REP-02/quickstart.md para ../GMG-FM-BackEndHub_APP/backend/Hub.sln y frontend/package.json; corregir fallos de la feature, comprobar que cada método nuevo tenga pruebas unitarias apropiadas, incluidos cliente y repositorio, y documentar resultados reales.
- [X] T047 Actualizar docs/insumos/reglas-negocio-y-decisiones-tecnicas.md y docs/insumos/modelo-datos-borrador.md para reflejar las decisiones aprobadas de REP-02 y la incorporación del período a caché; conservar decisiones de otras consultas y coordinar con cambios locales existentes.
- [ ] T048 Revisar diferencias, dependencias, pruebas y límites institucionales en specs/E06-consultas/REP-02/plan.md y specs/E06-consultas/REP-02/quickstart.md; mantener uso real bloqueado hasta validar HUB-01-D02 y no afirmar despliegue ni aprobaciones no realizadas.

## Dependencies & Execution Order

- Setup T001–T003 → Foundation T004–T016. Las pruebas T004–T007 pueden prepararse en paralelo tras fijar el contrato; T008–T015 se coordinan secuencialmente donde comparten caché o autorización y T016 requiere todas ellas.
- Foundation → US1 T017–T029. US1 requiere autorización funcional T015 antes de conectar el endpoint; las pruebas T017–T021 se pueden redactar en paralelo tras acordar el contrato. Los conteos y la paginación 10/25/50 de US1 se validan independientemente de los filtros avanzados; OpenAPI solo anuncia las capacidades disponibles en el incremento.
- US3 T030–T034 depende de la autorización base T015 y, para la verificación del endpoint real T033, de US1 T024. Su adaptador puede probarse por separado con dependencias sintéticas; completa la seguridad del MVP y precede al uso con datos reales.
- US2 T035–T042 depende de los contratos compartidos y del agregado US1. Sus pruebas T035–T037 pueden prepararse en paralelo después de Foundation; la integración T038–T041 sucede después de US1 para evitar edición simultánea de los mismos archivos. US2 y US3 pueden avanzar en paralelo en archivos separados; T033 espera cualquier edición en los contratos/controlador.
- T043–T048 siguen a las historias que verifican. T043 y T044 se ejecutan secuencialmente al registrar sus resultados en quickstart.md para evitar escrituras simultáneas. T045 requiere destino SQL descartable autorizado; T044 depende de participantes disponibles, no constituye aprobación automática de despliegue.

## Parallel Example: User Story 1

Tras T001–T016 y con contrato fijo, una persona prepara T017 en backend/tests/Hub.UnitTests/Reports/ActivityTrackingAggregationTests.cs, otra T020 en frontend/src/shared/components/session-navigation/session-navigation.test.tsx y otra T021 en frontend/src/app/shared/queries/activity-tracking/activity-tracking-screen.test.tsx. Ninguna toca el archivo de otra; integrar después en el orden T022–T029.

## Parallel Example: User Story 3

Con T015 completo, preparar T030 en backend/tests/Hub.UnitTests/Reports/ReportAuthorizationTests.cs y ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ActivityTrackingReportControllerTests.cs y T031 en backend/tests/Hub.UnitTests/Reports/ReportAuthorizationTests.cs y ../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ActivityTrackingReportServiceTests.cs; después una sola persona modifica ReportAuthorization.cs en T032 y coordina la comprobación de contratos de T033.

## Parallel Example: User Story 2

Tras fijar el contrato de Foundation, preparar T035 en backend/tests/Hub.UnitTests/Reports/ActivityTrackingReportFilterTests.cs, T036 en backend/tests/Hub.UnitTests/Reports/ActivityTrackingReportPaginationTests.cs y T037 en frontend/src/app/shared/queries/activity-tracking/activity-tracking-filters.test.tsx; esperar T029 antes de editar archivos compartidos en T038–T041.

## Implementation Strategy

### MVP primero

Completar Setup y Foundation, después US1 y US3: el mínimo demostrable ofrece los conteos y el submenú con autorización por servidor y privacidad comprobadas. El MVP incluye paginación navegable; US2 añade después los filtros y sus pruebas de integración funcional. Cada historia tiene su propia prueba independiente; el MVP no autoriza por sí solo datos reales ni publicación.

### Entrega incremental y coordinación

1. Congelar contratos y propietarios de archivos compartidos; implementar la caché y autorización comunes con pruebas sintéticas.
2. Implementar y comprobar US1 y US3 como P1, sin separar la seguridad del primer incremento. Las validaciones institucionales permanecen como condición para habilitar datos reales.
3. Incorporar US2 sin cambiar la semántica de ceros, versiones o permisos; ejecutar las pruebas focalizadas y después las comprobaciones finales.
4. Registrar pruebas, revisión de accesibilidad y SC-004; coordinar migración/SQL con el repositorio de base de datos y no modificar archivos ya aplicados.

## Notes

- No se crea rama, PR, despliegue ni cambio de código durante la generación de esta lista. Ninguna tarea autoriza hacer merge.
- No se usará información real ni se habilitarán conexiones institucionales sin las validaciones correspondientes. No inventar evidencia de pruebas.
- Revisar dependencias y coordinación de archivos compartidos antes de repartir trabajo, especialmente SEG-04, la caché, el snapshot EF, Program.cs y navegación.
