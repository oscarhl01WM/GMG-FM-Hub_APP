---
description: "Tareas de la primera fase de SEG-03: tabla de seguimiento"
---

# Tareas: SEG-03 — vista de seguimiento de actividades

**Entrada:** [especificación](spec.md), [plan](plan.md), [investigación](research.md), [modelo](data-model.md), [contrato](contracts/api.md) y [guía de validación](quickstart.md).

**Alcance:** tabla de solo lectura, filtros y paginación por asignación, caché existente, ruta vigente y estado explícito de fuentes no disponibles. Esta etapa abre la pantalla individual existente de SEG-01 y refleja el resultado y el estado en la tabla. La actualización masiva queda fuera de esta etapa; integrar los valores de campos especiales no forma parte de la solicitud actual. La validación funcional y de datos reales debe distinguirse de las pruebas sintéticas.

**Autorización de implementación:** después de la restricción inicial limitada a la especificación, la persona usuaria autorizó modificar el código. La fuente real de resultados se había diferido inicialmente y después se solicitó integrarla al estar disponible SEG-01/SEG-02; la presentación de coordinaciones homónimas sigue pendiente.

**Pruebas:** la constitución exige pruebas unitarias para los comportamientos relevantes; las tareas siguientes las incluyen. Las comprobaciones integradas se describen en [quickstart.md](quickstart.md), sin seleccionar una herramienta general de integración o E2E. No usar datos reales ni desplegar sin las validaciones institucionales correspondientes.

**Formato:** `- [ ] Tnnn [P?] [USn?] acción y ruta`. `[P]` indica que puede hacerse en paralelo con otras tareas marcadas dentro de la misma etapa una vez completadas sus dependencias, usando archivos distintos. Cada responsable debe evitar editar simultáneamente archivos compartidos.

## Fase 1: Preparación

**Propósito:** confirmar las fuentes y restricciones antes de tocar código. La generación de este archivo no ejecuta las tareas.

- [x] T001 Revisar ramas, cambios existentes y permisos de trabajo en `specs/E05-seguimiento/SEG-03/plan.md`, `../GMG-FM-BackEndHub_APP/backend/` y `../GMG-FM-HubDatabase_DB/`; respetar la restricción vigente de edición y no sobrescribir cambios ajenos.
- [x] T002 [P] Revisar compatibilidad de las rutas y cliente con `frontend/AGENTS.md`, `frontend/package.json` y la documentación instalada en `frontend/node_modules/next/dist/docs/` antes de escribir código frontend.
- [x] T003 [P] Inventariar los campos de identidad y coordinación disponibles en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/StudentCrmCacheRecord.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheService.cs`; registrar en `specs/E05-seguimiento/SEG-03/research.md` cualquier dato necesario que no esté cubierto, sin inferir una ampliación.
- [x] T004 Verificar fuente y estado local de asignaciones, configuración capturada y ruta vigente en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/SqlStudentActivityAssignmentsQuery.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/SqlStudentRouteQuery.cs`; registrar dependencias reales en `specs/E05-seguimiento/SEG-03/research.md` después de T003.
- [x] T005 Confirmar el contrato y propietario de archivos compartidos en `specs/E05-seguimiento/SEG-03/contracts/api.md`, `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` y `frontend/src/shared/components/session-navigation/session-navigation.tsx`; coordinar una sola persona responsable por cada archivo transversal.

## Fase 2: Fundamentos

**Propósito:** establecer los contratos de lectura, autorización y disponibilidad que necesitan las historias. Completar T001–T005 antes de las tareas de esta fase.

- [x] T006 Definir modelos y enums de lectura en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingContracts.cs` conforme a [data-model.md](data-model.md#campos-de-referencia-para-las-tareas): `Negocio.StudentId`, `Negocio.businessState`, `Asignación.Id`, `Asignación.Status`, `Ruta.state`, `Resultado.state`, `Coordinación.selection`, `Tabla.page` y `Tabla.pageSize`; no exponer credenciales, IDs CRM ni entidades EF.
- [x] T007 Definir el contrato interno por parejas asignación/campo y el proveedor explícito no implementado en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/IActivityTrackingResultsSource.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/UnavailableActivityTrackingResultsSource.cs`, usando [data-model.md](data-model.md#campos-de-referencia-para-las-tareas) para `CampoEspecial.fieldId`, `CampoEspecial.valueState` y `Resultado.state`; las respuestas omitidas no confirman ausencia.
- [x] T008 Definir el contrato de consulta de asignaciones autorizadas en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/IActivityTrackingQuery.cs`, con [data-model.md](data-model.md#campos-de-referencia-para-las-tareas): `Negocio.StudentId`, `Asignación.Id`, `Asignación.Status`, `Asignación.TemplateSnapshot`, `Asignación.CriterionSnapshot` y `Ruta.state`; prohibir paginar estudiantes antes de formar filas.
- [x] T009 Definir tipos y cliente de lectura en `frontend/src/app/shared/activity-tracking/activity-tracking-client.ts` según `specs/E05-seguimiento/SEG-03/contracts/api.md`, incluidas respuestas 202/400/401/403/409/503, cancelación y ausencia de dependencias directas de HubSpot.
- [x] T010 Implementar el registro coordinado de dependencias y el uso de ASP.NET Core Data Protection en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs`, después de T006–T008; comprobar un único proveedor por interfaz y no agregar secretos versionados.

**Punto de control:** contratos y propiedad de archivos acordados. Las tareas de US2 y US3 se prueban de forma independiente con sus propias entradas, pero se integran sobre la vista base de US1; no deben editar los mismos archivos a la vez.

## Fase 3: US1 — Consultar la tabla (P1, MVP)

**Objetivo:** mostrar una fila autorizada por asignación, sus ocho columnas, ruta vigente y estados de disponibilidad, sin acciones de fase 2.

**Prueba independiente:** con asignaciones sintéticas y un proveedor de resultados no implementado, comprobar ambos roles, cartera propia vacía, asignaciones vigentes y retiradas, reasignación, ruta del negocio y «No disponible», sin consultas directas a HubSpot.

### Pruebas unitarias de US1

- [x] T011 [P] [US1] Crear pruebas de autorización por negocio, carga/parcialidad/antigüedad de caché y coordinación propia sin negocios en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingServiceTests.cs`, con [data-model.md](data-model.md#campos-de-referencia-para-las-tareas) para `Negocio.StudentId`, `Negocio.businessState` y `Coordinación.selection`.
- [x] T012 [P] [US1] Crear pruebas de filas por asignación, retirada/reasignación, ruta vigente y snapshots en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingQueryTests.cs` y `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingProjectionTests.cs`, con [data-model.md](data-model.md#campos-de-referencia-para-las-tareas) para `Asignación.Id`, `Asignación.Status`, `Asignación.TemplateSnapshot`, `Asignación.CriterionSnapshot` y `Ruta.state`.
- [x] T013 [US1] Crear pruebas de fuente ausente, ausencia confirmada, identificadores de campo y resultados con dobles en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingProjectionTests.cs`, con [data-model.md](data-model.md#campos-de-referencia-para-las-tareas) para `CampoEspecial.fieldId`, `CampoEspecial.valueState` y `Resultado.state`.
- [x] T014 [US1] Crear pruebas del endpoint y sus respuestas seguras, sin llamadas a HubSpot ni datos no autorizados, en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingServiceTests.cs`, según `specs/E05-seguimiento/SEG-03/contracts/api.md`.
- [x] T015 [P] [US1] Crear pruebas de las ocho columnas, estado vacío, actividades retiradas, valores especiales y fuente no disponible en `frontend/src/app/shared/activity-tracking/activity-tracking-list.test.tsx`, según `specs/E05-seguimiento/SEG-03/spec.md`.

### Implementación de US1

- [x] T016 [US1] Implementar lectura en lote de asignaciones y ruta vigente en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityTracking/SqlActivityTrackingQuery.cs`, usando [data-model.md](data-model.md#campos-de-referencia-para-las-tareas) para `Negocio.StudentId`, `Asignación.Id`, `Asignación.Status`, `Asignación.TemplateSnapshot`, `Asignación.CriterionSnapshot` y `Ruta.state`; no consultar por fila ni inferir ruta desde un vínculo retirado.
- [x] T017 [US1] Implementar autorización por solicitud y negocio, lectura de caché y resolución de coordinación en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingService.cs`, usando [data-model.md](data-model.md#campos-de-referencia-para-las-tareas) para `Negocio.StudentId`, `Negocio.businessState` y `Coordinación.selection`; ninguna opción ni total revela negocios denegados.
- [ ] T018 [US1] Implementar proyección de estados, resultados y campos especiales de cada asignación en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingResultsProjection.cs` y la fuente en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityTracking/SqlActivityTrackingResultsSource.cs`, aplicando TIP-02 con snapshots propios y distinguiendo `-`, «No disponible» y cero.

  **Avance:** se implementaron resultado y estado. La fuente consulta en lote asignaciones autorizadas, reevalúa con SEG-01 y respeta su guardia; los casos sintéticos cubren notas, asistencia, aprobación, módulos, resultados históricos y filtros. La consulta SQL se probó con un identificador sintético sin coincidencia. Los valores de campos especiales quedan pendientes fuera de esta solicitud; la validación completa permanece en T022.
- [x] T019 [US1] Implementar `GET /api/v1/activity-tracking` en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTrackingController.cs`, traduciendo los resultados del servicio según `specs/E05-seguimiento/SEG-03/contracts/api.md` y revalidando sesión y permisos en servidor.
- [x] T020 [US1] Crear la ruta y tabla de lectura en `frontend/src/app/shared/activity-tracking/page.tsx` y `frontend/src/app/shared/activity-tracking/activity-tracking-list.tsx`, usando `frontend/src/app/shared/activity-tracking/activity-tracking-client.ts` y las ocho columnas de `specs/E05-seguimiento/SEG-03/spec.md`; no mostrar IDs como datos, edición en la tabla ni métricas. La navegación al seguimiento individual existente fue solicitada posteriormente.
- [x] T021 [US1] Integrar el enlace autorizado y su estado activo en `frontend/src/shared/components/session-navigation/session-navigation.tsx` y `frontend/src/shared/components/session-navigation/session-navigation.test.tsx`, manteniendo el control de servidor independiente de la navegación.
- [ ] T022 [US1] Validar los escenarios independientes de US1 y registrar evidencia sintética y limitaciones de la integración de resultados en `specs/E05-seguimiento/SEG-03/quickstart.md`; no presentar pruebas sintéticas como validación de datos reales.

**Punto de control de US1:** tabla consultable con fuentes disponibles, `No disponible` cuando proceda y sin acciones de segunda fase. La validación visual de opciones homónimas está bloqueada por SEG03-PROJ-01.

## Fase 4: US2 — Filtrar y paginar (P1)

**Objetivo:** combinar filtros sobre todo el conjunto autorizado de asignaciones y paginar sin perder selección ni mezclar coordinaciones.

**Prueba independiente:** con un conjunto sintético de varias páginas y proveedores dobles, aplicar filtros combinados, navegar, cambiar coordinación, renovar referencias y limpiar; comparar filas y totales con el conjunto autorizado completo.

### Pruebas unitarias de US2

- [x] T023 [US2] Crear pruebas de coincidencias parciales, combinación AND, filtros de retiradas/estado/ruta y ausencia de valores reales ante fuente no disponible en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingServiceTests.cs`, según `specs/E05-seguimiento/SEG-03/contracts/api.md`.
- [x] T024 [US2] Crear pruebas de orden, totales, ajuste de página y paginación después de filtrar en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingServiceTests.cs`, con [data-model.md](data-model.md#campos-de-referencia-para-las-tareas) para `Tabla.page`, `Tabla.pageSize` y `Asignación.Id`.
- [x] T025 [US2] Crear pruebas de referencias de coordinación, cartera propia vacía, homónimos separados, reautorización y expiración en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/CoordinationReferenceTests.cs` y `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingServiceTests.cs`, con [data-model.md](data-model.md#campos-de-referencia-para-las-tareas) para `Coordinación.selection`; la distinción visual sigue pendiente SEG03-PROJ-01.
- [x] T026 [P] [US2] Crear pruebas de filtros, paginación, restauración, respuestas tardías y renovación de selección en `frontend/src/app/shared/activity-tracking/activity-tracking-list.test.tsx`, según `specs/E05-seguimiento/SEG-03/contracts/api.md`.

### Implementación de US2

- [x] T027 [US2] Implementar comparación de filtros y proyección textual compartida en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingService.cs`, con [data-model.md](data-model.md#campos-de-referencia-para-las-tareas) para `Negocio.businessState`, `Asignación.Status`, `CampoEspecial.valueState`, `Resultado.state` y `Ruta.state`; no tratar «No disponible» como resultado real.
- [x] T028 [US2] Integrar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingService.cs` el filtrado del conjunto completo autorizado, orden estable, totales y paginación según [data-model.md](data-model.md#campos-de-referencia-para-las-tareas): `Asignación.Id`, `Tabla.page` y `Tabla.pageSize`; no truncar datos en silencio.
- [x] T029 [US2] Implementar referencias protegidas, selección por identidad y renovación en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityTracking/CoordinationReferenceService.cs`, según [data-model.md](data-model.md#campos-de-referencia-para-las-tareas): `Coordinación.selection`; reautorizar, conservar coordinación propia sin negocios y no usar nombres como identidad.
- [x] T030 [US2] Integrar parámetros y manejo de referencias obsoletas en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTrackingController.cs` conforme a `specs/E05-seguimiento/SEG-03/contracts/api.md`, una vez completados T027–T029.
- [x] T031 [US2] Implementar controles de filtros y paginación en `frontend/src/app/shared/activity-tracking/activity-tracking-list.tsx`; respetar `specs/E05-seguimiento/SEG-03/contracts/api.md`, la selección lógica renovada y la exclusión de avisos adicionales por falta de fuente de resultados.
- [x] T032 [US2] Manejar en `frontend/src/app/shared/activity-tracking/activity-tracking-client.ts` y `frontend/src/app/shared/activity-tracking/activity-tracking-list.tsx` la cancelación y las respuestas obsoletas, `409`, carga parcial, página ajustada, estado vacío y reintento según `specs/E05-seguimiento/SEG-03/contracts/api.md`.
- [ ] T033 [US2] Validar con datos sintéticos los filtros y páginas de `specs/E05-seguimiento/SEG-03/quickstart.md`, incluyendo igual nombre de coordinación sin mezclar identidades; mantener como pendiente la distinción visual SEG03-PROJ-01.

**Punto de control de US2:** filtros y paginación verificables independientemente con datos sintéticos. La presentación visual para elegir coordinaciones homónimas no se declara terminada hasta resolver SEG03-PROJ-01.

## Fase 5: US3 — Usar la vista accesiblemente (P2)

**Objetivo:** permitir operar la tabla y sus controles con teclado y en distintas pantallas, siguiendo el sistema visual del Hub.

**Prueba independiente:** recorrer la vista y todos sus controles mediante teclado, revisar el texto accesible de los estados y comprobar desplazamiento localizado en tamaños representativos.

### Pruebas unitarias de US3

- [ ] T034 [P] [US3] Crear pruebas de etiquetas, foco, teclado y texto accesible de guiones, retiradas y estados en `frontend/src/app/shared/activity-tracking/activity-tracking-list.test.tsx`, conforme a `specs/E05-seguimiento/SEG-03/spec.md`.
- [x] T035 [P] [US3] Crear pruebas de navegación autorizada, estado activo y ausencia de enlaces de fase 2 en `frontend/src/shared/components/session-navigation/session-navigation.test.tsx`, después de finalizar T021.

### Implementación de US3

- [x] T036 [US3] Aplicar tokens del sistema visual, adaptación a móvil y desplazamiento localizado en `frontend/src/app/shared/activity-tracking/activity-tracking.module.css`, usando `docs/insumos/sistema-visual-hub/README.md` y `docs/insumos/sistema-visual-hub/tokens-hub.css`.
- [x] T037 [US3] Ajustar etiquetas, foco visible, texto accesible para `-` y estados no basados solo en color en `frontend/src/app/shared/activity-tracking/activity-tracking-list.tsx` después de T031–T032, según `specs/E05-seguimiento/SEG-03/spec.md`.
- [ ] T038 [US3] Ejecutar la revisión de teclado, pantalla pequeña y contraste de `specs/E05-seguimiento/SEG-03/quickstart.md` con datos sintéticos y registrar evidencia y limitaciones en ese archivo.

  **Bloqueo:** la política administrada del navegador rechazó el origen local de la prueba sintética. No se usó otra superficie para eludirla; la revisión manual permanece pendiente.

## Fase 6: Cierre y aspectos transversales

- [x] T039 Revisar SEG03-PROJ-01 y mantener registrado en `specs/E05-seguimiento/SEG-03/plan.md` que la distinción visual de coordinaciones homónimas requiere decisión transversal; no inventar etiquetas ni exponer identificadores CRM.
- [x] T040 Si T003 identifica un campo CRM faltante, definir y coordinar el cambio en `specs/E05-seguimiento/SEG-03/plan.md` y `specs/E05-seguimiento/SEG-03/data-model.md`; solo tras aclarar alcance y restricciones de edición, coordinar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentContracts.cs`, `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheService.cs` y el refresco/mapeo correspondiente, sin agregar lectura directa a la consulta de seguimiento. **No aplicó en esta implementación:** no se identificó ampliación de caché ni cambio de esquema para los datos disponibles.
- [x] T041 Si T040 confirma un cambio de esquema autorizado, coordinar modelo, migración EF, metadatos, snapshot y script SQL idempotente en `../GMG-FM-HubDatabase_DB/README.md` y rutas de migración correspondientes; comprobar equivalencia sin modificar migraciones aplicadas. **No aplicó en esta implementación:** no se identificó ampliación de caché ni cambio de esquema para los datos disponibles.
- [x] T042 Ejecutar las pruebas y verificaciones apropiadas documentadas en `specs/E05-seguimiento/SEG-03/quickstart.md` desde `../GMG-FM-BackEndHub_APP/backend/` y `frontend/` cuando exista implementación; registrar comandos, resultados y fallos sin afirmar pruebas no ejecutadas.

  **Alcance de la marca:** se ejecutaron las verificaciones automatizadas descritas en quickstart. La revisión manual T038 y las pruebas SQL aisladas omitidas siguen pendientes.
- [ ] T043 Revisar permisos, opciones y totales, indisponibilidad sin avisos adicionales de resultados, política de caché, accesibilidad y ausencia de acciones de fase 2 contra `specs/E05-seguimiento/SEG-03/spec.md` y `specs/E05-seguimiento/SEG-03/contracts/api.md`; documentar desviaciones en `specs/E05-seguimiento/SEG-03/quickstart.md`.
- [x] T044 Actualizar `specs/E05-seguimiento/SEG-03/plan.md`, `specs/E05-seguimiento/SEG-03/checklists/requirements.md` y `specs/E05-seguimiento/SEG-03/quickstart.md` con evidencia real y pendientes, manteniendo explícitas la fuente de SEG-01, SEG03-PROJ-01 y la validación institucional.
- [x] T045 Integrar únicamente resultado y estado de SEG-01/SEG-02 en la tabla y permitir abrir la pantalla individual por asignación. Cubrir evaluación, filtros, relectura tras guardar y autorización; mantener la actualización masiva fuera de esta etapa y los valores de campos especiales pendientes.

## Dependencias y orden de ejecución

- **Fase 1 → fase 2:** acordar contrato y propiedad antes de registrar dependencias o escribir código.
- **Fundamentos → US1:** T006–T010 preceden a implementación y pruebas de la vista; T016–T020 siguen a sus pruebas T011–T015. T021 se coordina con navegación compartida.
- **US1 → US2:** la vista y consulta base se integran antes de modificar sus archivos compartidos; las pruebas T023–T025 se consolidaron en archivos compartidos y deben coordinarse; T026 usa un archivo frontend distinto. T027–T032 se integran secuencialmente donde compartan archivos.
- **US2 → US3:** los controles deben existir antes de validar su accesibilidad; T034 y T035 pueden prepararse en paralelo después de T021 y de congelar el contrato de la interfaz. T036 no debe competir con T037 por los mismos archivos.
- **Cierre:** T039–T044 siguen al trabajo afectado; T040–T041 son condicionales. La validación real de SEG-01, los agregados PRO-16/PRO-20 y la presentación homónima transversal no se dan por completados con esta lista.

## Ejemplos de trabajo paralelo

- **US1:** tras T006–T010, coordinar T011–T015 por archivo: varias pruebas se consolidaron en `ActivityTrackingServiceTests.cs` y `ActivityTrackingProjectionTests.cs`; T015 usa un archivo frontend distinto.
- **US2:** tras acordar la vista base y el contrato, coordinar T023–T025 en `ActivityTrackingServiceTests.cs` y `CoordinationReferenceTests.cs`; T026 usa un archivo frontend distinto. Coordinar después las modificaciones de servicio, controlador y lista.
- **US3:** tras estabilizar los componentes y terminar T021, preparar T034 y T035 en archivos de prueba distintos; integrar T036 y T037 con propietarios claros.

## Estrategia de entrega

1. Completar preparación y fundamentos; implementar US1 y validar su tabla con datos sintéticos como MVP de lectura, sin declarar disponible SEG-01.
2. Incorporar US2 y validar filtros y paginación global por asignación; no aprobar la presentación de coordinaciones homónimas hasta resolver SEG03-PROJ-01.
3. Incorporar US3 y cerrar pruebas y documentación. La consulta de resultados reales, la validación institucional y la segunda fase conservan sus propios requisitos y dependencias.
