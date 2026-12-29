---
description: "Tareas para la caché de estudiantes de HubSpot"
---

# Tareas: caché de datos de estudiantes de HubSpot

**Insumos**: [especificación](spec.md), [plan](plan.md), [investigación](research.md), [modelo de datos](data-model.md), [contrato HTTP](contracts/api.md) y [guía de validación](quickstart.md).  
**Rama**: `OH_HUB-01_Cache` en Hub y backend; crear la misma rama desde `main` en BD al iniciar sus cambios.  
**Pruebas**: la constitución 4.3.0 y el plan requieren pruebas unitarias para lógica nueva, errores y límites. No elegir una nueva herramienta de integración o E2E.  
**Alcance**: programación y lógica de caché dentro de la API; el worker de sincronización no se modifica ni participa. La API debe estar activa para ejecutar el temporizador.  
**Formato**: `- [ ] Tnnn [P?] [USn?] acción y ruta`; `[P]` solo indica que una tarea puede ejecutarse en paralelo con otras marcadas de su mismo grupo después de completar los prerrequisitos anteriores.

## Fase 1: Preparación

**Propósito**: confirmar contratos, estado de los repositorios y condiciones para una migración coordinada.

- [X] T001 Revisar las ramas y cambios existentes en `../GMG-FM-Hub_APP/`, `../GMG-FM-BackEndHub_APP/` y `../GMG-FM-HubDatabase_DB/`, y registrar cualquier conflicto en `specs/E03-acceso-y-estudiantes/HUB-01-CACHE/plan.md` sin modificar trabajo ajeno.
- [X] T002 Acordar `202` de carga inicial, `dataStatus`, resultados parciales, aviso por falla y lectura directa explícita conforme a `specs/E03-acceso-y-estudiantes/HUB-01-CACHE/contracts/api.md`; coordinar los cambios compartidos de `frontend/src/shared/utils/students-api/students-api.ts` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentContracts.cs`.
- [X] T003 Al iniciar cambios de esquema, crear desde `main` la rama `OH_HUB-01_Cache` en `../GMG-FM-HubDatabase_DB/`, verificando antes su estado y siguiendo `../GMG-FM-HubDatabase_DB/README.md`.

## Fase 2: Fundamentos compartidos

**Propósito**: disponer de identidad versionada, entidades, contratos y persistencia comunes. Estas tareas bloquean las historias.

### Pruebas unitarias de fundamentos

- [X] T004 [P] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentRecordTests.cs` y `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentRepositoryTests.cs` con incremento transaccional de generación, ausencia de cambio, secuencia A→B→A y rechazo de publicaciones obsoletas antes de habilitar lecturas o refrescos de caché.
- [X] T005 [P] Crear `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheRecordTests.cs` y `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentOwnerLookupRecordTests.cs` para valores nulos, componente sin dato, búsquedas sin coincidencias o ambiguas, cambios de correo, éxito, fallo y coherencia de asociación.
- [X] T006 [P] Crear `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheWorkTests.cs` para estados de trabajo, fechas, conteos, generaciones y vencimiento.

### Modelos, contratos y esquema

- [X] T007 Actualizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/StudentRecord.cs` para conservar identidad y generación de asociación según [data-model.md](data-model.md): `STUDENT.Id`, `STUDENT.HubspotDealId`, `STUDENT.HubspotContactId` y `STUDENT.AssociationGeneration`.
- [X] T008 Crear `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/StudentCrmCacheRecord.cs` con identidad, generación y propiedades autorizadas según [data-model.md](data-model.md): `STUDENT_CRM_CACHE.StudentId`, `STUDENT_CRM_CACHE.AssociationGeneration`, `STUDENT_CRM_CACHE.ContactIdAtFetch`, `STUDENT_CRM_CACHE.firstname`, `STUDENT_CRM_CACHE.lastname`, `STUDENT_CRM_CACHE.cedula`, `STUDENT_CRM_CACHE.email`, `STUDENT_CRM_CACHE.telefono_celular`, `STUDENT_CRM_CACHE.estado`, `STUDENT_CRM_CACHE.pipeline`, `STUDENT_CRM_CACHE.especialidad_tecnico`, `STUDENT_CRM_CACHE.especialidad`, `STUDENT_CRM_CACHE.coordinador_a_cargo` y `STUDENT_CRM_CACHE.archived`.
- [X] T009 Añadir a `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/StudentCrmCacheRecord.cs` los estados y tiempos por componente según [data-model.md](data-model.md): `STUDENT_CRM_CACHE.DealFetchedAtUtc`, `STUDENT_CRM_CACHE.ContactFetchedAtUtc`, `STUDENT_CRM_CACHE.DealState`, `STUDENT_CRM_CACHE.ContactState`, `STUDENT_CRM_CACHE.DealLastFailureAtUtc`, `STUDENT_CRM_CACHE.ContactLastFailureAtUtc`, `STUDENT_CRM_CACHE.DealFailureCategory` y `STUDENT_CRM_CACHE.ContactFailureCategory`.
- [X] T010 Crear `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/StudentCrmOwnerCacheRecord.cs` con los campos mínimos según [data-model.md](data-model.md): `STUDENT_CRM_OWNER_CACHE.OwnerId`, `STUDENT_CRM_OWNER_CACHE.Name`, `STUDENT_CRM_OWNER_CACHE.Email`, `STUDENT_CRM_OWNER_CACHE.Active`, `STUDENT_CRM_OWNER_CACHE.FetchedAtUtc`, `STUDENT_CRM_OWNER_CACHE.LastFailureAtUtc`, `STUDENT_CRM_OWNER_CACHE.FailureCategory` y `STUDENT_CRM_OWNER_CACHE.State`; crear `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/StudentCrmOwnerLookupRecord.cs` según [data-model.md](data-model.md): `STUDENT_CRM_OWNER_LOOKUP.AccountId`, `STUDENT_CRM_OWNER_LOOKUP.LookupGeneration`, `STUDENT_CRM_OWNER_LOOKUP.Outcome`, `STUDENT_CRM_OWNER_LOOKUP.OwnerId`, `STUDENT_CRM_OWNER_LOOKUP.LookupAtUtc`, `STUDENT_CRM_OWNER_LOOKUP.LastFailureAtUtc`, `STUDENT_CRM_OWNER_LOOKUP.FailureCategory` y `STUDENT_CRM_OWNER_LOOKUP.NextRetryAtUtc`.
- [X] T011 Crear `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/StudentCacheRefreshRequest.cs` con campos del trabajo según [data-model.md](data-model.md): `STUDENT_CACHE_REFRESH_REQUEST.Id`, `STUDENT_CACHE_REFRESH_REQUEST.Kind`, `STUDENT_CACHE_REFRESH_REQUEST.DeduplicationKey`, `STUDENT_CACHE_REFRESH_REQUEST.State`, `STUDENT_CACHE_REFRESH_REQUEST.RequestedAtUtc`, `STUDENT_CACHE_REFRESH_REQUEST.StartedAtUtc`, `STUDENT_CACHE_REFRESH_REQUEST.FinishedAtUtc`, `STUDENT_CACHE_REFRESH_REQUEST.NextAttemptAtUtc`, `STUDENT_CACHE_REFRESH_REQUEST.AttemptCount`, `STUDENT_CACHE_REFRESH_REQUEST.OutcomeCategory`, `STUDENT_CACHE_REFRESH_REQUEST.ProcessedCount`, `STUDENT_CACHE_REFRESH_REQUEST.SucceededCount`, `STUDENT_CACHE_REFRESH_REQUEST.FailedCount` y `STUDENT_CACHE_REFRESH_REQUEST.LeaseGeneration`.
- [X] T012 Crear `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/StudentCacheCoordination.cs` con coordinación y calendario según [data-model.md](data-model.md): `STUDENT_CACHE_LEASE.Resource`, `STUDENT_CACHE_LEASE.HolderId`, `STUDENT_CACHE_LEASE.Generation`, `STUDENT_CACHE_LEASE.ExpiresAtUtc`, `STUDENT_CACHE_LEASE.RenewedAtUtc`, `STUDENT_CACHE_SCHEDULE.NextScheduledAtUtc` y `STUDENT_CACHE_SCHEDULE.IntervalHours`.
- [X] T013 Configurar las entidades, PK/FK, índices y collation existentes en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs` conforme a las restricciones de todas las entidades de [data-model.md](data-model.md).
- [X] T014 Crear puertos de lectura en lote, publicación condicional, cola, calendario y resultado tipado en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentContracts.cs`, separando adaptadores de origen CRM de lectores de caché.
- [X] T015 Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Students/StudentRepository.cs` el cambio de contacto y el incremento atómico de `STUDENT.AssociationGeneration` según [data-model.md](data-model.md), y en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Students/StudentCacheRepository.cs` las consultas y publicaciones que validan esa generación y el lease en transacciones breves sin llamadas HTTP; ambos controles quedan completos antes de US1 y US2.
- [X] T016 Generar `Hub01StudentCache` en `../GMG-FM-HubDatabase_DB/Migraciones/` con su archivo EF, `.Designer.cs` y `../GMG-FM-HubDatabase_DB/Migraciones/HubDbContextModelSnapshot.cs`, después de completar T007–T013 y verificar `../GMG-FM-HubDatabase_DB/README.md`.
- [X] T017 Generar el siguiente script idempotente incremental de `../GMG-FM-HubDatabase_DB/` a partir de T016; el candidato actual es `../GMG-FM-HubDatabase_DB/011-hub-01-cache.sql`, pero comprobar numeración y usar el siguiente libre sin sobrescribir archivos.
- [X] T018 Revisar equivalencia de restricciones, índices, intervalos e historial entre `../GMG-FM-HubDatabase_DB/Migraciones/` y el script de T017; documentar el resultado en `specs/E03-acceso-y-estudiantes/HUB-01-CACHE/quickstart.md` sin aplicar cambios a ambientes compartidos.
- [X] T068 Generar y validar `Hub01StudentCacheProgress` y `../GMG-FM-HubDatabase_DB/012-hub-01-cache-progreso.sql` para guardar el último objetivo de cada lote confirmado y reanudar conteos sin duplicados; aplicar únicamente en bases temporales aisladas de prueba.

**Control**: contratos y esquema listos; las pruebas de cada historia podrán usar repositorios y origen simulados. La activación con datos reales sigue sujeta a HUB-01-D02 y CACHE-D02 del plan.

## Fase 3: US1 — Consultar estudiantes de forma consistente (P1)

**Objetivo**: leer lista y ficha de la caché compartida, manteniendo filtros, permisos y coordinación de HUB-02.

**Prueba independiente**: con caché sintética precargada, consultar 100 veces lista y ficha para ambos roles; comprobar resultados, filtros y ausencia de lecturas CRM. Simular carga inicial con un procesador doble para verificar `202` sin depender de US2.

### Pruebas unitarias de US1

- [X] T019 [P] [US1] Cubrir en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/CachedStudentDirectoryServiceTests.cs`, `StudentCacheServiceTests.cs` y `StudentOwnerLookupRecordTests.cs` lista/ficha, paginación, permisos, propietarios sin coincidencias o ambiguos reutilizados durante ocho horas, invalidación por cambio de correo y fallas sin resultados negativos falsos.
- [X] T020 [P] [US1] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentsControllerTests.cs` para `200`, `202`, `Retry-After`, `401`/`403`, `404`, propietario de sesión pendiente frente a fallo terminal `503` y separación de ausencia de caché frente a identidad inexistente.
- [X] T021 [P] [US1] Ampliar `frontend/src/shared/utils/students-api/students-api.test.ts` para `202`, sondeo cancelable, `Retry-After`, tipos de `dataStatus` y respuestas de lista/ficha.
- [X] T022 [P] [US1] Ampliar `frontend/src/app/shared/students/students-list.test.tsx` para carga inicial sin advertencia, filtros existentes, cancelación del sondeo y resultados autorizados.
- [X] T023 [P] [US1] Ampliar `frontend/src/app/shared/students/[id]/student-profile.test.tsx` para lectura, valores nulos y estados de carga existentes.

### Implementación de US1

- [X] T024 [US1] Implementar lectura de proyecciones y propietarios en lote, validando generación y asociación, en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Students/StudentCacheRepository.cs`; no compartir un `DbContext` scoped en lecturas paralelas.
- [X] T025 [US1] Crear `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheService.cs` para lecturas comunes, encolado deduplicado de ausencias/vencimientos y resultados de carga tipados.
- [X] T026 [US1] Implementar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/CachedStudentDirectoryService.cs` mediante el contrato de `StudentDirectoryService.cs`, para autorización por registro y lectura en conjunto desde caché antes de aplicar los filtros y paginación de HUB-02.
- [X] T027 [US1] Resolver el propietario por ID y correo desde caché en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheService.cs`, conservando búsquedas completas sin coincidencias o ambiguas durante ocho horas, invalidando al cambiar el correo y verificando la generación antes de publicar; cualquier futuro flujo de cambio de correo en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Identity/UserAccountRepository.cs` debe invalidar e incrementar la generación en la misma transacción. Distinguir falla transitoria de resultado negativo y respetar coincidencia única y datos mínimos autorizados.
- [X] T028 [US1] Adaptar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentsController.cs` al contrato de `200`/`202`, `Retry-After` y `dataStatus` de `specs/E03-acceso-y-estudiantes/HUB-01-CACHE/contracts/api.md`.
- [X] T029 [US1] Implementar tipos y sondeo cancelable que respeta `Retry-After` en `frontend/src/shared/utils/students-api/students-api.ts` sin tratar `202` como respuesta final.
- [X] T030 [US1] Adaptar `frontend/src/app/shared/students/students-list.tsx` para mantener la carga inicial sin advertencia y preservar filtros, opciones y paginación.
- [X] T031 [US1] Adaptar `frontend/src/app/shared/students/[id]/student-profile.tsx` para consumir el contrato ampliado conservando la ficha y la navegación existentes.

**Control**: US1 es demostrable con datos precargados y dobles; su puesta en operación completa depende del refresco real de US2 y del manejo de fallas de US3.

## Fase 4: US2 — Actualizar datos de forma controlada (P1)

**Objetivo**: refrescar desde la API cada ocho horas y por demanda, con exclusión entre instancias y carga acotada.

**Prueba independiente**: con reloj y HubSpot simulados, avanzar 24 horas, verificar tres oportunidades y simular solicitudes concurrentes, vencimiento del lease y reinicio sin usar el worker.

### Pruebas unitarias de US2

- [X] T032 [P] [US2] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/HubSpotProfileClientTests.cs` para lotes de hasta 100, propiedades requeridas, respuestas parciales, IDs no coincidentes, `429` y reintentos acotados.
- [X] T033 [P] [US2] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/HubSpotOwnerLookupClientTests.cs` para propietario activo/inactivo/desconocido, cero coincidencias, correo ambiguo, `429` y fallas transitorias sin resultado negativo falso.
- [X] T034 [P] [US2] Crear `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheSchedulerTests.cs` para tres oportunidades, tiempo persistido, inicio, reinicio, recuperación única y solicitud bajo demanda sin mover el horario.
- [X] T035 [P] [US2] Cubrir conjuntamente en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheProcessorTests.cs`, `StudentCacheWorkTests.cs`, `StudentCrmRateLimiterTests.cs` y `StudentRepositoryTests.cs` cola acotada, lease y token, deduplicación, cancelación, ritmo, recuperación y registro sin PII de inicio, fin, estado completo/parcial/fallido y conteos sin duplicados.

### Implementación de US2

- [X] T036 [US2] Adaptar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Students/HubSpotProfileClient.cs` para lectura explícita en lotes de negocios y contactos, mapeos autorizados y verificación ordinal de IDs; conservar el tratamiento acordado de archivados y valores nulos.
- [X] T037 [US2] Adaptar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Students/HubSpotOwnerLookupClient.cs` para resolver únicamente propietarios necesarios por ID o correo, distinguir respuestas completas sin coincidencias o ambiguas de errores, y conservar los límites de reintento sin cachear el catálogo general ni seleccionar coincidencias arbitrarias.
- [X] T038 [US2] Implementar adquisición, renovación y expiración del lease y coalescencia de solicitudes en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Students/StudentCacheRepository.cs`, verificando token de generación en cada publicación.
- [X] T039 [US2] Implementar la programación persistente de ocho horas y recuperación de una oportunidad vencida en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheScheduler.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Students/StudentCacheRepository.cs`, conforme a `STUDENT_CACHE_SCHEDULE.NextScheduledAtUtc` y `STUDENT_CACHE_SCHEDULE.IntervalHours` de [data-model.md](data-model.md).
- [X] T040 [US2] Crear `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Students/StudentCacheProcessor.cs` como servicio alojado de la API con ámbito propio, lotes, tiempo de espera, cuota configurable, respeto de `Retry-After` y reintentos limitados; registrar de forma persistente inicio, cierre, resultado y conteos por ejecución sin PII ni credenciales, preservando idempotencia ante recuperación.
- [X] T041 [US2] Conectar refrescos periódicos y por lectura a la cola y publicación condicionada en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheService.cs`, aplicando espera acotada tras fallas de resolución de propietario, validación del correo vigente y la generación sin duplicar el correo en la proyección, y conteos conforme a [data-model.md](data-model.md), sin cancelar trabajo compartido cuando se cancele una petición.
- [X] T042 [US2] Registrar puertos, origen, repositorios y servicio alojado de caché en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs`; preservar la sincronización de identidades existente.
- [X] T043 [US2] Definir valores no secretos por ambiente para intervalo, capacidad, ritmo y reintentos en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/appsettings.json`, validando que la frecuencia admita al menos tres oportunidades diarias.

**Control**: la API programa su trabajo con sus propios servicios; si la API está detenida no puede refrescar. La validación de disponibilidad continua corresponde a TI.

## Fase 5: US3 — Conservar identidad ante cambios y fallas (P1)

**Objetivo**: impedir perfiles cruzados y mantener datos disponibles con los avisos aprobados, sin sustituir la autorización.

**Prueba independiente**: simular A→B→A durante un refresco y fallas de HubSpot con y sin último éxito; comprobar carga inicial, lista parcial, aviso de más de 24 horas y permisos.

### Pruebas unitarias de US3

- [X] T044 [P] [US3] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentRepositoryTests.cs` para cambio de contacto, generación A→B→A y rechazo de publicaciones tardías.
- [X] T045 [P] [US3] Crear `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheFailureTests.cs` para éxito previo, `null`, fallo parcial, archivado confirmado, >24 horas e indisponibilidad localizada.
- [X] T046 [P] [US3] Crear `frontend/src/app/shared/students/students-cache-status.test.tsx` para primera carga sin aviso, lista parcial tras fallo y advertencia accesible de datos antiguos.
- [X] T047 [P] [US3] Crear `frontend/src/app/shared/students/[id]/student-profile-cache-status.test.tsx` para ficha disponible, ausencia de snapshot y aviso solo ante falla y antigüedad superior a 24 horas.
- [X] T048 [P] [US3] Crear `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheAuthorizationTests.cs` para construir el contexto de mutación desde caché con propietario activo, inactivo, desconocido o ambiguo, estado de negocio no disponible, cuenta local desactivada y coordinación antigua durante una falla prolongada, sin habilitar endpoints de edición.

### Implementación de US3

- [X] T049 [US3] Reforzar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Students/StudentRepository.cs` el manejo de rollback y reintentos del cambio de contacto y de `STUDENT.AssociationGeneration` según [data-model.md](data-model.md), preservando el control ya implementado en T015.
- [X] T050 [US3] Verificar y reforzar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Students/StudentCacheRepository.cs` el rechazo atómico ya implementado en T015 ante asociación o lease obsoletos, incluida la secuencia A→B→A y la pérdida de conexión.
- [X] T051 [US3] Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheService.cs` fallos por componente, retención del último éxito, señalización solo con evidencia de indisponibilidad y comparación de 24 horas desde la última actualización exitosa.
- [X] T052 [US3] Propagar estado de carga, fallos terminales y parcialidad sin confundir `404` con fallo de caché en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentsController.cs` según `specs/E03-acceso-y-estudiantes/HUB-01-CACHE/contracts/api.md`.
- [X] T053 [US3] Presentar avisos accesibles de lista parcial o de datos con más de 24 horas por indisponibilidad de HubSpot en `frontend/src/app/shared/students/students-list.tsx`, sin advertencia durante refrescos normales.
- [X] T054 [US3] Presentar aviso de antigüedad o indisponibilidad sin datos válidos en `frontend/src/app/shared/students/[id]/student-profile.tsx`, manteniendo soporte de teclado, lectura de pantalla y vista móvil.
- [X] T055 [US3] Crear `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentBusinessAuthorizationContextResolver.cs` para construir el contexto de edición desde el estado y propietario cacheados, resolver por correo único y propietario activo la cuenta local y delegar las reglas a `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Authorization/BusinessAuthorizationService.cs`; registrar el componente en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs`, conservar `Unknown` y propietario no resuelto cuando corresponda, revalidar cuenta/rol/coberturas por solicitud y no habilitar endpoints de edición nuevos.

**Control**: el uso de datos CRM antiguos para cartera durante una falla prolongada es una decisión expresa; las cuentas y permisos locales se revalidan siempre.

## Fase 6: US4 — Respetar límites de la integración (P2)

**Objetivo**: aplicar la capa común a valores de negocio/contacto sin extenderla a metadata o sincronización de actividades.

**Prueba independiente**: consultar el mismo valor desde funciones distintas; verificar reutilización, operación directa explícita autorizada y comportamiento independiente de metadata/actividades.

### Pruebas unitarias de US4

- [X] T056 [P] [US4] Crear `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheScopeTests.cs` para consultas de valores desde consumidores de todo `../GMG-FM-BackEndHub_APP/backend/src/`, excepción de propietario, rutas directas autorizadas y exclusión de metadata y catálogo de actividades.
- [X] T057 [P] [US4] Crear `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentDirectProfileReadTests.cs` para SuperAdmin, rechazo de Coordinación, fallo explícito de origen y cambio de asociación durante la lectura.

### Implementación de US4

- [X] T058 [US4] Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentsController.cs` la lectura directa explícita autorizada definida en `specs/E03-acceso-y-estudiantes/HUB-01-CACHE/contracts/api.md`, usando únicamente el ID local y sin sustituir fallos por caché.
- [X] T059 [US4] Aplicar coordinación, permisos, límite compartido y publicación condicionada a la lectura directa en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentDirectProfileReadService.cs`; no introducir parámetros arbitrarios de IDs externos o propiedades.
- [X] T060 [US4] Inventariar referencias a HubSpot, rutas CRM, interfaces y registros de clientes en todo `../GMG-FM-BackEndHub_APP/backend/src/` y documentar la clasificación en `specs/E03-acceso-y-estudiantes/HUB-01-CACHE/research.md`: valores de contacto/negocio, metadata, refrescos, sincronizaciones y solicitudes directas explícitas autorizadas. Conectar los consumidores ordinarios a la capa común y conservar las excepciones; no incluir datos personales en el inventario.
- [X] T061 [US4] Comprobar mediante `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTypes/` y `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/` que metadata y sincronizaciones de actividades/tipos conservan sus contratos y no utilicen esta caché.

**Control**: cualquier propietario cacheado se limita a la excepción de FR-006A; no se incorpora el catálogo general de propietarios ni metadata.

## Fase 7: Cierre y controles transversales

- [X] T062 Actualizar documentación de configuración y operación en `../GMG-FM-BackEndHub_APP/README.md` y `specs/E03-acceso-y-estudiantes/HUB-01-CACHE/quickstart.md`, incluyendo disponibilidad del host, límites, recuperación y datos sintéticos; no incluir secretos.
- [X] T063 Actualizar `specs/E03-acceso-y-estudiantes/HUB-01/spec.md`, `specs/E03-acceso-y-estudiantes/HUB-02/spec.md` y `docs/insumos/reglas-negocio-y-decisiones-tecnicas.md` con el comportamiento final y la trazabilidad sin borrar decisiones históricas.
- [X] T064 Ejecutar las pruebas unitarias y compilación de `../GMG-FM-BackEndHub_APP/backend/Hub.sln` y las comprobaciones de `frontend/package.json` indicadas en `specs/E03-acceso-y-estudiantes/HUB-01-CACHE/quickstart.md`; registrar resultados y fallas reales.
- [ ] T065 Ejecutar con dobles y datos sintéticos autorizados los escenarios de `specs/E03-acceso-y-estudiantes/HUB-01-CACHE/quickstart.md`; acordar con TI el volumen, concurrencia y umbrales de CACHE-D03, medir línea base y resultado (latencia, consultas SQL por lista y autorización, CPU, memoria y llamadas/`429` de HubSpot), registrar resultados y corregir excedentes antes de habilitar datos reales sin seleccionar una herramienta nueva de integración/E2E. Si la autorización por lote supera el presupuesto SQL, optimizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Authorization/BusinessBatchAuthorizationService.cs` y sus pruebas conservando autorización por registro y auditoría.
- [X] T066 Revisar autorización, PII y registros en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/`, `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/` y `frontend/src/shared/utils/students-api/students-api.ts`; registrar los pendientes HUB-01-D02 y CACHE-D02 en `specs/E03-acceso-y-estudiantes/HUB-01-CACHE/plan.md`.
- [X] T067 Revisar el diff coordinado de `../GMG-FM-HubDatabase_DB/Migraciones/`, los scripts incrementales de T017 y T068 y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs`; confirmar que no se modificaron migraciones previas ni archivos de `../GMG-FM-BackEndHub_APP/worker/`.

## Dependencias y orden de ejecución

```text
Preparación T001–T003
        ↓
Fundamentos T004–T018
        ↓
US1 T019–T031 ──→ US2 T032–T043 ──→ US3 T044–T055 ──→ US4 T056–T061
        └─────────────────────────────────────────────────────→ Cierre T062–T067
```

- T003 precede cualquier escritura en el repo de BD. T004 y T007 preceden T015; T015 completa el incremento transaccional de generación y la validación de publicación antes de US1 y US2. T007–T013 preceden T016 y T017; T018 contrasta los dos artefactos. T068 añade el cursor de recuperación después de T017. No aplicar SQL a ambientes compartidos sin validación institucional.
- US1 utiliza datos de caché precargados y dobles; US2 conecta el refresco real a esa capa. US3 extiende los mismos servicios con fallos, cambios de identidad y avisos. US4 integra el acceso directo explícito y verifica el límite de la integración. Esta secuencia evita ediciones simultáneas de los mismos archivos y no representa historias completamente independientes en producción.
- Dentro de cada historia, escribir primero las pruebas indicadas y comprobar que ejercen la conducta pendiente; después implementar modelos, servicios, controladores y UI. El cierre sigue a las cuatro historias.
- `StudentCacheRepository.cs`, `StudentCacheService.cs`, `StudentDirectoryService.cs`, `StudentsController.cs`, `HubDbContext.cs`, `Program.cs` y el snapshot son archivos compartidos: asignar una sola persona o coordinar cambios secuenciales. No hay tareas para `worker/`.

## Ejemplos de trabajo paralelo

- **Fundamentos**: tras T001–T003, T004, T005 y T006 usan archivos de pruebas distintos; esperar a sus resultados antes de las implementaciones relacionadas.
- **US1**: tras T018, T019–T023 usan archivos de pruebas distintos; T024–T031 se coordinan secuencialmente por sus dependencias y archivos compartidos.
- **US2**: tras US1, T032–T035 pueden prepararse en paralelo; después T036–T043 siguen sus dependencias de contratos y archivos compartidos.
- **US3**: tras US2, T044–T048 pueden prepararse en paralelo; T049–T055 se coordinan para no sobrescribir repositorios, servicios o UI compartidos.
- **US4**: tras US3, T056 y T057 pueden prepararse en paralelo; T058–T061 integran una sola versión de controladores y servicios.

## Estrategia de implementación

1. Preparar repositorios y completar fundamentos, incluida la migración EF y el script incremental.
2. Entregar US1 como primer incremento demostrable con caché sintética precargada; no presentarlo como feature operativa completa sin actualización automática ni fallas.
3. Incorporar US2, US3 y US4 y ejecutar sus controles. El **MVP funcional para habilitación** incluye las cuatro historias, por la dependencia entre refresco, identidad, fallas y alcance transversal.
4. Completar el cierre con datos sintéticos y registrar resultados. La disponibilidad del host, cuotas, custodia de PII, datos reales y despliegue quedan sujetos a las decisiones institucionales del plan.
