---
description: "Tareas del incremento parcial aprobado de RUT-02"
---

# Tareas: RUT-02 — Crear y consultar rutas

**Entrada**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md) y [pendientes.md](pendientes.md).

**Alcance**: RUT-02 está concluido según el responsable. La decisión posterior de RUT-03 prohíbe duplicar actividades concretas con cualquier valor de `IsPlaceholder`; el ajuste de código y pruebas está en RUT-03 T006–T010. Los requisitos por tipo siguen siendo repetibles, y los heredados se conservan al copiar si el tipo se desmarca. La edición de contenido e integración de asignaciones siguen diferidas.

**Trazabilidad histórica**: los ítems ya ejecutados describen la regla vigente al realizar el incremento. Las tareas marcadas como históricas no prueban la decisión posterior; no se cambian sus estados ni se alteran los resultados registrados.

**Pruebas**: la constitución exige pruebas unitarias de la lógica y de errores y límites relevantes. Escribir las pruebas de cada fase antes de su implementación y comprobar inicialmente el fallo pertinente. No incorporar una herramienta ni suite nueva de integración/E2E; las comprobaciones SQL y funcionales indicadas requieren ambiente autorizado y datos sintéticos.

**Convenciones**: rutas relativas al repositorio `GMG-FM-Hub_APP`; `../GMG-FM-BackEndHub_APP` y `../GMG-FM-HubDatabase_DB` son repositorios hermanos. `[P]` señala tareas independientes con archivos distintos y prerrequisitos ya terminados; `[USn]` identifica la historia de la especificación. Los nombres nuevos de archivos son propuestas del plan. Los campos citados en las tareas se definen en [data-model.md](data-model.md#campos-canónicos-para-trazabilidad-de-tareas).

## Fase 1: Preparación

**Propósito**: confirmar alcance, contratos y entorno sin alterar configuración ni crear proyectos nuevos.

- [X] T001 Comprobar rama `OH_RUT-02_Crear_versionar_rutas`, estado de los tres repositorios y prerrequisitos en `specs/E04-rutas-y-asignaciones/RUT-02/quickstart.md`.
- [X] T002 Revisar el contrato, permisos, `IsPlaceholder` y orden de bloqueos entre catálogo, versión y reservas en `specs/E04-rutas-y-asignaciones/RUT-02/contracts/api.md` y `specs/E04-rutas-y-asignaciones/RUT-02/research.md`; la copia no consulta historial de asignaciones.
- [X] T003 [P] Consultar `frontend/AGENTS.md`, la guía local `frontend/node_modules/next/dist/docs/` y `docs/insumos/sistema-visual-hub/README.md` para las rutas, tarjetas y accesibilidad del incremento.

## Fase 2: Fundamentos comunes

**Propósito**: definir identidad, validación, reserva y persistencia compartidas para las historias. El historial detallado de asignaciones corresponde a RUT-03.

- [X] T004 [P] Crear pruebas unitarias de identidad, estado inicial, origen, token y apariciones independientes en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Routes/RouteModelTests.cs` conforme a `data-model.md`.
- [ ] T005 [P] Crear pruebas unitarias de comparación de nombres y liberación de reserva en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Routes/RouteNamePolicyTests.cs`: mayúsculas, tildes, `ñ`/`n`, formas canónicas, signos, espacios interiores, versiones de la misma ruta y rutas distintas.
- [X] T006 Implementar identidad y metadatos en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Routes/Route.cs` según `data-model.md`: `Route.Id`, `Route.CreatedByUserId`, `Route.CreatedAt`.
- [X] T007 Implementar la versión y sus invariantes en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Routes/RouteVersion.cs` según `data-model.md`: `RouteVersion.Id`, `RouteVersion.RouteId`, `RouteVersion.VersionNumber`, `RouteVersion.Name`, `RouteVersion.IsActive`, `RouteVersion.BasedOnVersionId`, `RouteVersion.CreatedByUserId`, `RouteVersion.CreatedAt`, `RouteVersion.Version`.
- [X] T008 Implementar la identidad y referencias de cada aparición concreta en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Routes/RouteVersionActivity.cs` según `data-model.md`: `RouteVersionActivity.Id`, `RouteVersionActivity.RouteVersionId`, `RouteVersionActivity.ActivityId`, `RouteVersionActivity.Position`; permitir identidades distintas para la misma actividad conforme a la regla del tipo. **[Histórica: regla de repetición sustituida; ver RUT-03 T006–T010.]**
- [X] T009 Implementar unidades de requisito en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Routes/RouteVersionRequirement.cs` según `data-model.md`: `RouteVersionRequirement.Id`, `RouteVersionRequirement.RouteVersionId`, `RouteVersionRequirement.ActivityTypeId`, `RouteVersionRequirement.Position`; conservar repeticiones por tipo.
- [X] T010 Implementar la reserva por ruta en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Routes/RouteNameReservation.cs` según `data-model.md`: `RouteNameReservation.ComparisonKey`, `RouteNameReservation.RouteId`.
- [X] T011 Implementar la política de comparación acordada en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Routes/RouteNamePolicy.cs`, conservando el nombre visible y sin introducir equivalencias adicionales ni truncado; verificar los casos de T005.
- [X] T012 Definir contratos de reserva, lectura de `IsPlaceholder` y escritura atómica en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Routes/IRouteStore.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Routes/RouteContracts.cs`, conforme a `specs/E04-rutas-y-asignaciones/RUT-02/contracts/api.md`; la copia no requiere proveedor de historial.
- [X] T013 Configurar relaciones, referencias de origen y reserva, unicidad por ruta/número y token en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs` según los campos de `data-model.md` citados en T006–T010; no imponer unicidad de versión y actividad que impida las repeticiones permitidas. **[Histórica: regla de repetición sustituida; ver RUT-03 T006–T010.]**
- [X] T014 Generar la migración EF posterior a `Tip02ActivityTemplates` y su diseñador en `../GMG-FM-HubDatabase_DB/Migraciones/`, actualizar `../GMG-FM-HubDatabase_DB/Migraciones/HubDbContextModelSnapshot.cs` y generar el SQL incremental idempotente `../GMG-FM-HubDatabase_DB/010-rut-02-rutas.sql` si el consecutivo sigue libre; verificar la migración anterior real y no alterar migraciones aplicadas.

**Control**: contrato y modelo compartidos definidos; la revisión de equivalencia SQL y las carreras quedan en T053–T054, antes de habilitar el incremento.

## Fase 3: Historia 1 — Crear una ruta (P1; MVP)

**Objetivo**: crear una ruta activa con actividades disponibles y requisitos por tipo para ambos roles; no permitir concretas duplicadas con ningún valor de `IsPlaceholder`. El cambio posterior se implementa y verifica mediante RUT-03 T006–T010.

**Prueba independiente de la regla posterior**: ambos roles crean una ruta con una actividad y dos requisitos por tipo. Intentar duplicar la actividad con la marca activa y desactivada debe rechazarse sin guardar; la validación posterior está pendiente.

### Pruebas de US1

- [ ] T015 [P] [US1] Crear pruebas de creación y proyecciones en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Routes/CreateRouteServiceTests.cs` y `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Routes/RouteOptionsRepositoryTests.cs`: marca verdadera/falsa, apariciones con identidad distinta, requisitos repetidos, selección oculta, fallos de repositorio y ausencia de guardado parcial.
- [X] T016 [P] [US1] Crear pruebas de autorización y contrato de creación y selectores mínimos en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Routes/RoutesCreationControllerTests.cs`, incluidos `401`, ambos roles, `isPlaceholder`, `409 repetition_not_allowed` y ausencia de datos administrativos.
- [X] T017 [P] [US1] Crear pruebas de cliente y tratamiento de `isPlaceholder`, `400`, `409 repetition_not_allowed` y errores en `frontend/src/app/shared/routes/routes-client.test.ts`.
- [X] T018 [P] [US1] Crear pruebas del formulario en `frontend/src/app/shared/routes/route-create-form.test.tsx`: permitir repetición con tipo marcado, impedirla con tipo desmarcado o dato no disponible, mostrar errores y conservar el formulario; los requisitos por tipo siguen siendo repetibles. **[Histórica: regla de repetición sustituida; ver RUT-03 T006–T010.]**

### Implementación de US1

- [X] T019 [US1] Implementar reglas de creación, nombre, unidad mínima y repetición condicionada por `IsPlaceholder` en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Routes/CreateRouteService.cs`, usando los campos de `data-model.md`: `RouteVersion.Name`, `RouteVersion.IsActive`, `RouteVersionActivity.ActivityId`, `RouteVersionRequirement.ActivityTypeId`, `ActivityType.IsPlaceholder`. **[Histórica: regla de repetición sustituida; ver RUT-03 T006–T010.]**
- [X] T020 [US1] Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Routes/RouteOptionsRepository.cs` proyecciones mínimas de tipos y actividades con `isPlaceholder` vigente y filtrado de actividades disponibles para ambos roles; no abrir los controladores administrativos.
- [X] T021 [US1] Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Routes/RouteCreationRepository.cs` creación atómica y reserva de nombre; revalidar disponibilidad y `IsPlaceholder` bajo bloqueo transaccional compatible con sincronización y edición de `ACTIVITY_TYPE`, orden determinista y rollback según `specs/E04-rutas-y-asignaciones/RUT-02/research.md`.
- [X] T022 [US1] Exponer creación y selectores autorizados para ambos roles en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/RoutesController.cs`, aplicando sesión, Origin y respuestas de `specs/E04-rutas-y-asignaciones/RUT-02/contracts/api.md`.
- [X] T023 [US1] Registrar directamente los servicios y repositorios de US1 en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` después de fijar sus contratos; no registrar fuente ficticia de asignaciones.
- [X] T024 [US1] Implementar DTO, llamadas y errores tipados en `frontend/src/app/shared/routes/routes-client.ts`, usando el cliente compartido y el contrato acordado.
- [X] T025 [US1] Implementar el formulario accesible en `frontend/src/app/shared/routes/route-create-form.tsx`: diferenciar actividades y requisitos, permitir o impedir repetición según `isPlaceholder`, conservar entrada y presentar `409` si cambió la marca antes de guardar. **[Histórica: regla de repetición sustituida; ver RUT-03 T006–T010.]**
- [X] T026 [P] [US1] Implementar estilos responsivos y foco visible del formulario en `frontend/src/app/shared/routes/routes-page.module.css`, siguiendo `docs/insumos/sistema-visual-hub/README.md`.
- [X] T027 [US1] Integrar sesión, carga, errores y creación en `frontend/src/app/shared/routes/routes-catalog.tsx` y `frontend/src/app/shared/routes/page.tsx`; excluir edición de contenido y agregar copia en US3.
- [ ] T028 [US1] Ejecutar y documentar en `specs/E04-rutas-y-asignaciones/RUT-02/quickstart.md` las pruebas unitarias de T015–T018 y el resultado independiente del MVP, sin declarar aprobada la validación SQL no ejecutada.

## Fase 4: Historia 2 — Consultar rutas y gestionar estado (P1; alcance parcial)

**Objetivo**: consultar versiones y su estado; SuperAdmin activa o desactiva. La edición de contenido queda diferida en este incremento, incluso si el historial es verificable.

**Prueba independiente**: con rutas sintéticas creadas o preparadas en pruebas, ambos roles consultan nombre/número/estado e inactivas; SuperAdmin cambia estado, Coordinación recibe `403` y un token obsoleto produce `409`.

### Pruebas de US2

- [ ] T029 [P] [US2] Crear pruebas de consulta, filtro de inactivas, cambio de estado y errores del repositorio en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Routes/RouteQueryAndStatusTests.cs`.
- [ ] T030 [P] [US2] Crear pruebas de `401`/`403`/`404`/`409`, Origin y preservación del contenido en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Routes/RouteStatusControllerTests.cs`.
- [X] T031 [P] [US2] Crear pruebas del listado, filtro, estado por rol, conservación de apariciones existentes tras desmarcar y ausencia de edición en `frontend/src/app/shared/routes/route-list.test.tsx`.
- [X] T032 [P] [US2] Crear pruebas de navegación por sesión, roles y cambio obligatorio de contraseña en `frontend/src/shared/components/session-navigation/session-navigation.test.tsx`.

### Implementación de US2

- [X] T033 [US2] Implementar consulta y cambio de estado por versión en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Routes/RouteQueryService.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Routes/RouteStatusService.cs`, según `data-model.md`: `RouteVersion.VersionNumber`, `RouteVersion.Name`, `RouteVersion.IsActive`, `RouteVersion.Version`.
- [X] T034 [US2] Implementar lectura histórica, filtros y actualización con token en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Routes/RouteQueryRepository.cs`, conservando referencias ocultas y apariciones repetidas aunque se haya desmarcado el tipo, sin exponer configuración administrativa.
- [X] T035 [US2] Ampliar secuencialmente `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/RoutesController.cs` con listado, detalle y estado, restringiendo el cambio a SuperAdmin y respetando T022.
- [X] T036 [US2] Registrar servicios y repositorios de US2 en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` después de T023; mantener un solo propietario del archivo compartido.
- [X] T037 [US2] Implementar tarjetas, filtro y acción de estado por rol en `frontend/src/app/shared/routes/route-list.tsx`, mostrando nombre y número; la edición queda excluida y la copia se integra en US3.
- [X] T038 [US2] Integrar listado, cliente y estados de carga/conflicto en `frontend/src/app/shared/routes/routes-catalog.tsx` y `frontend/src/app/shared/routes/routes-client.ts` después de T024 y T027.
- [X] T039 [US2] Añadir navegación de rutas para ambos roles autenticados en `frontend/src/shared/components/session-navigation/session-navigation.tsx`, respetando la sesión y el cambio obligatorio de contraseña.
- [ ] T040 [US2] Ejecutar T029–T032 y registrar en `specs/E04-rutas-y-asignaciones/RUT-02/quickstart.md` el resultado independiente de consulta y estado, sin afirmar que la edición diferida está implementada.

## Fase 5: Historia 3 — Crear nuevas versiones (P1)

**Objetivo**: implementar copia funcional por ambos roles sin depender del historial, conservando el origen. La regla posterior exige corregir manualmente concretas duplicadas antes de guardar. La edición de contenido sigue diferida.

**Prueba independiente de la regla posterior**: ambos roles pueden copiar sin consultar historial. Si la fuente contiene concretas duplicadas, la vista previa las informa y la persona las retira manualmente antes de guardar; la fuente y los requisitos heredados permanecen intactos.

### Pruebas de US3

- [ ] T041 [P] [US3] Crear pruebas en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Routes/RouteCopyTests.cs`: ambos roles y fuentes asignadas, históricas o sin asignaciones; copiar sin consulta de historial, incluso si su fuente no está disponible; `401`/`403`, token obsoleto, omisiones, copia vacía, referencias ajenas, tipos marcados/desmarcados, `409 repetition_not_allowed`, nuevas identidades y ausencia de cambios parciales. Crear pruebas de edición diferida en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Routes/RoutesDeferredEditingControllerTests.cs`: `401` sin sesión, `403` sin rol autorizado, `503` para actores autorizados y ausencia de cambios.
- [X] T042 [P] [US3] Crear pruebas de permisos, vista previa y formulario en `frontend/src/app/shared/routes/routes-catalog.test.tsx` y `frontend/src/app/shared/routes/route-copy-form.test.tsx`: informar repeticiones que requieren ajuste, conservar propuesta y origen ante `409`, manejar actividades ocultas y no ofrecer edición.

### Implementación de US3

- [X] T043 [US3] Implementar autorización por sesión y rol, validación de origen y reglas de copia y repetición en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Routes/CopyRouteVersionService.cs`, conforme a `specs/E04-rutas-y-asignaciones/RUT-02/data-model.md` y `specs/E04-rutas-y-asignaciones/RUT-02/contracts/api.md`; ambos roles copian sin comprobar asignaciones y no se eliminan repeticiones silenciosamente. **[Histórica: regla de repetición sustituida; ver RUT-03 T006–T010.]**
- [X] T044 [US3] Implementar copia atómica en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Routes/RouteCopyRepository.cs`: bloquear versión y tipos en orden compatible, revalidar token, disponibilidad e `IsPlaceholder`, generar identidades nuevas, heredar estado y reservar nombre/número; preservar origen e historial y revertir ante error, sin consultar asignaciones. **[Histórica: regla de repetición sustituida; ver RUT-03 T006–T010.]**
- [X] T045 [US3] Ampliar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/RoutesController.cs` después de T035 con vista previa y copia por rol; informar omisiones y repeticiones que requieren ajuste, responder `409 repetition_not_allowed` cuando corresponda y implementar el rechazo de edición diferida con `401`, `403` o `503` según la sesión y el rol, sin modificar datos.
- [X] T046 [US3] Registrar servicios y repositorios de copia en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` después de T036, sin proveedor ficticio de historial.
- [X] T047 [US3] Implementar vista previa y formulario accesible de copia en `frontend/src/app/shared/routes/route-copy-form.tsx`, con omisiones, repetición según marca vigente, ajuste explícito de apariciones y conservación de la entrada ante error. **[Histórica: regla de repetición sustituida; ver RUT-03 T006–T010.]**
- [X] T048 [US3] Integrar capacidad, acciones y errores de copia en `frontend/src/app/shared/routes/route-list.tsx`, `frontend/src/app/shared/routes/routes-catalog.tsx` y `frontend/src/app/shared/routes/routes-client.ts` después de T037–T038; el servidor revalida la autorización.
- [X] T049 [US3] Mantener en `specs/E04-rutas-y-asignaciones/RUT-03/pendientes.md` y `specs/E04-rutas-y-asignaciones/RUT-02/pendientes.md` el traspaso de asignación y resultado por aparición, preservación de asignaciones de la fuente y coordinación futura de edición y primera asignación; la copia no depende del historial.
- [ ] T050 [US3] Ejecutar T041–T042 y registrar en `specs/E04-rutas-y-asignaciones/RUT-02/quickstart.md` los resultados de copia y errores; separar las comprobaciones de asignaciones reales diferidas a RUT-03.

**Control**: ambos roles pueden copiar cualquier versión sin consultar asignaciones; los casos con asignaciones reales de CE-002 y CE-003 requieren integración posterior y validación SQL.

## Fase 6: Validación y documentación transversal

- [X] T051 Revisar `../GMG-FM-HubDatabase_DB/Migraciones/` y `../GMG-FM-HubDatabase_DB/010-rut-02-rutas.sql` —o el consecutivo libre confirmado en T014— contra `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs`, comprobando intervalo desde TIP-02, índices, apariciones repetidas y equivalencia sin alterar migraciones previas.
- [ ] T052 Ejecutar los comandos de backend y frontend descritos en `specs/E04-rutas-y-asignaciones/RUT-02/quickstart.md` y registrar resultados reales, errores y advertencias en ese archivo.
- [X] T053 Validar en SQL Server de pruebas autorizado, o registrar el bloqueo en `specs/E04-rutas-y-asignaciones/RUT-02/quickstart.md`, la equivalencia .NET/SQL de nombres, no truncado, colisiones simuladas y concurrencia de reservas; no habilitar el comportamiento sin evidencia.
- [X] T054 Validar en SQL autorizado, o registrar el bloqueo en `specs/E04-rutas-y-asignaciones/RUT-02/quickstart.md`, ambos órdenes de desmarcar `IsPlaceholder` frente a crear y copiar con repeticiones: rechazo si desmarcar confirma primero y conservación si guardar confirma primero; comprobar sincronización de catálogo, bloqueo compatible, orden y rollback. Las carreras entre edición y asignaciones se verifican en RUT-03. **[Histórica: regla de repetición sustituida; ver RUT-03 T006–T010.]**
- [ ] T055 Revisar teclado, foco, contraste, lector de pantalla y móvil/tableta/escritorio en `frontend/src/app/shared/routes/routes-page.module.css`; registrar observaciones y mediciones CE-001, CE-004 y CE-005 en `specs/E04-rutas-y-asignaciones/RUT-02/quickstart.md` cuando se ejecuten.
- [ ] T056 Actualizar `docs/insumos/modelo-datos-borrador.md`, `docs/insumos/reglas-negocio-y-decisiones-tecnicas.md` y `specs/E04-rutas-y-asignaciones/RUT-02/checklists/requirements.md` con lo implementado y validado; conservar como diferidos los casos CE-002/003 con asignaciones y la integración con RUT-03/RUT-06.
- [ ] T057 Revisar autorización por acción, Origin, errores sanitizados, control de catálogo y ausencia de proveedor permisivo o datos reales en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/RoutesController.cs` y `frontend/src/app/shared/routes/routes-catalog.tsx`.

## Dependencias y orden de ejecución

- **Fase 1 → Fase 2 → US1 → US2 → US3**: el modelo y el contrato anteceden a las historias; los archivos compartidos se modifican secuencialmente. T045 sigue a T035; T046 sigue a T036; T048 sigue a T037–T038.
- **Fase 6**: T051–T057 verifican las historias incluidas. Si no hay SQL autorizado, registrar el bloqueo de habilitación; no declarar la validación aprobada.
- **RUT-03/RUT-06**: la edición de contenido, fuente histórica de asignaciones, su coordinación con la primera asignación, asignación y resultado por aparición, casos CE-002/003 con asignaciones y avance permanecen diferidos. Antes de habilitar la integración de edición y asignación deben verificarse todas las vías de escritura bajo el protocolo compartido; la copia no depende de ese historial.

## Oportunidades de trabajo paralelo

- **Fundamentos**: T004 y T005 escriben pruebas en archivos distintos tras T001–T003; los modelos y la migración siguen el orden de dependencias.
- **US1**: T015, T016, T017 y T018 pueden preparar pruebas en archivos distintos tras los fundamentos. T026 puede desarrollar estilos tras acordar el contrato de componentes; T027 espera cliente y formulario.
- **US2**: T029, T030, T031 y T032 preparan pruebas en archivos distintos tras los fundamentos; la integración de T035/T036/T038 espera las tareas de US1 que modifican los mismos archivos.
- **US3**: T041 y T042 preparan pruebas en archivos distintos tras los fundamentos; T045/T046/T048 esperan los archivos compartidos de US2.
- Un único responsable integra `RoutesController.cs`, `Program.cs`, `HubDbContext.cs`, `routes-catalog.tsx`, `routes-client.ts`, navegación y snapshot; no ejecutar en paralelo tareas que editen el mismo archivo.

## Estrategia de implementación

1. Preparar fundamentos con datos sintéticos, sin agregar proveedores ficticios de asignaciones; la copia no depende del historial.
2. Entregar US1, seguido de consulta, estado y navegación de US2.
3. Implementar y verificar copia funcional de US3 conforme a permisos, marca de tipo y contrato transaccional, sin consultar historial; mantener la edición diferida.
4. Ejecutar validaciones transversales y registrar evidencia real; trasladar a RUT-03 las condiciones pendientes sin desplegar ni hacer merge.
