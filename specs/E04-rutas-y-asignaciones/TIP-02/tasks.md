# Tareas: TIP-02 — criterios y plantillas de actividades

**Fuentes**: [spec.md](spec.md), [plan.md](plan.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [research.md](research.md) y [quickstart.md](quickstart.md).  
**Estado**: implementación, verificaciones automáticas y revisión estática de HTML y estilos completadas. No se realizó una revisión de la interfaz renderizada.  
**Pruebas unitarias**: la constitución exige pruebas para los comportamientos relevantes, errores y límites. No seleccionar herramientas nuevas de integración o extremo a extremo.

**Formato**: `[P]` indica que la tarea puede ejecutarse en paralelo con las demás tareas `[P]` del mismo grupo de preparación, siempre que hayan terminado sus dependencias; `[US1]`, `[US2]` y `[US3]` identifican la historia. Las rutas son relativas a la raíz de `GMG-FM-Hub_APP`; `../` identifica los repositorios hermanos. Las referencias `Entidad.campo` de las tareas remiten a la tabla y reglas de [data-model.md](data-model.md).

## Fase 1: Preparación

**Objetivo**: acordar la transición y los contratos antes de dividir trabajo entre repositorios.

- [X] T001 Revisar [spec.md](spec.md), [plan.md](plan.md) y [contracts/api.md](contracts/api.md); registrar en [plan.md](plan.md) responsables y secuencia coordinada de los archivos compartidos, contratos incompatibles y despliegue de frontend, API y base de datos.
- [X] T002 Revisar `../GMG-FM-HubDatabase_DB/README.md`, `../GMG-FM-HubDatabase_DB/Migraciones/HubDbContextModelSnapshot.cs` y `../GMG-FM-HubDatabase_DB/008-rut-01-catalogo-actividades.sql`; identificar la última migración y reservar el siguiente nombre de script sin modificar artefactos existentes.
- [X] T003 Revisar los estados y condiciones de aceptación de [spec.md](spec.md), [data-model.md](data-model.md) y [quickstart.md](quickstart.md); fijar datos sintéticos y dependencias de la base autorizada en [quickstart.md](quickstart.md).

## Fase 2: Fundamentos compartidos

**Objetivo**: establecer las reglas y el almacenamiento que comparten las historias. Las tareas de migración se ejecutan en secuencia con los cambios de modelo; no aplicar scripts a ambientes compartidos.

### Pruebas unitarias de fundamentos

- [X] T004 [P] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivityCriteriaTests.cs` para criterio ausente, exclusivo y por ámbito; probar nota 0, 100, dos decimales, precisión excesiva y tipos inválidos, conforme a [data-model.md](data-model.md), `Criterio.kind` y `Criterio.minimum`.
- [X] T005 [P] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTypes/ActivityTypePersistenceModelTests.cs` y `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/CatalogActivityTests.cs` para plantillas independientes, indicador falso por defecto y concurrencia, conforme a [data-model.md](data-model.md), `Tipo.TypeTemplate`, `Tipo.IsPlaceholder` y `Actividad.ActivityTemplate`.

### Implementación de fundamentos

- [X] T006 Implementar validación compartida en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/ActivityCriteria.cs` para [data-model.md](data-model.md), `Criterio.kind` y `Criterio.minimum`, distinguiendo criterio opcional del tipo, obligatorio de actividad configurada y permitido de módulo.
- [X] T007 Actualizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/ActivityTypes/ActivityType.cs`, `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Activities/CatalogActivity.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs` para [data-model.md](data-model.md), `Tipo.TypeTemplate`, `Tipo.defaultCriterion`, `Tipo.IsPlaceholder`, `Actividad.ActivityTemplate` y `Actividad.criterion`; eliminar las columnas independientes de Compañía y preservar auditoría y versiones.
- [X] T008 Definir y validar lectura y escritura de las estructuras versionadas en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTypes/ActivityTypeQueryService.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/ActivityContracts.cs`, aplicando [data-model.md](data-model.md), `Propiedad especial.ID`, `Propiedad especial.origen`, `Propiedad especial.nombre interno`, `Propiedad especial.opciones` y `Propiedad especial.indicador de captura requerida`.
- [X] T009 Generar en `../GMG-FM-HubDatabase_DB/Migraciones/` una nueva migración EF Core con su `.Designer.cs` y `../GMG-FM-HubDatabase_DB/Migraciones/HubDbContextModelSnapshot.cs`; aplicar [data-model.md](data-model.md), `Tipo.IsPlaceholder`, `Tipo.TypeTemplate`, `Tipo.defaultCriterion`, `Actividad.ActivityTemplate` y `Actividad.criterion`: envolver arrays preservando propiedades, poner falso en tipos existentes, identificar criterios inválidos o múltiples como pendientes y eliminar las columnas dedicadas de Compañía.
- [X] T010 Generar el script idempotente consecutivo en `../GMG-FM-HubDatabase_DB/` para la migración de T009 y revisar que corresponda a la migración y al snapshot; abortar o informar configuraciones JSON que no se puedan transformar sin perder propiedades.
- [X] T011 Actualizar `frontend/src/shared/components/criteria-fields/criteria-fields.tsx` y crear `frontend/src/shared/components/criteria-fields/criteria-fields.test.tsx` para selección exclusiva, 70 inicial, límites, dos decimales y restricciones por contexto de [data-model.md](data-model.md), `Criterio.kind` y `Criterio.minimum`; permitir ausencia solo en el tipo.

**Punto de control**: la migración y el contrato de datos están coordinados; US1, US2 y US3 pueden desarrollarse con las dependencias y propiedad de archivos indicadas al final.

## Fase 3: US1 — Crear y editar un tipo (P1)

**Objetivo**: Super admin administra criterio predeterminado, plantilla y casilla para espacios reservados.

**Prueba independiente**: crear tipos con y sin criterio, editar propiedades y casilla, reabrir y confirmar que los cambios posteriores no alteran copias de actividades existentes. Para verificar la copia usar una actividad sintética sembrada o ya existente; el flujo de creación sincronizada completo se verifica en US3.

### Pruebas unitarias de US1

- [X] T012 [P] [US1] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTypes/CreateActivityTypeTests.cs` y `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTypes/ActivityTypesControllerTests.cs` con criterio opcional, indicador falso y explícito, permisos, validación de metadatos y errores de creación y edición.
- [X] T013 [P] [US1] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTypes/ActivityTypeRepositoryTests.cs`, `RemotePropertyReservationTests.cs` y `SynchronizeActivityTypesTests.cs` para reservas atómicas, versiones obsoletas, fallos remotos, ID estable y preservación de copias.
- [X] T014 [P] [US1] Ampliar `frontend/src/app/admin/activity-types/activity-type-form.test.tsx`, `activity-type-defaults.test.tsx`, `special-properties-form.test.tsx` y `activity-types-client.test.ts` para creación y edición, criterios y casilla de espacios reservados.

### Implementación de US1

- [X] T015 [US1] Actualizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTypes/ActivityTypeContracts.cs`, `CreateActivityTypeService.cs` y `ActivityTypeQueryService.cs` para creación y consulta de [data-model.md](data-model.md), `Tipo.defaultCriterion`, `Tipo.TypeTemplate`, `Tipo.IsPlaceholder`, `Propiedad especial.ID`, `Propiedad especial.origen`, `Propiedad especial.nombre interno` y `Propiedad especial.opciones`; verificar metadatos remotos sin confiar en valores del cliente.
- [X] T016 [US1] Adaptar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTypes/UpdateActivityTypeDefaultsService.cs` o reemplazarlo por un servicio de configuración que edite plantilla, criterio e indicador de [data-model.md](data-model.md), `Tipo.TypeTemplate`, `Tipo.defaultCriterion` y `Tipo.IsPlaceholder`, con ID estables y control de versión.
- [X] T017 [US1] Modificar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityTypes/ActivityTypeRepository.cs` para aplicar en una transacción plantilla, versión y altas/bajas de reservas remotas de [data-model.md](data-model.md), `Propiedad especial.nombre interno`; conservar copias de actividades y detectar duplicados y cambios simultáneos.
- [X] T018 [US1] Adaptar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/ActivityTypes/SynchronizeActivityTypesService.cs` para leer y actualizar [data-model.md](data-model.md), `Tipo.TypeTemplate`, `Propiedad especial.ID`, `Propiedad especial.opciones` y `Propiedad especial.indicador de captura requerida`, sin alterar el criterio, el indicador ni las actividades existentes.
- [X] T019 [US1] Actualizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTypesController.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` para creación, lectura y `PUT /activity-types/{id}/configuration` de [contracts/api.md](contracts/api.md), autorización SuperAdmin, OpenAPI, concurrencia y errores; registrar el servicio nuevo si corresponde.
- [X] T020 [US1] Actualizar `frontend/src/app/admin/activity-types/activity-types-client.ts` y `frontend/src/app/admin/activity-types/activity-type-form.tsx` para crear tipos con plantilla, criterio y `isPlaceholder` falso por defecto según [contracts/api.md](contracts/api.md).
- [X] T021 [US1] Actualizar `frontend/src/app/admin/activity-types/special-properties-form.tsx`, `activity-type-defaults.tsx` y `activity-types-page.tsx` para alta, edición y retiro de propiedades locales y vinculadas; editar criterio e indicador «Permitir espacios reservados en rutas», quitar el campo independiente de Compañía y presentar conflictos sin perder cambios.
- [X] T022 [US1] Ejecutar las pruebas unitarias de `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/ActivityTypes/` y `frontend/src/app/admin/activity-types/`; corregir fallos y documentar la prueba independiente de US1 en [quickstart.md](quickstart.md).

## Fase 4: US2 — Configurar una actividad (P1)

**Objetivo**: configurar criterio exclusivo, módulos y campos locales con una copia independiente de la plantilla.

**Prueba independiente**: abrir una actividad sintética que copie su tipo, guardar módulos y un campo local, reabrirla y comprobar validaciones, persistencia e independencia de la plantilla.

### Pruebas unitarias de US2

- [X] T023 [P] [US2] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivityConfigurationRulesTests.cs` y `ActivitiesControllerTests.cs` para criterio requerido, módulos válidos o faltantes, campos solo texto, metadatos remotos inmutables, autorización y versión obsoleta.
- [X] T024 [P] [US2] Ampliar `frontend/src/app/shared/activities/activity-editor.test.tsx`, `activity-configuration.test.tsx` y `activities-client.test.ts` para edición de criterio, módulos y campos locales, errores y estado pendiente.

### Implementación de US2

- [X] T025 [US2] Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/ActivityConfigurationRules.cs` y `ActivityContracts.cs` la validación de [data-model.md](data-model.md), `Actividad.criterion`, `Actividad.ActivityTemplate`, `Módulo.ID`, `Módulo.nombre`, `Módulo.criterio`, `Campo local de actividad.ID`, `Campo local de actividad.nombre`, `Campo local de actividad.tipo` y `Campo local de actividad.configuración de captura`; calcular estado e incidencias separadas de disponibilidad de origen.
- [X] T026 [US2] Actualizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Activities/ActivityCatalogRepository.cs` y `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/IActivityCatalogRepository.cs` para leer y guardar configuración de [data-model.md](data-model.md), `Actividad.ActivityTemplate` y `Actividad.criterion`, con auditoría y concurrencia, sin permitir alterar metadatos remotos protegidos.
- [X] T027 [US2] Actualizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivitiesController.cs` para devolver configuración y estado y validar `PUT /activities/{id}/configuration` según [contracts/api.md](contracts/api.md), incluyendo errores de campos, permisos y conflictos.
- [X] T028 [US2] Actualizar `frontend/src/app/shared/activities/activities-client.ts` y `activity-editor.tsx` para editar el criterio único, módulos con nombre y criterio, y campos nuevos de texto local; mostrar estado pendiente, errores y conflictos, y retirar Compañía independiente.
- [X] T029 [US2] Actualizar `frontend/src/app/shared/activities/activity-configuration.tsx` y `activities-page.module.css` para navegación, presentación accesible y responsiva del editor y mensajes que distingan captura pendiente de aprobación; conservar metadatos remotos protegidos.
- [X] T030 [US2] Ejecutar las pruebas de `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/` y `frontend/src/app/shared/activities/`; documentar en [quickstart.md](quickstart.md) el resultado y la dependencia futura de control atómico con asignaciones.

## Fase 5: US3 — Sincronizar el catálogo (P2)

**Objetivo**: actualizar actividades desde una pestaña dedicada y aplicar criterios de inclusión de los tipos.

**Prueba independiente**: sincronizar tipos sintéticos sin criterio, con asistencia y con módulos; revisar omisiones, actividades creadas, estado pendiente, resultados y conservación de configuraciones previas.

### Pruebas unitarias de US3

- [X] T031 [P] [US3] Ampliar `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/ActivitySynchronizationTests.cs` y `ActivityReconciliationTests.cs` para omisiones, criterio de módulos, copias independientes, preservación de actividades, fallas remotas, indicador `IsPlaceholder` y carreras de generación y criterio.
- [X] T032 [P] [US3] Ampliar `frontend/src/app/admin/synchronization/synchronization-tabs.test.tsx`, `frontend/src/app/shared/activities/activities-catalog.test.tsx` y `activities-page.test.tsx` para tres pestañas, teclado, progreso, omisiones, errores y retiro del botón del catálogo.

### Implementación de US3

- [X] T033 [US3] Actualizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/SynchronizeActivitiesService.cs`, `ActivityContracts.cs` y `IActivitySynchronizationStore.cs` para omitir e informar tipos sin criterio, mantener estados/errores existentes y tratar `IsPlaceholder` como indicador sin efectos en sincronización, conforme a [contracts/api.md](contracts/api.md) y [data-model.md](data-model.md), `Tipo.defaultCriterion` y `Tipo.IsPlaceholder`.
- [X] T034 [US3] Adaptar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Activities/ActivityCatalogRepository.cs` para copiar [data-model.md](data-model.md), `Tipo.TypeTemplate`, `Tipo.defaultCriterion`, `Actividad.ActivityTemplate` y `Actividad.criterion`, creando actividades modulares pendientes; bajo el bloqueo de aplicación revalidar criterio y generación y preservar configuración y disponibilidad existentes ante omisión o fallo.
- [X] T035 [US3] Actualizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivitiesController.cs` para documentar el resumen ampliado de `POST /activities/synchronizations` de [contracts/api.md](contracts/api.md), incluidos `skippedTypes`, razones y conflicto por cambio de tipo.
- [X] T036 [US3] Actualizar `frontend/src/app/shared/activities/activities-client.ts` o extraer el cliente de sincronización a `frontend/src/app/admin/synchronization/activity-synchronization-client.ts`, para leer el resumen y omisiones de [contracts/api.md](contracts/api.md) sin confundirlas con fallas.
- [X] T037 [US3] Crear `frontend/src/app/admin/synchronization/activity-synchronization.tsx` y `activity-synchronization.test.tsx` para progreso, resultado y omisiones; integrar la tercera pestaña en `synchronization-tabs.tsx` y `synchronization-tabs.module.css`, con flechas, Home/End, foco y ARIA.
- [X] T038 [US3] Retirar la acción de actualización de `frontend/src/app/shared/activities/activities-catalog.tsx` y `activities-page.tsx`, conservando consulta y configuración del catálogo sin afectar la sincronización de estudiantes ni de tipos.
- [X] T039 [US3] Ejecutar las pruebas de sincronización de `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/` y `frontend/src/app/admin/synchronization/`; documentar la prueba independiente de US3 y cualquier limitación en [quickstart.md](quickstart.md).

## Fase 6: Cierre y validación transversal

- [X] T040 [P] Actualizar `docs/insumos/reglas-negocio-y-decisiones-tecnicas.md` con exclusividad de criterios, regla de aprobación y captura pendiente, eliminación de Compañía independiente, sincronización con módulos y el indicador para espacios reservados futuros; mantener identificadores y pendientes de las funcionalidades posteriores.
- [X] T041 [P] Actualizar `docs/insumos/modelo-datos-borrador.md` y las referencias afectadas en `specs/E04-rutas-y-asignaciones/RUT-01/pendientes.md` para plantillas, módulos, migración, copias y límites de asignación y resultados.
- [X] T042 [P] Actualizar `specs/E04-rutas-y-asignaciones/TIP-01/spec.md`, `specs/E04-rutas-y-asignaciones/TIP-01/data-model.md` y `specs/E04-rutas-y-asignaciones/RUT-01/spec.md` con notas de decisiones posteriores y enlaces a [spec.md](spec.md), preservando trazabilidad histórica.
- [X] T043 Revisar `../GMG-FM-HubDatabase_DB/Migraciones/`, el nuevo script en `../GMG-FM-HubDatabase_DB/` y [data-model.md](data-model.md); validar migración y script idempotente con datos sintéticos en una base autorizada, incluidos cero/uno/múltiples criterios, propiedades, opciones, Compañía, falso por defecto y repetición del script. Si no hay base autorizada, registrar bloqueo explícito en [quickstart.md](quickstart.md).
- [X] T044 Ejecutar desde `../GMG-FM-BackEndHub_APP/backend/` las comprobaciones de `Hub.sln` y desde `frontend/` `npm run lint`, `npm run test` y `npm run build`; registrar resultados y bloqueos en [quickstart.md](quickstart.md).
- [X] T045 Revisar estáticamente en `frontend/src/app/admin/synchronization/synchronization-tabs.tsx`, `frontend/src/app/admin/activity-types/` y `frontend/src/app/shared/activities/` teclado, foco, mensajes y reglas de diseño responsivo según `docs/insumos/sistema-visual-hub/README.md`; registrar resultados y límites en [quickstart.md](quickstart.md). El responsable autorizó hacer la revisión sin navegador.
- [X] T046 Verificar el contrato final en [contracts/api.md](contracts/api.md) y la documentación OpenAPI de `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTypesController.cs` y `ActivitiesController.cs`; coordinar los cambios de contrato y migración entre los tres repositorios antes de entregar.

## Dependencias y orden de ejecución

- **Fase 1 → fase 2**: acordar contratos, última migración, destino y propiedad de archivos. Dentro de fase 2, T004 y T005 son independientes; T006–T011 se coordinan según archivos y modelo, y T010 sigue a T009.
- **US1**: empieza tras fundamentos. T012–T014 son independientes entre sí. Completar T015–T019 antes de integrar T020–T021 y ejecutar T022; no ejecutar simultáneamente T015 y T008 sobre `ActivityTypeQueryService.cs`.
- **US2**: empieza tras fundamentos. T023 y T024 son independientes; T025 precede T026–T029. US2 se prueba con actividades sintéticas o existentes sin depender de la UI de US1. Para probar el ciclo real de herencia se requiere la creación de US3.
- **US3**: empieza tras fundamentos; sus pruebas T031–T032 pueden prepararse independientemente. Para el ciclo completo de extremo a extremo de tipos y configuración se integran primero US1 y US2. T033 precede T034–T035; T036 precede T037–T038. T034 comparte `ActivityCatalogRepository.cs` con T026, T035 comparte controlador con T027 y T036 comparte cliente con T028: completar las tareas de US2 de esos archivos antes de las de US3.
- **Cierre**: T040–T042 afectan archivos diferentes y pueden hacerse en paralelo después de consolidar decisiones. T043 depende de T009–T010; T044–T046 siguen a la integración de las tres historias. Aplicar a ambientes compartidos requiere el procedimiento de TI.

## Ejemplos de trabajo paralelo por historia

- **US1**: después de fundamentos, preparar T012 (pruebas de API) y T014 (pruebas de interfaz) en archivos separados; coordinar los DTO antes de integrar.
- **US2**: preparar T023 (reglas y API) y T024 (editor y cliente) en archivos separados; integrar después de T025 y del contrato acordado.
- **US3**: preparar T031 (servicio backend) y T032 (pestañas y catálogo) en archivos separados; las modificaciones posteriores al repositorio, controlador y cliente compartidos esperan a US2.

## Estrategia de entrega

1. Completar preparación y fundamentos. Entregar US1 como primer incremento verificable con datos sintéticos y migración coordinada.
2. Completar US2 para editar actividades existentes y validar configuración pendiente, módulos y campos locales. La asignación y captura de resultados siguen en sus funcionalidades futuras.
3. Completar US3 para el flujo de sincronización y herencia. Cerrar con las comprobaciones, documentación y condiciones de base de datos de fase 6.
4. El indicador «Permitir espacios reservados en rutas» se guarda en TIP-02; crear espacios reservados pertenece a una funcionalidad posterior y no se agrega a estas tareas.
