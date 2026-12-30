---
description: "Tareas de implementación para REP-03"
---

# Tasks: REP-03 — Consulta de resultados por estudiante y actividad

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contrato HTTP](contracts/reporte.md), [interfaz](contracts/interfaz.md) y [quickstart.md](quickstart.md).

**Pruebas unitarias:** obligatorias por la constitución y por la especificación, con datos sintéticos y casos relevantes de éxito, errores y límites. La estrategia y herramientas de integración/E2E no están definidas: no introducir suites ni herramientas nuevas. Los escenarios manuales autorizados de quickstart no sustituyen las pruebas unitarias.

**Formato:** `- [ ] Tnnn [P?] [USn?] descripción con ruta`. [P] indica archivos distintos y trabajo sin dependencia pendiente dentro de su oleada; no significa que se pueda omitir una dependencia de fase. Las rutas son relativas a la raíz de `GMG-FM-Hub_APP`; las rutas `../GMG-FM-BackEndHub_APP/` y `../GMG-FM-HubDatabase_DB/` pertenecen a repositorios hermanos. Las referencias `Entidad.campo` resuelven al [índice del modelo lógico](data-model.md#referencia-de-campos-del-modelo-lógico).

**Seguridad de entregas:** autorización, aislamiento de datos y solo lectura son base obligatoria, no una historia opcional. Los incrementos de historias se validan con dobles y datos sintéticos; no se libera una consulta de resultados incompleta ni se habilitan datos reales antes de completar las historias y autorizaciones aplicables.

## Phase 1: Setup

**Propósito:** fijar la base de trabajo y los contratos antes de modificar componentes compartidos.

- [x] T001 Verificar ramas, cambios locales y revisiones compatibles de `frontend/package.json`, `../GMG-FM-BackEndHub_APP/backend/Hub.sln` y `../GMG-FM-HubDatabase_DB/README.md`; documentar la base efectiva en `specs/E06-consultas/REP-03/plan.md` sin modificar trabajo ajeno.
- [x] T002 Revisar y fijar los contratos de `specs/E06-consultas/REP-03/contracts/reporte.md` y `specs/E06-consultas/REP-03/contracts/interfaz.md`, asignando propiedad de DTO, caché, navegación, registro y fuentes compartidas antes de implementaciones paralelas.
- [x] T003 Ubicar los artefactos de REP-03 en `specs/E06-consultas/REP-03/spec.md` conforme a `docs/insumos/convenciones-de-desarrollo.md` y actualizar las referencias y la feature activa, por instrucción del responsable.

## Phase 2: Foundational

**Propósito:** cobertura de datos y seguridad obligatorias para todas las historias. Las tareas de pruebas se escriben antes del comportamiento correspondiente. No habilitar el endpoint hasta que la autorización y la respuesta privada estén completas.

- [x] T004 [P] Crear pruebas de caché para cobertura de contacto, coordinación y período en activos e históricos, vacío confirmado, carga, fallos y antigüedad sin regresiones de REP-02 en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheScopeTests.cs`.
- [x] T005 [P] Crear pruebas de autorización del reporte con dobles de las fuentes aún no implementadas para ambos roles, sesión o cuenta inválida, registros no autorizados, opciones y totales filtrados en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentActivityResultsAuthorizationTests.cs`.
- [x] T006 Ampliar con un ámbito específico de REP-03 la cobertura y frescura de negocio, contacto, período y propietario de todos los estados listados en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheService.cs`, sin alterar el alcance de REP-02; aplicar [data-model.md](data-model.md#referencia-de-campos-del-modelo-lógico) a `Negocio.businessId`, `Negocio.contactId`, `Negocio.businessState`, `Negocio.period`, `Negocio.coordination` y `Negocio.scope`.
- [x] T007 Comprobar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheRefreshEngine.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Students/StudentCacheRepository.cs` que el nuevo ámbito recibe período, contacto y propietario históricos con cobertura/frescura verificable; ajustar solo lo necesario y preservar refrescos y consumidores existentes.
- [x] T008 Si T007 demuestra necesidad de esquema, diseñar y coordinar migración EF, diseñador y `../GMG-FM-HubDatabase_DB/Migraciones/HubDbContextModelSnapshot.cs` con nombre de migración `Rep03CacheCoverage` y un nuevo script SQL idempotente incremental en `../GMG-FM-HubDatabase_DB/023-rep-03-cache.sql`; revisar equivalencia, sin modificar migraciones aplicadas ni aplicar cambios a entornos compartidos. Si no se requiere, registrar la comprobación en `specs/E06-consultas/REP-03/plan.md`.
- [x] T009 Crear contratos propios de parámetros, opciones, estados y respuesta, e interfaces para las fuentes de asignaciones y resultados que puedan sustituirse por dobles, en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentActivityResultsReportContracts.cs`, conforme a `specs/E06-consultas/REP-03/contracts/reporte.md`; definir los contratos conforme a [data-model.md](data-model.md#referencia-de-campos-del-modelo-lógico) para `Pagina.filters`, `Pagina.page`, `Pagina.pageSize`, `Pagina.totalItems` y `Pagina.dataStatus`.
- [x] T010 Implementar la base del servicio autorizado en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentActivityResultsReportService.cs` contra las interfaces de T009 y verificarla con los dobles de T005: revalidar actor y autorización por negocio antes de leer caché o asignaciones y derivar opciones/totales únicamente del universo permitido; aplicar [data-model.md](data-model.md#referencia-de-campos-del-modelo-lógico) a `Negocio.scope` y `Negocio.coordination`.
- [x] T011 Definir y probar aisladamente el controlador autenticado de solo lectura en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentActivityResultsReportController.cs`, con roles, control por acción, no-store, documentación OpenAPI versionada y errores de `specs/E06-consultas/REP-03/contracts/reporte.md`; mantener la ruta inaccesible y no registrar fuentes concretas hasta T019.

**Checkpoint:** T004–T011 pasan con datos sintéticos y fuentes dobles; T008 se registra como no necesaria si procede. La ruta permanece inaccesible y los adaptadores concretos se registran en T019. La seguridad es precondición de toda historia y la cobertura de históricos no rompe REP-02.

## Phase 3: User Story 1 — Consultar resultados individuales (P1)

**Objetivo:** consultar asignaciones vigentes y valores propios por negocio en una tabla visualmente basada en seguimiento, sin operaciones.

**Prueba independiente:** con al menos 10 asignaciones sintéticas autorizadas, comparar cada fila, resultado y campo por tipo con su snapshot; comprobar que negocios del mismo contacto no se fusionan y que no hay mutaciones ni controles operativos. Usar dobles de evaluación para esta historia sin publicar valores inventados.

### Pruebas

- [x] T012 [P] [US1] Crear pruebas del repositorio de asignaciones y ruta vigente por negocio, con históricos, retiradas y filas de etiquetas coincidentes, en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentActivityResultsQueryTests.cs`.
- [x] T013 [P] [US1] Crear pruebas de lectura y presentación de campos locales/especiales y módulos por identidad/snapshot, incluidos fuente ilegible, evidencia no disponible y ausencia real, en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentActivityResultsProjectionTests.cs`.
- [x] T014 [P] [US1] Crear pruebas de página de solo lectura, columnas por negocio, navegación, ausencia de enlaces operativos y accesibilidad básica en `frontend/src/app/shared/queries/student-activity-results/student-activity-results-screen.test.tsx`.
- [x] T015 [P] [US1] Crear pruebas de transporte y estados 202/400/401/403/409/503 en `frontend/src/app/shared/queries/student-activity-results/student-activity-results-client.test.ts`.

### Implementación

- [x] T016 [US1] Crear consulta de asignaciones autorizadas en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Reports/StudentActivityResultsReportQuery.cs` con ruta vigente del negocio y exclusión de retiradas; aplicar [data-model.md](data-model.md#referencia-de-campos-del-modelo-lógico) a `Asignacion.assignmentId`, `Asignacion.businessId`, `Asignacion.activityId`, `Asignacion.status`, `Asignacion.snapshots` y `Ruta.current`.
- [x] T017 [US1] Implementar lectura en lote de resultados, módulos y campos autorizados preservando guardias y orden de bloqueo en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Reports/StudentActivityResultsValuesSource.cs`; aplicar [data-model.md](data-model.md#referencia-de-campos-del-modelo-lógico) a `Resultado.assignmentId`, `Resultado.moduleId`, `Resultado.fieldId` y `Resultado.valueState`, sin cambiar el contrato operativo de SEG-03.
- [x] T018 [US1] Proyectar nombre, tipo, resultado y campos del snapshot, distinguiendo ausencia e indisponibilidad, en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentActivityResultsProjection.cs`, enlazando filas con su propio negocio y asignación.
- [x] T019 [US1] Integrar las fuentes, errores y cobertura en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentActivityResultsReportService.cs`, registrar las implementaciones concretas en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` y habilitar el GET de `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentActivityResultsReportController.cs` en entorno sintético; no modificar datos de negocio ni incluir historial de notas.
- [x] T020 [P] [US1] Crear cliente tipado, cancelación y tratamiento de respuesta en `frontend/src/app/shared/queries/student-activity-results/student-activity-results-client.ts` según `specs/E06-consultas/REP-03/contracts/reporte.md`.
- [x] T021 [US1] Crear página, tabla y estilos de solo lectura en `frontend/src/app/shared/queries/student-activity-results/page.tsx`, `frontend/src/app/shared/queries/student-activity-results/student-activity-results-screen.tsx` y `frontend/src/app/shared/queries/student-activity-results/student-activity-results.module.css`, siguiendo `specs/E06-consultas/REP-03/contracts/interfaz.md`.
- [x] T022 [US1] Añadir «Resultados por estudiante y actividad» y su estado activo conservando REP-02 en `frontend/src/shared/components/session-navigation/session-navigation.tsx` y verificar roles y navegación en `frontend/src/shared/components/session-navigation/session-navigation.test.tsx`.

**Checkpoint:** US1 verificable en entorno sintético seguro; US2 y US3 siguen requeridas para la entrega completa.

## Phase 4: User Story 2 — Distinguir captura de aprobación (P1)

**Objetivo:** diferenciar criterio, campos requeridos y actividad completada sin recalcular reglas divergentes.

**Prueba independiente:** suministrar al proyector configuraciones y resultados sintéticos aprobados, reprobados, pendientes y con campos faltantes; contrastar criterio, captura y completitud sin usar UI ni datos reales.

### Pruebas

- [x] T023 [P] [US2] Crear pruebas del evaluador/proyector de reporte para captura completa e incompleta, sin campos requeridos, nota cero, falso, espacios, selección vacía, módulos y fuente inválida en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentActivityResultsCompletionTests.cs`.
- [x] T024 [P] [US2] Crear pruebas de representación textual separada de criterio, captura y actividad completada en `frontend/src/app/shared/queries/student-activity-results/student-activity-results-completion.test.tsx`.

### Implementación

- [x] T025 [US2] Incorporar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentActivityResultsProjection.cs` el evaluador propietario, `MissingRequiredFieldIds` y `WouldComplete`; aplicar [data-model.md](data-model.md#referencia-de-campos-del-modelo-lógico) a `Resultado.criterion`, `Resultado.capture` y `Resultado.activityCompletion` sin tratar la aprobación del criterio como actividad completada.
- [x] T026 [US2] Mostrar indicadores y campos requeridos faltantes con texto accesible en `frontend/src/app/shared/queries/student-activity-results/student-activity-results-screen.tsx` y `frontend/src/app/shared/queries/student-activity-results/student-activity-results.module.css`, preservando valores no disponibles.

**Checkpoint:** US2 comprobable con pruebas sintéticas de la proyección; la integración en la tabla requiere T021.

## Phase 5: User Story 4 — Proteger datos individuales (P1)

**Objetivo:** verificar que el reporte y sus opciones respetan acceso por acción y registro en todos los estados de datos.

**Prueba independiente:** invocar el controlador y servicio con actores, registros, referencias opacas y resultados sintéticos autorizados/no autorizados, comprobando rechazo o exclusión antes de construir opciones y totales.

### Pruebas

- [x] T027 [P] [US4] Añadir pruebas del controlador para 401/403, no-store y ausencia de datos sensibles en errores en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentActivityResultsControllerTests.cs`.
- [x] T028 [P] [US4] Añadir pruebas de referencias de coordinación por actor, expiración, autorización previa y opciones/total restringidos, verificando que coordinaciones homónimas figuren como dos opciones habilitadas con igual etiqueta y referencias distintas, cada una filtrando solo su propia cartera, en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentActivityResultsPrivacyTests.cs`.
- [x] T029 [P] [US4] Añadir pruebas de interfaz para sesión rechazada y no exposición de acciones o registros fuera del contrato en `frontend/src/app/shared/queries/student-activity-results/student-activity-results-privacy.test.tsx`.

### Implementación

- [x] T030 [US4] Completar y verificar protección de referencias, reautorización, ausencia de acceso a historial, privacidad de respuestas y errores en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentActivityResultsReportService.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentActivityResultsReportController.cs`, preservando la base obligatoria T010–T011.
- [x] T031 [US4] Tratar sesión o permiso rechazados y referencias vencidas sin mostrar datos previos ni ampliar filtros en `frontend/src/app/shared/queries/student-activity-results/student-activity-results-client.ts` y `frontend/src/app/shared/queries/student-activity-results/student-activity-results-screen.tsx`.

**Checkpoint:** US4 se prueba de forma independiente con dobles; la exposición del reporte siempre requiere T010–T011 y estas verificaciones.

## Phase 6: User Story 3 — Acotar y recorrer resultados (P2)

**Objetivo:** combinar filtros de negocio y actividad y recorrer resultados completos y autorizados.

**Prueba independiente:** alimentar el servicio con un conjunto sintético de múltiples rutas, períodos, actividades y coordinaciones, incluidos históricos y retiradas; comparar filtros combinados y paginación con el conjunto esperado.

### Pruebas

- [x] T032 [P] [US3] Crear pruebas de filtros AND, búsqueda de actividad, estado inicial, períodos vacíos/históricos, rutas vigentes, páginas 10/25/50, ajuste, orden estable y opciones autorizadas en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/StudentActivityResultsFilterTests.cs`.
- [x] T033 [P] [US3] Crear pruebas de filtros, dos opciones homónimas seleccionables con identidades diferenciadas, reinicio de página, estado inicial, respuesta tardía, vacío/parcial/error y referencias vencidas en `frontend/src/app/shared/queries/student-activity-results/student-activity-results-filters.test.tsx`.

### Implementación

- [x] T034 [US3] Implementar filtros y opciones sobre el universo autorizado antes de paginar, orden estable, página válida y estados parciales en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentActivityResultsReportService.cs`, conforme a [data-model.md](data-model.md#referencia-de-campos-del-modelo-lógico) para `Pagina.filters`, `Pagina.page`, `Pagina.pageSize`, `Pagina.totalItems` y `Pagina.dataStatus`; no truncar ni paginar negocios previamente.
- [x] T035 [US3] Implementar búsqueda parcial de actividad sin distinguir mayúsculas ni acentos, con normalización Unicode y ñ distinta de n, en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentActivityResultsReportService.cs` conforme a `docs/insumos/convenciones-de-desarrollo.md`, sin aplicar esa equivalencia a identidades o permisos.
- [x] T036 [US3] Implementar validación de parámetros, opción de ruta sin ruta, referencia caducada y estados HTTP en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentActivityResultsReportController.cs` según `specs/E06-consultas/REP-03/contracts/reporte.md`.
- [x] T037 [US3] Incorporar selectores que conserven opciones homónimas separadas con la misma etiqueta, búsqueda, paginación, limpieza, reintento, cancelación y avisos en `frontend/src/app/shared/queries/student-activity-results/student-activity-results-screen.tsx` y `frontend/src/app/shared/queries/student-activity-results/student-activity-results-client.ts`, según `specs/E06-consultas/REP-03/contracts/interfaz.md`.

**Checkpoint:** US3 verificable de forma independiente en servicio y en interfaz con contrato simulado; integración completa requiere US1, US2 y US4.

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T038 Ejecutar las pruebas y validaciones de `specs/E06-consultas/REP-03/quickstart.md`: restauración, compilación y xUnit backend; lint, Jest y build frontend; incluir regresiones de SEG-03, REP-02 y caché y registrar resultados o bloqueos en `specs/E06-consultas/REP-03/quickstart.md`.
- [ ] T039 Validar manualmente con datos sintéticos lectura, identidad, ruta, ausencia de cambios de datos de negocio, posibilidad de refrescos técnicos de caché, filtros y control de permisos según `specs/E06-consultas/REP-03/quickstart.md`, registrando evidencia y límites en ese archivo sin incluir datos personales.
- [ ] T040 Medir SC-005 con hasta 1.000 filas, 20 consultas y las condiciones de `specs/E06-consultas/REP-03/quickstart.md`; registrar tiempos, ambiente y cumplimiento o fallo en ese archivo sin ocultar filas ni desactivar guardias.
- [ ] T041 Realizar la prueba de localización de SC-003 con al menos diez participantes cuando estén disponibles y registrar intentos, tiempo y resultado en `specs/E06-consultas/REP-03/quickstart.md`; si no están disponibles, dejar el criterio pendiente sin afirmar cumplimiento.
- [x] T042 Actualizar `docs/insumos/reglas-negocio-y-decisiones-tecnicas.md` para reflejar la decisión confirmada de REP-03 sobre período, negocios históricos y exclusión de asignaciones retiradas, sin extenderla a otras consultas, y enlazar `specs/E06-consultas/REP-03/spec.md`.
- [x] T043 Revisar OpenAPI versionado, documentación operativa y dependencias pendientes en `specs/E06-consultas/REP-03/plan.md` y `specs/E06-consultas/REP-03/quickstart.md`; dejar explícitos HUB-01-D02 y la decisión REP03-D02 sobre opciones homónimas, manteniendo SEG03-PROJ-01 pendiente para otras pantallas, y la aprobación del responsable y las comprobaciones técnicas pendientes, sin habilitación manual.

## Dependencies & Execution Order

- **Fase 1 → Fase 2:** fijar contrato y base; T004/T005 pueden prepararse en paralelo. T006 depende de T004; T007 de T006; T008 depende del inventario T007 y es condicional. T009 define las interfaces que T010 y T011 prueban con dobles; T011 mantiene la ruta inaccesible. T010–T011 son indispensables antes de exponer datos y T019 registra las implementaciones concretas cuando existen.
- **Fase 2 → historias:** T012–T015, T023–T024, T027–T029 y T032–T033 pueden prepararse de forma independiente en archivos distintos tras el contrato base. Los dobles permiten validar cada historia en aislamiento, sin publicar una funcionalidad incompleta.
- **US1:** T016 y T017 se basan en contratos y datos autorizados de T009–T010; T018 usa T017; T019 integra T016–T018 y registra sus implementaciones concretas en Program.cs antes de habilitar el GET en entorno sintético; T021 integra T020; T022 sigue la creación de la página. T017 debe respetar la guardia y no modificar SEG-03 indirectamente.
- **US2:** T025 amplía T018 después de completar sus pruebas T023; T026 amplía T021 después de T024. No ejecutar en paralelo tareas que escriben esos mismos archivos.
- **US4:** la autorización mínima ya vive en T010–T011; T030 y T031 fortalecen y verifican la integración después de las pruebas T027–T029 y de T019–T021. US4 no es una autorización para exponer datos antes de estas verificaciones.
- **US3:** T034–T036 amplían el backend después de T019 y T032; T037 amplía UI y cliente después de T021/T031 y T033. T034 y T035 editan el mismo servicio y se realizan secuencialmente. La búsqueda respeta las convenciones, sin aplicarlas a claves.
- **Cierre:** T038–T043 siguen las historias y las correcciones derivadas. T008 es condicional; HUB-01-D02 fue aprobada por el responsable; la comprobación técnica real no se declara ejecutada y REP-03 no requiere habilitación manual. REP03-D02 resuelve el selector de REP-03 mostrando opciones homónimas seleccionables por separado; SEG03-PROJ-01 continúa pendiente para la desambiguación visual en otras pantallas.

### Parallel Example: User Story 1

Tras T009–T011, preparar en paralelo T012, T013, T014 y T015; después, un responsable realiza T016–T019 y otro T020–T021, coordinando el contrato. T022 solo tras existir la ruta.

### Parallel Example: User Story 2

Preparar T023 y T024 en paralelo; después un responsable ejecuta T025 en backend y otro T026 en frontend, cuando T018 y T021 estén terminadas respectivamente.

### Parallel Example: User Story 4

Preparar T027, T028 y T029 en paralelo; tras integrar US1, coordinar T030 en backend y T031 en frontend, sin solaparlos con otras tareas sobre los mismos archivos.

### Parallel Example: User Story 3

Preparar T032 y T033 en paralelo; tras las integraciones previas, T034–T036 tienen un único responsable backend y T037 otro frontend. No ejecutar T034 y T035 en paralelo porque modifican el mismo archivo.

## Implementation Strategy

1. Completar preparación y seguridad/caché fundacional. No sustituir controles del servidor por ocultar el menú.
2. Implementar y validar US1 con datos sintéticos como primer incremento interno; completar US2 y US4 para garantizar evaluación y protección correctas antes de cualquier demostración de resultados completos.
3. Añadir US3, ejecutar regresiones y la guía de cierre; no asumir que los incrementos internos constituyen una entrega parcial aprobada.
4. Atender las validaciones institucionales y decisiones transversales según sus límites. No incluir REP-04, cambios operativos de seguimiento ni despliegue en estas tareas.
