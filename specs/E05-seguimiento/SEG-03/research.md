# Investigación: SEG-03, tabla de seguimiento

**Fecha:** 2026-12-29. **Fuentes:** [especificación](spec.md), constitución 4.3.0 y código local de los repositorios. Esta investigación es lectura estática; no acredita pruebas ni disponibilidad en ambientes.

## Caché y autorización

**Decisión:** construir el directorio a partir de identidades de negocio autorizadas, usando `BusinessBatchAuthorizationService` y `StudentCacheService.ReadAsync(..., StudentCacheReadScope.Directory)`, siguiendo `CachedStudentDirectoryService`. Resolver la coordinación de la sesión con `ReadOwnerAsync`; respetar carga, parcialidad, antigüedad y autorización por solicitud de HUB-01-CACHE. Obtener identidad de contacto y negocio, nombre, cédula, estado y coordinación de la caché, sin llamar a HubSpot desde la consulta de seguimiento. La API continúa administrando el refresco existente.

**Motivo:** `StudentCrmCacheRecord` y `StudentCrmOwnerCacheRecord` ya contienen los datos básicos de las columnas y coordinación. `StudentCacheService` requiere identidades previamente autorizadas y conserva estados de disponibilidad y frescura; `HubSpotProfileClient` es componente del refresco, no fuente de la lectura de tabla. El directorio actual filtra y pagina estudiantes; no sirve paginarlo antes de expandir a asignaciones. `CachedStudentDirectoryService` compara la coordinación inicial por identidad y las selecciones explícitas por etiqueta; nombres repetidos pueden mezclar coordinaciones, por lo que el contrato de SEG-03 requiere referencia opaca verificable y comparación por identidad real. La referencia propuesta usa ASP.NET Core Data Protection para proteger la identidad del propietario y vincularla al actor y vencimiento; no es autorización. El entorno debe soportar el mismo mecanismo de protección ya requerido por las cookies y tratar claves no disponibles como referencia vencida; la custodia y operación para producción siguen sujetas a TI.

**Alternativas:** consultar HubSpot por solicitud incumple RF-008; paginar `/api/v1/students` y unir después omite filas y altera filtros y totales; filtrar por nombre de coordinación mezcla propietarios homónimos. La caché actual es una fotografía CRM, no una fuente de valores históricos por asignación.

**Aclaración del responsable:** la coordinación propia de la sesión se incluye como opción aunque la cartera esté vacía. Su referencia se valida contra la identidad resuelta en caché, sin exigir un negocio asociado; si no se puede resolver la identidad se aplican los estados de carga o indisponibilidad y no se interpreta como cartera vacía. Las demás opciones siguen sujetas a negocios autorizados.

**Pendiente transversal del proyecto — SEG03-PROJ-01:** determinar cómo distinguir visualmente coordinaciones con el mismo nombre en los selectores del Hub. La referencia opaca mantiene separadas las identidades, pero no define un dato de apoyo autorizado para la persona usuaria. La decisión deberá coordinarse a nivel de proyecto; se registra aquí para respetar la restricción de edición de esta sesión.

**Renovación acordada:** la selección se conserva por identidad aunque cambien las referencias protegidas. Cada respuesta devuelve el token de la opción seleccionada dentro de esa misma respuesta y la interfaz actualiza ambos valores conjuntamente. `all` también se conserva. Si una referencia vencida o inválida no permite recuperar la selección, se obtienen opciones actuales y se solicita elegir de nuevo, sin descartar los demás filtros.

## Asignaciones y ruta

**Decisión:** crear una consulta de seguimiento de lectura en lote sobre la fuente compartida de `ActivityAssignment`/`ActivityAssignmentRow`, con una fila por identidad, incluidas retiradas cuando se solicite. Asociar cada fila a la ruta vigente del negocio mediante `RouteAssignment` activo y su `RouteVersion`, independientemente del vínculo de la actividad. Orden determinista por nombre visible y desempate por identidad de asignación; completar autorización, enriquecimiento y todos los filtros antes de paginar.

**Motivo:** `SqlStudentActivityAssignmentsQuery` y su endpoint leen una ficha por estudiante, no una tabla global; `SqlStudentRouteQuery` ya usa la ruta vigente. RUT-05 elimina el vínculo vigente al retirar y conserva antecedentes; esos antecedentes no determinan la columna Ruta de SEG-03. `ActivityAssignment` conserva `CriterionSnapshot` y `TemplateSnapshot`; `ActivityAssignmentSnapshotFactory` crea copias de configuración. El nombre y el tipo de la consulta existente proceden del catálogo actual, no de un nombre histórico garantizado.

**Alternativas:** consumir consultas por estudiante produciría N+1 y paginación incorrecta; deducir la ruta desde el vínculo de actividad o desde el retiro contradice RF-018. No crear asignaciones duplicadas ni inventar datos históricos a partir de nombres.

## Resultados y campos especiales

**Decisión:** definir un límite de lectura por identidades autorizadas de asignación para la futura fuente propietaria de SEG-01. En la entrega inicial registrar exactamente un proveedor de resultados no implementado que devuelve indisponibilidad explícita por asignación; no fabricar una colección vacía como confirmación. Interpretar la configuración especial capturada de cada asignación cuando sea legible y obtener valores únicamente de una fuente autorizada de esa asignación. Si no existe fuente de valores, conservar los nombres conocidos y presentar «No disponible»; si ni la configuración histórica puede leerse, presentar la celda como no disponible. Solo mostrar `-` cuando el proveedor confirme ausencia para el campo. La fuente de resultados y de valores especiales puede evolucionar, pero sus estados y sus integraciones se versionan sin desplazar su propiedad a SEG-03.

**Motivo:** la configuración capturada no prueba que se hayan guardado valores históricos. SEG-01 aún no proporciona resultados, consulta ni escritores productivos; RUT-05 confirma que la ausencia del proveedor no equivale a ausencia de resultados. Los campos vinculados a CRM requieren identificar la fuente y fecha de captura de la asignación; el valor CRM actual de la caché no acredita el histórico.

**Alternativas:** `null` interpretado como pendiente o `-`, o usar el valor actual del catálogo/negocio para una retirada, contradicen RF-009/RF-014 y pueden alterar el historial. Una fuente simulada solo puede usarse como doble de prueba y no como proveedor productivo de datos.

**Identidad acordada:** asociar cada valor mediante ID de asignación + ID de campo de su plantilla capturada. Los nombres no son claves; las asignaciones retirada y nueva conservan datos independientes incluso si comparten el mismo ID de campo. El identificador de asignación se usa internamente y no aparece en la tabla. Los IDs ausentes o inválidos, respuestas incompletas y fuentes indisponibles no se interpretan como ausencia confirmada.

## Paginación, filtros y contrato

**Decisión:** consulta dedicada `GET /api/v1/activity-tracking` con filtros y 20 filas por página como valor inicial técnico, siguiendo el directorio. Primero autorizar, leer los datos autorizados y aplicar todos los filtros al conjunto de asignaciones; después ordenar y paginar, contando solo filas autorizadas. La primera implementación puede proyectar y filtrar en memoria como el directorio actual, sin límite silencioso; el plan debe medir el conjunto y perfilar con datos sintéticos antes de escalar o mover operaciones a SQL manteniendo exactamente la semántica y controles. Si el volumen impide completar la consulta, devolver error explícito, no un total supuestamente completo.

**Motivo:** una fila representa una asignación, no un estudiante; los filtros de resultados y campos requieren su representación visible. El orden estable por asignación impide empates para datos estables. `No disponible` de resultado/estado no es un valor real que coincida; los filtros siguen habilitados sin aviso adicional según SEG03-D08, decisión exclusiva de esta versión previa a producción. Las advertencias CRM de HUB-01-CACHE permanecen vigentes. La comparación textual es parcial e insensible a mayúsculas; no se añade normalización adicional no acordada.

**Alternativas:** filtrar o contar después de paginar omite coincidencias; presentar datos incompletos como completos incumple caché y permisos. La presentación y el filtrado deben compartir una proyección canónica para evitar resultados diferentes. El criterio de estabilidad se limita a un conjunto de datos sin cambios; no se promete instantánea entre solicitudes.

## Restricciones y dependencias pendientes

- La configuración de asignación es una copia, no prueba la existencia de valores especiales. Consultar SEG-01 y RUT-05 antes de integrar datos reales; no crear una persistencia paralela de resultados en esta fase.
- PRO-16/PRO-20 conciernen el indicador agregado, excluido de esta fase. TIP-02 define el estado individual cuando exista una fuente válida.
- Las decisiones de despliegue y validación real de HUB-01-D02 siguen pendientes. La validación sintética y el diseño pueden avanzar.
- No se ha determinado una extensión necesaria de la caché. Si se requiere, inventariar propiedad, tipo, autorización y origen, modificar la proyección y refresco mediante el mecanismo existente, y conservar sus garantías de asociación, frescura y no regresión. No incorporar metadata ni crear lectura directa en esta vista.
