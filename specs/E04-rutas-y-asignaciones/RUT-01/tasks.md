---
description: "Tareas de implementación de RUT-01, ordenadas por historia y dependencias"
---

# Tareas: RUT-01 — Catálogo local de actividades existentes

**Insumos**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contrato](contracts/api.md) y [quickstart.md](quickstart.md).

**Estado**: incremento funcional de sincronización y edición parcial implementado, con pruebas sintéticas y migración local. La entrega completa permanece condicionada a P-07 y a la coordinación previa a habilitar asignaciones. Las tareas bloqueadas no se entienden aprobadas ni deben desbloquearse usando supuestos, adaptadores que siempre permiten editar o datos de ejemplo. Los dobles se confinan a pruebas y no se registran como proveedores operativos. Ver [pendientes.md](pendientes.md).

**Pruebas**: la constitución y la especificación requieren pruebas unitarias para la lógica fuente, errores y límites. Elaborarlas antes del comportamiento correspondiente. No seleccionar herramientas ni crear suites de integración o extremo a extremo mientras su estrategia institucional siga pendiente; las comprobaciones funcionales y de SQL autorizadas son validaciones separadas.

**Formato**: `- [ ] Tnnn [P?] [USn?] descripción con ruta`. `[P]` indica archivos independientes y ausencia de dependencia de otras tareas aún no terminadas dentro del mismo grupo señalado; no autoriza editar archivos compartidos simultáneamente.

## Fase 1: Preparación

**Objetivo**: acordar límites, archivos compartidos y condiciones de avance sin modificar código ni crear proyectos nuevos.

- [X] T001 Revisar `.specify/memory/constitution.md`, `docs/insumos/convenciones-de-desarrollo.md`, `frontend/AGENTS.md` y las guías pertinentes instaladas en `frontend/node_modules/next/dist/docs/` antes de escribir código; registrar las restricciones aplicables en `specs/E04-rutas-y-asignaciones/RUT-01/plan.md`.
- [X] T002 Acordar orden y propiedad de `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs`, `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs`, `frontend/src/shared/components/session-navigation/session-navigation.tsx`, contratos de tipos y migraciones; registrar la coordinación en `specs/E04-rutas-y-asignaciones/RUT-01/plan.md`.
- [X] T003 Documentar en `specs/E04-rutas-y-asignaciones/RUT-01/contracts/api.md` y `specs/E04-rutas-y-asignaciones/RUT-01/pendientes.md` los límites propuestos de integración, instantánea histórica, fallo cerrado y predeterminados; identificar responsables propuestos sin exigir que proveedores externos existan para preparar US1. Mantener ASIGNACIONES y PREDETERMINADOS pendientes hasta su acuerdo e implementación reales.

## Fase 2: Fundamentos comunes

**Objetivo**: fijar contratos y pruebas comunes que no dependen de interpretar P-07 ni de habilitar datos reales.

- [X] T004 Fijar en `specs/E04-rutas-y-asignaciones/RUT-01/contracts/api.md` los DTO y errores de lista y sincronización, autorización, metadatos de creación y última edición y rechazo de datos de origen; mantener como borrador el detalle y la edición afectados por P-07, asignaciones y predeterminados.
- [X] T005 Definir los puertos de lectura de tipos/opciones y de catálogo, sus cancelaciones y resultados de fallo en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/IActivityCatalogRepository.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/IActivitySourceReader.cs`; respetar [data-model.md](data-model.md) `Tipo de actividad existente.tipo de dato` y `Actividad de catálogo.Identidad de trabajo`.
- [ ] T006 [P] Crear pruebas de autorización por sesión y rol, errores sanitizados y preservación de metadatos protegidos en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivityAuthorizationTests.cs`; cubrir acceso de SuperAdmin y rechazo de Coordinación, una sesión inválida u otro rol.
- [X] T007 Establecer en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/ActivityContracts.cs` los contratos propios de lista y resultado de sincronización acordados en T004, incluidos sus estados; definir el detalle de configuración cuando sus dependencias estén resueltas, sin exponer entidades internas ni incluir datos no decididos.
- [X] T008 Coordinar la lectura de metadatos existente sin ampliar la autorización de administración global; elegir la estrategia de exclusión o barrera contra respuestas remotas obsoletas y documentarla en `specs/E04-rutas-y-asignaciones/RUT-01/research.md` y `specs/E04-rutas-y-asignaciones/RUT-01/contracts/api.md` antes de integrar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityTypes/HubSpotPropertyClient.cs`.

**Punto de control**: T001–T008 completadas; US1 puede desarrollarse con datos sintéticos. La validación de identidad, P-07, asignaciones y predeterminados bloquea solo las tareas que se indican.

## Fase 3: Historia 1 — Consultar y actualizar el catálogo (P1)

**Objetivo**: consultar actividades originadas en opciones de las propiedades principales, actualizar el catálogo y conservar la configuración y el historial.

**Prueba independiente**: con tipos y respuestas sintéticas, incorporar opciones, repetir la actualización, renombrar, ocultar y reactivar una opción; probar una lista vacía válida, una falla y una respuesta inválida. Verificar autorización y ausencia de escrituras en HubSpot.

### Pruebas unitarias de US1

- [ ] T009 [P] [US1] Crear en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivityReconciliationTests.cs` pruebas de incorporación, usuario y fecha de creación, repetición, cambio de etiqueta, ocultación, ausencia, lista válida vacía y reaparición, preservando identidad y configuración; verificar que los cambios confirmados registren como última edición al usuario que inició la sincronización y la fecha, y que una repetición sin cambios o un fallo no modifiquen esos datos.
- [ ] T010 [P] [US1] Crear en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivitySourceTests.cs` pruebas de tipo sin opciones, lista ausente o malformada, cambio remoto de tipo, opciones externas, errores, cancelación, fallos parciales y cero tipos.
- [ ] T011 [P] [US1] Crear en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivitySynchronizationConcurrencyTests.cs` pruebas del protocolo elegido para dos respuestas de un mismo tipo aplicadas en orden inverso y para sincronización simultánea con cambios de configuración.
- [X] T012 [P] [US1] Crear en `frontend/src/app/shared/activities/activities-page.test.tsx` pruebas de catálogo vacío, nombres de origen no editables, ocultas identificadas, actualización, errores y tabla sin columna Compañía, usando cliente simulado.
- [ ] T013 [P] [US1] Crear en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivitiesReadEndpointsTests.cs` pruebas de lista y sincronización por SuperAdmin, denegación para Coordinación y otros roles y errores sin secretos; verificar el contrato con contextos sintéticos sin afirmar cobertura HTTP integral.

### Implementación de US1

- [ ] T014 [US1] Validar con administración CRM la estabilidad, longitudes e igualdad de valores de opción por tipo y documentar los casos de colación SQL y espacios finales en `specs/E04-rutas-y-asignaciones/RUT-01/research.md`; aplicar [data-model.md](data-model.md) `Actividad de catálogo.Identidad de trabajo` antes de fijar el índice físico o usar datos reales.
- [ ] T015 [US1] Modelar la actividad de origen en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Activities/Activity.cs`, citando y aplicando [data-model.md](data-model.md) `Actividad de catálogo.Identificador local estable`, `Actividad de catálogo.Valor de opción de origen`, `Actividad de catálogo.nombre visible de origen`, `Actividad de catálogo.disponibilidad para nuevas selecciones`, `Actividad de catálogo.Configuración local actual`, `Actividad de catálogo.versión de concurrencia`, `Actividad de catálogo.CreadoPor`, `Actividad de catálogo.CreadoEn`, `Actividad de catálogo.ÚltimaEdiciónPor` y `Actividad de catálogo.ÚltimaEdiciónEn`; no fijar restricciones físicas no validadas ni decidir la representación física de configuración antes de P-07.
- [ ] T016 [US1] Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/ReconcileActivitiesService.cs` la reconciliación por tipo conforme a [data-model.md](data-model.md) `Actividad de catálogo.Identidad de trabajo`, `Actividad de catálogo.nombre visible de origen` y `Actividad de catálogo.disponibilidad para nuevas selecciones`, manteniendo configuración e historial; registrar el usuario autenticado y la fecha de creación; actualizar usuario y fecha de última edición junto con cada cambio confirmado de sincronización, sin alterarlos ante fallos o repeticiones sin cambios. La reconciliación pura y sus pruebas están implementadas; falta validar la conservación de configuración al integrar persistencia.
- [X] T017 [US1] Adaptar lectura de propiedades principales en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityTypes/HubSpotPropertyClient.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/IActivitySourceReader.cs`; distinguir fallo, tipo cambiado, lista de selección inválida y propiedad que legítimamente carece de opciones.
- [ ] T018 [US1] Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Activities/ActivityCatalogRepository.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs` la persistencia de [data-model.md](data-model.md) `Actividad de catálogo.Identificador local estable`, `Actividad de catálogo.Identidad de trabajo`, `Actividad de catálogo.versión de concurrencia`, `Actividad de catálogo.CreadoPor`, `Actividad de catálogo.CreadoEn`, `Actividad de catálogo.ÚltimaEdiciónPor` y `Actividad de catálogo.ÚltimaEdiciónEn`, después de T014; verificar unicidad e igualdad reales en SQL autorizado, sin confiar solo en colación binaria. Implementado y probado con valores que difieren por espacios; faltan casos adicionales Unicode y validación por ambiente.
- [ ] T019 [US1] Implementar la coordinación por tipo entre instancias o la barrera de generación elegida en T008 en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Activities/ActivitySynchronizationCoordinator.cs`; no mantener transacciones SQL abiertas durante la lectura remota y descartar respuestas obsoletas o canceladas.
- [X] T020 [US1] Generar una migración EF nueva con designer y snapshot en `../GMG-FM-HubDatabase_DB/Migraciones/` y su siguiente script idempotente en `../GMG-FM-HubDatabase_DB/008-rut-01-catalogo-actividades.sql`, después de T014–T019; confirmar el siguiente número disponible, revisar equivalencia y no modificar migraciones aplicadas.
- [X] T021 [US1] Exponer lista y sincronización autorizadas de `specs/E04-rutas-y-asignaciones/RUT-01/contracts/api.md` en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivitiesController.cs`; componer las dependencias en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` sin ampliar el rol del controlador de tipos; la integración local y el detalle de configuración están implementados; la validación adicional de identidad y ambiente sigue pendiente.
- [X] T022 [US1] Crear cliente propio y página de catálogo en `frontend/src/app/shared/activities/activities-client.ts`, `frontend/src/app/shared/activities/page.tsx` y `frontend/src/app/shared/activities/activities-page.tsx`; actualizar `frontend/src/shared/components/session-navigation/session-navigation.tsx` para SuperAdmin dentro de Administración y presentar estados sin exponer datos sensibles. La ruta, navegación, consulta, actualización y estados de error están integrados; pruebas sintéticas de SQL y HTTP aprobadas.

**Punto de control independiente**: demostrar la lógica de US1 y su interfaz mediante pruebas con dobles y datos sintéticos, sin registrar dobles como proveedores operativos. El catálogo integrado usa persistencia local validada con datos sintéticos; la validación del ambiente CRM corresponde a T048. La consulta y edición parcial de configuración ya están implementadas; no se afirma que FR-003 completo o la feature estén entregados.

## Fase 4: Historia 2 — Configurar una actividad sin asignaciones vigentes (P1)

**Objetivo**: editar criterios locales de forma autorizada y segura, conservar historial y rechazar edición si no puede comprobarse la elegibilidad.

**Prueba independiente**: con una actividad preparada y proveedores sintéticos, guardar y recuperar criterios aprobados; simular asignación vigente, referencia histórica, cambio simultáneo y fuente no disponible. La demostración productiva de concurrencia requiere el proveedor y protocolo reales.

### Pruebas unitarias de US2

- [ ] T023 [P] [US2] Crear en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivityConfigurationTests.cs` pruebas de nota mínima, criterios confirmados, copia de predeterminados, sobrescritura, cambio posterior del tipo y conservación de configuración, incluyendo usuario y fecha de última edición local; añadir las validaciones restantes solo tras T027.
- [ ] T024 [P] [US2] Crear en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivityEditAuthorizationTests.cs` pruebas de asignación vigente, referencias históricas, denegación de rol, fuente de asignaciones ausente o fallida y versión obsoleta; comprobar que una edición rechazada no cambie usuario ni fecha de última edición.
- [ ] T025 [P] [US2] Crear en `frontend/src/app/shared/activities/activity-criteria-form.test.tsx` pruebas de edición de criterios, errores, bloqueo de guardado, conservación de datos y actualización del estado tras conflicto, usando datos sintéticos.
- [ ] T026 [P] [US2] Crear en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivityEditEndpointsTests.cs` pruebas del detalle de configuración y del contrato de edición, rechazo de datos CRM, `409` por conflicto y `503` si no se puede comprobar elegibilidad.

### Implementación de US2

- [ ] T027 [US2] Registrar la decisión de Fundación Monge y Coordinación sobre valores y validaciones de asistencia, módulos y criterios en `specs/E04-rutas-y-asignaciones/RUT-01/spec.md`, `specs/E04-rutas-y-asignaciones/RUT-01/data-model.md` y `specs/E04-rutas-y-asignaciones/RUT-01/contracts/api.md`; P-07 fue confirmado pendiente y bloquea solo las reglas no acordadas.
- [X] T028 [US2] Acordar con la feature propietaria e incorporar la fuente real de criterios predeterminados y su contrato en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTypes/` y `specs/E04-rutas-y-asignaciones/RUT-01/contracts/api.md`; no presumir que TIP-01 ya la ofrece.
- [ ] T029 [US2] Diseñar con el equipo de asignaciones y documentar en `specs/E04-rutas-y-asignaciones/RUT-01/contracts/api.md` la fuente autoritativa, protocolo transaccional compartido y preservación histórica; usar la sección «Asignación y revisión histórica: contrato futuro» de [data-model.md](data-model.md), que documenta una dependencia externa y no define campos físicos de RUT-01.
- [ ] T030 [US2] Definir el puerto de elegibilidad y el fallo cerrado en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/IActivityAssignmentGuard.cs`; antes de habilitar asignaciones, implementar el proveedor autoritativo coordinado con T029 y fallar cerrado si no está disponible; no registrar proveedores ficticios.
- [ ] T031 [US2] Implementar la configuración de criterios en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Activities/ActivityCriteria.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/ActivityCriteriaService.cs`, aplicando [data-model.md](data-model.md) `Configuración local.Criterios efectivos admitidos` y la sección «Tipo de actividad existente» para la fuente de predeterminados; esperar T027–T028 para los valores y fuentes no disponibles.
- [ ] T032 [US2] Implementar el guardado de criterios en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/UpdateActivityConfigurationService.cs` y su persistencia en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Activities/ActivityConfigurationRepository.cs`, aplicando [data-model.md](data-model.md) `Actividad de catálogo.Configuración local actual`, `Actividad de catálogo.versión de concurrencia`, `Actividad de catálogo.ÚltimaEdiciónPor` y `Actividad de catálogo.ÚltimaEdiciónEn`; actualizar usuario y fecha en la misma operación y habilitarlo solo con el protocolo compartido real de T029–T030.
- [ ] T033 [US2] Agregar el detalle y la operación de configuración a `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivitiesController.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs`, después de T021 y T030–T032; rechazar cambios de origen, ediciones obsoletas y dependencia de asignaciones indisponible.
- [ ] T034 [US2] Crear el formulario de criterios y su estilo en `frontend/src/app/shared/activities/activity-criteria-form.tsx` y `frontend/src/app/shared/activities/activity-criteria-form.module.css`; integrar el guardado en `frontend/src/app/shared/activities/activities-client.ts` después de acordar el contrato y de T022, conservando datos ante `409` o `503`.
- [ ] T035 [US2] Coordinar con la feature de asignaciones la captura de configuración vigente y preservación del historial en `specs/E04-rutas-y-asignaciones/RUT-01/contracts/api.md`; no implementar rutas, asignaciones ni resultados en RUT-01.

**Punto de control actualizado**: el responsable autorizó editar mientras no exista asignaciones. T029–T030 y la validación transaccional de T047 deben completarse antes de habilitar asignaciones. P-07 sigue pendiente para los detalles de evaluación.

## Fase 5: Historia 3 — Campos propios y Compañía (P2)

**Objetivo**: configurar campos propios y Compañía de una actividad sin confundirlos con escrituras futuras a HubSpot.

**Prueba independiente**: con actividad y tipos preparados, guardar cada tipo de campo propio y comparar el valor predeterminado de Compañía con su sobrescritura local; comprobar que los campos propios no se preparan para sincronización.

### Pruebas unitarias de US3

- [ ] T036 [P] [US3] Crear en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivityFieldsTests.cs` pruebas de texto, multilínea, selección única y múltiple, opciones y conservación local; incorporar reglas detalladas únicamente cuando T039 las defina.
- [ ] T037 [P] [US3] Crear en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivityCompanyTests.cs` pruebas de valor predeterminado, sobrescritura y conservación del tipo sin cambios.
- [ ] T038 [P] [US3] Crear en `frontend/src/app/shared/activities/activity-fields-form.test.tsx` pruebas de tipos de campo, configuración de opciones, errores accesibles y campos propios sin opciones de sincronización externa.

### Implementación de US3

- [ ] T039 [US3] Registrar las decisiones de Fundación Monge y Coordinación sobre nombres, opciones, límites y validaciones pendientes de campos propios en `specs/E04-rutas-y-asignaciones/RUT-01/spec.md`, `specs/E04-rutas-y-asignaciones/RUT-01/data-model.md` y `specs/E04-rutas-y-asignaciones/RUT-01/contracts/api.md`; no inferir obligatoriedad de TIP-08.
- [X] T040 [US3] Acordar y conectar la fuente real de Compañía predeterminada del tipo en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTypes/` y `specs/E04-rutas-y-asignaciones/RUT-01/contracts/api.md`; no asumir que TIP-01 ya la almacena.
- [ ] T041 [US3] Implementar campos propios y opciones en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Activities/ActivityField.cs` y su validación en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/ActivityFieldsService.cs`, aplicando [data-model.md](data-model.md) `Configuración local.Campos propios`; completar las reglas bloqueadas solo después de T039.
- [ ] T042 [US3] Integrar Compañía y campos propios en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/UpdateActivityConfigurationService.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Activities/ActivityConfigurationRepository.cs`, aplicando [data-model.md](data-model.md) `Configuración local.Compañía` y `Configuración local.Campos propios`; depende de T030, T032 y T039–T041.
- [ ] T043 [US3] Crear `frontend/src/app/shared/activities/activity-fields-form.tsx`, `frontend/src/app/shared/activities/activity-fields-form.module.css` y `frontend/src/app/shared/activities/activity-company-form.tsx`; integrar secuencialmente con `frontend/src/app/shared/activities/activities-page.tsx` y el contrato de T042, sin controles que prometan escritura a HubSpot.

**Punto de control**: los campos propios se conservan localmente y Compañía respeta el valor o sobrescritura acordados. La captura de resultados pertenece a otra feature.

## Fase final: Validación y documentación transversal

- [ ] T044 Generar, cuando T027 y T039 permitan cerrar el esquema físico, la migración EF adicional con designer y snapshot en `../GMG-FM-HubDatabase_DB/Migraciones/` y el siguiente script idempotente en `../GMG-FM-HubDatabase_DB/009-rut-01-configuracion-actividades.sql`; confirmar numeración y no modificar T020 si ya se aplicó.
- [ ] T045 Ejecutar `dotnet restore Hub.sln`, `dotnet build Hub.sln --no-restore -m:1` y `dotnet test Hub.sln --no-restore` desde `../GMG-FM-BackEndHub_APP/backend/Hub.sln`; registrar resultados y bloqueos en `specs/E04-rutas-y-asignaciones/RUT-01/quickstart.md`.
- [ ] T046 Ejecutar `npm run lint`, `npm run test` y `npm run build` desde `frontend/package.json`; registrar resultados y bloqueos en `specs/E04-rutas-y-asignaciones/RUT-01/quickstart.md` sin editar el archivo al mismo tiempo que T045.
- [ ] T047 Validar en SQL Server autorizado con datos sintéticos y registrar en `specs/E04-rutas-y-asignaciones/RUT-01/quickstart.md`: primero identidad, índices, script de catálogo y carreras de sincronización tras T014 y T019–T020; después, tras T029–T030 y T044, validar el esquema de configuración y las carreras de edición contra asignación. No cerrar la tarea hasta comprobar ambas etapas; los dobles no sustituyen SQL real.
- [ ] T048 Validar con TI y administración CRM identidad, permisos de lectura y condiciones de cada ambiente en `specs/E04-rutas-y-asignaciones/RUT-01/quickstart.md`; no incluir credenciales ni respuestas reales y no activar datos reales hasta recibir autorización institucional.
- [ ] T049 Revisar en `specs/E04-rutas-y-asignaciones/RUT-01/quickstart.md` el flujo con datos sintéticos, centrado del catálogo, teclado, foco, contraste, estados que no dependan solo del color, errores, tamaños de pantalla y permisos; registrar la prueba de usabilidad de SC-006 con sus participantes y resultados cuando la edición esté habilitada; la excepción de revisión manual de TIP-01 no aplica a RUT-01.
- [ ] T050 Actualizar `docs/insumos/reglas-negocio-y-decisiones-tecnicas.md` y `docs/insumos/modelo-datos-borrador.md` con las decisiones aprobadas de RUT-01, sus límites, la trazabilidad mínima del catálogo y el historial preservado; conciliar con `specs/E03-acceso-y-estudiantes/AUTH-02/spec.md` la delimitación indicada por el responsable sin eliminar los eventos generales de seguridad; conservar P-07, identidad y ruta con actividad oculta como pendientes cuando corresponda.
- [ ] T051 Revisar y registrar en `specs/E04-rutas-y-asignaciones/RUT-01/quickstart.md` los resultados reales de autorización, fallos parciales, ausencia de escrituras a HubSpot y los metadatos de creación y última edición y las decisiones no resueltas; no marcar como aprobadas las validaciones que no se ejecutaron.

## Dependencias y orden de ejecución

- **Preparación → fundamentos → historias**: T001–T008 deben completarse antes de integrar las historias. No se exige resolver P-07 para consultar el catálogo con datos sintéticos.
- **US1**: T009–T013, T015–T017 y la UI aislada pueden prepararse con dobles de prueba sin esperar T014; no registrar esos dobles en la aplicación. El responsable confirmó la estabilidad de la identidad de origen; T018 y T020 están implementadas y probadas localmente; T019 protege sincronizaciones simultáneas. T021 y T022 integran API y UI con persistencia local; la validación por ambiente de HubSpot sigue pendiente.
- **US2**: puede probarse con actividades preparadas después de los fundamentos; la entrega integrada usa el catálogo de US1. T027 bloquea los detalles no definidos; el responsable autorizó edición mientras no exista asignaciones, y T029–T030 deben cerrarse antes de habilitar esa funcionalidad.
- **US3**: puede probarse con configuración y tipos sintéticos preparados. La entrega integrada reutiliza el guardado de US2 y requiere T039–T042; no se desarrolla en paralelo sobre los mismos servicios.
- **Validación final**: T044 depende de las decisiones del esquema de configuración. T047 permite validar el catálogo tras T014 y T019–T020; su cierre completo requiere además T029–T030, T044, ambiente SQL autorizado y protocolo real; T048 requiere autorización institucional. La validación de UI de T049 y los resultados de T051 no se dan por aprobados con pruebas unitarias.
- La integración de instantáneas, disponibilidad de actividades ocultas en rutas ya configuradas y evaluación de resultados corresponde a las features consumidoras; documentar sus dependencias sin inventar implementaciones.

## Ejemplos de trabajo paralelo

- **US1**: T009, T010, T011, T012 y T013 pueden prepararse en paralelo en archivos distintos tras T001–T008. T015 y la UI de T022 solo pueden dividirse si el contrato de T004 está fijado y se respeta la dependencia de integración.
- **US2**: T023, T024, T025 y T026 pueden escribirse en paralelo; T027–T030 deben resolverse antes de habilitar el comportamiento correspondiente. T033 y T034 se coordinan con los cambios compartidos de US1.
- **US3**: T036, T037 y T038 pueden escribirse en paralelo. T041 y el formulario de T043 pueden diseñarse en archivos separados tras acordar el contrato; T042 modifica servicios compartidos con US2 y espera a T032.
- T045 y T046 pueden ejecutar comandos en repositorios distintos, pero no se marcan [P] porque ambos registran resultados en `quickstart.md` y deben coordinar esa escritura.

## Estrategia de implementación

1. Completar preparación y fundamentos; demostrar la lógica y UI de US1 con pruebas y datos sintéticos sin cambios en HubSpot ni proveedores ficticios registrados en la aplicación. La persistencia y el catálogo integrado esperan T014 y su validación.
2. Resolver los bloqueos de US2 y entregar la edición de criterios solo con fuente autoritativa de asignaciones y protocolo transaccional compartido.
3. Incorporar US3 con las validaciones aprobadas y el contrato de predeterminados, conservando la separación entre campos locales y sincronización futura.
4. Ejecutar las validaciones institucionales y por ambiente que correspondan; no equiparar un incremento sintético con autorización para producción.
