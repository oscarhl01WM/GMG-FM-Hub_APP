---
description: "Tareas de implementación de SEG-04: envío de resultados a HubSpot"
---

# Tareas: SEG-04 — envío controlado de resultados a HubSpot

**Entrada**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contratos](contracts/) y [quickstart.md](quickstart.md).

**Rama**: `OH_SEG-04_Envio-hubspot` en los tres repositorios. **Pruebas**: la constitución exige pruebas unitarias de los métodos y comportamientos relevantes, incluidos límites y errores. No agregar suites nuevas de integración/E2E mientras su estrategia no esté aprobada. Las pruebas ejecutadas y sus resultados se registran en el informe de implementación; las tareas pendientes no se presumen verificadas.

**Límites**: reutilizar la cuenta, `HubSpot:ServiceKey` y pipeline ya configurados por ambiente; no agregar cuenta ni credencial exclusivas. Suponer cuenta administradora y comunicar un rechazo real por permisos. Reutilizar la correspondencia de TIP-01 y los snapshots, sin otra pantalla de mapeos por defecto. La conexión y el adaptador reales forman parte de la implementación; mantener deshabilitadas las escrituras reales mientras no se cumplan D-03/D-04/SEG04-D01/D02/P01/P03 y las validaciones institucionales del plan. Los dobles sintéticos no pueden registrarse como proveedores productivos. P-07 bloquea solo reglas no aprobadas; no inventar rangos numéricos de negocio. No enviar datos ni ejecutar escrituras reales durante las pruebas sintéticas.

**Coordinación**: el estado de SEG-01, las revisiones y la guardia de sincronización existentes no se sustituyen por estados ficticios. `Program.cs`, `HubDbContext.cs`, los contratos de resultado, la política de protección, el retiro y el snapshot EF son archivos compartidos: asignar una persona responsable por archivo y acordar el contrato antes de trabajo paralelo. Los nombres nuevos de rutas de código de esta lista son reservas concretas y pueden ajustarse de manera coordinada si la estructura existente lo exige.

## Formato y rutas

- `[P]` identifica tareas sin dependencia entre sí y con archivos independientes dentro de la misma fase; no indica que se puedan omitir prerrequisitos anteriores.
- `[US1]`, `[US2]` y `[US3]` corresponden a las historias de [spec.md](spec.md). Las fases de preparación, fundamentos y cierre no llevan etiqueta de historia.
- Las referencias `Entity.field` enlazadas a [data-model.md](data-model.md#campos-lógicos-con-restricciones) son campos lógicos, no obligación de crear una tabla por entidad.
- Las rutas son relativas a la raíz de `GMG-FM-Hub_APP`; los repositorios hermanos se referencian mediante `../`.

## Fase 1: Preparación

**Objetivo**: comprobar la línea base y fijar los contratos antes de modificar componentes compartidos.

- [X] T001 Verificar rama y cambios de trabajo en `../GMG-FM-BackEndHub_APP/`, `../GMG-FM-HubDatabase_DB/` y `specs/E05-seguimiento/SEG-04/`; confirmar el siguiente número libre; `020` se usa para la corrección independiente del singleton y se reserva `../GMG-FM-HubDatabase_DB/021-seg-04-envios.sql`, sin sobrescribir scripts existentes.
- [X] T002 Revisar las rutas de resultado y la guardia actual en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityResultsController.cs`, `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/` y `specs/E05-seguimiento/SEG-01/contracts/resultados.md`; registrar las incompatibilidades reales en `specs/E05-seguimiento/SEG-04/contracts/resultados-y-envios.md` antes de editar contratos.
- [X] T003 Revisar `frontend/AGENTS.md`, la documentación instalada pertinente en `frontend/node_modules/next/dist/docs/` y `frontend/src/app/shared/students/[id]/activity-results/` antes de editar interfaz; conservar navegación, foco y captura existentes.
- [X] T004 Acordar responsables de archivos compartidos y protocolo con retiro, grupos y excepciones en `specs/E05-seguimiento/SEG-04/plan.md`; dejar identificadas las tareas bloqueadas por SEG-03, SEG-05 y aprobaciones sin bloquear los componentes independientes.

## Fase 2: Fundamentos compartidos

**Objetivo**: persistencia, seguridad y protección que necesitan las tres historias. Completar antes de conectar el envío real a cualquier interfaz.

### Pruebas unitarias de fundamentos

- [ ] T005 [P] Crear pruebas de aceptación e identidad de operación, duplicados y conflictos en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/SendRequestTests.cs`, usando [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.operationId`, `SendRequest.assignmentId`, `SendRequest.businessCrmId`, `SendRequest.actorId`, `SendRequest.acceptedAt` y `SendRequest.resultVersion`.
- [ ] T006 [P] Crear pruebas de transiciones, caída antes/después del despacho, leases vencidos y no reenvío incierto en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/SendDispatchStateTests.cs`, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.state`, `Dispatch.operationId` y `Dispatch.state`.
- [ ] T007 [P] Crear pruebas de barreras por asignación y por negocio/propiedad, bloqueos temporales y carreras con retiro en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/SendBarrierTests.cs`, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendBarrier.assignmentId` y `SendBarrier.resourceKeys`.
- [X] T008 [P] Crear pruebas de reconocimiento y captura de números, cero, valores inválidos y conservación de snapshots en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTypes/NumericPropertyTests.cs`, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `NumericField.value` y `FieldMapping.propertyType`; mantener P-07 para validaciones de negocio no acordadas.
- [X] T009 [P] Crear pruebas de campos numéricos vinculados, cero, edición y valores inválidos en `frontend/src/app/shared/students/[id]/activity-results/numeric-value.test.ts`, `frontend/src/app/shared/students/[id]/activity-results/activity-result-form.test.tsx` y `frontend/src/app/admin/activity-types/special-properties-form.test.tsx`, usando [data-model.md](data-model.md#campos-lógicos-con-restricciones): `NumericField.value` y `FieldMapping.propertyType`.
- [ ] T010 [P] Crear pruebas de ausencia autoritativa, transición de capacidad, evidencia de escritura y verificación sin escritura en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/SendEvidenceReaderTests.cs`, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SyncEvidence.assignmentId`, `SyncEvidence.sentFieldIds`, `SyncEvidence.confirmedAt` y `PresenceEvidence.checkedFields`.

### Modelo, configuración y persistencia

- [X] T011 Crear el modelo de intención en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/ActivityResults/SendRequest.cs`, con los campos lógicos de [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.operationId`, `SendRequest.assignmentId`, `SendRequest.businessCrmId`, `SendRequest.actorId`, `SendRequest.acceptedAt`, `SendRequest.resultVersion`, `SendRequest.state` y `SendRequest.frozenValues`.
- [X] T012 Crear el modelo de campos seleccionados y valores congelados en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/SendFieldMapping.cs` y coordinar con `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/RouteAssignments/ActivityAssignmentSnapshotFactory.cs` la captura o recuperación histórica confiable de la propiedad principal y `SourceValue`, que no están en el snapshot actual. Reutilizar [data-model.md](data-model.md#campos-lógicos-con-restricciones): `FieldMapping.source`, `FieldMapping.internalName`, `FieldMapping.propertyType`, `FieldMapping.isRequiredForCompletion` y `FieldMapping.value`; no inferir desde etiquetas y bloquear el envío de asignaciones cuya correspondencia histórica no pueda verificarse.
- [X] T013 Implementar el estado y clasificación del despacho en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/SendDispatchState.cs`, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `Dispatch.operationId`, `Dispatch.state` y `SendRequest.state`; no prometer exactamente una vez ni repetir solicitudes posiblemente despachadas.
- [X] T014 Implementar reglas de exclusión en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/SendBarrierPolicy.cs`, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendBarrier.assignmentId` y `SendBarrier.resourceKeys`; impedir solapamientos entre asignaciones y mantener la barrera en incertidumbre.
- [X] T015 Ampliar metadatos numéricos vinculados en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityTypes/HubSpotPropertyClient.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/ActivityTypes/ActivityType.cs`, siguiendo [data-model.md](data-model.md#campos-lógicos-con-restricciones): `FieldMapping.propertyType` y `NumericField.value`; no alterar el significado de los tipos existentes.
- [X] T016 Extender plantillas, snapshots y validación de captura numérica en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/ActivityTemplateRules.cs`, `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ActivityResultValueRules.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/RouteAssignments/ActivityAssignmentSnapshotFactory.cs`, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `NumericField.value`, `FieldMapping.value` y `FieldMapping.isRequiredForCompletion`.
- [X] T017 Adaptar configuración y captura de propiedades numéricas en `frontend/src/app/admin/activity-types/special-properties-form.tsx`, `frontend/src/app/admin/activity-types/activity-types-client.ts`, `frontend/src/app/admin/activity-types/activity-type-screen.tsx`, `frontend/src/app/admin/activity-types/activity-types-page.tsx` y `frontend/src/app/shared/students/[id]/activity-results/activity-result-form.tsx`, usando [data-model.md](data-model.md#campos-lógicos-con-restricciones): `NumericField.value`; actualizar uniones y etiquetas, y preservar campos y snapshots existentes.
- [X] T018 Implementar el proveedor de protección y evidencia en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ISyncEvidenceReader.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/SyncEvidenceReader.cs`, con [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SyncEvidence.assignmentId`, `SyncEvidence.sentFieldIds`, `SyncEvidence.confirmedAt` y `PresenceEvidence.checkedFields`; distinguir lectura sin escritura de confirmación y fallar cerrado.
- [X] T019 Aplicar protección temporal y confirmada en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ActivityResultProtectionPolicy.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ActivityResultEvaluationService.cs`, siguiendo [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendBarrier.assignmentId`, `FieldMapping.source` y `SyncEvidence.sentFieldIds`; `correctionConfirmed` no elude envíos pendientes o inciertos.
- [X] T020 Implementar persistencia y mapeo EF de solicitudes, despacho, barreras y evidencias en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/ActivitySendRows.cs`, con [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.operationId`, `SendRequest.state`, `SendBarrier.resourceKeys`, `SyncEvidence.sentFieldIds` y `PresenceEvidence.checkedFields`.
- [X] T021 Generar una migración EF nueva con diseñador y snapshot actualizados en `../GMG-FM-HubDatabase_DB/Migraciones/` después de T020, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.operationId`, `SendRequest.state`, `SendBarrier.assignmentId` y `SendBarrier.resourceKeys`; no modificar migraciones aplicadas.
- [X] T022 Crear `../GMG-FM-HubDatabase_DB/021-seg-04-envios.sql` como script incremental idempotente equivalente a T021, o usar el siguiente número libre si T001 detecta colisión; revisar sus restricciones contra [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.operationId`, `SendRequest.state`, `SendBarrier.assignmentId` y `SendBarrier.resourceKeys`.
- [ ] T023 Verificar la corrección preexistente del singleton en la migración independiente `../GMG-FM-HubDatabase_DB/Migraciones/20261230005137_Seg01InitializeSyncCapability.cs` y en `../GMG-FM-HubDatabase_DB/020-seg01-inicializacion-capacidad.sql`: insertar `Id = 1, State = 1` si la fila no existe; si existe conservar cualquier estado. Hacer la inserción idempotente y coordinada frente a concurrencia, sin escribir durante la lectura ni modificar migraciones/scripts previos. Aplicar [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SyncCapability.id` y `SyncCapability.state`; probar por separado consulta general de estudiantes y consulta de resultados, sin atribuir a SEG-04 la comprobación preexistente.
- [X] T024 Coordinar autorización, resultado, solicitud, revisión y bloqueo en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultMutationAuthorizer.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultRepository.cs`, de forma transaccional y con [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.actorId`, `SendRequest.resultVersion`, `SendRequest.frozenValues` y `SendBarrier.assignmentId`.
- [ ] T025 Coordinar activación/importación y proveedor confiable con `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/SqlSyncCapabilityStateReader.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs`; impedir que el proveedor cerrado declare ausencia si existe vía habilitada o confirmación previa, y que una fila recreada en `State = 1` haga ignorar evidencia real. Documentar y probar en `specs/E05-seguimiento/SEG-04/quickstart.md` el despliegue coordinado sin lectores antiguos activos y el fallo cerrado si el historial no puede verificarse, conforme a [data-model.md](data-model.md#coordinación-y-validación).

**Punto de control**: modelo, protección y guardia probables con dobles, migración y script revisables; sin activación de HubSpot ni afirmación de pruebas SQL reales.

## Fase 3: Historia 1 — Guardar y enviar un resultado individual (P1)

**Objetivo**: guardar y solicitar envío desde el diálogo o desde un resultado ya guardado, conservando valores y destino correctos. La entrega con efectos externos requiere también la protección de US3.

**Prueba independiente**: con una asignación y mapeo sintéticos autorizados, probar ambos puntos de entrada; comprobar adición/reemplazo/omisión, destino y valores, operación repetida y rechazo por permisos sin acceso a HubSpot real.

### Pruebas unitarias de US1

- [ ] T026 [P] [US1] Crear pruebas de preparación de propiedades en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/SendFieldMappingTests.cs`, cubriendo opciones existentes/ausentes, identidad histórica de la propiedad principal y `SourceValue` no verificable, preservación, reemplazo, opcionales vacíos, `0`, `false`, número, propiedad local y [data-model.md](data-model.md#campos-lógicos-con-restricciones): `FieldMapping.source`, `FieldMapping.internalName`, `FieldMapping.propertyType`, `FieldMapping.isRequiredForCompletion` y `FieldMapping.value`.
- [ ] T027 [P] [US1] Crear pruebas de solicitudes `saveAndSend` y `saved`, reintento con la misma operación, cambios de cuerpo, versión y autorización en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/SendRequestServiceTests.cs`, conforme a `SendRequest.operationId`, `SendRequest.actorId` y `SendRequest.resultVersion` en [data-model.md](data-model.md#campos-lógicos-con-restricciones).
- [ ] T028 [P] [US1] Crear pruebas del adaptador de HubSpot en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/HubSpotResultWriterTests.cs`, con dobles para adición sin reemplazo, campos escalares, 401/403, errores, timeout, destino distinto y ausencia de secretos y valores sensibles en mensajes y logs.
- [X] T029 [P] [US1] Ampliar pruebas del diálogo en `frontend/src/app/shared/students/[id]/activity-results/result-evaluation.test.tsx` para guardar y enviar, guardar local, cancelar y elegibilidad informada por servidor, con envío real sustituido por dobles.
- [X] T030 [P] [US1] Crear pruebas del botón independiente en `frontend/src/app/shared/students/[id]/activity-results/send-result-button.test.tsx`: ícono, tooltip, foco, ocultamiento si no está listo o hay cambios sin guardar y revalidación después de guardar.
- [X] T031 [P] [US1] Ampliar pruebas del cliente en `frontend/src/app/shared/students/[id]/activity-results/activity-results-client.test.ts` para los contratos de solicitud y consulta, preservando la identidad de operación ante pérdida de respuesta.

### Implementación de US1

- [X] T032 [US1] Implementar preparación del conjunto de propiedades en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/SendFieldMapping.cs`, usando [data-model.md](data-model.md#campos-lógicos-con-restricciones): `FieldMapping.source`, `FieldMapping.internalName`, `FieldMapping.propertyType` y `FieldMapping.value`; omitir campos locales u opcionales ausentes y mantener valores internos de opciones.
- [X] T033 [US1] Implementar aceptación `saveAndSend`/`saved` e idempotencia de solicitud en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/SendRequestService.cs`, con [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.operationId`, `SendRequest.actorId`, `SendRequest.resultVersion` y `SendRequest.frozenValues`; registrar el actor al aceptar y no exigir su sesión al despachar. Validar la correspondencia existente y los metadatos remotos sin exigir habilitación individual de tipos.
- [X] T034 [US1] Implementar consulta de destino y adaptador de escritura en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityResults/HubSpotResultWriter.cs`, reutilizando la misma cuenta y `HubSpot:ServiceKey`; para selección múltiple usar una adición que no elimine opciones remotas y omitir las ya presentes, y para tipos admitidos no múltiples reemplazar el valor.
- [X] T035 [US1] Implementar procesador durable de solicitudes en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityResults/ActivitySendProcessor.cs`, con [data-model.md](data-model.md#campos-lógicos-con-restricciones): `Dispatch.operationId`, `Dispatch.state` y `SendBarrier.resourceKeys`; validar destino y marcar despacho antes de HTTP, sin mantener transacción SQL durante la llamada.
- [X] T036 [US1] Registrar adaptador y procesador en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` con la configuración de HubSpot existente y sin reintentos automáticos de escritura; mantener las condiciones de activación de `specs/E05-seguimiento/SEG-04/plan.md`.
- [X] T037 [US1] Añadir aceptación y consulta autorizadas en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityResultsController.cs` conforme a `specs/E05-seguimiento/SEG-04/contracts/resultados-y-envios.md`; no aceptar destino, estado, evidencia o permisos autoritativos del cliente.
- [X] T038 [US1] Extender el cliente tipado `frontend/src/app/shared/students/[id]/activity-results/activity-results-client.ts` para aceptar y consultar operaciones conforme a `specs/E05-seguimiento/SEG-04/contracts/resultados-y-envios.md`, sin duplicar solicitudes al reabrir o refrescar.
- [X] T039 [US1] Implementar el botón independiente en `frontend/src/app/shared/students/[id]/activity-results/send-result-button.tsx` conforme a `specs/E05-seguimiento/SEG-04/contracts/interfaz.md`, incluido aviso para guardar cambios pendientes y nombre accesible.
- [X] T040 [US1] Conectar botón y diálogo en `frontend/src/app/shared/students/[id]/activity-results/activity-result-form.tsx` y `frontend/src/app/shared/students/[id]/activity-results/result-evaluation.tsx`; guardar y aceptar la intención en una operación y preservar la opción local y cancelación.

**Punto de control**: US1 se demuestra con dobles y sin efectos externos. No habilitar escritura real hasta completar la protección y evidencia de US3 y las validaciones aplicables.

## Fase 4: Historia 2 — Completar para un grupo autorizado (P1)

**Objetivo**: una elección grupal explícita procesa filas independientes, respetando sus valores y permisos.

**Prueba independiente**: dos filas sintéticas elegibles con destinos/valores diferentes y una fila no autorizada o incompleta; solo se aceptan las válidas, sin cruzar resultados ni escribir datos de la fila denegada.

**Dependencia real**: SEG-03 aún no implementa la vista y captura grupal en este contexto. T041 y T043 pueden avanzar con dobles tras fundamentos y el servicio individual; T042 y T044–T046 quedan bloqueadas hasta que SEG-03 publique su contrato y componentes. No se considera US2 terminada ni se crea una pantalla ficticia para aparentar integración. La escritura real de cualquier fila requiere además US3 completa.

### Pruebas unitarias de US2

- [ ] T041 [P] [US2] Crear pruebas de selección grupal, idempotencia por fila, permiso y elegibilidad en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/GroupSendServiceTests.cs`, con [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.operationId`, `SendRequest.assignmentId`, `SendRequest.businessCrmId` y `FieldMapping.value`.
- [ ] T042 [P] [US2] Crear pruebas de resultados por fila y selección grupal en `frontend/src/app/shared/activities/group-result-send.test.tsx`, usando dobles del contrato `specs/E05-seguimiento/SEG-04/contracts/resultados-y-envios.md` hasta disponer de SEG-03.

### Implementación de US2

- [ ] T043 [US2] Implementar procesamiento por fila mediante el servicio individual en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/GroupSendService.cs`, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.operationId`, `SendRequest.assignmentId`, `SendRequest.businessCrmId` y `FieldMapping.value`; no copiar notas comunes en contra de PRO-18.
- [ ] T044 [US2] Acordar y conectar el contrato grupal con SEG-03 en `specs/E05-seguimiento/SEG-04/contracts/resultados-y-envios.md` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityResultsController.cs` cuando exista su flujo, sin aceptar autorización o destino desde cliente.
- [ ] T045 [US2] Integrar la elección única «Guardar y enviar» en `frontend/src/app/shared/activities/group-result-send.tsx` con el componente real de SEG-03 cuando exista, preservando el resultado y motivo de cada fila.
- [ ] T046 [US2] Vincular la operación y los estados por fila al flujo de SEG-03 en `frontend/src/app/shared/activities/group-result-send.tsx` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/GroupSendService.cs`; comprobar una operación por fila y permisos independientes.

**Punto de control**: contratos y servicio se prueban con dobles; la integración completa depende de SEG-03 y de sus pruebas reales.

## Fase 5: Historia 3 — Conocer el resultado y proteger lo enviado (P1)

**Objetivo**: conservar resultados, distinguir pendiente/confirmado/ya presente/fallido/incierto y aplicar protección y retiro seguro en el servidor.

**Prueba independiente**: con dobles sintéticos, simular éxito, rechazo, no-op, timeout, caída, corrección, revocación y retiro antes/después del despacho; verificar evidencia, barreras, historial y ausencia de reenvío inseguro.

### Pruebas unitarias de US3

- [ ] T047 [P] [US3] Crear pruebas de confirmación, respuesta perdida, fallo al persistir, resultado desconocido y no repetición en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/SendResultLifecycleTests.cs`, con [data-model.md](data-model.md#campos-lógicos-con-restricciones): `Dispatch.state`, `SyncEvidence.sentFieldIds` y `SyncEvidence.confirmedAt`.
- [ ] T048 [P] [US3] Crear pruebas de evidencia «ya estaba», invalidación tras cambios y ausencia de escritura en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/AlreadyPresentEvidenceTests.cs`, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `PresenceEvidence.checkedFields` y `SyncEvidence.sentFieldIds`.
- [ ] T049 [P] [US3] Crear pruebas de cancelación antes del despacho y espera después de su inicio o ante incertidumbre en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/RouteAssignments/ActivityRetirementSendTests.cs`, verificando que no se pierda historial.
- [ ] T050 [P] [US3] Crear pruebas de proyección y autorización de estado en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultQueryTests.cs`, verificando `unknown`, `already_present`, permisos por consulta y [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SyncEvidence.assignmentId` y `PresenceEvidence.checkedFields`.
- [X] T051 [P] [US3] Ampliar pruebas del formulario en `frontend/src/app/shared/students/[id]/activity-results/activity-result-form.test.tsx` para pendiente, navegación, campos protegidos, entrada sucia, error y ausencia de reenvío.
- [X] T052 [P] [US3] Ampliar pruebas de corrección y estado en `frontend/src/app/shared/students/[id]/activity-results/result-correction.test.tsx` y crear `frontend/src/app/shared/students/[id]/activity-results/send-status.test.tsx`, distinguiendo check de envío confirmado y check «Ya estaba en HubSpot».

### Implementación de US3

- [X] T053 [US3] Implementar persistencia atómica de resultado del despacho y confirmación confiable en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/SendResultRepository.cs`, con [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.state`, `SyncEvidence.assignmentId`, `SyncEvidence.sentFieldIds` y `SyncEvidence.confirmedAt`; conservar `unknown` cuando no exista evidencia suficiente.
- [X] T054 [US3] Implementar verificación sin escritura y su invalidación al cambiar valores en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/AlreadyPresentService.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/SendResultRepository.cs`, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `PresenceEvidence.checkedFields`; no crear evidencia de envío para campos solo verificados.
- [X] T055 [US3] Coordinar cancelación de solicitud y retiro con el mismo bloqueo en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/SqlActivityRetirementExecutor.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/SendResultRepository.cs`: cancelar antes de despacho o esperar a resolver el resultado si ya pudo iniciar, según [data-model.md](data-model.md#estados-y-transiciones).
- [X] T056 [US3] Ampliar lectura y autorización del estado en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultQuery.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ActivityResultContracts.cs`, conforme a [data-model.md](data-model.md#campos-lógicos-con-restricciones): `SendRequest.state`, `SyncEvidence.confirmedAt` y `PresenceEvidence.checkedFields`; no exponer valores no autorizados.
- [X] T057 [US3] Implementar transición y recuperación conservadora del procesador en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityResults/ActivitySendProcessor.cs`, aplicando [data-model.md](data-model.md#campos-lógicos-con-restricciones): `Dispatch.state` y `SendBarrier.resourceKeys`; no reintentar por caída o expiración de lease después de posible despacho y registrar solo contexto sanitizado sin valores ni credenciales.
- [X] T058 [US3] Implementar presentación de estado y consulta sin sobrescribir entradas sucias en `frontend/src/app/shared/students/[id]/activity-results/send-status.tsx` y `frontend/src/app/shared/students/[id]/activity-results/activity-result-screen.tsx`, conforme a `specs/E05-seguimiento/SEG-04/contracts/interfaz.md`.
- [X] T059 [US3] Integrar bloqueo temporal de campos y protección histórica en `frontend/src/app/shared/students/[id]/activity-results/activity-result-form.tsx` y `frontend/src/app/shared/students/[id]/activity-results/result-correction.tsx`, sin sustituir la verificación obligatoria del servidor.
- [X] T060 [US3] Integrar cancelación previa al despacho y mensaje de espera al retirar en `frontend/src/app/shared/students/[id]/student-profile.tsx`, conforme a `specs/E05-seguimiento/SEG-04/contracts/interfaz.md` y conservando la confirmación y el historial de RUT-05.

**Punto de control**: US1 + US3 satisfacen el incremento individual demostrable con dobles. La habilitación de escrituras reales sigue las condiciones y validaciones documentadas.

## Fase 6: Cierre y verificaciones transversales

- [X] T061 Actualizar `docs/insumos/reglas-negocio-y-decisiones-tecnicas.md`, `docs/insumos/modelo-datos-borrador.md` y `specs/E04-rutas-y-asignaciones/TIP-01/spec.md` con soporte numérico efectivamente implementado, configuración reutilizada y decisiones posteriores, sin afirmar aprobación institucional inexistente.
- [X] T062 Actualizar `specs/E05-seguimiento/SEG-01/contracts/resultados.md` y `specs/E05-seguimiento/SEG-04/contracts/resultados-y-envios.md` con los contratos finales de protección, confirmación, `already_present`, cancelación, estados y compatibilidad, coordinando SEG-03/05.
- [X] T063 Actualizar `../GMG-FM-BackEndHub_APP/README.md` y `../GMG-FM-HubDatabase_DB/README.md` con la configuración de HubSpot reutilizada, migración/script nuevos, operación, condiciones de desactivación y recuperación de incertidumbre, sin credenciales reales.
- [X] T064 Ejecutar las pruebas unitarias y verificaciones pertinentes indicadas en `specs/E05-seguimiento/SEG-04/quickstart.md` para backend y frontend; registrar resultados reales, fallos, pruebas omitidas y diferencias de ambiente en ese mismo archivo.
- [X] T065 Revisar equivalencia de ambas migraciones, diseñadores, snapshot y scripts `../GMG-FM-HubDatabase_DB/020-seg01-inicializacion-capacidad.sql` y `../GMG-FM-HubDatabase_DB/021-seg-04-envios.sql`; validar idempotencia y carreras solo en SQL descartable autorizado, o registrar como pendientes las pruebas que no puedan ejecutarse. Verificado en una base `HubRut05Test_*` nueva: scripts 001–022, reaplicación de 020/021, inserción/preservación/idempotencia del singleton 020, dos ejecuciones simultáneas de 020 y 30 pruebas SQL aprobadas; la base se eliminó al terminar. Evidencia en `quickstart.md`.
- [ ] T066 Realizar las verificaciones de accesibilidad y los escenarios de uso de `specs/E05-seguimiento/SEG-04/quickstart.md`, incluyendo la prueba con cinco personas de SC-006 si está disponible; registrar lo ejecutado y lo pendiente sin inventar resultados.
- [ ] T067 Revisar en `specs/E05-seguimiento/SEG-04/plan.md` y `specs/E05-seguimiento/SEG-04/quickstart.md` las decisiones D-03/D-04/P-07/SEG04-D01/D02/P01/P03, la validación de propiedades al enviar, la conciliación SEG-05 y las limitaciones de identidad/fusión; no declarar validada una escritura real sin evidencia.

## Dependencias y orden de ejecución

```text
Preparación T001–T004
        ↓
Fundamentos T005–T025 ──────────────┐
        ↓                           │
US1 individual T026–T040            │
        ↓                           │
US3 protección T047–T060 ───────────┘
        ↓
MVP individual verificable con dobles
        ↓
Validaciones institucionales → eventual habilitación real

US1 + contrato SEG-03 → US2 T041–T046 → validación grupal con dobles
US2 + US3 + validaciones institucionales → habilitación grupal real
US3 + procedimiento/funcionalidad SEG-05 → conciliación y reintentos autorizados
```

Las fases aparecen en el orden de las historias del spec. **No habilitar envíos reales individuales ni grupales antes de US3**: enviar sin bloqueo, evidencia y recuperación segura incumpliría los requisitos. US2 depende del servicio individual y su integración final de SEG-03; US3 usa la intención/dispatcher de US1. T042 y T044–T046 están bloqueadas por SEG-03. La conciliación operativa y los reintentos siguen en SEG-05; T047–T057 cubren detección y conservación del estado incierto, no una interfaz ficticia de resolución.

### Oportunidades paralelas

- **Fundamentos**: T005–T010 pueden escribirse en paralelo tras la preparación; cada tarea tiene archivos de prueba propios. T008 y T009 no requieren cambios de los mismos archivos.
- **US1**: T026–T031 pueden desarrollarse en paralelo una vez acordados los contratos y fundamentos; coordinar la integración posterior de T039–T040 sobre el formulario compartido.
- **US2**: T041 y T043 pueden avanzar con dobles tras los prerrequisitos; T042 y T044–T046 esperan a SEG-03 y se coordinan por contrato y propiedad de archivos.
- **US3**: T047–T052 pueden escribirse en paralelo tras fijar contratos, salvo coordinar T052 si se comparte el archivo de corrección; el procesador T057 sigue a T035 y los cambios de formulario T059 siguen a T040.
- No paralelizar tareas que escriben el mismo archivo: T012/T016 comparten el snapshot de asignación; T017/T040/T059 comparten el formulario; T025/T036 comparten `Program.cs`; T020/T021/T022/T023 comparten el esquema y su inicialización; T037/T044 comparten el controlador; T053/T054/T055 comparten repositorio. Resolver primero contratos y responsables.

## Estrategia de implementación

1. Completar preparación y fundamentos con escritura real deshabilitada, reutilizando la cuenta existente.
2. Implementar US1 y US3 como un incremento individual conjunto; verificar con dobles los flujos normales, errores, incertidumbre, protección, retiro y soporte numérico.
3. Implementar US2 cuando exista SEG-03, sin bloquear el trabajo individual independiente.
4. Ejecutar cierre y validaciones reales solo en ambientes y condiciones autorizados; registrar resultados y pendientes. No se crea ni ejecuta `tasks.md` de SEG-05 en esta fase.
