---
description: "Tareas de SEG-03: tercera etapa e historial de etapas anteriores"
---

# Tareas: SEG-03 — sincronización real en la tercera etapa

**Estado:** SEG-03 completa por decisión del responsable, quien aceptó los estilos e informó que varios escenarios reales con HubSpot funcionaron correctamente. Las tareas sin marcar permanecen como seguimientos de verificación o decisiones pendientes; el cierre no las presenta como ejecutadas ni acredita aprobación de producción. **Entrada:** [especificación actualizada](spec.md#sincronización-real-de-la-tercera-etapa), [plan de envío real](plan.md), [contrato individual SEG-04](../SEG-04/contracts/resultados-y-envios.md) y constitución 4.3.0. El historial T001–T094 permanece debajo sin cambios en sus marcas.

**Historia:** US4 (P1), edición de criterio y envío por asignación. US5 y el filtrado de campos especiales conservan su implementación y validaciones anteriores; esta lista cubre únicamente la integración de envío real y sus regresiones. **Prueba independiente:** con asignaciones autorizadas y proveedor sintético, confirmar una mezcla de filas completas marcadas/desmarcadas, parciales y reprobadas; comprobar guardados, aceptación, resultados independientes y ausencia de escrituras no autorizadas.

**Formato:** `- [ ] Tnnn [P?] [US4] acción y ruta`. `[P]` indica archivos distintos y ausencia de dependencia entre esas tareas tras sus prerrequisitos; no requiere delegación. No se impone un límite de estudiantes ni una duración de envío. Las pruebas unitarias son obligatorias; no se selecciona una nueva herramienta E2E. La especificación es prioritaria frente a documentos históricos que describen simulación.

## Fase 1: Preparación y contrato de envío real

- [x] T095 Revisar ramas y cambios existentes en `specs/E05-seguimiento/SEG-03/plan.md`, `../GMG-FM-BackEndHub_APP/backend/` y `../GMG-FM-HubDatabase_DB/`; consultar `frontend/AGENTS.md` y la documentación Next instalada antes de modificar interfaz. Identificar propiedad de archivos compartidos y preservar el trabajo sin confirmar y las configuraciones locales.
- [x] T096 [US4] Acordar y registrar en `specs/E05-seguimiento/SEG-03/contracts/api.md` la forma de coordinación —lote o fila—, el vínculo de sesión, la identidad por solicitud, el valor común, la versión y la validación de criterios de **toda** la selección en servidor; `binding` por sí solo no acredita el contenido del grupo. Coordinar el contrato con `specs/E05-seguimiento/SEG-04/contracts/resultados-y-envios.md` antes de cambiar interfaces compartidas.
- [x] T097 [US4] Documentar en `specs/E05-seguimiento/SEG-03/contracts/api.md` la frontera transaccional: `saveAndSend` acepta y guarda conjuntamente; definir guardado local alternativo solo ante rechazo y rollback comprobados, con nueva autorización y versión. Un timeout, cancelación o respuesta `503` no prueba rollback ni autoriza otra escritura.
- [x] T098 [US4] Definir en `specs/E05-seguimiento/SEG-03/contracts/api.md` los estados separados de guardado y envío, errores seguros, operación individual estable, no-op sin revisión, envío equivalente ya confirmado, barreras compartidas y recuperación de una respuesta perdida sin crear otra identidad automáticamente.
- [x] T099 [US4] Resolver técnicamente en `specs/E05-seguimiento/SEG-03/data-model.md` si la atribución y protección por fila requieren persistencia adicional, con retención y privacidad; reutilizar las tablas de SEG-04 si cumplen las garantías. El resumen grupal no se restaura tras recarga, incluso si se requiere identidad durable por seguridad. Registrar la decisión y su evidencia en `specs/E05-seguimiento/SEG-03/plan.md`.
- [x] T100 [US4] Preparar en `specs/E05-seguimiento/SEG-03/quickstart.md` escenarios sintéticos para aceptación, cola, guardado local, error, incertidumbre, recarga y estado individual; distinguir prueba con dobles, SQL aislado y validación de navegador sin solicitar ni ejecutar una escritura real.
- [x] T101 Registrar en `specs/E05-seguimiento/SEG-03/plan.md` la aclaración pendiente de RF-003/RF-014 de SEG-04 sobre habilitación por tipo y las condiciones SEG04-D01/D02, mapeos, historial, identidad y retención. La contradicción y la validación institucional bloquean la **activación real**, no la preparación de código y pruebas sintéticas con contrato acordado.

## Fase 2: US4 — Pruebas del contrato y comportamiento (P1)

Tras T096–T100, escribir las pruebas correspondientes antes de implementar y comprobar que los casos nuevos fallan por el comportamiento esperado. Las tareas marcadas `[P]` usan archivos distintos.

- [x] T102 [P] [US4] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingBulkServiceTests.cs` para elegibilidad del valor propuesto, casillas por fila, mínimos distintos, parciales/reprobados, mezcla prohibida, protección temporal y ausencia de solicitud para filas desmarcadas o no elegibles.
- [x] T103 [P] [US4] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingBulkControllerTests.cs` para vínculo de sesión, grupo manipulado, filas duplicadas, criterios incompatibles, autorización y respuestas sanitizadas según T096–T098.
- [x] T104 [P] [US4] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/SendRequestServiceTests.cs` para identidad repetida, mismo ID con contenido diferente, sesión revocada y preservación del contrato individual cuando se coordina una solicitud grupal.
- [ ] T105 [P] [US4] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultProtectionTests.cs` y `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivitySendProcessorTests.cs` para corrección histórica, protección temporal, `unknown`, fallo comprobado y ausencia de despacho duplicado o evidencia inventada.
- [x] T106 [P] [US4] Ampliar `frontend/src/app/shared/activity-tracking/activity-tracking-bulk-dialog.test.tsx` para casillas elegibles marcadas por defecto, guardado sin envío, aceptación frente a confirmación, errores por fila, `unknown`, cierre con pendientes y reintentos seguros sin restaurar progreso grupal.
- [x] T107 [P] [US4] Ampliar `frontend/src/app/shared/activity-tracking/activity-tracking-list.test.tsx` para advertencia de salida durante progreso, conservación del control tras cerrar el diálogo y ausencia de restauración del grupo al recargar; probar la solicitud de advertencia sin atribuir al navegador una presentación garantizada.
- [x] T108 [P] [US4] Ampliar `frontend/src/app/shared/students/[id]/activity-results/activity-result-form.test.tsx` para consultar por asignación los estados de solicitudes originadas en el grupo y conservar ediciones individuales sin sobrescribirlas al refrescar.
- [ ] T109 [P] [US4] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/RouteAssignments/ActivityRetirementSqlTests.cs` con casos SQL sintéticos de no-op, solicitud aceptada, rollback conocido antes de fallback, pérdida de respuesta, retiro y barreras por recurso; marcar las pruebas dependientes de SQL aislado conforme al patrón existente.
- [x] T110 [P] [US4] Ampliar `frontend/src/app/shared/activity-tracking/activity-tracking-client.test.ts` para serialización del contrato acordado, estados por fila, errores seguros e identidad de solicitud; verificar que no se trate una aceptación como confirmación.
- [x] T111 [P] [US4] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/SendFieldMappingTests.cs` para demostrar que el flujo grupal usa el mismo contenido de SEG-04: propiedad principal y campos especiales vinculados, sin enviar campos locales ni añadir nota/asistencia como propiedad nueva.

## Fase 3: US4 — Coordinación en backend (P1)

- [x] T112 [US4] Adaptar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingBulkContracts.cs` al contrato T096–T098: elección explícita, identidad por solicitud y estados separados de guardado/aceptación/resultado, sin exponer entidades internas ni aceptar destino o evidencia del cliente.
- [x] T113 [US4] Adaptar la preevaluación en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityTracking/ActivityTrackingBulkService.cs` para validar capacidad de envío del valor propuesto, completitud y protección individual; comunicar una corrección protegida sin eludir la confirmación ni tratar campos ausentes como fuente indisponible.
- [x] T114 [US4] Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityTracking/ActivityTrackingBulkService.cs` la coordinación por fila: guardado local para parciales/reprobados/desmarcados y aceptación SEG-04 para completas marcadas; preservar éxitos independientes y revalidar sesión, permisos, versión, configuración, guardia y retiro.
- [x] T115 [US4] Coordinar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityResults/SendRequestService.cs`, `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivitySendRequestStore.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultRepository.cs` para no-op sin nueva revisión y guardado/aceptación seguros; no anidar transacciones existentes ni modificar el comportamiento individual sin pruebas de regresión.
- [x] T116 [US4] Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityTracking/ActivityTrackingBulkService.cs` el fallback local solo después de una reversión demostrada y nueva validación; conservar el resultado incierto ante pérdida de respuesta, sin segundo guardado ni nuevo despacho automático. Mantener evidencia y barreras SEG-04.
- [x] T117 [US4] Adaptar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTrackingBulkController.cs` y, solo si el contrato lo exige, `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityResultsController.cs` para el contrato T096–T098, códigos y mensajes por fila; conservar autenticación, autorización y compatibilidad del endpoint individual. Coordinar composición en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` si cambia alguna dependencia.
- [x] T118 [US4] Revisar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultQuery.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivitySendAvailability.cs` que el estado individual represente solicitudes aceptadas desde el grupo, incluidos `pending`, `confirmed`, `already_present`, `failed_not_applied` y `unknown`; adaptar solo lo necesario sin afirmar identidad de una operación no verificable.
- [x] T119 [US4] Si T099 demuestra que se necesita esquema adicional, actualizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs` y modelos correspondientes, y crear en `../GMG-FM-HubDatabase_DB/Migraciones/` una migración EF con diseñador y snapshot y un nuevo script SQL idempotente equivalente en `../GMG-FM-HubDatabase_DB/`; no modificar migraciones ni scripts existentes. Si no se necesita, registrar esa conclusión y evidencia en `specs/E05-seguimiento/SEG-03/data-model.md`.
- [x] T120 [US4] Revisar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityResults/ActivitySendWorker.cs`, `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityResults/SqlActivitySendDispatchStore.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityResults/HubSpotResultWriter.cs` que se reutilicen la cola, barreras y escritor de SEG-04; conservar la separación entre confirmación, ya presente, fallo e incierto y no introducir un segundo proveedor o despacho.

## Fase 4: US4 — Diálogo y consulta individual (P1)

- [x] T121 [US4] Adaptar `frontend/src/app/shared/activity-tracking/activity-tracking-client.ts` al contrato T096–T098, incluyendo identidad por fila y estados independientes, sin aceptar una respuesta pendiente como sincronizada.
- [x] T122 [US4] Adaptar `frontend/src/app/shared/activity-tracking/activity-tracking-bulk-dialog.tsx` a las casillas reales para completos elegibles, marcadas por defecto; mostrar resultado local, aceptación y motivo por fila, y permitir cerrar al concluir la fase de aceptación aunque haya envíos pendientes o inciertos.
- [ ] T123 [US4] Ajustar `frontend/src/app/shared/activity-tracking/activity-tracking.module.css` para estados, mensajes y progreso accesibles sin depender solo del color, manteniendo el indicador de pasos y el diálogo de resultados compacto.
- [x] T124 [US4] Adaptar `frontend/src/app/shared/activity-tracking/activity-tracking-list.tsx` y `frontend/src/app/shared/activity-tracking/activity-tracking-view-state.ts` para solicitar la advertencia nativa durante el progreso, incluso tras cerrar el diálogo cuando corresponda; no persistir ni restaurar el resumen grupal tras recargar y conservar las reglas existentes de selección y sesión.
- [x] T125 [US4] Comprobar y, si es necesario, adaptar `frontend/src/app/shared/students/[id]/activity-results/activity-result-form.tsx` y `frontend/src/app/shared/students/[id]/activity-results/activity-results-client.ts` para visualizar el estado autorizado de una solicitud grupal desde la actividad individual; no agregar columna a la tabla ni crear un reenvío al abrir la pantalla.

## Fase 5: Verificación y entrega documental

- [x] T126 [US4] Ejecutar las pruebas y compilación de backend indicadas en `specs/E05-seguimiento/SEG-03/plan.md` desde `../GMG-FM-BackEndHub_APP/backend/`; incluir regresiones de SEG-01, SEG-04, autorización y retiro, y registrar resultados y omisiones en `specs/E05-seguimiento/SEG-03/quickstart.md`.
- [x] T127 [US4] Ejecutar lint, pruebas y compilación frontend indicados en `specs/E05-seguimiento/SEG-03/plan.md` desde `frontend/`; registrar en `specs/E05-seguimiento/SEG-03/quickstart.md` los resultados, fallas y limitaciones sin usar datos reales.
- [x] T128 [US4] Ejecutar T109 en SQL descartable autorizado y, si T119 aplica, comprobar la migración y el script idempotente por separado conforme a `../GMG-FM-HubDatabase_DB/README.md`; verificar no-op, rollback, aceptación, retiro y concurrencia, y registrar evidencia en `specs/E05-seguimiento/SEG-03/quickstart.md`. No usar un destino compartido ni aplicar migraciones sin autorización del ambiente. Verificado con 30 pruebas SQL en una base `HubRut05Test_*` temporal; evidencia en `quickstart.md`.
- [ ] T129 [US4] Verificar con dobles que un rechazo de permisos, mapeo inválido, fallo remoto comprobado y resultado desconocido conserven un guardado local elegible ya confirmado y el estado correcto en `specs/E05-seguimiento/SEG-03/quickstart.md`; si el guardado no pudo confirmarse, presentarlo como indeterminado. Probar también que dos filas sobre el mismo negocio y propiedad respetan las barreras SEG-04.
- [ ] T130 [US4] Realizar la revisión funcional y visual de `specs/E05-seguimiento/SEG-03/quickstart.md` con datos sintéticos: cuatro pasos, selección oculta, teclado, foco, pantalla pequeña, progreso, cierre, advertencia de recarga y consulta individual. Registrar qué se pudo observar y las limitaciones del navegador.
- [ ] T131 [US4] Evaluar con conjuntos sintéticos representativos en `specs/E05-seguimiento/SEG-03/quickstart.md` el comportamiento de procesamiento por fila y cola, sin imponer un límite silencioso, prometer tiempos no acordados ni convertir aceptación en confirmación.
- [x] T132 Actualizar `specs/E05-seguimiento/SEG-03/contracts/api.md`, `specs/E05-seguimiento/SEG-03/data-model.md`, `specs/E05-seguimiento/SEG-03/research.md`, `specs/E05-seguimiento/SEG-03/plan.md`, `specs/E05-seguimiento/SEG-03/quickstart.md` y `specs/E05-seguimiento/SEG-04/contracts/resultados-y-envios.md` con el contrato final, la decisión de esquema, evidencias y discrepancias resueltas o pendientes; conservar la historia de simulación sin presentarla como envío real.
- [x] T133 Revisar en `specs/E05-seguimiento/SEG-03/checklists/requirements.md` y `specs/E05-seguimiento/SEG-03/plan.md` PRO-18, SEG03-PROJ-01, SEG04-D01/D02, RF-003/RF-014, permisos, identidad ante fusiones, mapeos, historial, retención y operación; registrar lo pendiente sin activar HubSpot, cambiar configuración ni desplegar por completar las tareas.

**Evidencia y alcance:** T102 incluye `ActivityTrackingBulkRealSendTests.cs`; T104 también se cubre con el escenario de identidad repetida y contenido alterado en SQL aislado. T111 se verifica con el mapeo individual existente y un caso grupal completo en SQL aislado. T115 y T117 reutilizan los componentes existentes sin cambiar su contrato individual. El responsable aceptó los estilos de T123; la verificación de accesibilidad no se ha acreditado. T105, T109 y T129 requieren completar sus casos específicos, aunque existen regresiones relacionadas; T128 conserva esa dependencia. T130 conserva pendientes las comprobaciones manuales no detalladas y T131 la evaluación de carga. Las marcas no constituyen aprobación de producción.

## Dependencias y estrategia de ejecución

- T095–T100 establecen el contrato y la estrategia de estado; T101 puede investigar la discrepancia de activación por separado. El contrato y la propiedad de componentes deben acordarse antes de implementar en paralelo. La resolución institucional de activación no bloquea las pruebas sintéticas independientes.
- Después del contrato, T102–T111 pueden prepararse en paralelo únicamente por archivos distintos. Los casos nuevos deben fallar antes de los cambios que los satisfacen. T112 antecede la implementación afectada; T113–T116 comparten `ActivityTrackingBulkService.cs` y se ejecutan de forma secuencial. T115, T117 y T120 coordinan los contratos y componentes compartidos con SEG-01/SEG-04.
- T099 decide T119: si requiere esquema, la migración y comprobación SQL son condicionales; si no, se documenta la ausencia de necesidad sin crear archivos vacíos. T109 prepara pruebas SQL y T128 las ejecuta solo en una base descartable autorizada.
- T121 precede T122; T122–T124 coordinan estado y cierre, evitando ediciones concurrentes del mismo archivo. T125 puede verificarse por separado una vez fijado el contrato individual. T126–T131 siguen a la implementación afectada; T132–T133 cierran documentación y revisión sin declarar validado lo no ejecutado.
- **Resultado mínimo:** el flujo grupal solo se considera completo cuando el guardado local, la aceptación y sus fallos se distinguen por fila; la pérdida de respuesta no duplica envíos y el estado posterior puede consultarse individualmente. La recarga no restaura un resumen grupal y no se presupone que la advertencia del navegador pueda impedirla.

---

## Historial: tercera etapa con simulación

# Tareas: SEG-03 — tercera etapa

**Alcance histórico:** las tareas siguientes corresponden al alcance anterior de simulación; sus marcas no acreditan la integración de envío real de T095–T133.

**Estado:** implementación inicial solicitada por el responsable; las tareas marcadas reflejan la evidencia disponible y las restantes siguen pendientes. No se autoriza despliegue ni uso de datos reales por haber ejecutado las pruebas. **Fuentes:** [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contrato](contracts/api.md#edicion-masiva) y [quickstart.md](quickstart.md#evidencia-de-la-tercera-etapa). Se conserva el historial T001–T045 después de esta sección; T046–T094 corresponden exclusivamente a la tercera etapa.

**Formato:** `- [ ] Tnnn [P?] [USn?] acción y ruta`. `[P]` indica paralelismo posible solo tras completar las dependencias indicadas y con propiedad de archivos distintos. Los nombres de archivos nuevos son propuestas concretas para las tareas y deben conciliarse con el contrato acordado; no acreditan que existan. La constitución exige pruebas unitarias relevantes; las validaciones SQL y manuales son adicionales y no eligen una herramienta nueva de integración o extremo a extremo.

**Ubicaciones efectivas:** los contratos de T072 están en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingBulkContracts.cs`; la selección, evaluación y orquestación de T073, T074 y T077 se integraron en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityTracking/ActivityTrackingBulkService.cs`, con pruebas de T064 y T065 en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingBulkServiceTests.cs`, `ActivityTrackingBulkControllerTests.cs` y las pruebas de interfaz. El controlador de T080 es `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTrackingBulkController.cs`. T061 reutiliza el filtro existente y T062 la presentación existente, ambos cubiertos por pruebas. T066 se apoya además en las pruebas SQL sintéticas de `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/RouteAssignments/ActivityRetirementSqlTests.cs`; T071 cubre el resultado incierto sin protocolo durable en las pruebas del servicio y del diálogo. T078–T079 continúan pendientes de decisión sobre persistencia y retención; ninguna migración se agregó.

## Fase 1: Preparación

- [x] T046 Revisar ramas, cambios existentes y alcance en `specs/E05-seguimiento/SEG-03/plan.md`, `../GMG-FM-BackEndHub_APP/backend/` y `../GMG-FM-HubDatabase_DB/`; preservar cambios ajenos y distinguir la rama real del identificador de Spec Kit.
- [x] T047 [P] Revisar `frontend/AGENTS.md`, `frontend/package.json` y la guía instalada aplicable en `frontend/node_modules/next/dist/docs/` antes de cualquier código de interfaz.
- [ ] T048 [P] Revisar la procedencia de PRO-18 y registrar el seguimiento del efecto contractual en `docs/insumos/reglas-negocio-y-decisiones-tecnicas.md` y `specs/E05-seguimiento/SEG-03/plan.md`, sin modificar los insumos originales ni bloquear trabajo independiente.
- [ ] T049 Confirmar en `specs/E05-seguimiento/SEG-03/plan.md` la propiedad de archivos compartidos y la coordinación con SEG-01, RUT-05 y SEG-04; separar los cambios de la fuente de lectura de los del flujo de guardado.
- [x] T050 Revisar los pendientes previos T022, T033, T034, T038 y T043 y su evidencia en `specs/E05-seguimiento/SEG-03/quickstart.md`; no marcarlos completos por la planificación de la nueva etapa.

## Fase 2: Fundamentos y decisiones

- [x] T051 Acordar y detallar en `specs/E05-seguimiento/SEG-03/contracts/api.md` los contratos versionados, modelos, autorización, errores, selección revalidada, preevaluación y resultados por fila antes de editar endpoints compartidos; no asumir que el contrato individual existente admite cambios parciales.
- [x] T052 Resolver o dejar explícitamente pendiente en `specs/E05-seguimiento/SEG-03/plan.md` y `specs/E05-seguimiento/SEG-03/contracts/api.md` el protocolo de identidad de operación, atribución, privacidad, retención y posible esquema; mientras no se resuelva, una respuesta incierta no se reintenta automáticamente ni se presenta como éxito. No bloquear lectura de US5 ni reintentos de omisiones conocidas.
- [ ] T053 Acordar en `specs/E05-seguimiento/SEG-03/contracts/api.md` con propietarios de SEG-01 y RUT-05 la revalidación y el orden de bloqueos por fila, la protección de sincronización y el no-op; asegurar que una omisión no revierta éxitos independientes.
- [x] T054 Registrar en `specs/E05-seguimiento/SEG-03/plan.md` la decisión sobre necesidad de migración y las dependencias de las fuentes locales y caché; si es necesaria, seguir `../GMG-FM-HubDatabase_DB/README.md` y no modificar scripts aplicados.

**Punto de control:** T046, T049 y T051–T054 identifican contratos y bloqueos. US5 puede avanzar con su contrato de lectura vigente; T052 pendiente bloquea solo el mecanismo durable y el reintento automático de resultados inciertos. Las pruebas y diseño que no dependan de una decisión pueden prepararse antes del punto de control.

## Fase 3: US5 — Consultar campos especiales (P1, incremento independiente)

**Objetivo:** mostrar y filtrar valores locales autorizados según la configuración capturada de cada asignación.

**Prueba independiente:** con dos asignaciones sintéticas de la misma actividad, una retirada y otra reasignada con valores distintos, leer y filtrar cada valor propio; comprobar ausencia, indisponibilidad, opciones históricas, cero y falso sin consultar HubSpot.

### Pruebas unitarias de US5

- [x] T055 [P] [US5] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/SqlActivityTrackingResultsSourceTests.cs` para claves autorizadas y ajenas, snapshots inválidos, guardia, valor ausente y valores reales sintéticos; sustituir la expectativa histórica de diccionario vacío.
- [x] T056 [P] [US5] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingProjectionTests.cs` para identidad, retirada/reasignación, opciones capturadas, cero, falso, ausencia e indisponibilidad. La cobertura de opciones capturadas está en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingResultsProjectionTests.cs`; cero y falso se verifican como etiquetas de presentación, sin agregar tipos de campo no aprobados.
- [x] T057 [P] [US5] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingServiceTests.cs` para filtro por nombre y valor visible antes de paginar, autorización e identidades históricas.
- [x] T058 [P] [US5] Ampliar `frontend/src/app/shared/activity-tracking/activity-tracking-list.test.tsx` para nombres, valores, ausencia e indisponibilidad de campos especiales, sin suponer que las etiquetas son identificadores.

### Implementación de US5

- [x] T059 [US5] Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityTracking/SqlActivityTrackingResultsSource.cs` la lectura bajo guardia de las claves autorizadas, usando [data-model.md](data-model.md#campos-de-referencia-para-las-tareas-de-la-tercera-etapa): `CampoCapturado.key`, `CampoCapturado.valueState`; y [data-model.md](data-model.md#campos-de-referencia-para-las-tareas): `Asignación.Id`, `Asignación.TemplateSnapshot`, `CampoEspecial.fieldId`, `CampoEspecial.valueState`.
- [x] T060 [US5] Actualizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingResultsProjection.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingProjection.cs` para validar el snapshot y generar presentación de campos y opciones históricas según [data-model.md](data-model.md#campos-de-referencia-para-las-tareas-de-la-tercera-etapa): `CampoCapturado.key`, `CampoCapturado.valueState`; preservar tipos y resultados no disponibles.
- [x] T061 [US5] Ajustar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingService.cs` para filtrar el texto visible de campos sobre el conjunto autorizado antes de paginar, de acuerdo con [data-model.md](data-model.md#campos-de-referencia-para-las-tareas): `Resultado.state`, `Tabla.page`, `Tabla.pageSize`; no tratar indisponibilidad como dato real.
- [x] T062 [US5] Integrar el resultado autorizado y sus estados en `frontend/src/app/shared/activity-tracking/activity-tracking-list.tsx` y `frontend/src/app/shared/activity-tracking/activity-tracking-client.ts`, después de T058–T061 y sin usar el nombre como identidad.
- [x] T063 [US5] Validar los escenarios de US5 de `specs/E05-seguimiento/SEG-03/quickstart.md` con datos sintéticos y registrar evidencia y limitaciones en ese archivo; la prueba con dobles no acredita SQL real.

## Fase 4: US4 — Edición grupal del criterio (P1)

**Objetivo:** revisar una selección compatible entre páginas, aplicar un valor explícito, guardar por fila y simular solo las sincronizaciones permitidas.

**Prueba independiente:** con tres asignaciones sintéticas de nota mínima, aplicar 80 a una aprobada completa, otra aprobada con campo faltante y otra reprobada; verificar el diálogo, la clasificación, el guardado independiente, la simulación solo marcada y el reintento de una omisión conocida. La preevaluación puede usar el flujo individual de SEG-01 independientemente de que US5 ya proyecte la tabla.

### Pruebas unitarias de US4

- [x] T064 [P] [US4] Crear `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingBulkSelectionTests.cs` para selección oculta, autorización por acción/negocio, retiradas, históricos, información no verificable y tipos mixtos o modulares.
- [x] T065 [P] [US4] Crear `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingBulkEvaluationTests.cs` para nota 0–100 y precisión, mínimos distintos, asistencia, aprobado/reprobado, campos faltantes, versión, clasificación y protección.
- [x] T066 [P] [US4] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultConcurrencyTests.cs` con guardado por fila, ausencia de sobrescritura, no-op, conflicto y carrera con retiro; distinguir los escenarios que requieren SQL aislado.
- [x] T067 [P] [US4] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityResults/ActivityResultAuthorizationTests.cs` para revocación, sesión, permisos por negocio, guardia y corrección protegida en el flujo grupal sin exposición de registros denegados.
- [x] T068 [P] [US4] Crear `frontend/src/app/shared/activity-tracking/activity-tracking-bulk-dialog.test.tsx` para cuatro pasos, resumen con filas ocultas, valores explícitos, clasificaciones, casillas, corrección, progreso y reintentos.
- [x] T069 [US4] Ampliar `frontend/src/app/shared/activity-tracking/activity-tracking-list.test.tsx` después de T058 para selección entre páginas y filtros, encabezado local, limpieza global, restauración por sesión, inelegibilidad y botón deshabilitado por criterios incompatibles.
- [x] T070 [P] [US4] Ampliar `frontend/src/app/shared/activity-tracking/activity-tracking-client.test.ts` para contratos, cancelación, errores sanitizados, omisiones y resultado incierto sin reenvío automático.
- [x] T071 [P] [US4] Crear `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingBulkRecoveryTests.cs` para éxitos no repetidos y respuestas inciertas; incluir repetición y aislamiento por actor del protocolo durable solo si se aprueba en T052.

### Implementación de US4

- [x] T072 [US4] Definir modelos de solicitud y respuesta en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingContracts.cs` conforme a T051 y [data-model.md](data-model.md#campos-de-referencia-para-las-tareas-de-la-tercera-etapa): `Propuesta.criterionType`, `Propuesta.value`, `Propuesta.versions`, `ResultadoFila.status`, `ResultadoFila.simulationSelected` y `Operación.identity`; no exponer entidades EF ni IDs CRM.
- [x] T073 [US4] Crear `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingBulkSelectionService.cs` para revalidar selección y compatibilidad según [data-model.md](data-model.md#campos-de-referencia-para-las-tareas-de-la-tercera-etapa): `Selección.assignmentIds`, `Propuesta.criterionType`; y [data-model.md](data-model.md#campos-de-referencia-para-las-tareas): `Negocio.StudentId`, `Negocio.businessState`, `Asignación.Id`, `Asignación.Status`.
- [x] T074 [US4] Crear `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingBulkEvaluationService.cs` para preevaluar por snapshot sin persistir, reutilizando SEG-01 y [data-model.md](data-model.md#campos-de-referencia-para-las-tareas-de-la-tercera-etapa): `Propuesta.value`, `Propuesta.versions`, `Evaluación.classification`, `Evaluación.missingFields`; y [data-model.md](data-model.md#campos-de-referencia-para-las-tareas): `Asignación.CriterionSnapshot`, `Asignación.TemplateSnapshot`.
- [x] T075 [US4] Añadir en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultRepository.cs` un camino de no-op para el uso acordado, con versión, autorización, guardia y protección revalidadas; preservar el comportamiento individual salvo coordinación explícita y no crear revisión de nota innecesaria.
- [x] T076 [US4] Adaptar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultMutationAuthorizer.cs` junto con `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/SqlRouteAssignmentMutationAuthorizer.cs` para coordinar unidades autorizadas independientes, sesión y bloqueo en el orden compartido con RUT-05; no envolver llamadas existentes en una transacción exterior no compatible.
- [x] T077 [US4] Crear `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTracking/ActivityTrackingBulkMutationService.cs` después de T073–T076 para reconstruir valores completos desde servidor, aplicar solo el criterio y devolver resultados independientes según [data-model.md](data-model.md#campos-de-referencia-para-las-tareas-de-la-tercera-etapa): `Propuesta.versions`, `ResultadoFila.status`.
- [ ] T078 [US4] Si T052 y T054 acuerdan persistencia durable y esquema, coordinar modelo y configuración en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs`, migración EF con diseñador/snapshot y script SQL idempotente nuevo en `../GMG-FM-HubDatabase_DB/` conforme a `../GMG-FM-HubDatabase_DB/README.md`; si no aplica, documentar la decisión y mantener el caso incierto bloqueado.
- [ ] T079 [US4] Si T052 acuerda el protocolo durable y, si aplica, termina T078, implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityResults/ActivityResultRepository.cs` y el adaptador acordado la atribución y recuperación atómicas según [data-model.md](data-model.md#campos-de-referencia-para-las-tareas-de-la-tercera-etapa): `Operación.identity`; sin ese acuerdo, mantener estado indeterminado y no reintentar a ciegas.
- [x] T080 [US4] Exponer el contrato acordado tras T051 en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTrackingController.cs` o el controlador propietario definido allí y coordinar el registro en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs`; cubrir HTTP y autorización en el archivo propuesto `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTracking/ActivityTrackingBulkControllerTests.cs`.
- [x] T081 [US4] Implementar tipos, cliente y manejo de errores en `frontend/src/app/shared/activity-tracking/activity-tracking-client.ts` conforme a T051 y T080, sin tratar confirmaciones simuladas como evidencia real.
- [x] T082 [US4] Extender `frontend/src/app/shared/activity-tracking/activity-tracking-view-state.ts` según [data-model.md](data-model.md#campos-de-referencia-para-las-tareas-de-la-tercera-etapa): `Selección.actor`, `Selección.assignmentIds`; conservar solo estado temporal necesario, invalidar al cambiar sesión y revalidar al retornar.
- [x] T083 [US4] Adaptar `frontend/src/app/shared/activity-tracking/activity-tracking-list.tsx` después de T062, T081 y T082: conservar selección oculta, encabezado solo visible, limpiar toda la selección, impedir marcar ineligibles y mostrar incompatibilidad y botón deshabilitado.
- [x] T084 [US4] Crear `frontend/src/app/shared/activity-tracking/activity-tracking-bulk-dialog.tsx` con resumen editable, entrada explícita, secciones y resumen final conforme a `specs/E05-seguimiento/SEG-03/spec.md`, sin guardar antes de confirmar.
- [x] T085 [US4] Incorporar estilos responsivos y estados de foco del diálogo en `frontend/src/app/shared/activity-tracking/activity-tracking.module.css`, siguiendo `docs/insumos/sistema-visual-hub/README.md` y evitando desbordamiento de página.
- [x] T086 [US4] Integrar en `frontend/src/app/shared/activity-tracking/activity-tracking-bulk-dialog.tsx` la simulación, casillas y progreso después de T084, conforme a [data-model.md](data-model.md#campos-de-referencia-para-las-tareas-de-la-tercera-etapa): `ResultadoFila.simulationSelected`; no crear evidencia ni enviar datos a HubSpot.
- [x] T087 [US4] Integrar en `frontend/src/app/shared/activity-tracking/activity-tracking-bulk-dialog.tsx` y `frontend/src/app/shared/activity-tracking/activity-tracking-list.tsx` el resultado, recarga, retiro de éxitos, corrección protegida y reintento de omitidas después de T083–T086; mostrar ambos valores ante conflicto e incertidumbre sin duplicar guardados.

## Fase 5: Validaciones y coordinación transversal

- [x] T088 Verificar los casos de simulación sin envío real, guardia, campos protegidos y ausencia de revisiones redundantes en `specs/E05-seguimiento/SEG-03/quickstart.md` y registrar resultados por escenario, sin convertir una simulación en confirmación CRM.
- [x] T089 Reproducir la referencia de coordinación vencida y la ruta obsoleta simultáneas en `frontend/src/app/shared/activity-tracking/activity-tracking-list.test.tsx` según [data-model.md](data-model.md#campos-de-referencia-para-las-tareas): `Coordinación.selection`, `Ruta.state`; registrar evidencia y coordinar cualquier corrección en `specs/E05-seguimiento/SEG-03/plan.md`.
- [x] T090 Ejecutar los comandos existentes de `specs/E05-seguimiento/SEG-03/quickstart.md` desde `frontend/` y `../GMG-FM-BackEndHub_APP/backend/` tras implementar; registrar resultados reales, omisiones y fallos sin usar datos reales.
- [x] T091 Validar en SQL aislado y autorizado las carreras de escritura/retiro, no-op, permisos y, si T052 lo acuerda, recuperación idempotente y migración en `specs/E05-seguimiento/SEG-03/quickstart.md` y `../GMG-FM-HubDatabase_DB/README.md`. Se ejecutaron 22 pruebas SQL sintéticas, incluida una carrera entre guardado grupal y retiro; el mecanismo durable y su validación no aplicaron porque siguen pendientes de decisión.
- [ ] T092 Realizar revisión manual de teclado, foco, pantalla pequeña, lector de pantalla y progreso conforme a `specs/E05-seguimiento/SEG-03/quickstart.md`; registrar evidencia y cualquier bloqueo sin marcar validado lo no observado.
- [x] T093 Actualizar `specs/E05-seguimiento/SEG-03/plan.md`, `specs/E05-seguimiento/SEG-03/checklists/requirements.md` y `specs/E05-seguimiento/SEG-03/quickstart.md` con contratos aprobados, ejecución real, riesgos de PRO-18, SEG03-PROJ-01, SEG04-D01 y pendientes institucionales, sin declarar terminadas validaciones omitidas.
- [x] T094 Revisar el alcance y la reversión de resultados y posibles migraciones en `specs/E05-seguimiento/SEG-03/plan.md` y `../GMG-FM-HubDatabase_DB/README.md`; no desplegar ni borrar historial o evidencia como parte de esta lista.

## Dependencias, paralelismo y estrategia

- Preparación T046–T050 → fundamentos T051–T054 → implementación afectada por cada contrato. T052 solo bloquea T078–T079 cuando se elige el protocolo durable; mientras tanto, implementar el comportamiento de resultado indeterminado sin reintento automático y mantener disponible la lectura US5.
- US5 T055–T063 se puede desarrollar y validar de forma independiente de US4; US4 puede preevaluar usando SEG-01. Ambas historias se integran sobre la tabla y deben coordinar la edición compartida de `activity-tracking-list.tsx`, sus pruebas y los contratos de proyección. T062 precede T083 y T058 precede T069.
- En US5, T055–T058 son paralelizables por archivo una vez fijadas sus entradas; T059–T061 afectan componentes distintos, pero su integración sigue el orden de datos y T062 depende de ellas. En US4, T064–T068, T070 y T071 son paralelizables por archivo; T069 espera T058. No ejecutar en paralelo T075/T079 ni T084/T086/T087, que comparten archivos.
- T072–T080 requieren contratos acordados. T073 y T074 pueden prepararse en archivos distintos después de T072, pero T077 depende de T073–T076. T078 antecede T079 si existe migración; T080 y T081 acuerdan el mismo contrato. T083–T087 integran la interfaz. La validación de cada historia no acredita la otra.
- **Incremento inicial propuesto:** US5 por sí sola ofrece lectura y filtro de campos especiales. US4 entrega la edición grupal cuando sus dependencias de seguridad y contratos estén satisfechas; el mecanismo durable y la retención no se consideran aprobados por elegir el incremento inicial. Las tareas T088–T094 completan validación y documentación sin implicar despliegue.

---

## Historial: tareas de las etapas anteriores

Las siguientes tareas y autorizaciones se conservan como evidencia histórica. Sus referencias a la exclusión de edición masiva o a la selección local describen la etapa anterior; no cambian el alcance de T046–T094. Sus tareas sin marcar continúan pendientes salvo evidencia posterior explícita.

# Tareas históricas: SEG-03 — vista de seguimiento de actividades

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
