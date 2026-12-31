# Feature Specification: REP-04 — Exportación y columnas de consultas

**Feature Branch**: `main` (rama actual; no se creó una rama).

**Created**: 2026-12-30

**Status**: Borrador validado para planificación.

**Input**: Solicitud REP-04: selección de columnas, exportación a Excel de todas las filas del resultado y ajuste del ancho de las tres consultas del menú Consultas.

**Fuentes**: solicitud del responsable; [REP-01](../REP-01/spec.md), [REP-02](../REP-02/spec.md) y [REP-03](../REP-03/spec.md); [CON-04, CON-05–CON-08 y OTR-05](../../../docs/insumos/reglas-negocio-y-decisiones-tecnicas.md); [convenciones](../../../docs/insumos/convenciones-de-desarrollo.md) y sistema visual del Hub.

## Clarifications

### Session 2026-12-30

- Aclaración posterior: no se requiere una instantánea global coherente durante la consulta o la exportación; los negocios, asociaciones y permisos pueden cambiar mientras se procesan. Se permiten bloqueos breves de lectura sobre datos confirmados, sin bloqueos globales ni una transacción serializable global. No agregar complejidad ni cambiar la configuración de la base de datos para esta función. Se conservan las verificaciones de acceso habituales.

- Q: ¿Qué datos almacenados localmente en el Hub deben estar disponibles como columnas adicionales en las consultas de estudiantes? → A: Todos los campos del estudiante y de su negocio asociado; los resultados y actividades permanecen limitados a las columnas propias de cada consulta.
- Q: ¿Qué campos de identificación de HubSpot deben poder agregarse a las consultas de estudiantes? → A: Solo los campos de identificación de HubSpot que el Hub ya utiliza.
- Q: ¿Durante cuánto tiempo debe conservarse la selección de columnas de cada consulta? → A: Solo mientras la consulta esté abierta; al volver a abrirla se restablecen sus columnas predeterminadas.
- Q: Si una consulta muestra resultados parciales porque faltan datos necesarios para determinar todas las filas, ¿qué debe ocurrir al exportar? → A: Permitir exportar las filas disponibles, con una advertencia antes de descargar.
- Q: ¿Qué captura se exporta cuando una advertencia de parcialidad requiere continuar? → A: Se conservan filtros, orden y columnas fijados al pulsar Exportar; las filas corresponden a la nueva captura autorizada que genera el archivo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Exportar el resultado completo (Priority: P1)

Como persona autorizada, quiero exportar a Excel el resultado filtrado de cualquiera de las tres consultas para trabajar con todas sus filas y las columnas que elegí.

**Why this priority**: La exportación completa y fiel es el objetivo central de REP-04.

**Independent Test**: En cada consulta, preparar datos sintéticos en más de una página, filtrar, seleccionar columnas y comparar el archivo con el resultado completo autorizado.

**Acceptance Scenarios**:

1. **Given** 27 filas que cumplen los filtros y una página de 25, **When** se exporta desde cualquier página, **Then** el archivo Excel contiene las 27 filas elegibles exactamente una vez.
2. **Given** columnas visibles seleccionadas y otras ocultas, **When** se exporta, **Then** el archivo contiene solo las visibles, en el mismo orden, con encabezados y valores correspondientes a cada fila.
3. **Given** filtros activos y un orden aplicado en la lista, **When** se exporta, **Then** el archivo respeta esos filtros y ese orden para el resultado completo, independientemente de la página y su tamaño.
4. **Given** la consulta agregada de REP-02, **When** se exporta, **Then** se conservan sus filas y cantidades agregadas, sin identidad ni resultados individuales.
5. **Given** una consulta con resultado confirmado como vacío, **When** se muestra la acción de exportar, **Then** esta está deshabilitada y se indica que no hay resultados; una falla de consulta se informa como error. Si no hay filas confirmadas y el resultado es parcial, se permite exportar un archivo con encabezados tras la advertencia.
6. **Given** una consulta con resultados parciales porque faltan datos para determinar todas las filas, **When** se intenta exportar, **Then** se advierte antes de la descarga que el resultado es parcial y se permite exportar todas las filas disponibles autorizadas de la nueva captura que genera el archivo, conservando filtros, orden y columnas fijados al pulsar Exportar.
7. **Given** que falla la recuperación de las filas disponibles o no puede verificarse su autorización, **When** se intenta exportar, **Then** se informa el problema y no se entrega un archivo incompleto o con datos no autorizados.

### User Story 2 - Elegir columnas (Priority: P1)

Como persona autorizada, quiero agregar y quitar columnas para adaptar la información mostrada y exportada a mi tarea.

**Why this priority**: La selección determina tanto la vista como el contenido del archivo.

**Independent Test**: En cada consulta, abrir el selector, cambiar columnas y comprobar la tabla y la exportación; en las individuales, comprobar campos de identidad CRM y locales con datos sintéticos.

**Acceptance Scenarios**:

1. **Given** una consulta abierta por primera vez, **When** se muestran los resultados, **Then** aparecen inicialmente las columnas actuales definidas para esa consulta.
2. **Given** REP-01 o REP-03, **When** se abre el selector, **Then** están disponibles todos los campos autorizados que identifican al estudiante provenientes de HubSpot y que el Hub ya utiliza y todos los campos autorizados del estudiante y de su negocio asociado almacenados localmente en el Hub, además de las columnas propias de la consulta; actividades, resultados e historiales conservan los límites propios de cada consulta.
3. **Given** REP-02, **When** se personalizan columnas, **Then** solo se ofrecen las columnas pertinentes al resultado agregado, sin columnas individuales de estudiantes.
4. **Given** una columna disponible, **When** se agrega o quita, **Then** la tabla refleja el cambio y la próxima exportación utiliza la nueva selección sin cambiar los filtros ni la página actual.
5. **Given** una sola columna visible, **When** se intenta quitarla, **Then** se conserva al menos una columna visible y se comunica la restricción.
6. **Given** una selección de columnas modificada, **When** se cierra la consulta y se vuelve a abrir, **Then** se restablecen las columnas predeterminadas de esa consulta.

### User Story 3 - Aprovechar el ancho disponible (Priority: P2)

Como persona que consulta el Hub, quiero que la lista ocupe el ancho disponible como la lista de estudiantes para aprovechar la pantalla al cambiar columnas.

**Why this priority**: Facilita la lectura y mantiene una experiencia coherente entre consultas.

**Independent Test**: Abrir las tres consultas en escritorio y pantallas pequeñas, agregar y quitar columnas y observar dimensiones, lectura, navegación y exportación.

**Acceptance Scenarios**:

1. **Given** cualquiera de las tres consultas en escritorio, **When** se muestran resultados, **Then** la lista aprovecha el ancho disponible del área de contenido, como la lista de estudiantes.
2. **Given** columnas agregadas o quitadas, **When** cambia la selección, **Then** las columnas visibles ajustan su ancho para aprovechar el espacio disponible sin impedir su lectura.
3. **Given** una pantalla pequeña o demasiadas columnas para el ancho disponible, **When** se consulta la lista, **Then** se mantiene la legibilidad y el desplazamiento horizontal queda localizado en la tabla, sin desbordar la página.
4. **Given** las tres consultas, **When** se usan el selector y la exportación, **Then** sus etiquetas, ubicación, apariencia, estados y comportamiento son coherentes, siguen el sistema visual y admiten teclado y foco visible.

### Edge Cases

- Valores ausentes se representan como ausentes; cero y falso no se convierten en vacíos. Los formatos deben preservar el significado de identificaciones, fechas y otros valores visibles.
- Datos parciales, desactualizados o no disponibles se distinguen conforme a la consulta y la política de caché vigente. Si no puede determinarse el conjunto completo elegible, se advierte antes de descargar y se permite exportar todas las filas disponibles autorizadas; una falla al recuperar esas filas no se presenta como exportación exitosa.
- Los datos y permisos pueden cambiar durante la preparación; no se requiere que todo el resultado corresponda a una única instantánea. Se aplican las verificaciones de acceso habituales.
- Si falla la generación o descarga, se informa el error sin presentar un archivo truncado como exitoso y se conserva la selección de filtros y columnas.
- Las filas de REP-03 con el mismo estudiante y actividades diferentes, o negocios distintos de un contacto, se mantienen separadas; REP-02 conserva sus filas con conteos cero según sus reglas.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El Hub DEBE ofrecer selección de columnas y exportación real a Excel (.xlsx) en REP-01, REP-02 y REP-03, con controles visual y funcionalmente consistentes.
- **FR-002**: Cada consulta DEBE iniciar con sus columnas actuales y permitir agregar y quitar las columnas disponibles; debe conservarse al menos una columna visible. La selección se conserva mientras la consulta permanezca abierta y, al cerrarla y volver a abrirla, se restablecen las columnas predeterminadas.
- **FR-003**: En las consultas individuales REP-01 y REP-03 DEBEN poder seleccionarse todos los campos autorizados que identifican al estudiante en HubSpot y que el Hub ya utiliza, y todos los campos autorizados del estudiante y de su negocio asociado almacenados localmente en el Hub, además de las columnas propias de cada consulta. Los campos de actividades, resultados e historiales se limitan a los que la consulta ya permite. Los campos se distinguen por su significado y origen cuando sea necesario.
- **FR-004**: REP-02 DEBE mantener su carácter agregado: solo admite columnas de su resultado agregado y no expone identidades, calificaciones ni resultados individuales de estudiantes.
- **FR-005**: El archivo DEBE contener exactamente las columnas visibles en el momento de iniciar la exportación, en su orden y con encabezados comprensibles; debe conservar los valores y el significado de cada dato.
- **FR-006**: El archivo DEBE contener todas las filas elegibles del resultado de la consulta, una vez cada una, aplicando los filtros y orden fijados al pulsar Exportar; cuando la consulta sea parcial, incluye todas las filas disponibles autorizadas de la nueva captura que genera el archivo, conforme a FR-008. La página o cantidad de filas por página no limita el resultado. Cada consulta conserva sus reglas de población, agrupación y cálculo.
- **FR-007**: La exportación DEBE respetar la sesión y las autorizaciones vigentes por acción, registro y dato; no DEBE exponer filas o columnas no autorizadas, incluso si se solicita el archivo directamente. No amplía el acceso al historial ni a datos que la consulta no permite ver.
- **FR-008**: Si el resultado está vacío de forma confirmada, DEBE indicarse y deshabilitarse la exportación. Si la consulta muestra resultados parciales por datos insuficientes para determinar todas las filas, DEBE advertirse antes de la descarga y permitirse exportar todas las filas disponibles autorizadas. Si falla la recuperación de esas filas o no puede verificarse su autorización, DEBE informarse el problema y no entregarse un archivo incompleto o con datos no autorizados. Los datos ausentes o desactualizados se identifican de acuerdo con las reglas vigentes.
- **FR-009**: La selección de columnas DEBE reflejarse en la lista sin alterar filtros ni página; el cambio debe aplicarse a la siguiente exportación. Una falla de generación o descarga debe informarse y permitir reintentar sin perder la selección.
- **FR-010**: La lista DEBE ocupar el ancho disponible del área de contenido como la lista de estudiantes y reajustar las columnas visibles al agregar o quitar columnas. Si no caben de forma legible, el desplazamiento horizontal debe limitarse a la tabla.
- **FR-011**: Los controles y la tabla DEBEN ser utilizables con teclado, foco visible y etiquetas comprensibles, y adaptarse a escritorio, tabletas y móviles conforme al sistema visual vigente.
- **FR-012**: La consulta y la exportación DEBEN usar lecturas de datos confirmados con bloqueos de lectura breves, sin bloqueos globales ni cambios en la configuración de la base de datos. DEBEN ser de solo lectura para los datos de negocio; las lecturas de contacto y negocio respetan la política vigente de caché y frescura. Esta funcionalidad no cambia filtros, cálculos, acceso a historial ni reglas de negocio de las consultas.

### Key Entities *(include if feature involves data)*

- **Consulta y resultado**: conjunto de filas autorizadas que cumplen las reglas y filtros de REP-01, REP-02 o REP-03, con su orden vigente.
- **Columna**: dato disponible para una consulta, su etiqueta, origen, autorización y estado visible u oculto.
- **Estudiante y negocio**: contacto de HubSpot y negocio asociado, entidades distintas con datos de identidad y datos locales; una persona puede aparecer en varias filas elegibles.
- **Archivo exportado**: representación en Excel de las filas autorizadas de la captura que genera el archivo y las columnas visibles al pulsar Exportar; si la consulta es parcial, incluye todas las filas disponibles autorizadas.

## Chequeo de constitución *(obligatorio)*

**Versión de la constitución revisada**: 4.3.0.

| Tema | Aplicación a esta feature y referencias |
|------|------------------------------------------|
| Alcance y trazabilidad | REP-04 y solicitud del responsable; CON-08 aclara que CON-04 y OTR-05 describen el prototipo. Tres consultas REP-01–REP-03; buzones fuera de alcance (FR-001–FR-006). |
| Datos y reglas de negocio | Cada consulta conserva población, filas, cálculos y distinción de contacto y negocio; REP-02 permanece agregada (FR-003–FR-006 y FR-012). |
| Seguridad, permisos y privacidad | Solo datos y filas autorizados; las autorizaciones se comprueban también para descargar y no se concede acceso al historial (FR-007–FR-008). |
| Arquitectura y límites | El acceso a datos conserva los límites y autorizaciones vigentes; el diseño del intercambio y la generación se define en el plan (FR-007 y FR-012). |
| HubSpot, IA y efectos externos | La identidad CRM se consulta bajo la política de caché; no se modifica HubSpot ni se introduce IA (FR-003 y FR-012). |
| Interfaz y accesibilidad | Sistema visual del Hub y lista de estudiantes como referencia; ancho adaptable, tabla desplazable localmente y teclado (FR-010–FR-011). |
| Pruebas unitarias y documentación | Verificar selección, permisos, fidelidad, filtros, paginación, errores y límites con datos sintéticos; mantener decisiones y documentación al día. |

## Decisiones pendientes *(obligatorio)*

| ID y fuente | Decisión o conflicto | Responsable | Impacto | Trabajo bloqueado y trabajo que puede avanzar | Estado / resolución |
|-------------|----------------------|-------------|---------|-----------------------------------------------|---------------------|
| REP04-D01; FR-003 | Campos existentes del estudiante y negocio en el Hub y campos de identidad ya recibidos de HubSpot. | Responsable del producto. | Selección y exportación usando los accesos existentes. | No agregar propiedades ni fuentes nuevas de HubSpot. | Confirmado expresamente por el responsable; implementado para las fuentes disponibles. |
| RUT06-D03 / PRO-16; [REP-01](../REP-01/spec.md) | Conciliación de las reglas de aprobación y campos de sincronización entre consumidores. | Equipos de seguimiento y reportes y responsable funcional, según REP-01. | Fidelidad de indicadores de avance exportados. | La selección y exportación genérica pueden planificarse; validar integración afectada antes de habilitar datos reales. | Pendiente según REP-01 y RUT-06. |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En cada una de las tres consultas, una prueba con 27 filas y páginas de 25 produce un archivo con las 27 filas elegibles, sin duplicados ni omisiones, desde cualquiera de las dos páginas.
- **SC-002**: En el 100 % de los casos probados, columnas, orden, encabezados y filtros del archivo corresponden a la selección fijada al pulsar Exportar, y los valores y filas corresponden a la captura autorizada que genera el archivo, incluida la nueva captura tras continuar una advertencia de parcialidad.
- **SC-003**: En el 100 % de las pruebas con datos y permisos sintéticos, filas y campos no autorizados no aparecen en pantalla ni en el archivo; REP-02 no revela identidades ni resultados individuales.
- **SC-004**: En las tres consultas, al agregar o quitar columnas en escritorio, la tabla aprovecha el ancho disponible; en una pantalla estrecha los controles permanecen utilizables y no aparece desplazamiento horizontal de la página.
- **SC-005**: Al menos 9 de cada 10 participantes en una prueba de uso pueden seleccionar una columna y exportar el resultado completo en menos de 2 minutos al primer intento.
- **SC-006**: En todos los casos probados de resultados vacíos, fallas y resultados parciales se presenta el estado correspondiente; los resultados parciales se advierten antes de descargar y contienen todas las filas disponibles autorizadas, y una falla al recuperarlas no produce una descarga exitosa.

## Assumptions

- Se reutilizan los permisos y la política de caché existentes; no se crea un permiso nuevo.
- La selección inicial es la actual de cada consulta; al cerrar y volver a abrir la consulta se restablecen sus columnas predeterminadas. Mientras la vista permanece abierta, cambiar columnas no modifica filtros ni página.
- La exportación fija filtros, orden y columnas al pulsar Exportar; si se continúa tras una advertencia de parcialidad, las filas proceden de la nueva captura autorizada que genera el archivo. No modifica la información del Hub ni realiza envíos a HubSpot.
- Los campos locales solicitados comprenden los atributos del estudiante y su negocio asociado; actividades, resultados e historiales conservan los límites de cada consulta. Los campos de identidad CRM se limitan a los que el Hub ya utiliza; estos y los campos locales están sujetos a autorización y validación de fuentes.
- REP-01, REP-02 y REP-03 aportan sus propias reglas y disponibilidad; REP-04 no redefine sus poblaciones ni cálculos.
