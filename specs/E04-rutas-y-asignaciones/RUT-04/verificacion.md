# Verificación de implementación — RUT-04

## Preparación y coordinación

Inicio desde ramas `JS_RUT-04_Actividades-complementarias`, limpias y con seguimiento remoto: frontend `87e0be98573943f67670adbf732ab6bcca08bc17`, backend `6709c29535016434ad37b8a909acf14ba2d3bca7`, DB `bd5907c86e05f678e6a411e8ebd1a6d9c9d56a3f`. El commit documental `775b26a` y todos los artefactos se conservan. Las suites de la sincronización anterior son evidencia histórica, no de esta implementación.

Un único integrador (Codex en esta sesión, por autorización del responsable) asume y serializa todas las áreas de la matriz de ownership de tasks.md: staging RUT-03, DTO/consulta de ficha, HTTP/Program.cs, selector y ficha frontend. No hay agentes ni otros escritores de estos archivos en esta ejecución. Se contrastaron contrato HTTP/OpenAPI, plan y decisiones P-RUT04-05/06 antes de editar. Sin nuevas tablas, migraciones ni control durable de lotes.

Prerequisitos ejecutados con `bash .specify/scripts/bash/check-prerequisites.sh --json --require-tasks --include-tasks`: feature correcta y artefactos disponibles. Checklist de requisitos: 16/16, sin pendientes; se conserva como gate de solo lectura. No existe `.specify/extensions.yml`; no hay hooks previos configurados.

Dependencias fijadas: .NET 10, EF Core 10.0.16, Gmg.Common.Core 1.1.6; Next 16.5.3, React 19.3.1, TypeScript 6.0.3. Se leyeron frontend/AGENTS.md y las guías instaladas de componentes servidor/cliente y page/params prometidos. Los ignores actuales cubren dependencias, compilaciones, cobertura, certificados y secretos. No se requiere publicar paquetes ni incorporar herramientas.

Comandos previstos: restore/build/test de backend/Hub.sln y worker/Hub.SyncWorker.sln (la solución del worker está en `worker/`, no `backend/`); lint, Jest, test:dev-https y build desde frontend; EF `has-pending-model-changes` desde DB. SQL sintético usa las herramientas y el contenedor local existentes. No se ejecuta el aprovisionador que modifica usuarios/conexiones.

P-06: las validaciones de fuentes y la habilitación institucional siguen las decisiones de sus features; las pruebas sintéticas no las sustituyen. P-12: retención institucional pendiente, sin purgas nuevas. Al inicio, G-RUT04-SQL y G-RUT04-MODEL estaban abiertos; el cierre técnico se documenta al final.

## Evidencia de ejecución

Registro de evidencias efectivamente ejecutadas por fase, incluidos fallos, correcciones y límites.

### Base compartida T004–T011

Rojo: contrato ausente (CS0234); staging/capacidad/clasificación ausentes; cliente HTTP ausente en Jest. Verde: filtro de contratos, staging, lectura y persistencia RUT-03: 15 pruebas aprobadas, cero omitidas. Cliente nuevo: ocho aprobadas. Se reutiliza el staging sin SaveChanges y se conservan validaciones de ruta completa. Lectura aditiva: capacidad cerrada por defecto para consumidores anteriores; la consulta SQL calcula capacidad independientemente de filas y relación sin resultados. El historial local se consultó sin modificación: 22 publicadas/aplicadas, última Rep02CachePeriod; informe /private/tmp/rut04-migrations-li5ewpu7/report.json.

### Incremento individual

Motor, revisión y servicio: 22 unidades aprobadas; catálogo y sesión elevan el filtro a 25. SQL real aislado: 29/29, cero omitidas, /private/tmp/rut04-verification-xa66h670/report.json, base sintética eliminada. Incluye dos confirmaciones concurrentes, conservación de activas y principalSource, rollback después de SQL y versión asignada inactiva. Estas pruebas no cierran todavía los 13 casos SQL transversales. HTTP: nueve pruebas aprobadas, sin omisiones; se corrigió una aserción que exigía ObjectResult exacto para un ConflictObjectResult. UI: filtro de actividades 34 pruebas aprobadas; entrada individual/ficha 15. Rojo acreditado antes de cada componente nuevo. Un error de compilación en el nombre de campo de una prueba SQL fue corregido a AssignmentId antes de la ejecución SQL.

La prueba SQL de escritor y las de lectura/seguridad comparten fixtures para evitar duplicarlos. Se conserva la trazabilidad por comportamiento aunque varias pruebas de T013/T014 se reúnen en DirectActivityAssignmentWriterTests y no en un archivo independiente por clase. En ese incremento permanecían pendientes las carreras y gates; se completaron en las ejecuciones posteriores.

### Grupo y presentación

Coordinador grupal: 10/10 pruebas, con clasificación explícita y prioridad de commit incierto. API individual/grupo y regresiones de RUT-03: filtro con 69 aprobadas y cuatro SQL omitidas por ausencia deliberada de conexión en esa ejecución; las omitidas se ejecutan en la siguiente validación SQL. Selector extraído: 38/38; conjunto grupal/entradas/regresiones posteriores: 46/46. Las rutas conservan store, reemplazo y recuperación; solo cambió Seleccionar todo a casilla. El adaptador adicional combina manuales, conjuntos filtrados y exclusiones en memoria, conserva nombres fuera de página con lecturas existentes y no invoca selecciones durables. Se corrigió una prueba que intentaba operar un control aún deshabilitado mientras terminaba la selección previa.

Ficha y retiro: 20/20 pruebas; relación de servidor con comprobación de coherencia, etiquetas textuales y relación vigente en historial sin afirmar relación histórica de una retirada. Frontend compila en producción con ambas páginas nuevas; lint aprobado. La compilación actualizó next-env.d.ts; se restaurará únicamente esa diferencia generada al terminar.

### Autorización SQL de US1 y contratos de grupo

Validación SQL aislada posterior: 53/53 pruebas aprobadas, cero omitidas, /private/tmp/rut04-verification-8tgpnw8s/report.json; base temporal eliminada. Se comprobaron cartera propia, cobertura vigente con CoverageId en auditoría, permiso transversal, denegación por cartera, negocio histórico, cuenta desactivada, sesión revocada y cobertura revocada después de revisar. Se conservan las vías de autorización y se evita cualquier creación tras la denegación. El grupo comparte el mismo escritor mediante scopes nuevos en la API; la revisión usa dos capturas del catálogo común para detectar cambios durante el cálculo.

### Bloqueos reales y clasificación de datos

La primera pasada de modos falló por dos detalles del helper de pruebas: @@SPID es smallint y el observador solo buscaba WAIT, omitiendo CONVERT. Se corrigieron conversión explícita y reconocimiento de conversiones; no se modificaron los bloqueos de producto. Repetición dirigida: cuatro casos aprobados, cero omitidos, /private/tmp/rut04-sql-retry-_ezttxxv/retry.trx; ambas bases propiedad de esa ejecución fueron eliminadas. Solicitud real SendRequestService/ActivitySendRequestStore y despacho real SqlActivitySendDispatchStore se verificaron en ambos órdenes frente a adicional, sin crear cliente HTTP. Se usó una segunda base sintética (HUB_RUT04_TEST_CONNECTION, nombre HubRut04Test_<GUID>) para que el singleton y barreras sintéticas de SEG-04 no afectaran a otros casos.

Coordinación adicional de backend: el mismo integrador es propietario de RouteAssignmentSources.cs y AssignmentBusinessContextSource.cs. Se identificó la necesidad de distinguir estado inválido de un único registro leído correctamente frente a falta de proveedor. IsolatedStateDataFailure es evidencia interna de la fuente cacheada, JsonIgnore, sin cambios en permisos, revisión serializada ni workflow de RUT-03. Solo se establece tras comprobar identidad y componente de negocio Available; null/excepción del proveedor o aislamiento no acreditado siguen siendo source_unavailable. Una revisión omite referencias individuales no consultables sin revelar nombres, y propaga fallas compartidas. Regresiones nuevas primero fallaron por la evidencia ausente; ver resultado posterior.

### Verificación SQL ampliada y capacidad

73/73 pruebas de RUT-04, cero omitidas, /private/tmp/rut04-verification-tr9taarb/backend.trx y report.json; ambas bases eliminadas. Se comprobaron S01–S13 mediante los casos nombrados; la ejecución final posterior incorpora los casos adicionales de vínculo/ausencia en ambos órdenes. Modos observados: catálogo/tipos IS y S en adicional, solicitud y despacho; esperas U al competir por negocio; X en edición/revocación; S cuando la edición de catálogo precede al guardado. Sin interbloqueo no tratado ni HTTP externo. El guardado incierto se probó lanzando una excepción después del commit real y verificando que las filas existen aunque se informe unknown.

Grupo sintético de 50 negocios y dos actividades: revisión y confirmación en 1.404 ms; delta observada de memoria del proceso 3.938.216 bytes en esa ejecución. Es una muestra local, no pico, asignación atribuible exclusiva, SLA ni máximo productivo; incluye ruido de GC y del runner. Los límites de habilitación continúan sujetos a coordinación.


### Suites finales y correcciones de validación

| Comprobación actual | Resultado | Evidencia local de esta ejecución |
|---------------------|-----------|----------------------------------|
| Backend restore/build (`backend/Hub.sln`) | Restore al día; build aprobado. Un aviso previo xUnit2031 en CrossPortfolioEditControllerTests.cs:82, sin errores. NuGet Audit activo. | `/private/tmp/rut04-final-backend-build.log` |
| Backend completo, con todas las variables SQL | **1.583 aprobadas; 0 fallidas; 0 omitidas**. | `/private/tmp/rut04-verification-6w8ayww6/backend.trx`, `backend.log`, `report.json` |
| Worker restore/build/test (`worker/Hub.SyncWorker.sln`) | **19 aprobadas, 0 fallidas/omitidas**; build sin avisos. | `/private/tmp/rut04-implementation-worker/worker.trx` |
| Frontend Jest | **99 suites y 637 pruebas aprobadas, 0 fallidas/omitidas**. | `/private/tmp/rut04-final-frontend-tests.json` y `.log` |
| Frontend lint / producción | Ambos aprobados después de las correcciones visuales. | `/private/tmp/rut04-final-frontend-lint.log`, `/private/tmp/rut04-final-frontend-build.log` |
| Lanzador HTTPS | **3 aprobadas, 0 fallidas/omitidas**. | `/private/tmp/rut04-final-frontend-https.log` |
| Modelo EF (`has-pending-model-changes --no-build --project Hub.Migrations.csproj --startup-project Hub.Migrations.csproj`) | **No changes have been made to the model since the last migration.** Aviso de herramienta 10.0.11 frente a runtime 10.0.16; sin actualizar dependencias. | Salida del comando ejecutado desde DB. |
| HubFM, solo lectura | 22 publicadas/aplicadas; última `20261230180759_Rep02CachePeriod`; ninguna pendiente ni ajena al repositorio. | `/private/tmp/rut04-migrations-soetnfv6/report.json` |

La primera suite completa dio 1.579 aprobadas y cuatro interbloqueos entre suites que compartían HUB_RUT05_TEST_CONNECTION (`yalj5lbg`). Se corrigió el aislamiento del fixture: todas las pruebas nuevas usan exclusivamente HUB_RUT04_TEST_CONNECTION, nombre HubRut04Test_<GUID> y servidor loopback. No se añadió reintento al producto ni se eliminaron las carreras deliberadas de las pruebas. La repetición sobre las mismas bases dio 1.582 aprobadas y un timeout de la prueba preexistente ApiHostedProcessorRefreshesSyntheticStudentWithoutWorker (`ico6jcam`), con estado previo de caché. Se retiraron solo las cuatro bases creadas por esta ejecución y se repitió con cuatro bases nuevas: 1.583/1.583. Las cuatro bases nuevas también fueron eliminadas al aprobar; HubRut06Synthetic quedó ausente. HubFM no se modificó. Los informes temporales citados no contienen conexiones ni secretos y no son artefactos versionados permanentes.

Regresiones finales de frontend: etiquetas de homónimos estables al buscar sobre la misma revisión; error HTTP de confirmación sin outcome explícito se clasifica unknown, sin deducir ausencia de commit por un 403 intermedio. La revisión visual detectó pérdida de foco al mover a un extremo y desborde del selector grupal en móvil; se añadió una aserción de foco primero fallida y luego aprobada, foco sobre control habilitado de la misma actividad y min-width:0 en el contenedor del selector. La última ejecución completa anterior incorpora estos cambios. Los imports generados de next-env.d.ts se devolvieron a sus rutas iniciales `.next/dev/types`; no quedan diferencias ajenas al alcance.

### Matriz SQL R04-S01–S13

Todos los casos siguientes están aprobados en el TRX final, con SQL Server real y datos sintéticos. Las pruebas de escritor, autorización y escenarios comparten la clase parcial DirectActivityAssignmentWriterTests; los tests de lectura incluyen la clasificación de T045 sin otro archivo duplicado.

| Caso | Pruebas / observación acreditada |
|------|--------------------------------|
| S01 | TwoConfirmationsCannotCreateTwoActiveAssignments: una creación y un conflicto, una sola activa por negocio/actividad. |
| S02 | R04S02_CatalogEditorAndAssignmentSerializeInBothOrders: editor después espera X; editor primero hace esperar S a adicional y esta rechaza la precondición antigua. Snapshots completos. |
| S03 | R04S03_ManualOccupationInvalidatesReviewAndExclusionIsPreserved y R04S03_ManualLinkAndAdditionalAssignmentRespectReviewedOccupancyInBothOrders: ocupación/exclusión respetadas, ambos órdenes sin doble vínculo. |
| S04 | R04S04_RetirementAndAdditionalAssignmentSerializeInBothOrders y R04S04S09_RetirementKeepsResultsAndNewReviewCreatesNewIdentity: retiro serializado, nueva identidad y resultados anteriores intactos. |
| S05 | R04S05_SessionRevocationAndAssignmentRespectLockOrderInBothDirections; EnforcesOwnCoverageCrossPortfolioAndHistoricalPermissionsFromDatabase y RevokedCoverageAfterReviewDeniesWholeBusinessAndAuditsDenial: sesión, cuenta, cartera/cobertura y permiso revalidados; espera X/U según orden, sin commit no autorizado. |
| S06 | RevertsAssignmentsLinksAndSuccessAuditWhenSaveFailsAfterSqlWrites: excepción tras escritura SQL antes de commit revierte asignaciones, vínculos y auditoría de éxito. |
| S07 | Tres casos R04S07: catálogo cambia después del primer commit; rollback probado individual frente a compartido; dato local inválido comprobado frente a aislamiento no acreditado. Conserva primero y procesa tercero solo en error aislado. No crea pendientes durables. |
| S08 | R04S08_OldPreconditionDoesNotReplayButNewReviewPreservesActiveAssignments: precondición antigua rechazada; revisión nueva conserva IDs activos sin replay. Cliente/pantalla prueban pérdida de respuesta sin reenvío. |
| S09 | R04S04S09: retirada conserva historial/resultados; nueva revisión crea otra identidad sin heredarlos. |
| S10 | R04S10_NewRouteAssignedThroughRut03InvalidatesNoRouteReview, R04S10_Rut03WaitsForProtectedAbsenceAndLaterClassifiesDirectActivitiesAsExtras y R04S10_IdentityChangeDuringContextReadCannotUseOldAuthorization; versión asignada inactiva probada por UsesInactiveAssignedVersionAndPrioritizesConcreteBeforeReservedSlot. |
| S11 | R04S11_ResultChangesDoNotInvalidateReviewOrContributeAnExtraToProgress y regresión RouteAssignmentPersistence/ActivityAssignmentStaging: resultados no entran en revisión, extra aprobada aporta cero unidades/completadas. |
| S12 | R04S12_ExistingUniqueAndBelongingConstraintsRejectInvalidRows, R04S12_CommitUncertaintyIsReportedEvenWhenRowsActuallyCommitted, modelo EF sin diferencias: restricciones actuales, pertenencia y unknown aun cuando el commit sí ocurrió. |
| S13 | R04S13_ActualSendRequestAndAdditionalAssignmentUseCompatibleCatalogLocksInBothOrders y R04S13_ActualDispatcherAndAdditionalAssignmentRemainCompatibleWithoutHttp: servicios/stores reales de solicitud y despacho SEG-04, ambos órdenes, sin HTTP externo ni alteración de barreras ajenas. |

Se observó el estado de sys.dm_tran_locks/sys.dm_exec_requests desde otra conexión para detectar esperas y conversiones, no mediante un retardo supuesto. Catálogo y tipos mantienen IS/S compatibles entre adicional y SEG-04; catálogo editorial requiere X. Competencia por negocio espera U; la lectura de ausencia de ruta se conserva hasta finalizar la transacción. Los modos y etiquetas de cada carrera aparecen en StdOut del TRX. No hay interbloqueos en la ejecución final aislada ni uso de G-RUT04-SQL para autorizar envíos reales.

### Revisión manual y capacidad (T058, parcial)

Vista temporal de la compilación de producción en copia aislada, API de fixtures local en memoria, tres negocios y actividades sintéticos, sin cookies reales, base de datos, secretos ni servicios externos. El HTTP usado únicamente por esa vista descartable no cambia la configuración HTTPS de producto. Se corrigió una ruta de profile ausente en el fixture antes de revisar la ficha. El panel de resultados ajeno respondió deliberadamente indisponible en ese fixture; su regresión se acredita en las suites existentes, no en esa demostración.

Se comprobaron: selección total con espacio, casillas individuales, homónimos, subir con Enter, anuncio del orden y foco retenido en Bajar de la misma actividad; foco de revisión y resultado; etiquetas vinculada/complementaria/sin ruta; resumen grupal con primer commit, segundo rollback y tercero sin presentar como confirmado; confirmación individual unknown y recarga con selección vacía y exactamente la orientación genérica de primera visita. En ficha se comprobó la acción Añadir actividades aun sin ruta/asignaciones, y pestañas con flecha, relación vigente y retirada con identidad/motivo independientes.

Móvil 390×844, tableta 768×1024 y escritorio 1280×900: lectura y controles utilizables. Reflujo de ambas entradas y ficha a 640×450 también comprobado. Tras corregir el contenedor grupal, scrollWidth del documento coincidió con clientWidth (390, 640 y 768 px); la tabla conserva desplazamiento propio con teclado. La captura visual de 390 px previa a la corrección tenía documento de 700 px. Se restauró el viewport, se cerró la pestaña creada y se detuvo el servidor de fixtures.

**Pendiente concreto**: la herramienta de navegador no aplicó los atajos de zoom nativo (ratio continuó en 1). La comprobación de 640 px acredita reflujo reducido, pero no se presenta como zoom nativo al 200 %. Ese criterio manual de T058 y el cierre dependiente T059 permanecen abiertos. No hay una corrección funcional conocida pendiente por este punto.

Capacidad: la repetición final de 50 negocios × dos actividades midió 1.550 ms y delta del proceso -2.464.968 bytes, compatible con recolección de GC y actividad del runner. Junto con la primera muestra, no permite inferir memoria pico, consumo por negocio, SLA ni máximo productivo. Las carreras SQL anteriores aportan evidencia de contención, no una prueba de carga productiva. Coordinar límites y habilitación con los responsables antes de usar datos reales.

### Trazabilidad y estado de cierre

| Alcance | Evidencia actual |
|---------|------------------|
| RF-001–RF-007 | Planner/Review/Catalog/Contract/Controller y selector/orden/pantallas; individual y grupo con revisión transitoria, filtros y cancelación. |
| RF-008–RF-013 / RF-019–RF-020 | Planner, staging y S01–S04/S09–S12; actividad activa conservada, retirada nueva y extra/sin ruta sin avance. |
| RF-014–RF-018 / RF-022 | Batch/Service/Controller/Client/Screen y S06–S08/S12; certeza por solicitud, continuidad solo aislada, corte compartido, manual nuevo sin recuperación. |
| RF-021 / RF-024 | Auth/Session/Source, S05/S10/S13; API local autorizada, sin CRM, resultados o envíos iniciados por adicional. |
| RF-023 | Pruebas de componentes y revisión manual; zoom nativo 200 % pendiente según T058. |
| SC-001/03/04/05 | Creación correcta, unicidad, prioridades, historial y relación; S01–S04/S08–S12 y ficha. |
| SC-002/06 | Grupo con datos/fallo aislado, cambio de catálogo y falla compartida; S07 y pantalla de resumen. |
| SC-007 | Lectura/teclado/foco/responsividad comprobados; pendiente exclusivamente zoom nativo. |

Los 47 campos canónicos conservan su trazabilidad de tasks.md y corresponden a DTO/motor/staging/escritor/consulta/cliente implementados; no representan 47 columnas nuevas. Las siete operationId OpenAPI coinciden con Name de los atributos HTTP y sus rutas: catálogo, IDs filtrados, revisión individual/grupal, confirmación individual/grupal y GET común de ficha aditivo. Los consumidores RUT-03/RUT-05/SEG-01/02/04/REP-02 están incluidos en la suite final; no se reescribieron sus reglas ni reportes.

G-RUT04-CONTRACT, G-RUT04-SQL y G-RUT04-MODEL cerrados con evidencia local. G-RUT04-UI parcial por zoom nativo; T001–T057 completas, T058/T059 abiertas con ese límite explícito. P-06/acceso CRM y P-12 permanecen con responsables institucionales: datos/mapeos/habilitación y retención, respectivamente. Ningún test los aprueba ni se añaden purgas.

Se conservan las ramas y los commits iniciales; cambios locales solo de implementación/documentación en frontend y backend, DB limpia. No se crearon migraciones ni se ejecutaron scripts contra HubFM. No se realiza commit/push ni despliegue en esta fase de implementación.

Revisión final: `git diff --check` aprobado en los tres repositorios; 59 tareas secuenciales, 57 completas y dos abiertas con motivo explícito; 47/47 campos citados; siete operationId con Name HTTP correspondiente; 75 referencias OpenAPI válidas y ningún enlace local roto. Checklist de requisitos conserva 16/16 sin editar. Se volvió a comprobar `.specify/extensions.yml`: no existe, por lo que no hay hooks `after_implement` que ejecutar. Los puertos 31104/31105 de la vista temporal ya no tienen listeners; no se detuvieron procesos del usuario.


### Integración posterior de main

Después del respaldo se integraron REP-01 y REP-04 desde main. La combinación pasó 1685 pruebas backend con SQL, 685 frontend, 19 worker y tres HTTPS; lint/build y modelo EF aprobados, sin migraciones pendientes. Los resultados de implementación anteriores se conservan como evidencia histórica separada. Ver [registro de integración del 2026-12-31](integracion-main-2026-12-31.md). T058/T059 permanecen abiertas.
