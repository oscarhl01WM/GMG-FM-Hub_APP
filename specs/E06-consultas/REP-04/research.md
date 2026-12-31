# Investigación: REP-04

> **Indicación posterior del responsable:** la consulta y exportación no requieren una instantánea coherente ante cambios concurrentes y permiten bloqueos breves de lectura, sin bloqueos globales. El diseño serializable y las comprobaciones de instantánea global que aparecen abajo son antecedentes, no requisitos actuales; la estrategia de lectura sigue en definición. Se mantienen las verificaciones de acceso habituales.

## Base comprobada

Las pantallas de `frontend/src/app/shared/queries/` cargan una página por solicitud (10/25/50). Las columnas predeterminadas son 9 en REP-01, 6 en REP-02 y 12 en REP-03; los encabezados y celdas hoy están definidos en cada pantalla. REP-03 compone módulos dentro de Resultado y campos con sus etiquetas dentro de Campos especiales. No existe selector ni dependencia XLSX. El límite global de `.main-content` se anula para Estudiantes mediante la regla local de `students/students.module.css`; aumentar únicamente el ancho de la tabla no llena la pantalla.

En backend, los controladores de `api/v1/reports/{student-route-progress,activity-tracking,student-activity-results}` validan parámetros conocidos; los servicios autorizan y filtran antes de paginar. REP-03 lee valores de resultados para `pageRows`: el exportador debe proyectar todas las asignaciones autorizadas. El orden actual usa desempates de identidad. REP-01 distingue `resultsPartial` de opciones parciales; REP-02 y REP-03 emplean `partial`. Una página no evidencia la cobertura del conjunto completo.

La caché de contacto contiene nombre, apellido, identificación, correo y teléfono; negocio contiene estado, pipeline, especialidades, coordinación y período. `StudentRecord` mantiene identidad local, IDs CRM y generación de asociación; `StudentCrmCacheRecord` contiene además estados técnicos de caché. Es evidencia de fuentes, no autorización para exponer campos técnicos o una lista funcional cerrada: aplicar REP04-D01.

## Decisiones

### Exportación en la API

**Decisión:** Reutilizar el universo, filtros, autorización y orden del reporte antes de `Skip/Take`; generar XLSX en API a través de un adaptador, con casos de uso en Business y fuentes en Repositories.

**Justificación:** La página actual no contiene todas las filas ni garantiza resultados de otras páginas. REP-03 debe obtener resultados para todas las asignaciones seleccionadas; la autorización no puede delegarse al navegador.

**Alternativas:** Descargar páginas sucesivas desde navegador (mezcla estados, duplica u omite y puede perder advertencias); exportar página visible (incumple FR-006).

### Advertencia de parcialidad

**Decisión:** Primera solicitud de exportación con `acceptPartial=false`; el servidor evalúa la totalidad del resultado preparado y, si es parcial, responde 409 con código específico sin entregar archivo. La UI advierte, y si la persona continúa repite los mismos filtros y columnas con `acceptPartial=true`. El servidor vuelve a capturar y autorizar; no persiste datos personales entre intentos. Si la segunda preparación es completa, se entrega completa; si es parcial, la advertencia ya precede la descarga. Una falla de fuente necesaria, autorización o generación no es parcialidad aceptable.

**Alternativas:** Usar solo la bandera de la página (REP-03 puede descubrir fallo en otra); guardar temporalmente archivos o filas (añade custodia, caducidad y estado compartido no aprobados).

### Captura y cambios concurrentes

**Decisión:** Congelar parámetros al inicio de cada intento y realizar una captura lógica coherente; respetar guardias de escritores de seguimiento, asociaciones y caché, y revalidar sesión/cuenta/permisos antes de liberar datos. Usar una unidad de trabajo con transacción SQL serializable que abarque lecturas locales de identidad, autorización, caché, asignaciones, resultados y guardias; resolver antes la disponibilidad inicial de caché y leer su estado dentro de la captura. Refactorizar las fuentes que hoy abren transacciones propias para compartirla, conservando el orden de bloqueo de los escritores; no refrescar caché dentro de la captura. Copiar los datos necesarios, cerrar la transacción y generar el libro; después de generarlo y justo antes de iniciar la respuesta, revalidar sesión, cuenta y permisos de filas y columnas. Si cambió el permiso durante la generación, descartar el libro. Si alguna fuente no puede participar o no se verifica coherencia, devolver error y permitir reintento.

**Justificación:** `ActivityTrackingReportQuery` usa serializable para asignaciones/catálogo, pero autorización y caché están fuera; `StudentActivityResultsValuesSource` utiliza otra transacción después de leer asignaciones. No existe garantía global probada. La unidad serializable elegida no depende de habilitar snapshot SQL; su cobertura efectiva, consumo, compatibilidad con fuentes y ausencia de bloqueos incompatibles deben demostrarse (REP04-CONS-01), sin desactivar guardias.

**Alternativas:** Confiar en el orden estable de páginas o en una sola transacción parcial (ninguna garantiza misma generación); mantener bloqueo durante toda la generación y descarga (riesgo operacional).

### XLSX y capacidad

**Decisión:** Proponer ClosedXML 0.105.1 en un adaptador backend; fijar versión central, verificar restore/licencias y NuGet Audit. Crear un libro por solicitud y generar por completo antes de enviar respuesta; no compartir instancia entre solicitudes. Se guardan cadenas/identificaciones como texto explícito, sin fórmulas ni hipervínculos automáticos; preservar ceros iniciales y tipos de números, fechas y booleanos cuando no alteren significado. Valores compuestos se presentan en la misma celda con saltos de línea y etiquetas como en la vista.

**Límites:** Excel admite 1.048.576 filas por hoja, 16.384 columnas, 32.767 caracteres por celda y 15 dígitos significativos numéricos. Reservar una fila de encabezados; continuar en hojas ordenadas con encabezado repetido al exceder 1.048.575 registros por hoja. Identificadores y números de más de 15 dígitos van como texto. Si un valor no cabe en una celda o se excede un límite no resoluble sin pérdida, responder error explícito sin archivo. Medir memoria y concurrencia; no se ha aprobado un volumen operativo máximo. No escribir archivos temporales persistentes por defecto; si se requiere otra estrategia por capacidad, definir custodia y limpieza antes de habilitarla.

**Justificación:** [ClosedXML](https://github.com/ClosedXML/ClosedXML) es MIT y permite generar libros sin Excel; [NuGet ClosedXML](https://www.nuget.org/packages/ClosedXML/0.105.1) documenta la versión propuesta. Su documentación indica consumo significativo de memoria y ausencia de seguridad para compartir instancias entre hilos. Los límites se basan en [especificaciones de Excel de Microsoft](https://support.microsoft.com/en-us/excel/excel-specifications-and-limits).

**Alternativas:** Open XML SDK secuencial reduce potencialmente memoria pero añade complejidad; reconsiderar tras medir. CSV no cumple .xlsx y requiere precauciones específicas. Las advertencias de [OWASP sobre CSV](https://owasp.org/www-community/attacks/CSV_Injection) no sustituyen comprobar el tipo de celda XLSX.

### Catálogo y pantalla

**Decisión:** Catálogo cerrado y autorizado de columnas por consulta, IDs estables y presentación común; añadir datos opcionales a los DTO sin eliminar sus campos actuales. La lista de extras depende de REP04-D01. Las selecciones viven en el montaje de cada pantalla, se reinician al volver a entrar y no alteran filtros o página. Anchuras mínimas derivan de las columnas visibles; en pantallas estrechas el scroll pertenece solo a la tabla.

**Alternativas:** Proyectar nombres de propiedades arbitrarias o snapshots crudos (filtración y contratos inestables); persistir selección entre sesiones (contradice aclaración); ancho fijo por tabla (no responde a cambios de columnas).

## Límites de la investigación

La compatibilidad definitiva de ClosedXML, las mediciones, el inventario completo de campos y la captura coherente requieren verificación durante implementación. No se ha ejecutado código, prueba, migración ni acceso a CRM real en esta fase. RUT06-D03 y REP04-D01 permanecen abiertos en el plan.

## Verificación de dependencia (T003)

El 2026-12-30 se restauró `Hub.sln` con .NET SDK 10.0.405 y `ClosedXML` 0.105.1 en `Hub.Api`; los assets incluyen ClosedXML y su parser. `dotnet list src/Hub.Api/Hub.Api.csproj package --vulnerable --include-transitive` no reportó paquetes vulnerables con las fuentes configuradas. Los manifiestos NuGet inspeccionados declaran MIT para ClosedXML, su parser, DocumentFormat.OpenXml, ExcelNumberFormat, RBush.Signed y System.IO.Packaging; SixLabors.Fonts declara Apache-2.0. La medición de capacidad sigue pendiente.

## Hallazgos de implementación: captura y auditoría

`SqlRouteProgressSource` rechaza una transacción existente y adquiere bloqueos de actor y estudiante antes de leer rutas y resultados. La caché también bloquea estudiantes antes de actualizar perfiles. La nueva captura debe coordinar estas fuentes en un orden compatible; reutilizar simplemente la transacción sin resolver el orden puede introducir interbloqueos o devolver indicadores no disponibles.

`ReportAuthorization` utiliza el servicio de autorización que registra denegaciones mediante `SecurityEventRepository`, el cual comparte `HubDbContext` y ejecuta `SaveChangesAsync`. Una denegación registrada dentro de una captura que se revierte podría perder su auditoría. El diseño de T012 debe preservar una auditoría durable después de revertir, sin exponer datos ni degradar las reglas vigentes. Estos puntos requieren pruebas con SQL sintético aislado y autorizado; los dobles de unidad no demuestran bloqueos reales.

### Bloqueo de revisión automática

La revisión automática rechazó crear un proveedor que tomaría bloqueos `UPDLOCK`/`HOLDLOCK` sobre todos los registros de `STUDENT` durante la captura serializable: el alcance puede bloquear escrituras e introducir interbloqueos. No se creó ni se habilitó ese proveedor. La captura de producción y REP04-CONS-01 continúan bloqueadas hasta que se resuelva el diseño y se demuestren su alcance, el orden de adquisición y su comportamiento concurrente.

### Evaluación posterior del alcance de bloqueos (2026-12-30)

Por autorización del responsable se evaluó el diseño sin instalar el proveedor rechazado ni adquirir bloqueos globales. `StudentRepository.ListAsync` lee todo el directorio antes de filtrar por permisos; la clave agrupada de `STUDENT` es `Id`, y el índice por coordinación pertenece a `STUDENT_CRM_CACHE.CoordinatorId`, no al directorio. Por tanto, seleccionar primero solo negocios conocidos y bloquear sus claves no demuestra que se incluyan altas, cambios de asociación o movimientos de cartera concurrentes. Una lectura serializable del directorio completo puede retener bloqueos de rango o escalar; usar solo las claves finales no demuestra un límite de impacto. Además, el publicador de caché toma lease antes de estudiante, mientras avance toma cuenta antes de estudiante; debe analizarse cualquier orden común considerando los escritores, no solo los lectores.

La consulta de metadatos de la base local `HubFM` en `.\\SQLEXPRESS` confirmó `ALLOW_SNAPSHOT_ISOLATION = OFF` y `READ_COMMITTED_SNAPSHOT = OFF`. No se cambió la configuración. El aislamiento SNAPSHOT a nivel de transacción es una alternativa a investigar para una lectura versionada coherente sin bloquear todo el directorio durante la lectura, pero requeriría habilitar esa opción en la base, revisar el costo del almacén de versiones y adaptar las fuentes y guardias que actualmente exigen serializable y bloqueos explícitos. READ_COMMITTED_SNAPSHOT por sí solo no equivale a una instantánea común para varias sentencias. Ni la configuración ni esa adaptación están validadas; no se sustituye el plan ni se abre REP04-CONS-01.

**Próximo ensayo propuesto:** si se autoriza expresamente cambiar temporalmente la configuración global de `HubFM`, habilitar SNAPSHOT, probar con identidades y cambios sintéticos el comportamiento ante inserción, cambio de asociación, actualización de caché, revocación y cancelación, y verificar restauración a OFF al finalizar. Medir bloqueos, errores y costo de versiones con un volumen representativo; una prueba pequeña no demuestra capacidad ni compatibilidad con los escritores reales. Cualquier cambio de configuración se haría únicamente después de evaluar transacciones activas y coordinar el impacto sobre los demás usuarios de la base. La implementación de producción sigue sin proveedor, endpoint ni conexión al botón.

### Decisión final sobre lecturas

El responsable aceptó bloqueos breves de lectura sobre datos confirmados, sin bloqueos globales, configuración nueva ni instantánea global. No se implementará el proveedor de bloqueo global rechazado ni se habilitará SNAPSHOT. Las consultas deben preservar autorización y reducir a lo mínimo las transacciones o guardias existentes.

### Revisión automática del coordinador

La revisión automática rechazó dos cambios propuestos al servicio y coordinador de exportación: retirar la revalidación de sesión, filas y columnas y autorizar todo el catálogo, y sustituir el coordinador que preserva la auditoría diferida. La razón indicada fue el posible debilitamiento de controles de autorización y auditoría. Ninguno de los cambios rechazados se aplicó; el endpoint sigue deshabilitado. Se requiere un diseño revisado que preserve esos controles y evite bloqueos globales.

### Propuesta preparada para seguridad

Se preparó [revision-seguridad.md](revision-seguridad.md) con controles actuales, propuesta, riesgos residuales y pruebas previas a habilitación. Es una revisión local pendiente de valoración y aprobación externa; no implica aprobación del equipo de seguridad. Se intentó localizar el canal por Teams, pero la conexión requiere volver a autenticarse.

### Resolución posterior del coordinador

El responsable autorizó expresamente retirar el coordinador añadido. La revisión automática permitió el cambio directo conservando las autorizaciones y auditorías existentes y la comprobación previa a la descarga. El servicio quedó conectado a las tres consultas; no se habilitó aislamiento SNAPSHOT ni se incorporó el proveedor de bloqueo global rechazado.
