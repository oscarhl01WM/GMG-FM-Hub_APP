---
description: "Tareas de implementación de REP-04"
---

# Tasks: REP-04 — Exportación y columnas de consultas

**Entrada**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contrato HTTP](contracts/exportacion.md), [interfaz](contracts/interfaz.md) y [quickstart.md](quickstart.md).

**Pruebas unitarias**: obligatorias por la constitución 4.3.0 y el plan; redactar primero las pruebas de cada bloque y comprobar que fallan por el comportamiento aún no implementado. No crear suites de integración o extremo a extremo automatizadas mientras su estrategia siga sin aprobación. Los recorridos manuales de quickstart no certifican por sí solos las aprobaciones institucionales.

**Formato**: `- [ ] Tnnn [P?] [USn?] Acción y rutas`. `[P]` indica trabajo simultáneo solo dentro de la misma ola descrita abajo, con archivos distintos y una vez cumplidos los prerrequisitos. Las rutas son relativas a `GMG-FM-Hub_APP/`; el backend y la base de datos están en repositorios hermanos.

**Alcance confirmado**: utilizar los campos y accesos existentes, sin agregar fuentes; no se requiere instantánea global. REP-04 reutiliza los cálculos de avance existentes. REP04-CAP-01 permanece pendiente de medición antes de afirmar un límite operativo.

> **Cambio de alcance posterior:** el responsable pidió reutilizar las consultas y autorizaciones existentes, sin captura serializable global. El exportador utiliza un controlador compartido para los tres reportes y las lecturas de avance y resultados se realizan en lotes de 25. Las tareas del diseño serializable antiguo no son requisito para activar la descarga; los pasos de validación pendientes conservan sus casillas.

## Phase 1: Preparación

**Propósito**: fijar la base, los contratos y el inventario sin modificar datos reales.

- [X] T001 Comprobar ramas, cambios existentes y dependencias entre repositorios; registrar la base efectiva y propiedad de archivos compartidos en `specs/E06-consultas/REP-04/plan.md` antes de editar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` o `frontend/src/shared/utils/api-client/api-client.ts`.
- [X] T002 Inventariar campos identificatorios CRM ya usados y campos locales de estudiante y negocio, con origen, significado, autorización por perfil y responsables propuestos en `specs/E06-consultas/REP-04/contracts/inventario-campos.md`; contrastar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/StudentCrmCacheRecord.cs` y `StudentRecord.cs`, registrar REP04-D01 como pendiente para campos sin validación y no exponer automáticamente metadatos técnicos.
- [X] T003 Verificar compatibilidad, licencia y auditoría de ClosedXML 0.105.1, fijar la versión en `../GMG-FM-BackEndHub_APP/backend/Directory.Packages.props` y agregar la referencia al adaptador en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Hub.Api.csproj`; registrar cualquier bloqueo de restore o licencia en `specs/E06-consultas/REP-04/research.md`.

## Phase 2: Fundamentos compartidos

**Propósito**: construir el catálogo autorizado y una captura coherente reutilizable antes de las historias. T002 no requiere que el responsable haya validado el inventario para desarrollar con campos sintéticos; sí bloquea habilitar campos no validados.

### Pruebas de los fundamentos

- [X] T004 [P] Probar catálogo cerrado, columnas predeterminadas, IDs desconocidos/duplicados, autorización y exclusión de datos individuales de REP-02 en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ReportColumnCatalogTests.cs`.
- [X] T005 Probar autorización, errores y cancelación del exportador con datos sintéticos; no atribuir a dobles garantías de concurrencia SQL.
- [X] T006 [P] Probar en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/StudentCacheExportReadTests.cs` que la preparación puede programar refrescos antes de capturar, que la lectura dentro de la transacción no los encola y que los demás consumidores conservan frescura, estados y comportamiento.
- [X] T007 [P] Probar estados tipados `available`, `missing`, `unavailable`, cero y falso, además de parámetros de columnas vacíos o duplicados, en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ReportExportContractsTests.cs`.

### Implementación de los fundamentos

- [X] T008 Definir DTO y validación de `Consulta.report`, `Columna.id`, `Columna.predeterminada` y `Columna.autorización` según [data-model.md, entidades](data-model.md#entidades-y-relaciones) en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ReportExportContracts.cs`; respetar los tres reportes y el contrato cerrado de `contracts/exportacion.md`.
- [X] T009 Crear el catálogo cerrado por reporte y actor en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ReportColumnCatalog.cs`; implementar `Columna.id`, `Columna.etiqueta`, `Columna.tipo lógico`, `Columna.ancho mínimo`, `Columna.predeterminada`, `Columna.disponibilidad` y `Columna.autorización` conforme a [data-model.md, entidades](data-model.md#entidades-y-relaciones), conservando los encabezados actuales y sin habilitar campos pendientes de REP04-D01.
- [X] T010 Reutilizar las lecturas y autorizaciones existentes en ReportExportService sin captura serializable global; generar el archivo tras completar la consulta.
- [X] T011 Mantener las fuentes existentes y leer avance y resultados en lotes de hasta 25, sin cambiar la configuración SQL.
- [X] T012 Aplicar los accesos y la auditoría existentes; comprobar sesión mediante lectura ordinaria y conservar validación previa a la descarga.
- [X] T013 Separar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/StudentCacheService.cs` la preparación de disponibilidad y programación de refrescos, previa a la captura, de una lectura sin encolamientos dentro de la transacción compartida; preservar cobertura, frescura y comportamiento de los consumidores existentes.
- [X] T014 Registrar el exportador, sus fuentes, el controlador compartido y el escritor en la API.

**Checkpoint**: contratos y base verificables con datos sintéticos. La activación de captura o campos no validados sigue sujeta a las puertas indicadas.

## Phase 3: User Story 1 — Exportar el resultado completo (P1) 🎯 MVP

**Objetivo**: exportar las columnas visibles por defecto de cualquiera de los tres reportes y todas sus filas disponibles autorizadas; el contrato también acepta una selección válida proporcionada por una prueba o cliente.

**Prueba independiente**: preparar 27 filas sintéticas con página de 25, exportar desde ambas páginas con filtros y orden, verificar 27 filas únicas y columnas recibidas; repetir con parcialidad fuera de la página, cambios en las filas entre aviso y continuación, denegaciones, revocación durante la generación y errores. No depende de tener el selector de US2.

### Pruebas unitarias de US1

- [X] T015 [P] [US1] Probar filtrado, orden, ausencia de paginación, 27 filas, cero confirmado, cero parcial, autorización, parcialidad detectada fuera de la página y cambio de filas entre la advertencia y la nueva captura con parámetros congelados en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ReportExportServiceTests.cs`.
- [X] T016 [P] [US1] Probar XLSX con encabezados y orden exactos, celdas compuestas, ausencias, cero/falso, identificaciones, texto con `= + - @`, límites de hoja/celda y rechazo sin truncamiento en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ReportWorkbookWriterTests.cs`.
- [X] T017 [P] [US1] Probar contrato HTTP de exportación para los tres reportes, validación de parámetros/columnas, `202`, `400`, `401/403`, `409`, `422`, `503`, revalidación y `no-store` en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ReportExportControllerTests.cs`.
- [X] T018 [P] [US1] Probar en `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Reports/ReportExportFailureAndRevocationTests.cs` que la excepción al recuperar valores de REP-03 no produce un archivo, que una parcialidad válida sí permite continuar tras aviso y que una revocación durante la generación impide iniciar la respuesta.
- [X] T019 [P] [US1] Probar descarga autenticada, captura de filtros/columnas, aviso previo, cancelar/continuar, carga, cancelación y errores sin descargar JSON en `frontend/src/shared/components/report-export/report-export.test.tsx`.

### Implementación de US1

- [X] T020 [US1] Implementar `Intento de exportación.acceptPartial`, `Intento de exportación.columnas ordenadas` y validación de `Campo individual adicional.estado` conforme a [data-model.md, entidades](data-model.md#entidades-y-relaciones) en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ReportExportContracts.cs`, sin parámetros de paginación y con selección ordenada explícita.
- [X] T021 [US1] Implementar generación XLSX en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Reports/ReportWorkbookWriter.cs` conforme a `Libro.Hojas consecutivas`, `Libro.encabezados repetidos`, `Libro.celdas tipadas` y `Libro.filas` de [data-model.md, entidades](data-model.md#entidades-y-relaciones): repetir encabezados entre hojas, conservar texto literal y tipos, detectar valores no representables y terminar el libro antes de enviar la respuesta.
- [X] T022 [US1] Crear el caso de uso en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ReportExportService.cs`: captura coherente, validación de actor/columnas, preparación integral, aviso parcial antes de la descarga, nueva captura con parámetros congelados, revalidación después de generar el libro y justo antes de responder, y errores sin archivo.
- [X] T023 [P] [US1] Refactorizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentRouteProgressReportService.cs` para reutilizar filtros y orden antes de paginar, mantener `resultsPartial` separado de opciones y conservar datos/indicadores de REP-01 sin resultados individuales.
- [X] T024 [P] [US1] Refactorizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ActivityTrackingReportService.cs` para exportar el conjunto agregado antes de paginar, preservar filas con ceros y excluir identidades y resultados individuales.
- [X] T025 [P] [US1] Refactorizar `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentActivityResultsReportService.cs` para obtener resultados de todas las asignaciones autorizadas, conservar granularidad y detectar parcialidad también fuera de la página visible.
- [X] T026 [US1] Distinguir en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentActivityResultsReportService.cs` y `ReportExportService.cs` una parcialidad válida de excepciones al recuperar filas o valores durante la exportación; propagar estas últimas sin generar archivo y preservar el comportamiento existente de la consulta paginada.
- [X] T027 [P] [US1] Exponer exportación y errores para REP-01 en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentRouteProgressReportController.cs` conforme a `specs/E06-consultas/REP-04/contracts/exportacion.md`.
- [X] T028 [P] [US1] Exponer exportación y errores para REP-02 en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivityTrackingReportController.cs` conforme a `specs/E06-consultas/REP-04/contracts/exportacion.md`.
- [X] T029 [P] [US1] Exponer exportación y errores para REP-03 en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentActivityResultsReportController.cs` conforme a `specs/E06-consultas/REP-04/contracts/exportacion.md`.
- [X] T030 [US1] Registrar el caso de uso y el escritor de libros en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs` y documentar los tres POST y respuestas en la configuración OpenAPI de `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/StudentRouteProgressReportController.cs`, `ActivityTrackingReportController.cs` y `StudentActivityResultsReportController.cs`.
- [X] T031 [US1] Crear la descarga y manejo binario autenticado en `frontend/src/shared/utils/report-export/report-export-client.ts`, incluido `202` con espera/cancelación, `409` parcial, tipo de contenido, liberación de recursos y errores sin exponer datos personales.
- [X] T032 [US1] Crear el botón y diálogo accesible de aviso/cancelación/reintento en `frontend/src/shared/components/report-export/report-export.tsx` y `frontend/src/shared/components/report-export/report-export.module.css`; capturar filtros/columnas por intento y permitir cero filas cuando el estado es parcial.
- [X] T033 [P] [US1] Integrar exportación con columnas predeterminadas, filtros y estado de REP-01 en `frontend/src/app/shared/queries/student-route-progress/student-route-progress-screen.tsx` y `student-route-progress-client.ts`.
- [X] T034 [P] [US1] Integrar exportación con columnas predeterminadas, filtros y estado de REP-02 en `frontend/src/app/shared/queries/activity-tracking/activity-tracking-screen.tsx` y `activity-tracking-client.ts`.
- [X] T035 [P] [US1] Integrar exportación con columnas predeterminadas, filtros y estado de REP-03 en `frontend/src/app/shared/queries/student-activity-results/student-activity-results-screen.tsx` y `student-activity-results-client.ts`.

**Checkpoint**: US1 funciona por sí sola con columnas predeterminadas, filtros y todas las filas autorizadas; la selección interactiva y sus campos adicionales corresponden a US2.

## Phase 4: User Story 2 — Elegir columnas (P1)

**Objetivo**: agregar o quitar columnas autorizadas en cada reporte y exportar exactamente la selección actual.

**Prueba independiente**: en cada consulta abrir con columnas iniciales, agregar/quitar con datos sintéticos, verificar contenido y orden, conservar filtros/página y reiniciar al reabrir. Contrastar REP-01/03 con el inventario validado y REP-02 sin identidad individual.

### Pruebas unitarias de US2

- [X] T036 [P] [US2] Probar selector, mínimo una columna, foco/teclado, selección por montaje y reinicio al reabrir en `frontend/src/shared/components/report-columns/report-columns.test.tsx`.
- [X] T037 Probar campos existentes de estudiante y negocio, autorización del catálogo y ausencia de datos individuales en el agregado.
- [X] T038 [P] [US2] Probar en `frontend/src/app/shared/queries/student-route-progress/student-route-progress-columns.test.tsx`, `frontend/src/app/shared/queries/activity-tracking/activity-tracking-columns.test.tsx` y `frontend/src/app/shared/queries/student-activity-results/student-activity-results-columns.test.tsx` la correspondencia entre tabla y exportación, el mantenimiento de filtros/página y la privacidad del agregado.

### Implementación de US2

- [X] T039 [US2] Implementar en `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/ReportColumnCatalog.cs` y `ReportExportContracts.cs` la selección por ID y `Campo individual adicional.estado` de [data-model.md, entidades](data-model.md#entidades-y-relaciones); aplicar el inventario validado de `contracts/inventario-campos.md` sin publicar campos pendientes de REP04-D01.
- [X] T040 [US2] Ampliar las proyecciones de página y exportación de `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Reports/StudentRouteProgressReportContracts.cs`, `StudentActivityResultsReportContracts.cs`, `StudentRouteProgressReportService.cs` y `StudentActivityResultsReportService.cs` con `extraColumns` autorizadas y estados explícitos; conservar la compatibilidad de los GET existentes y las reglas de cada reporte.
- [X] T041 Usar el catálogo de columnas en las pantallas y añadir a los GET existentes las propiedades opcionales correspondientes a campos ya disponibles.
- [X] T042 [US2] Crear selector accesible y estado efímero en `frontend/src/shared/components/report-columns/report-columns.tsx` y `frontend/src/shared/components/report-columns/report-columns.module.css`; implementar `Selección de vista.secuencia ordenada de IDs`, `Selección de vista.filtros`, `Selección de vista.página` y `Columna.predeterminada` según [data-model.md, entidades](data-model.md#entidades-y-relaciones), con mínimo una seleccionada.
- [X] T043 [P] [US2] Integrar catálogo, selector y columnas extra de REP-01 en `frontend/src/app/shared/queries/student-route-progress/student-route-progress-screen.tsx` y `student-route-progress-client.ts`; vincular la selección al exportador sin alterar filtros ni página.
- [X] T044 [P] [US2] Integrar catálogo y selector agregado de REP-02 en `frontend/src/app/shared/queries/activity-tracking/activity-tracking-screen.tsx` y `activity-tracking-client.ts`; vincular la selección al exportador sin exponer identidades.
- [X] T045 [P] [US2] Integrar catálogo, selector y columnas extra de REP-03 en `frontend/src/app/shared/queries/student-activity-results/student-activity-results-screen.tsx` y `student-activity-results-client.ts`; conservar celdas compuestas de resultados y campos especiales.
- [X] T046 [US2] Ajustar `frontend/src/shared/components/report-export/report-export.tsx` y `frontend/src/shared/utils/report-export/report-export-client.ts` para capturar la selección visible al pulsar y conservarla durante aviso, cancelación y reintento.

**Checkpoint**: selección y exportación corresponden exactamente a la vista; las columnas sin validación de fuente o permisos permanecen bloqueadas.

## Phase 5: User Story 3 — Aprovechar el ancho disponible (P2)

**Objetivo**: ocupar el ancho disponible y redistribuir columnas, con desplazamiento limitado a la tabla y controles consistentes.

**Prueba independiente**: con selección sintética de una, varias y muchas columnas, revisar cada consulta en escritorio y móvil, con teclado y zoom, comparando el ancho con Estudiantes y comprobando que no desborda la página. Puede usarse una selección de prueba si US2 aún no está integrada.

### Pruebas unitarias de US3

- [X] T047 [P] [US3] Probar semántica de encabezados, número visible, `colSpan`, foco y controles comunes con distinta selección en `frontend/src/shared/components/report-columns/report-columns-layout.test.tsx`.
- [X] T048 [P] [US3] Probar en `frontend/src/shared/components/report-export/report-export-accessibility.test.tsx` nombres accesibles, estados, teclado, foco del aviso y acciones consistentes.

### Implementación de US3

- [X] T049 [P] [US3] Adaptar el contenedor y anchuras visibles de REP-01 en `frontend/src/app/shared/queries/student-route-progress/student-route-progress.module.css`, usando como referencia `frontend/src/app/shared/students/students.module.css` y sin alterar otras pantallas.
- [X] T050 [P] [US3] Adaptar el contenedor y anchuras visibles de REP-02 en `frontend/src/app/shared/queries/activity-tracking/activity-tracking.module.css`, con desplazamiento horizontal localizado.
- [X] T051 [P] [US3] Adaptar el contenedor y anchuras visibles de REP-03 en `frontend/src/app/shared/queries/student-activity-results/student-activity-results.module.css`, con desplazamiento horizontal localizado.
- [X] T052 [US3] Ajustar en `frontend/src/shared/components/report-columns/report-columns.tsx` y `frontend/src/shared/components/report-export/report-export.tsx` los controles compartidos para mantener etiquetas, orden, foco y estados coherentes; coordinar con T042 y T046 antes de editar.
- [ ] T053 [US3] Validar manualmente escritorio, tableta, móvil, zoom, ancho útil, desbordamiento, foco y teclado en las tres pantallas según `specs/E06-consultas/REP-04/quickstart.md`; registrar resultados y limitaciones allí.

**Checkpoint**: las tres listas aprovechan el ancho disponible y mantienen lectura y navegación accesibles ante distintas selecciones.

## Phase 6: Revisión transversal y cierre

- [X] T054 Ejecutar pruebas unitarias, compilación de producción, lint y verificación de tipos; registrar resultados y limitaciones en quickstart.
- [X] T055 Comprobar con datos sintéticos `specs/E06-consultas/REP-04/quickstart.md`: 27 filas desde ambas páginas, campos compuestos, filtros, permisos, parcialidad fuera de página, cero parcial, errores y ausencia de escritura en CRM.
- [ ] T056 Realizar la prueba de uso de SC-005 con al menos 10 participantes conforme a `specs/E06-consultas/REP-04/quickstart.md`; registrar número de éxitos y tiempos y mantener el criterio pendiente si la prueba no se realiza.
- [ ] T057 Medir volumen sintético, concurrencia y memoria del escritor y captura conforme a `specs/E06-consultas/REP-04/research.md`; registrar evidencia y límites de REP04-CAP-01 en `specs/E06-consultas/REP-04/quickstart.md` sin truncar ni prometer capacidad no verificada.
- [X] T058 Actualizar `specs/E06-consultas/REP-04/contracts/inventario-campos.md`, `specs/E06-consultas/REP-04/plan.md` y `specs/E06-consultas/REP-04/quickstart.md` con validaciones de REP04-D01, REP04-CONS-01, RUT06-D03 y responsables; mantener bloqueadas las habilitaciones no resueltas.
- [X] T059 Revisar respuestas OpenAPI del controlador compartido, ausencia de registros sensibles y compatibilidad de los GET existentes.

## Dependencies & Execution Order

### Dependencias de fase

- Preparación T001–T003 precede a fundamentos T004–T014; T002 puede registrar validaciones pendientes sin detener las pruebas sintéticas.
- Las historias parten de los contratos y fundamentos comunes. US1 ofrece exportación con columnas predeterminadas; US2 agrega selección y campos adicionales; US3 puede validarse con una selección sintética, aunque la integración visual final requiere US2.
- US2 modifica los mismos controladores y pantallas que US1: ejecutar T039–T046 después de integrar T027–T035, o coordinar ramas/propietarios y aplicar cambios secuencialmente. US3 comparte componentes de UI con US1/US2: T052 va después de T042 y T046.
- El cierre T054–T059 requiere las historias que se vayan a entregar y debe mantener abiertas las puertas no verificadas. La habilitación de datos reales es una decisión separada según las condiciones del plan.

### Dependencias específicas

- Pruebas T004–T007 antes de T008–T014. T008 → T009; T010 → T011–T012 → T013 → T014. La transacción compartida debe preservar el orden de bloqueo existente.
- Pruebas T015–T019 antes de implementar US1; T020 → T021/T022 → T023–T025 → T026 → T027–T029 → T030. T031–T032 preceden a T033–T035.
- Pruebas T036–T038 antes de T039–T046; T039 → T040–T041 y T042 → T043–T045 → T046.
- Pruebas T047–T048 antes de T049–T052. T053 requiere T049–T052 e integración de la selección real o una selección sintética documentada.

### Paralelismo por historia

- **US1:** en la primera ola, T015–T019 son paralelas; después de T022, T023–T025 actúan en servicios separados; después de integrar los servicios y T026, T027–T029 usan controladores distintos. Una vez disponibles T031–T032, T033–T035 usan directorios de pantalla distintos.
- **US2:** T036–T038 son paralelas. Tras completar T039–T042, T043–T045 usan archivos de reportes distintos; T046 espera su integración.
- **US3:** T047 y T048 son paralelas. T049–T051 modifican hojas de estilo distintas; T052 se coordina con US1/US2 y T053 se hace después.
- No ejecutar simultáneamente tareas de historias distintas que compartan controladores, pantallas, `Program.cs`, contratos, componentes compartidos o documentos. El marcador `[P]` nunca elimina las dependencias explícitas.

## Implementation Strategy

**MVP:** completar preparación y fundamentos, después US1 con las columnas predeterminadas; ejecutar su prueba independiente y mantener las puertas de datos reales pendientes. Este incremento no sustituye el alcance completo de REP-04.

**Entrega incremental:** añadir US2 y validar selección y autorización por campo; añadir US3 y comprobar ancho y accesibilidad; completar pruebas y documentación transversales. Si el inventario exige modificar esquema, detener esa parte y coordinar una nueva migración y un script SQL idempotente en `../GMG-FM-HubDatabase_DB/` antes de implementarla.

No se han ejecutado tareas, pruebas, migraciones, despliegues ni merge en esta fase.
