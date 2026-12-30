# Investigación: SEG-03, tabla de seguimiento

**Actualización de envío real:** la implementación inicial mantiene la validación de la selección completa y procesa filas independientemente con el servicio y las tablas de SEG-04. El no-op usa la versión guardada; un rechazo tipado anterior al commit permite volver a autorizar el guardado local, mientras un fallo incierto no provoca fallback. El estado de grupo se pierde al recargar y no se agregó esquema. Los detalles y límites de validación constan en [quickstart.md](quickstart.md); la investigación histórica siguiente conserva observaciones anteriores.

**Fecha:** 2026-12-29. **Fuentes:** [especificación](spec.md), constitución 4.3.0 y código local de los repositorios. Esta investigación histórica es lectura estática; no acredita pruebas ni disponibilidad en ambientes. La sección de investigación para la tercera etapa se encuentra al final y actualiza su alcance.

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
# Investigación para la tercera etapa — borrador

La investigación siguiente usa la implementación observada y las decisiones de [spec.md](spec.md); los diseños son propuestas sujetas a coordinación, no evidencia de entrega. La investigación de etapas anteriores se conserva debajo.

## Identidad y lectura de campos especiales

**Hechos:** `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/ActivityTracking/SqlActivityTrackingResultsSource.cs` recibe asignaciones y claves de campo autorizadas, lee snapshots y resultados bajo la guardia, pero actualmente devuelve el diccionario de campos vacío. `ActivityTrackingProjection.cs` ya combina claves `(assignmentId, fieldId)` y `ActivityTrackingService.cs` aplica filtro antes de paginar. `ActivityResultValues` guarda campos por `FieldId` y la configuración de la asignación contiene las definiciones capturadas.

**Propuesta:** resolver el valor exclusivamente desde resultado y snapshot de esa asignación, intersectar claves autorizadas, preservar opciones históricas y generar un texto de presentación y filtrado coherente. Validar `0`, `false`, ausente, indisponible, snapshots inválidos y retirada/reasignación. No cambiar esquemas solo por suposición: la suficiencia de los datos históricos se comprueba en pruebas sintéticas. La prueba SQL actual que espera campos vacíos debe actualizarse al implementar.

**Alternativas:** comparar nombres mezcla campos o versiones; consultar la plantilla o el negocio actual puede sustituir valores históricos; ninguno satisface RF-030. La proyección actual filtra en memoria antes de paginar, por lo que se medirá su costo sin inventar límites.

## Guardado, no-op y concurrencia

**Hechos:** `ActivityResultMutationAuthorizer.SaveAsync` y `SqlRouteAssignmentMutationAuthorizer` autorizan por negocio y transacción; `ActivityResultRepository.StageAsync` bloquea estudiante y asignación, verifica versión y evidencia, y siempre crea una versión y revisión. El autorizador requiere contexto limpio y abre su propia transacción. `SqlActivityRetirementExecutor` comparte el orden de bloqueo estudiante/asignación. La guardia de SEG-01 exige estado autoritativo de ausencia de envíos y falla cerrada si no se verifica.

**Propuesta:** por fila, reconstruir el documento completo a partir del estado vigente en servidor, reemplazar exclusivamente el criterio y reutilizar la evaluación. Incorporar un camino sin revisión nueva si el valor ya coincide, sujeto a las mismas comprobaciones de autorización, versión y guardia. Preservar transacciones y resultados independientes para que una omisión no revierta las demás. Coordinar posibles cambios a servicios compartidos antes de implementarlos y probar carreras con retiro y corrección.

**Alternativas:** reenviar el `PUT` actual completo desde navegador puede sobrescribir valores ajenos y genera revisión incluso sin cambio; una transacción global contradice el resultado parcial y el autorizador actual. Ninguna se adopta como solución sin rediseño.

## Reintentos e identidad de operación

**Hechos:** el guardado individual de resultados no expone una clave de idempotencia ni un estado durable por operación. RUT-05 tiene un ejemplo de clave y repetición, pero sus garantías no se transfieren por analogía. Un mismo valor observado tras una respuesta perdida puede haberlo escrito otra persona.

**Propuesta:** coordinar una identidad de operación por actor y fila que permita consultar o repetir el mismo resultado sin volver a escribir, registrándola atómicamente con cada resultado o no-op; precisar contenido mínimo, confidencialidad, acceso, retención, transiciones, colisiones y esquema. Puede requerirse una migración. Hasta acordar e implementar ese protocolo, la respuesta perdida permanece indeterminada y no se reintenta automáticamente; las omisiones conocidas sí pueden revisarse y reintentarse.

**Alternativas:** estado exclusivo del navegador evita nueva persistencia, pero no atribuye una respuesta perdida ni cubre interrupciones. Consultar el resultado actual ayuda a revisar conflictos, pero un valor igual no prueba la autoría. La elección definitiva y la retención no están aprobadas por este plan.

## Interfaz y navegación

**Hechos:** `frontend/src/app/shared/activity-tracking/activity-tracking-list.tsx` limpia el `Set` al cambiar página/filtros y el encabezado reemplaza la selección; `activity-tracking-view-state.ts` conserva consulta/coordinación en memoria sin identificar actor. Ya hay patrones de diálogo y progreso en `frontend/src/app/shared/students/[id]/activity-results/result-evaluation.tsx` y `activity-retirement.tsx`.

**Propuesta:** mantener las identidades seleccionadas entre consultas y el retorno individual en la misma pestaña, invalidarlas ante cambio de actor/sesión y revalidarlas en servidor antes de presentarlas o modificarlas. El encabezado afecta solo filas seleccionables visibles; «Limpiar selección» afecta todas. Añadir el paso a paso y el progreso con los patrones accesibles existentes. Las recuperaciones separadas de coordinación vencida y ruta no disponible no prueban el caso simultáneo; reproducirlo y coordinar una corrección si corresponde.

---
