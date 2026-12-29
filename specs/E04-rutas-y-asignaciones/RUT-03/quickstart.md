# Guía de validación: RUT-03

**Estado**: el código local incluye selección filtrada, revisión con exclusiones y omisiones durables, confirmación individual y masiva por negocio, recuperación y vínculos manuales conectados a la ficha. La fuente CRM permanece deshabilitada por defecto; la habilitación general requiere validar P-06, seguridad y el ambiente con CRM/TI. Sin ella los endpoints fallan cerrados. Existe la excepción local autorizada para pruebas descrita abajo. Falta un proveedor autoritativo transaccional de aprobación y completar la validación SQL y visual; no declarar RUT-03 habilitado para producción. Ver [api.md](contracts/api.md).

**Validación local autorizada:** Marco confirmó que su entorno local usa HubSpot real y una base de desarrollo, y solicitó habilitar la fuente allí para validación. El perfil explícito `Hub.Api.Rut03Local` configura la fuente únicamente cuando se inicia la API con ese perfil; el perfil normal y staging conservan su configuración anterior. La API arrancó con ese perfil en los puertos locales habituales y la base tenía las cuatro migraciones RUT-03. Marco realizó desde la interfaz dos revisiones y confirmaciones de una ruta de prueba con dos actividades; una incluyó ambas y la otra excluyó una actividad. Una consulta SQL de solo lectura verificó los dos resultados `applied`, los vínculos correspondientes y la exclusión persistida con la unidad pendiente y sin asignación activa para la actividad excluida. La captura de la ficha mostraba ambos resultados. La evidencia cubre estos casos y este ambiente, no acredita la autorización de todas las carteras, aprobación de candidatas existentes, pruebas de carrera completas ni habilitación para producción. P-06, el proveedor de aprobación y T066 siguen pendientes.

**Verificación posterior de interfaz y autorización:** se ajustaron los controles de unidades en la ficha y el mensaje cuando no hay actividades disponibles para vincular. Las unitarias adicionales comprueban que una coordinación sin propietario verificable y un negocio de estado desconocido no reciben autorización de mutación. Pasaron `dotnet test Hub.sln --no-restore -m:1` (885 pruebas), `npm run lint`, `npm test` (305 pruebas) y `npm run build`. La comprobación visual integral con teclado, zoom y pantallas móviles/escritorio continúa pendiente; la captura aportada por Marco es anterior a estos ajustes.

## Evidencia del avance parcial

En `../GMG-FM-BackEndHub_APP/backend/`, `dotnet test Hub.sln --no-restore -m:1` pasó con **883 pruebas** sin fallos. Cubren reglas, permisos, revisión, fuentes, resolución de aprobación, controladores y recuperación. Las pruebas adicionales distinguen una fuente de contexto no configurada de una fuente ambigua o indisponible, además de verificar el fallo y la cancelación del proveedor de aprobación, respuestas duplicadas o ajenas, cambio de aprobación que requiere revisar de nuevo, perfil CRM ausente, estado desconocido, lectura limitada al negocio vigente y cambio o identidad inválida del contexto de negocio durante la revisión. También cubren la proyección de homónimos y el rechazo de rutas inactivas y selecciones obsoletas en el controlador. Permanece un aviso xUnit preexistente en `CrossPortfolioEditControllerTests.cs`.

En `frontend/`, `npm test -- --runInBand` pasó con **305 pruebas**; `npm run lint` y `npm run build` terminaron sin errores, incluido TypeScript. Las pruebas con fuentes simuladas cubren mensajes de disponibilidad, ocultación del botón de recuperación cuando no hay una confirmación guardada, navegación independiente, búsqueda de rutas, selección, redirección desde la URL anterior y foco en revisión, exclusión, aviso de reemplazo, resultados y regreso. Se intentó abrir una copia local con datos sintéticos para revisión visual, pero la política administrada del navegador rechazó el origen local; no se pudo comprobar visualmente móvil, escritorio, zoom ni la navegación real con teclado. T065 sigue abierta.

La revisión se crea desde una selección versionada, devuelve propuestas y omisiones y guarda cada negocio para confirmar; los cambios en la ruta vigente revisada exigen nueva revisión. La interfaz permite quitar actividades, decidir reemplazos y recuperar con la misma clave. La validación integral y T066 siguen pendientes.

El [protocolo propuesto para SQL sintético](validacion-sql-sintetica.md) detalla ambiente, precondiciones, escenarios de concurrencia y criterios de aceptación. Se ejecutaron las siguientes comprobaciones parciales; no acreditan T066:

- SQL Server 17.0.5075.4, base descartable en contenedor sin red; `READ_COMMITTED_SNAPSHOT` desactivado y snapshot isolation desactivado. Los nueve scripts existentes de esquema 001 y 003–010 se aplicaron dos veces sin errores; el script manual de superadministrador no se ejecutó. Solo se usaron datos sintéticos y una conexión local temporal al contenedor.
- Los servicios y repositorios reales de RUT-02 rechazaron nuevas concretas duplicadas con ambos valores de `IsPlaceholder`, conservaron las versiones legadas y aceptaron la copia corregida manualmente y requisitos repetidos. Los adaptadores reales leyeron ruta y catálogo. Esa comprobación no incluyó la asignación de la versión legada.
- Dos conexiones reales probaron el bloqueo de versión y, posteriormente, las operaciones reales de edición interna y asignación en ambos órdenes. La edición actualiza explícitamente el token de raíz al cambiar unidades; una versión con historial queda inmutable.
- En una nueva base SQL descartable sin red, con scripts 001 y 003–014 y datos sintéticos, la edición interna esperó a una primera asignación que había guardado dentro de su transacción; al revertirse esta, la edición continuó, cambió el token de raíz y no quedó historial de asignación. También se repitieron ambos órdenes con commit, el rechazo por historial y la conservación de espacios heredados. La prueba usa una herramienta temporal, no un endpoint habilitado ni una suite de integración permanente; T066 sigue abierto.
- En otra ejecución aislada se cubrió el rollback en el orden inverso: la edición guardó dentro de su transacción y quedó detenida antes del commit; la primera asignación esperó, la edición falló y se revirtió, y la asignación pudo confirmarse con el token original. Se verificó que no quedaran cambios ni auditoría de éxito de la edición. Esta evidencia no sustituye los demás escenarios y acuerdos de T066.
- Una mutación sintética y `TransactionalSecurityEventWriter` se confirmaron y revirtieron juntas; preparar el evento no ejecutó `SaveChanges`. La evaluación de autorización separada exige al futuro consumidor registrar denegaciones de forma durable y guardar la auditoría de éxito con la mutación.
- Un esquema **experimental**, creado y revertido dentro de una transacción, comprobó unicidad de rutas y actividades activas, unidad y actividad no duplicadas, pertenencia a negocio y versión, compatibilidad de tipo, conservación de historial sintético y exclusiones por asignación. No es una migración ni acredita carreras concurrentes de asignación.

### Confirmación y concurrencia validadas con datos sintéticos

En una base descartable SQL Server 17 sin red externa se probaron los repositorios reales y una fuente CRM sintética: confirmación individual con rollback y reintentos simultáneos, reemplazo que conserva asignaciones existentes y exclusiones, misma versión sin duplicar, versión cambiada, concreta ocultada y ausencia del proveedor de aprobación cuando se requiere. También se comprobó la indisponibilidad durable del propietario, el rechazo de correos locales alterados o ambiguos y que una inserción concurrente de cuenta espera la transacción autorizada. La sincronización de catálogo esperó la asignación en curso; una edición anterior invalidó la revisión, y configuración inválida bloqueó incluso una concreta excluida. La consulta reautorizada, revocación concurrente y rollback de auditoría también se validaron.

### Vínculos manuales e inicio de lotes

En SQL Server descartable y con CRM sintético se probó desvincular y volver a vincular una actividad existente: se conserva su asignación y snapshots, la exclusión afecta a toda la ruta, la vinculación levanta la exclusión y el `rowversion` cambia. Una versión obsoleta se rechaza y dos intentos concurrentes producen una sola vinculación. Se registran en la misma transacción eventos específicos con ruta, unidad y asignación, además de la decisión de autorización; un fallo de auditoría revierte el cambio manual. Estas pruebas no acreditan resultados de seguimiento que todavía no están implementados.

En SQL sintético se procesó una revisión de tres negocios con dos asignaciones y una denegación, se comprobó continuidad, auditoría y reintentos concurrentes idempotentes, y se consultaron los resultados. La consulta manual se probó con una actividad oculta y excluida, cambio de conjunto y ruta pendiente. La repetición posterior con las migraciones 013/014 también cubrió omisiones durables, selección versionada, revisión real y rechazo por cambios en la ruta; un fallo después del guardado revirtió el negocio afectado y permitió continuar, y un cambio global detuvo los pendientes conservando los ya aplicados. No acredita todas las carreras ni T066.

En otra ejecución aislada, con CRM simulado y repositorios SQL reales, un cambio de revisión del contexto del negocio entre sus dos lecturas produjo la omisión durable `business_changed` y permitió revisar el otro negocio del lote. No se consultaron datos CRM reales ni se habilitó la fuente productiva.

### Selecciones y omisiones posteriores

Las migraciones `20261229001030_Rut03RouteSelections` y `20261229002152_Rut03PreviewOmissions`, con scripts `013-rut-03-selecciones.sql` y `014-rut-03-omisiones.sql`, se generaron con sus metadatos y snapshot. Se aplicaron dos veces en SQL Server aislado con datos sintéticos después de reintentar el acceso. La selección usa revisión comparada de forma atómica; la omisión conserva código y negocio sin perfil CRM. La prueba SQL comprobó la selección aislada por actor, dos actualizaciones concurrentes con una sola aceptada, omisiones durables, cambios de ruta por negocio, rollback y detención ante cambio global. Completar las carreras y autorizaciones de T066 antes de habilitarlo. No se aplicaron scripts a una base compartida.

### Persistencia SQL agregada

Se generaron la migración EF `20261228224436_Rut03AssignmentPersistence`, su diseñador y snapshot, y el script idempotente `011-rut-03-asignaciones.sql`. La API no ejecuta migraciones automáticamente. En SQL Server 17.0.5075.4, en un contenedor sin red y con datos sintéticos, se aplicaron los nueve scripts previos de esquema y dos veces el nuevo; no se ejecutó el script manual de superadministrador ni se tocaron bases compartidas. EF no detectó cambios pendientes del modelo.

Las tablas nuevas guardan ruta y actividades asignadas, vínculos y exclusiones. Sus restricciones verificadas en SQL impiden rutas o actividades activas duplicadas, contar dos veces una actividad, vincular otro negocio o un tipo incompatible. Dos transacciones concurrentes que insertaron la misma actividad para un negocio esperaron; tras el commit se rechazó el duplicado y tras el rollback se permitió la segunda inserción. Con los repositorios EF reales se verificaron el rechazo de una versión legada con concretas duplicadas, la asignación inicial, reutilización, reemplazo, preservación de vínculos anteriores, exclusión para la nueva ruta y commit/rollback junto con un evento de auditoría. La fuente de asignaciones devuelve las activas del negocio, sin inventar aprobación y con revisión que cambia ante cambios observados.

El repositorio prepara la escritura dentro de la transacción de confirmación. El ejecutor individual revalida la versión, composición y configuración protegidas, y guarda cambios, resultado y auditoría juntos. Si ocurre un fallo después de preparar la asignación, el rollback conserva la situación anterior; un reintento con la misma clave puede completarse. El proveedor de aprobación y la habilitación institucional siguen pendientes.

### Revisiones, operaciones y autorización transaccional

La migración `20261228225825_Rut03DurableWorkflow` y `012-rut-03-revisiones-operaciones.sql` agregan revisiones por actor y negocio, operaciones y resultados. Se aplicaron dos veces en una base sintética aislada. La revisión conserva propuestas, exclusiones y revisiones de fuente, sin perfiles CRM; no se define una purga o caducidad sin política aprobada.

La operación usa un bloqueo SQL de aplicación por actor y huella de clave, mantenido hasta commit o rollback. El índice de huella no es único: se compara la clave completa de forma ordinal bajo el mismo bloqueo, incluso ante colisiones; todos los escritores deben usar este protocolo. Las claves con diferencias literales no se confunden. Una revisión invalidada no admite nuevas aplicaciones. La consulta por ID filtra actor; el consumidor debe volver a autorizar el acceso.

La autorización de mutaciones bloquea cuentas y el rango de cobertura local, reevalúa la decisión y confirma la auditoría con el cambio. En confirmación individual, la denegación guarda el resultado y el evento en la misma transacción; un reintento con la misma clave reutiliza la operación. La consulta solo devuelve la operación del actor tras reautorizar todos sus negocios; una denegación de lectura se audita y no devuelve resultados. El contexto CRM debe obtenerse de una fuente autorizada antes de abrir SQL: no hay atomicidad con cambios remotos.

En SQL sintético se verificaron la recuperación y serialización de operaciones, aislamiento por actor, una colisión simulada de huella sin confundir claves, invalidación y revocación concurrente de cobertura durante la consulta. También se comprobó que un fallo de auditoría revierte el evento y el resultado de denegación, que los reintentos simultáneos no duplican la operación y que el repositorio real de asignaciones, resultado y auditoría comparten commit/rollback. La prueba usó una fuente de negocio sintética únicamente en el entorno de prueba; no se registró como proveedor productivo.

## Prerrequisitos

1. RUT-02 aporta versiones y unidades; la edición interna y la primera asignación se coordinaron y validaron parcialmente en SQL sintético. El endpoint de edición continúa diferido. Completar T071–T073 y T066 y las validaciones institucionales antes de habilitar.
2. Fuentes y garantías de autorización, estado de negocio, asignaciones activas y, cuando haya candidatos, evaluación de aprobación; sincronización y edición de actividad coordinadas con asignación.
3. Usuarios sintéticos activos: Super admin, Coordinación propia, Coordinación con cobertura y sin permiso, y negocios de prueba del pipeline. Validar P-06 con CRM/TI antes de habilitar la fuente real.
4. Base SQL sintética autorizada con migraciones y script de esta feature coordinados con RUT-02; el procedimiento y validación de concurrencia se acuerdan antes de habilitar.

## Guías consultadas para la interfaz

Para el ajuste de formularios se revisaron `frontend/AGENTS.md`, las guías instaladas de Next.js sobre formularios, componentes cliente y Jest, y `docs/insumos/sistema-visual-hub/README.md`. Se conserva la validación en servidor y los mensajes accesibles.

## Comandos de comprobación después de implementar

Desde `../GMG-FM-BackEndHub_APP/backend/`:

```bash
dotnet test Hub.sln --no-restore
```

Desde `frontend/`:

```bash
npm run lint
npm run test
npm run build
```

Son comandos existentes de proyecto, no resultados de esta planificación. Ajustar filtros para pruebas focalizadas sin omitir las comprobaciones requeridas por los cambios. La estrategia de pruebas de integración y extremo a extremo permanece pendiente: no crear suites nuevas por esta guía.

## Escenarios funcionales con datos sintéticos

0. **Entrada a la asignación**: abrir «Asignar estudiantes» desde la navegación principal, buscar una ruta activa y seleccionar negocios con filtros. La tabla general de estudiantes no ofrece la acción masiva. Desde la ficha, «Asignar ruta» abre un flujo individual con solo ese estudiante: no consulta el directorio masivo ni permite agregar negocios, y mantiene su recuperación separada. La URL anterior con estudiante redirige a ese flujo. Verificar revisión, exclusión de actividades y confirmación de reemplazo individual.

1. **Revisión y exclusión**: ruta activa con dos actividades concretas y un espacio. Quitar un curso en confirmación y verificar unidad pendiente, plantilla intacta y las otras asignaciones. Repetir con curso ya asignado: conserva resultados y queda fuera de toda la ruta hasta vinculación manual.
2. **Malla y prioridad**: una actividad concreta más dos espacios del mismo tipo producen tres unidades; la concreta se vincula primero y los espacios se atienden por posición de requisito. Con candidatos aprobados y pendientes, elegir aprobada más antigua; sin aprobadas, la más antigua. No contar una actividad dos veces. Dos concretas idénticas o una ruta vacía bloquean; solo espacios se permite. Para una versión existente con duplicados, conservar fuente e historial y corregir manualmente una copia antes de guardarla, tanto si `IsPlaceholder` está activo como si no.
3. **Oculta y configuración**: una concreta oculta bloquea toda la ruta tanto si ya está asignada como si no, o si se quita de la revisión. Una concreta inválida también bloquea, incluido criterio de módulos sin módulos válidos. Una actividad oculta ya asignada puede llenar un espacio compatible cuando la ruta no contiene concretas ocultas. La copia RUT-02 que omite ocultas es un flujo distinto.
4. **Manual e historial**: desvincular una actividad conserva resultados y la excluye de toda la ruta; consultar candidatas para la unidad pendiente debe ofrecerla nuevamente si es compatible, incluida si está oculta. Verificar que no aparecen actividades retiradas, de otro negocio o ya vinculadas, que una lista vacía no modifica nada y que cambios entre páginas obligan a consultar de nuevo. Vincularla manualmente restaura la relación; revalidar permisos y estado al guardar. Un cambio de aprobación no sustituye el vínculo. Retirar deja unidad pendiente y conserva historial; una nueva asignación comienza sin resultados.
5. **Lote y reemplazo**: mezclar negocios autorizados, sin permiso, sin ruta y con ruta; no confirmar reemplazo y verificar omisiones por motivo, éxito para elegibles y conservación de complementarias. La misma versión no crea una asignación nueva.
6. **Versiones y concurrencia de revisión**: ofrecer todas las versiones activas elegibles con nombre y número; excluir inactivas. Cambiar estado/token de ruta antes de confirmar y exigir revisión nueva. Ocultar una concreta o invalidar su configuración durante el lote, detener los negocios aún no confirmados y conservar los ya aplicados. Cambiar asignaciones de un negocio; omitirlo y continuar con los demás. Revalidar permisos y disponibilidad conforme a contratos.
7. **Errores y recuperación**: fallar el guardado de una actividad dentro de un negocio; comprobar rollback completo de ese negocio y procesamiento de otros. Interrumpir tras confirmar uno y repetir con la misma clave: no duplicar mutación ni auditoría, y recuperar resultados previos. Reutilizar clave con otro contenido da conflicto.
8. **Dependencias y seguridad**: estado CRM o proveedor de aprobación necesario no disponible implica fallo cerrado; dueño local ausente no autoriza propia/cobertura, sin inventar permiso. Super admin/transversal se evalúan por separado. Ninguna asignación escribe en HubSpot ni consulta negocios anteriores.
9. **Nombres iguales**: presentar actividades distintas con el mismo nombre, primero de tipos diferentes y luego del mismo tipo con la misma fecha de registro. Comprobar tipo y etiquetas de opción únicas y estables al cambiar página, orden o exclusiones durante la revisión; no mostrar la fecha de registro en esta pantalla. Confirmar que seleccionan la identidad correcta sin mostrar ID ni valor técnico. Informar si el catálogo no aporta más detalles.
10. **Accesibilidad**: recorrer filtros, selección, confirmación y exclusiones con teclado; comprobar foco, etiquetas, errores y estados sin depender del color. Revisar móvil, tableta, escritorio y zoom, sin desbordamiento global.

## Verificación antes de habilitar

Además de las pruebas parciales registradas, completar la validación autorizada de T066 y confirmar todas las vías de escritura y sus responsables. Validar con CRM/TI el contrato de la fuente de negocio, la ventana de frescura y los permisos antes de usar datos reales; SQL no garantiza atomicidad de cambios remotos de HubSpot. Confirmar migraciones y documentación antes de desplegar.
