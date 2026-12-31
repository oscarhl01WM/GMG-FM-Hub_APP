# Feature Specification: REP-01 — Consulta de avance de ruta

**Feature Branch**: `main` (rama actual; no se creó una rama para esta especificación)

**Created**: 2026-12-30

**Status**: Borrador para planificación

**Input**: REP-01. Nueva consulta en el menú Consultas, basada visualmente en la lista de estudiantes, que muestra el avance respecto a la ruta asignada. El período corresponde a la permanencia y los filtros compartidos con otras consultas deben comportarse de la misma forma.

**Fuentes**: solicitud del responsable; backlog REP-01 y alcance funcional §8.1 según [CON-05](../../../docs/insumos/reglas-negocio-y-decisiones-tecnicas.md); [CON-09 y EST-05](../../../docs/insumos/reglas-negocio-y-decisiones-tecnicas.md); [RUT-06](../../E04-rutas-y-asignaciones/RUT-06/spec.md); [REP-03](../REP-03/spec.md); [HUB-02](../../E03-acceso-y-estudiantes/HUB-02/spec.md). REP-04 es la historia de exportación.

**Alcance y disponibilidad**: La consulta está disponible desde el menú Consultas bajo la misma autorización vigente que las demás consultas, sin configuración manual de activación o desactivación. Se incluyen negocios activos e históricos no archivados del ámbito autorizado; se excluyen los archivados conforme a [HUB-01, FR-017](../../E03-acceso-y-estudiantes/HUB-01/spec.md) y las consultas REP-02 y REP-03.

## Clarifications

### Session 2026-12-30

- Q: ¿Qué estados debe poder filtrar la consulta de avance de ruta? → A: Ambos: estado del negocio y estado de seguimiento, con filtros separados.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consultar la situación y avance (Priority: P1)

Como persona autorizada, quiero ver la situación de cada estudiante respecto a su ruta asignada para identificar su avance sin modificar la información.

**Why this priority**: Es el propósito central de REP-01.

**Independent Test**: Con negocios sintéticos, abrir la nueva opción de Consultas y comparar cada fila con la ruta vigente y los indicadores existentes del negocio correspondiente.

**Acceptance Scenarios**:

1. **Given** una sesión autorizada, **When** se abre «Avance de ruta» desde Consultas, **Then** se presenta una tabla de consulta con la organización visual de la lista de estudiantes.
2. **Given** un negocio autorizado con ruta vigente y unidades aprobadas y pendientes, **When** se consulta su fila, **Then** muestra estudiante, identificación, especialidad, coordinación, ruta vigente, avance con unidades completadas, total y porcentaje, y estado general de seguimiento, según RUT-06.
3. **Given** dos negocios distintos asociados al mismo contacto, **When** ambos cumplen los filtros, **Then** se muestran en filas independientes con su propio período de permanencia, estado de negocio, ruta e indicadores.
4. **Given** una consulta abierta, **When** se revisan las filas, **Then** no se ofrecen selección operativa, asignación, retiro, edición, acciones masivas ni otras operaciones de la lista de estudiantes; consultar no modifica datos de negocio.
5. **Given** el estado general de seguimiento y el estado del negocio, **When** se presentan, **Then** sus etiquetas permiten distinguir ambos conceptos; el color no es la única forma de transmitir el estado.

### User Story 2 - Filtrar y recorrer resultados (Priority: P1)

Como persona autorizada, quiero combinar filtros coherentes con las demás consultas para encontrar la población de interés.

**Why this priority**: Permite comparar situaciones dentro de un período y una cartera concretos.

**Independent Test**: Con datos sintéticos de varios períodos, rutas, coordinaciones y estados, aplicar filtros individuales y combinados, limpiarlos y recorrer páginas.

**Acceptance Scenarios**:

1. **Given** negocios con distintos períodos de permanencia, **When** se selecciona un período, **Then** se muestran solo los negocios cuyo período de permanencia coincide y que satisfacen los demás filtros activos.
2. **Given** filtros de ruta y coordinación, **When** se combinan con el período y el estado de negocio, **Then** cada fila satisface todos los filtros; la ruta filtrada es la vigente del negocio.
3. **Given** negocios activos e históricos, **When** se abre la consulta, **Then** se muestran inicialmente los activos; el filtro permite seleccionar un estado histórico o todos los estados. Al limpiar filtros se restablece «Activo», como en REP-03.
4. **Given** dos coordinaciones con el mismo nombre, **When** se selecciona una, **Then** se filtra por su identidad y no se incluyen los registros de la otra; ambas aparecen como opciones separadas y «Todas» incluye ambas.
5. **Given** varias páginas, **When** se cambia de página o se seleccionan 10, 25 o 50 filas, **Then** los filtros se conservan; el tamaño inicial es 25.
6. **Given** filtros sin coincidencias confirmadas, **When** termina la consulta sin errores ni datos indeterminados, **Then** se indica que no hay resultados.
7. **Given** negocios con distintos estados de negocio y de seguimiento, **When** se selecciona un valor en cada filtro, **Then** se muestran las filas que cumplen ambos y los demás filtros, antes de paginar. El filtro de seguimiento usa selección exacta y opciones descriptivas conforme a RUT-06.

### User Story 3 - Proteger los datos (Priority: P1)

Como responsable de la información, quiero que la consulta respete los permisos de cada negocio para proteger los datos personales.

**Why this priority**: La consulta presenta información individual.

**Independent Test**: Consultar con sesiones y permisos sintéticos distintos, incluidos negocios fuera de alcance y autorización no verificable.

**Acceptance Scenarios**:

1. **Given** una persona sin sesión válida o permiso para la consulta, **When** intenta acceder, **Then** se rechaza el acceso.
2. **Given** un negocio que la persona no puede consultar o cuyo permiso no puede verificarse, **When** se solicitan filas, opciones o totales, **Then** no se exponen sus datos.
3. **Given** acceso a REP-01, **When** se consulta una fila, **Then** se muestran solo los datos necesarios para esta consulta y no se concede acceso adicional al historial o a resultados individuales.

### Edge Cases

- Una ausencia confirmada de ruta muestra «Sin ruta» y 0 %; una fuente indisponible muestra «No disponible», no 0 %. Una ruta asignada sin unidades se trata como inconsistencia y se muestra «No disponible», conforme a RUT-06.
- El avance y el estado de seguimiento son indicadores diferentes. Se respetan sus reglas vigentes, incluidos resultados insuficientes, unidades de la ruta vigente y exclusión de actividades ajenas o retiradas.
- Si faltan datos necesarios para evaluar un filtro, se muestran las coincidencias confirmadas disponibles y se advierte que resultados y totales son parciales; no se afirma ausencia definitiva de coincidencias.
- Una falla de recuperación se comunica como error y no como lista vacía; datos faltantes o desactualizados se señalan conforme a la política vigente de caché.
- Si una página deja de existir por cambios en filtros o datos, se vuelve a una página válida conservando los filtros.
- Si dos negocios comparten período y estado, se mantienen separados aunque esos campos no basten para distinguirlos visualmente.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El Hub DEBE ofrecer «Avance de ruta» dentro de Consultas para personas autorizadas, con presentación basada en la lista de estudiantes.
- **FR-002**: La consulta DEBE presentar una fila por negocio autorizado del ámbito SoyCambio, sin fusionar negocios del mismo contacto. DEBE incluir negocios activos e históricos no archivados según el filtro de estado y mostrar identidad, identificación, especialidad, coordinación, período de permanencia y estado del negocio.
- **FR-003**: Cada fila DEBE mostrar la ruta vigente asignada al negocio y el avance de esa ruta con unidades completadas, total y porcentaje; DEBE aplicar las reglas y formato vigentes de RUT-06, sin introducir un cálculo distinto.
- **FR-004**: Cada fila DEBE mostrar el estado general de seguimiento vigente de RUT-06, diferenciado del estado del negocio mediante texto comprensible y color como apoyo. No DEBE mostrar calificaciones, asistencia ni aprobación individual por actividad (CON-05).
- **FR-005**: La consulta DEBE permitir filtrar por período de permanencia del negocio, ruta vigente, coordinación, estado del negocio y estado de seguimiento mediante filtros separados, combinando todos los filtros activos por intersección antes de paginar. Las rutas no tienen período propio.
- **FR-006**: Los filtros compartidos DEBEN conservar el comportamiento de REP-03: estado inicialmente «Activo», selección de estado histórico o todos, restablecimiento de «Activo» al limpiar, coordinación por identidad incluyendo opciones homónimas y ruta vigente del negocio. El período usa la permanencia definida en EST-05. El filtro de estado de seguimiento usa selección exacta, opciones descriptivas para los rangos y los estados sin resultados o sin ruta, conforme a RUT-06; «No disponible» no es un valor seleccionable.
- **FR-007**: La consulta DEBE permitir limpiar filtros y navegar con 25 filas inicialmente y opciones de 10, 25 y 50; los filtros se conservan al cambiar de página.
- **FR-008**: La consulta DEBE ser de solo lectura y excluir selección operativa, edición, asignación, retiro, acciones masivas y envíos a HubSpot. La operación técnica de caché conserva su política vigente.
- **FR-009**: El acceso DEBE exigir sesión y autorización vigentes por acción y negocio; filas, opciones y totales no deben revelar negocios no autorizados ni aquellos cuya autorización no pueda verificarse.
- **FR-010**: La consulta DEBE distinguir carga, ausencia confirmada, datos no disponibles, resultados parciales y errores. Si no puede evaluarse un filtro para algún candidato autorizado, DEBE advertir la parcialidad de la lista y los totales y no tratar su valor desconocido como cero ni como coincidencia confirmada.
- **FR-011**: La interfaz DEBE permitir navegación por teclado, presentar texto además de color y adaptarse a pantallas móviles y de escritorio siguiendo el sistema visual vigente.
- **FR-012**: Las lecturas de información de contacto y negocio DEBEN respetar la política de caché y frescura vigente; la exportación corresponde a REP-04.

### Key Entities *(include if feature involves data)*

- **Estudiante y negocio**: contacto y negocio asociado son entidades distintas; la fila representa un negocio y sus datos propios.
- **Ruta vigente y avance**: versión de ruta asignada al negocio y su proporción de unidades aprobadas, conforme a RUT-06.
- **Estado de seguimiento y estado de negocio**: indicadores independientes; el primero resume seguimiento y el segundo identifica la situación del negocio.
- **Período de permanencia y coordinación**: atributos del negocio usados para acotar la consulta.

## Chequeo de constitución *(obligatorio)*

**Versión de la constitución revisada**: 4.3.0.

| Tema | Aplicación a esta feature y referencias |
|------|------------------------------------------|
| Alcance y trazabilidad | REP-01, CON-05, CON-09 y solicitud del responsable; REP-04 y buzones quedan fuera (FR-001–FR-004, FR-012). |
| Datos y reglas de negocio | Fila por negocio; ruta vigente, avance y estado conforme a RUT-06; permanencia según EST-05; historial no se altera (FR-002–FR-006). |
| Seguridad, permisos y privacidad | Sesión y autorización por acción y negocio, incluidos filtros y totales; información mínima (FR-009). |
| Arquitectura y límites | Consulta de solo lectura; fuentes y contratos se concretan en el plan (FR-008 y FR-012). |
| HubSpot, IA y efectos externos | Datos de contacto y negocio sujetos a caché común; sin escritura CRM ni IA en la consulta (FR-008 y FR-012). |
| Interfaz y accesibilidad | Referencia visual de Estudiantes, filtros consistentes, texto además de color, teclado y adaptación a pantalla (FR-001, FR-006–FR-007 y FR-011). |
| Pruebas unitarias y documentación | Verificar con datos sintéticos filtros, permisos, indicadores, ausencia y fallas; mantener trazabilidad y decisiones actualizadas. |

## Decisiones pendientes *(obligatorio)*

| ID y fuente | Decisión o conflicto | Responsable | Impacto | Trabajo bloqueado y trabajo que puede avanzar | Estado / resolución |
|-------------|----------------------|-------------|---------|-----------------------------------------------|---------------------|
| REP01-D01; CON-09 y solicitud de REP-01 | El período del filtro es la permanencia del negocio. | Responsable funcional | FR-005–FR-006; no se crea período de ruta. | Decisión suficiente para planificar el filtro. | Resuelta por la solicitud del 2026-12-30. |
| REP01-D02; CON-09 y REP-03 | Población histórica de REP-01: se adopta el comportamiento del filtro de estado de REP-03 solicitado para filtros compartidos. | Responsable funcional | FR-002 y FR-006. | La planificación puede avanzar con activos por defecto y estados históricos seleccionables. | Aplicar la consistencia solicitada para el filtro: activos por defecto e históricos no archivados seleccionables, como REP-03. |
| RUT06-D03 / PRO-16; [RUT-06](../../E04-rutas-y-asignaciones/RUT-06/spec.md) | Conciliación de la aprobación y los campos de sincronización entre consumidores de seguimiento y avance. | Equipos de seguimiento y reportes; responsable funcional | La consistencia de indicadores depende de las reglas y fuentes existentes. | Planificación y datos sintéticos pueden avanzar; validar integración afectada antes de habilitar datos reales. | Pendiente según RUT-06. |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En un conjunto de al menos 10 negocios sintéticos, el 100 % de las filas autorizadas que cumplen filtros conserva la identidad y muestra la ruta e indicadores correspondientes a su negocio.
- **SC-002**: En el 100 % de los casos probados, los filtros compartidos, su combinación y valores iniciales coinciden con FR-005–FR-007, incluidos períodos distintos y coordinaciones homónimas.
- **SC-003**: Al menos 9 de cada 10 personas participantes localizan una fila solicitada usando filtros en menos de 2 minutos en el primer intento.
- **SC-004**: El 100 % de los intentos probados sin permiso se rechaza o excluye, y las consultas de prueba no modifican datos de negocio.
- **SC-005**: En al menos 95 % de las consultas de prueba con hasta 1.000 negocios elegibles, la primera página aparece en menos de 5 segundos bajo condiciones acordadas.
- **SC-006**: En todos los casos probados de ausencia, indisponibilidad y resultados parciales se presentan los mensajes correspondientes sin convertir datos desconocidos en cero ni en ausencia confirmada.

## Assumptions

- Las cuentas y permisos existentes se reutilizan; esta especificación no crea un permiso nuevo.
- La indicación de coherencia con las otras consultas se aplica a los filtros que REP-01 comparte con REP-03, incluida su selección de estado; no incorpora automáticamente filtros ajenos al propósito de REP-01.
- El avance y el estado son los definidos en RUT-06; su integración y disponibilidad efectiva deben comprobarse durante la planificación.
- La apariencia toma como referencia Estudiantes; filtros y paginación son acciones de consulta, no operaciones sobre estudiantes.
