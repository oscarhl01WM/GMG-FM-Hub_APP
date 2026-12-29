---
description: "Tareas para guardar y evaluar avances SEG-01 y SEG-02"
---

# Tareas: SEG-01 y SEG-02 — guardar y evaluar avance

**Entrada**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contrato de resultados](contracts/resultados.md), [contrato de interfaz](contracts/interfaz.md) y [quickstart.md](quickstart.md).

**Convenciones**: `[P]` indica tareas sin dependencia pendiente entre sí y con archivos distintos; `[USn]` identifica la historia. Todas las rutas son relativas a la raíz del repositorio Hub, salvo `../` para los repositorios hermanos. El [diccionario canónico de campos](data-model.md#diccionario-de-campos-para-trazabilidad-de-tareas) define los nombres conceptuales `Entidad.campo` citados; no impone nombres físicos. Las pruebas unitarias son obligatorias por RF-015 y la constitución. La estrategia de suites nuevas de integración y extremo a extremo no está aprobada.

**Límites**: La configuración de campos y validaciones aún no aprobadas permanece sujeta a P-07; no inventar valores ni bloquear trabajo independiente. SEG04-D01 excluye envío, cola y confirmaciones reales de resultados: para la protección de US3 usar solo dobles sintéticos en pruebas. Ninguna tarea habilita escrituras reales en HubSpot. No se modifican migraciones ni scripts anteriores; los efectos reales y ambientes compartidos requieren validación institucional.

## Fase 1: Preparación

- [X] T001 Fijar el formato completo o parcial del `PUT`, la semántica de `version` y errores, la paginación y propiedad de archivos compartidos; actualizar `specs/E05-seguimiento/SEG-01/contracts/resultados.md` antes de implementar clientes o controladores.
- [X] T002 Verificar los proveedores disponibles de RUT-03, AUTH y HUB-01-CACHE, sus ramas y bloqueos, y registrar en `specs/E05-seguimiento/SEG-01/plan.md` lo habilitado y los riesgos pendientes para acceso productivo.
- [X] T003 [P] Revisar `frontend/AGENTS.md`, la documentación instalada relevante de Next.js y `docs/insumos/sistema-visual-hub/README.md`; registrar los criterios aplicables en `specs/E05-seguimiento/SEG-01/contracts/interfaz.md`.
- [X] T004 [P] Identificar en `specs/E05-seguimiento/SEG-01/spec.md` las validaciones P-07 aún no aprobadas y las decisiones que corresponden a Fundación Monge y Coordinación; mantener bloqueadas solo las reglas afectadas sin suponer respuestas ni retrasar trabajo independiente.

## Fase 2: Fundamentos compartidos

**Propósito**: Establecer identidad, snapshots, evaluación segura, persistencia y autorización comunes a las cuatro historias. Las pruebas de esta fase se escriben antes de la implementación correspondiente.

- [X] T005 [P] Crear pruebas de snapshots históricos, criterios y campos requeridos, incluyendo marcas inválidas y ausencia distinta de 0/false, en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultConfigurationTests.cs`.
- [X] T006 [P] Crear pruebas de autorización de lectura/mutación, estado de negocio y asignación, cartera propia, ajena, cobertura y permiso transversal en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultAuthorizationTests.cs` y `ActivityResultConfigurationTests.cs`.
- [ ] T007 [P] Crear pruebas de primera creación concurrente, versión obsoleta, retiro y revocación concurrentes, revisión atómica y errores de persistencia con dependencias aisladas en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultConcurrencyTests.cs`.
- [X] T008 [P] Crear pruebas de límites de nota, precisión, mínimo inclusivo, respuestas explícitas, módulos, campo requerido local/vinculado, texto vacío o solo con espacios, selección múltiple vacía, 0/false explícitos y recalculación en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityEvaluationTests.cs`.
- [X] T009 [P] Crear pruebas de la guardia de evidencia cerrada en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ClosedSyncEvidenceReaderTests.cs`: ausencia autoritativa sin vías ni datos, habilitación de SEG-04, importación de confirmaciones, cambios concurrentes y estado desconocido; esos últimos casos deben impedir asumir ausencia y fallar de forma segura.
- [X] T010 Crear las entidades de resultado vigente y revisión inmutable en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/ActivityResults/ActivityResult.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/ActivityResults/ActivityResultRevision.cs`, aplicando el diccionario [data-model.md](data-model.md#diccionario-de-campos-para-trazabilidad-de-tareas): `ActivityResult.assignmentId`, `ActivityResult.version`, `ActivityResult.values`, `ActivityResultRevision.resultId`, `ActivityResultRevision.actorId`, `ActivityResultRevision.createdAt` y `ActivityResultRevision.values`.
- [X] T011 Implementar lectura y validación de configuración capturada sin consultar la configuración actual en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/AssignmentResultConfiguration.cs`, conforme a [data-model.md](data-model.md#diccionario-de-campos-para-trazabilidad-de-tareas): `ActivityAssignment.Id`, `ActivityAssignment.StudentId`, `ActivityAssignment.ActivityId`, `ActivityAssignment.Status`, `ActivityAssignment.CriterionSnapshot` y `ActivityAssignment.TemplateSnapshot`.
- [X] T012 Implementar identificación, validación y evaluación común de resultados en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ActivityResultEvaluator.cs`, conforme a [data-model.md](data-model.md#diccionario-de-campos-para-trazabilidad-de-tareas): `ActivityTemplate.schemaVersion`, `ActivityTemplate.criterionKind`, `ActivityTemplate.modules`, `ActivityTemplate.fieldId`, `ActivityTemplate.isRequiredForCompletion` y `ActivityTemplate.options`; registrar separadamente criterio y completitud y no inventar reglas de P-07.
- [X] T013 Implementar los valores tipados y sus validaciones en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ActivityResultValueRules.cs`, conforme a [data-model.md](data-model.md#diccionario-de-campos-para-trazabilidad-de-tareas): `ActivityResultValue.fieldId`, `ActivityResultValue.kind`, `ActivityResultValue.grade` y `ActivityResultValue.value`; conservar opciones históricas sin aceptar una oculta como selección nueva y aplicar la regla de presencia aprobada sin modificar el texto almacenado.
- [X] T014 Definir repositorio, contratos tipados, versión de ausencia y límites de lectura y mutación en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ActivityResultContracts.cs`, coordinados con `specs/E05-seguimiento/SEG-01/contracts/resultados.md` y T001.
- [X] T015 Implementar autorización transaccional reutilizando el contexto de caché y el protocolo existente de RUT-03 en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultMutationAuthorizer.cs`; revalidar sesión, cuenta, cartera, cobertura, permiso y estado bajo los bloqueos acordados.
- [X] T016 Implementar repositorio de resultado, primera creación única, comparación de versión, revisión y persistencia atómica en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultRepository.cs`; coordinar el orden de bloqueo por negocio con `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/ManualRouteLinkRepository.cs` y el retiro de asignaciones.
- [X] T017 Configurar entidades, relaciones, unicidad, restricciones y concurrencia en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/ActivityResultRows.cs`; conservar revisión y resultado en la misma transacción.
- [X] T018 Generar las migraciones EF, sus diseñadores y el snapshot mediante `../GMG-FM-HubDatabase_DB/Hub.Migrations.csproj`, actualizar `../GMG-FM-HubDatabase_DB/Migraciones/HubDbContextModelSnapshot.cs` y generar `../GMG-FM-HubDatabase_DB/018-seg-01-seg-02-resultados.sql` y `../GMG-FM-HubDatabase_DB/019-seg-01-capacidad-sincronizacion.sql`, después de `017-rut-05-retiros.sql`.
- [ ] T019 Revisar la equivalencia de ambas migraciones EF, sus diseñadores, el snapshot y los scripts incrementales `018-seg-01-seg-02-resultados.sql` y `019-seg-01-capacidad-sincronizacion.sql`. Cuando exista SQL descartable autorizado, comprobar su aplicación idempotente en orden, que la guardia de sincronización se crea sin declarar ausencia y las carreras relevantes, sin tocar bases compartidas; registrar evidencia y omisiones en `specs/E05-seguimiento/SEG-01/quickstart.md`.
- [X] T020 Establecer el contrato de evidencia futura y capacidad de envío cerrada de producción en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ISyncEvidenceReader.cs`, conforme a [data-model.md](data-model.md#diccionario-de-campos-para-trazabilidad-de-tareas): `SyncEvidence.assignmentId`, `SyncEvidence.success` y `SyncEvidence.sentFieldIds`; distinguir ausencia autoritativa de proveedor indisponible y no aceptar confirmación del cliente.
- [X] T021 Implementar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ClosedSyncEvidenceReader.cs` con una guardia basada en estado autoritativo: declarar ausencia solo mientras no haya vía de envío habilitada ni confirmaciones previas; revalidar la condición en cada lectura y mutación y coordinarla con transiciones concurrentes; al habilitar SEG-04, incorporar confirmaciones o desconocer ese estado, invalidar la declaración y fallar de forma segura hasta disponer del proveedor confiable.
- [X] T022 Registrar dependencias y el proveedor de evidencia cerrada de T021 en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs`; mantener sintéticos y confirmaciones ficticias fuera de producción.

**Control**: Las cuatro historias usan estos fundamentos. Las pruebas y escenarios de corrección y autorización pueden escribirse en paralelo, pero su integración con controladores, repositorios y componentes compartidos requiere secuenciar propietarios.

## Fase 3: Historia 1 — Guardar y recuperar avance parcial (P1) 🎯

**Objetivo**: abrir una asignación de ruta o directa, guardar datos parciales individualmente y recuperarlos sin envío.

**Prueba independiente**: con permisos y una configuración sintética válida, capturar parcialmente, guardar y reabrir la misma asignación; comprobar identidad, faltantes, conservación y ausencia de escritura CRM. US1 sola es una demostración técnica de captura parcial, no un MVP entregable; el MVP incluye US1 y US2. La protección de US3 debe entregarse antes de habilitar SEG-04.

### Pruebas unitarias

- [X] T023 [P] [US1] Crear pruebas de listado de asignaciones directas/de ruta y acceso por identidad sin confundir negocios en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityAssignmentListTests.cs`.
- [ ] T024 [P] [US1] Crear pruebas de lectura, guardado parcial, relectura, rechazo de identidades ajenas, datos históricos y ausencia de llamadas CRM en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/PartialResultServiceTests.cs`.
- [X] T025 [P] [US1] Crear pruebas de ficha y captura parcial con campos configurados y errores en `frontend/src/app/shared/students/[id]/activity-results/partial-result.test.tsx` y `frontend/src/app/shared/students/[id]/activity-results/activity-result-form.test.tsx`.
- [X] T026 [P] [US1] Crear pruebas unitarias de cada método de listado, lectura y guardado del controlador en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultsControllerReadWriteTests.cs` y `ActivityResultsControllerEvaluationTests.cs`, con respuestas, autenticación, autorización, errores y rechazo de datos manipulados.

### Implementación

- [X] T027 [US1] Implementar listado por negocio con asignaciones directas y de ruta, capacidades y datos mínimos en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/StudentActivityAssignmentQuery.cs` y su contrato en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ActivityResultContracts.cs`.
- [X] T028 [US1] Implementar casos de lectura y guardado parcial usando evaluación y autorización compartidas, token inicial y revisiones en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultQuery.cs`, `ActivityResultMutationAuthorizer.cs` y `ActivityResultRepository.cs`; rechazar de forma segura cambios en campos protegidos cuando exista evidencia de envío, hasta que US3 implemente la corrección explícita; nunca considerar ausente la evidencia cuando el proveedor requerido esté indisponible.
- [X] T029 [US1] Exponer listado, lectura y guardado local autenticados con errores sanitizados en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityResultsController.cs`; no aceptar estados calculados ni confirmaciones de envío del cliente.
- [X] T030 [US1] Implementar clientes tipados de listado, lectura y guardado en `frontend/src/app/shared/students/[id]/activity-results/activity-results-client.ts`, reutilizando `frontend/src/shared/utils/api-client/api-client.ts` sin omitir cookies ni controles de errores.
- [X] T031 [US1] Crear selección individual en la ficha y formulario parcial por snapshot en página independiente; confirmar y actualizar al guardar, regresar a la ficha al cerrar y preservar valores y modo de lectura.
- [X] T032 [US1] Ejecutar las pruebas focalizadas de `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/PartialResultServiceTests.cs` y `frontend/src/app/shared/students/[id]/activity-results/partial-result.test.tsx`, registrando resultados en `specs/E05-seguimiento/SEG-01/quickstart.md`.

## Fase 4: Historia 2 — Evaluar y completar automáticamente (P1)

**Objetivo**: evaluar criterio y campos requeridos al guardar y ofrecer el guardado local con envío visual deshabilitado cuando corresponda.

**Prueba independiente**: usar entradas sintéticas completas e incompletas, incluidos módulos y campos requeridos, para comprobar evaluación, completitud y opciones sin escribir en CRM.

### Pruebas unitarias

- [X] T033 [P] [US2] Crear pruebas de preevaluación sin mutación, revalidación al guardar y errores por versión en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultEvaluationServiceTests.cs`.
- [X] T034 [P] [US2] Probar el diálogo de tres botones, envío deshabilitado, aviso, guardado local, cancelación y campos faltantes en `frontend/src/app/shared/students/[id]/activity-results/result-evaluation.test.tsx`.
- [X] T035 [P] [US2] Crear pruebas unitarias del método de preevaluación del controlador en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultsControllerEvaluationTests.cs`, con respuesta válida, sesión inválida, denegación, versión obsoleta y errores sanitizados.

### Implementación

- [X] T036 [P] [US2] Implementar la preevaluación sin persistencia y exponer el resultado tipado del evaluador en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ActivityResultEvaluationService.cs` y `Hub.Repositories/ActivityResults/ActivityResultQuery.cs`; volver a validar los mismos datos al guardar.
- [X] T037 [US2] Agregar el endpoint de preevaluación y su manejo de versión y errores en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityResultsController.cs`, después de T029.
- [X] T038 [US2] Agregar preevaluación y tipos de criterio, faltantes y completitud a `frontend/src/app/shared/students/[id]/activity-results/activity-results-client.ts`, después de T030.
- [X] T039 [P] [US2] Implementar el diálogo de tres botones en `frontend/src/app/shared/students/[id]/activity-results/result-evaluation.tsx`, con envío predeterminado deshabilitado y guardado local funcional.
- [X] T040 [US2] Integrar preevaluación, faltantes y completitud en `frontend/src/app/shared/students/[id]/activity-results/activity-result-form.tsx`, conservando datos ante fallo o conflicto.
- [X] T041 [US2] Ejecutar las pruebas focalizadas de `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityEvaluationTests.cs` y `frontend/src/app/shared/students/[id]/activity-results/result-evaluation.test.tsx`, registrando resultados en `specs/E05-seguimiento/SEG-01/quickstart.md`.

## Fase 5: Historia 3 — Corregir después de una sincronización confirmada (P1)

**Objetivo**: proteger valores de aprobación y enviados usando evidencia confiable, y permitir corrección explícita con advertencia y bloqueo posterior.

**Prueba independiente**: con evidencia sintética aislada, validar protección, edición local, advertencia, corrección, nuevo bloqueo y ausencia de envío. La integración real con SEG-04 está fuera de alcance.

### Pruebas unitarias

- [X] T042 [P] [US3] Crear pruebas de evidencia ausente autoritativa, proveedor indisponible, IDs efectivamente enviados, cambios protegidos sin confirmación y ausencia de reenvío en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultProtectionTests.cs`.
- [X] T043 [P] [US3] Crear pruebas del aviso de «Corregir», solo lectura, bloqueo tras éxito, edición local, etiqueta «Último envío confirmado» y recuperación tras error en `frontend/src/app/shared/students/[id]/activity-results/result-correction.test.tsx` y `activity-result-form.test.tsx`.

### Implementación

- [X] T044 [P] [US3] Implementar el cálculo de campos protegidos y la exigencia de intención explícita en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/ActivityResultProtectionPolicy.cs`; usar exclusivamente la evidencia de T020 y volver a comprobarla durante la transacción.
- [X] T045 [US3] Integrar la política y la reevaluación de correcciones en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultRepository.cs` y `ActivityResultQuery.cs`, después de T028 y T044; conservar envío histórico y no mostrar estado de corrección pendiente.
- [X] T046 [P] [US3] Implementar la interfaz de corrección y advertencia en `frontend/src/app/shared/students/[id]/activity-results/result-correction.tsx`, con nuevo bloqueo tras guardado exitoso y sin reenviar cambios; mostrar «Último envío confirmado» con fecha solo si consta, sin estado pendiente ni afirmación sobre valores corregidos.
- [X] T047 [US3] Integrar corrección y recuperación de errores en `frontend/src/app/shared/students/[id]/activity-results/activity-result-form.tsx`; el servidor sigue siendo la autoridad.
- [X] T048 [US3] Ejecutar pruebas focalizadas de `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultProtectionTests.cs` y `frontend/src/app/shared/students/[id]/activity-results/result-correction.test.tsx`, registrando resultados y el carácter sintético de evidencia en `specs/E05-seguimiento/SEG-01/quickstart.md`.

## Fase 6: Historia 4 — Permisos e historial (P1)

**Objetivo**: conservar revisiones y permitir consultar calificaciones anteriores a Super admin o Coordinación de la cartera propia o bajo cobertura vigente.

**Prueba independiente**: corregir una nota con datos sintéticos; comprobar nota vigente, historial autorizado por cartera propia o cobertura vigente y rechazo ante cobertura vencida o revocada y acceso solo por permiso transversal.

### Pruebas unitarias

- [X] T049 [P] [US4] Crear pruebas de lectura de historial por Super admin, cartera propia, cobertura vigente, cobertura vencida/revocada, cartera ajena, edición transversal por sí sola, propietario desconocido y sesión inactiva en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/GradeHistoryAuthorizationTests.cs`.
- [X] T050 [P] [US4] Crear pruebas de revisiones, autor/fecha, privacidad y paginación en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/GradeHistoryServiceTests.cs`.
- [X] T051 [P] [US4] Crear pruebas de visualización y denegación de historial en `frontend/src/app/shared/students/[id]/activity-results/grade-history.test.tsx`.
- [X] T052 [P] [US4] Crear pruebas unitarias del método de historial del controlador en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultsControllerHistoryTests.cs` y `GradeHistoryAuthorizationTests.cs`, con Super admin, cartera propia, cobertura vigente/vencida/revocada, denegación, paginación y errores sanitizados.

### Implementación

- [X] T053 [US4] Implementar autorización de lectura de historial para Super admin o Coordinación de cartera propia o bajo cobertura vigente en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/GradeHistoryAuthorization.cs`; revalidar sesión, cartera en caché y vigencia/revocación de cobertura, y denegar si no se determina la autorización.
- [X] T054 [US4] Implementar consulta paginada de revisiones de calificaciones, módulos, autor y fecha sin exponer otros valores en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/GradeHistoryQuery.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/GradeHistoryService.cs`, conforme a T053.
- [X] T055 [US4] Exponer el historial autorizado en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityResultsController.cs`, después de T037 y T054; no incluir calificaciones en logs.
- [X] T056 [US4] Añadir cliente de historial a `frontend/src/app/shared/students/[id]/activity-results/activity-results-client.ts`, después de T038 y T055; manejar denegación sin revelar datos.
- [X] T057 [US4] Implementar la vista de historial paginado en `frontend/src/app/shared/students/[id]/activity-results/grade-history.tsx` e integrarla en `frontend/src/app/shared/students/[id]/activity-results/activity-results-panel.tsx`, después de T047 y T056.
- [X] T058 [US4] Ejecutar pruebas focalizadas de `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/GradeHistoryAuthorizationTests.cs` y `frontend/src/app/shared/students/[id]/activity-results/grade-history.test.tsx`, registrando resultados en `specs/E05-seguimiento/SEG-01/quickstart.md`.

## Fase 7: Cierre y aspectos transversales

- [X] T059 Actualizar la decisión de completitud y el historial autorizado en `docs/insumos/reglas-negocio-y-decisiones-tecnicas.md` y `docs/insumos/modelo-datos-borrador.md`, distinguiendo decisiones confirmadas de P-07 y SEG04-D01 pendientes.
- [X] T060 Conciliar la regla posterior de campos requeridos y el historial de calificaciones con `specs/E04-rutas-y-asignaciones/TIP-02/spec.md` y `specs/E04-rutas-y-asignaciones/RUT-03/contracts/integraciones.md`; identificar impactos para RUT-06, reportes y SEG-04 sin implementarlos.
- [X] T061 Documentar migración, script incremental, dependencias y ausencia de envío real en `../GMG-FM-HubDatabase_DB/README.md` y `../GMG-FM-BackEndHub_APP/README.md`.
- [X] T062 Ejecutar restauración, compilación y pruebas unitarias de `../GMG-FM-BackEndHub_APP/backend/Hub.sln` conforme a `specs/E05-seguimiento/SEG-01/quickstart.md` y registrar resultados y omisiones reales en esa guía.
- [X] T063 Ejecutar `npm run lint`, `npm run test` y `npm run build` desde `frontend/package.json` después de instalar dependencias según `specs/E05-seguimiento/SEG-01/quickstart.md`; registrar resultados y omisiones reales en esa guía.
- [ ] T064 Validar manualmente teclado, lector de pantalla, foco, botón de envío deshabilitado y adaptación móvil y escritorio según `specs/E05-seguimiento/SEG-01/contracts/interfaz.md`; registrar evidencia en `specs/E05-seguimiento/SEG-01/quickstart.md`.
- [ ] T065 Realizar la prueba de uso SC-006 con al menos cinco personas representativas y datos sintéticos, y registrar cantidad que completa el recorrido sin ayuda en cinco minutos, porcentaje y problemas observados en `specs/E05-seguimiento/SEG-01/quickstart.md`; no declarar cumplimiento sin ejecutarla.
- [X] T066 Confirmar en `specs/E05-seguimiento/SEG-01/plan.md` y `specs/E05-seguimiento/SEG-01/quickstart.md` qué reglas P-07, autorizaciones y pruebas institucionales siguen pendientes; no habilitar envío real ni afirmar verificación de SEG-04.

## Dependencias y orden de ejecución

- Preparación T001–T004 identifica contratos, proveedores y decisiones pendientes antes de los fundamentos. T003 y T004 pueden avanzar en paralelo; P-07 no bloquea los fundamentos independientes.
- Fundamentos T005–T022: pruebas T005–T007, T008 y T009 en paralelo antes de los métodos correspondientes; T010–T014 según dependencias de contratos y evaluador; T015–T017 antes de T018–T019; T020 antes de T021 y T021 antes de T022. Ninguna historia modifica datos sin autorización ni protección confiables.
- **US1 → US2**: US1 entrega captura local con evaluación compartida desde fundamentos; US2 incorpora preevaluación y decisión visual. US1 puede probarse como demostración técnica aislada con envío cerrado, pero el MVP entregable requiere US1 y US2.
- **US1 + fundamentos → US3**: protección debe existir del lado servidor antes de aceptar mutaciones; US3 entrega el flujo de corrección y exige US2 para integrar el panel. No habilitar SEG-04 con US3 incompleta.
- **US1 + fundamentos → US4**: la preservación de revisiones es fundamental; US4 agrega autorización y consulta. Sus pruebas de dominio se pueden diseñar mientras avanzan US2/US3; el controlador, el cliente y el panel se editan en el orden indicado.
- T059–T066 siguen a las historias afectadas; P-07 bloquea únicamente reglas no aprobadas y SEG04-D01 cualquier efecto externo real.

## Ejemplos de ejecución en paralelo

- **US1**: T023, T024, T025 y T026 son pruebas en archivos separados; T027–T031 se coordinan según sus contratos y dependencias.
- **US2**: T033, T034 y T035 son pruebas independientes; T008 cubre el evaluador en fundamentos; T036 y T039 usan archivos distintos y pueden avanzar cuando sus pruebas y fundamentos estén listos; T037/T038/T040 se integran después de sus predecesoras.
- **US3**: T042 y T043 son pruebas independientes; T044 y T046 usan archivos distintos tras completar T020/T022; T045 y T047 esperan sus respectivas integraciones.
- **US4**: T049, T050, T051 y T052 son pruebas independientes; T053 y T057 requieren sus contratos y entradas, mientras T055/T056 y el panel esperan las tareas compartidas anteriores. No editar simultáneamente `ActivityResultsController.cs`, `activity-results-client.ts`, `activity-results-panel.tsx`, `HubDbContext.cs` ni `Program.cs`.

## Estrategia de implementación

1. MVP entregable: completar preparación, fundamentos, US1 y US2; verificar con datos sintéticos el guardado parcial, evaluación, completitud, permisos y selección visual de guardado con envío deshabilitado.
2. Usar US1 aislada únicamente como demostración técnica de captura parcial; no habilitarla como MVP sin la interacción de US2.
3. Añadir US3 y US4 con evidencia sintética, protección y acceso a historial por cartera propia o cobertura vigente; volver a ejecutar pruebas de regresión de US1/US2.
4. Completar conciliación documental y validaciones de la fase 7. Las confirmaciones y escrituras reales, y las reglas P-07 que no estén aprobadas, permanecen bloqueadas hasta sus decisiones y autorizaciones correspondientes.
