# Feature Specification: RUT-01 — Catálogo local de actividades existentes

> **Decisión posterior TIP-02:** Las reglas de criterio exclusivo, plantillas, Compañía y captura requerida están actualizadas en [TIP-02](../TIP-02/spec.md). Este documento conserva la trazabilidad de su entrega original.

**Feature Branch**: `OH_RUT-01_Catalogo_actividades`

**Created**: 2026-12-24

**Status**: Borrador para planificación; decisiones puntuales pendientes

**Input**: Historia RUT-01 del backlog ajustado y respuestas del responsable del 2026-12-24.

## Clarifications

### Session 2026-12-24

- Q: ¿Qué debe pasar cuando una actividad se oculta en HubSpot o deja de aparecer en una respuesta válida al actualizar el catálogo? → A: Ocultar de nuevas selecciones las actividades marcadas como ocultas o ausentes de una respuesta válida; conservar su configuración e historial y volver a ofrecerlas si reaparecen activas. Una respuesta válida pero incompleta podría ocultarlas temporalmente.

- Q: ¿Qué tipos de campos propios debe poder configurar una persona autorizada directamente en una actividad? → A: Texto, texto de varias líneas, selección única y selección múltiple.

- Q: ¿Qué criterios de aprobación debe permitir configurar RUT-01 para una actividad? → A: Nota mínima, asistencia, aprobado/reprobado y completitud de módulos.

- Q: Si se modifica una actividad que ya figura en una ruta, ¿qué configuración deben usar las nuevas asignaciones de esa ruta? → A: Usar la configuración actual de la actividad al hacer cada nueva asignación, conservando el historial de las asignaciones anteriores.

- Q: ¿Se debe permitir configurar y asignar una actividad existente si todavía no tiene definida su correspondencia para una futura escritura en HubSpot? → A: Sí; se permite configurar y asignar si se cumplen las demás reglas, incluidos los criterios efectivos de aprobación. Las escrituras en HubSpot permanecen deshabilitadas.

- Q: ¿Qué trazabilidad requiere el catálogo de actividades en RUT-01? → A: Solo usuario y fecha de creación y de última edición de cada actividad; los eventos de asignación y completitud se definirán en features posteriores. Se mantienen los controles de acceso y los eventos de seguridad generales aplicables.

- Q: ¿Los cambios de nombre o disponibilidad por sincronización actualizan el usuario y la fecha de última edición? → A: Sí, cualquier cambio de sincronización cuenta como edición.

- Q: ¿Quién puede acceder al catálogo RUT-01? → A: Solo SuperAdmin, desde el menú Administración; esta decisión sustituye la autorización de Coordinación indicada anteriormente para esta feature. La autorización se verifica también en el servidor.

### Aclaraciones del 2026-12-25

- Cada actividad utiliza el label de su opción de HubSpot como nombre; el valor interno de la opción se considera estable para reconocerla en sincronizaciones.
- Al crear la actividad durante la sincronización se copian los criterios, Compañía y las definiciones de propiedades especiales vigentes del tipo. Los resultados de cada estudiante se capturan en funcionalidades posteriores.
- Las propiedades heredadas pueden sobrescribirse localmente al editar la actividad. El refinamiento y la evaluación de criterios se abordan en historias posteriores.
- Mientras asignaciones aún no está implementada, se autoriza la edición. La funcionalidad futura de asignaciones debe incorporar, antes de habilitarse, la comprobación de asignaciones vigentes y un protocolo compartido que impida carreras con la edición.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consultar actividades existentes (Priority: P1)

Como SuperAdmin, quiero consultar las actividades existentes en un catálogo local para identificar las que requieren configuración, sin crear actividades en HubSpot.

**Why this priority**: El catálogo es el punto de entrada al mantenimiento y establece el origen de los datos.

**Independent Test**: Con tipos y opciones de prueba, actualizar y consultar el catálogo, comprobar sus actividades y revisar los estados vacío y de error.

**Acceptance Scenarios**:

1. **Given** un tipo configurado cuya propiedad principal de HubSpot contiene opciones, **When** se actualiza el catálogo, **Then** se incorpora una actividad por cada opción disponible y se muestra su nombre y tipo como datos de origen de solo lectura.
2. **Given** una opción ya incorporada, **When** se vuelve a actualizar el catálogo sin cambios en su identidad, **Then** se reconoce la actividad existente, no se duplica y se conserva su configuración local.
3. **Given** una opción cuyo nombre visible cambió sin cambiar su identidad, **When** se actualiza el catálogo, **Then** se muestra el nombre actualizado y se conserva su configuración local.
4. **Given** un tipo cuya propiedad principal no tiene opciones o un catálogo sin actividades, **When** se consulta el catálogo, **Then** no se inventan actividades y se comunica el estado vacío cuando corresponda.
5. **Given** una falla de consulta, **When** se intenta actualizar, **Then** se identifica el fallo, se conserva la información local anterior y no se presentan datos no verificados como nuevos.
6. **Given** una actividad marcada como oculta o ausente en una respuesta válida, **When** se actualiza el catálogo, **Then** deja de ofrecerse en nuevas selecciones y se conservan su configuración y su historial.
7. **Given** una actividad previamente oculta o ausente, **When** reaparece activa en una respuesta válida, **Then** vuelve a ofrecerse en nuevas selecciones conservando su configuración e historial.
8. **Given** una actividad existente, **When** la sincronización confirma un cambio de nombre o disponibilidad, **Then** se registran como última edición el usuario que inició la sincronización y la fecha del cambio. Una repetición sin cambios o una consulta fallida no modifica esos datos.
9. **Given** el catálogo, **When** se muestran sus columnas, **Then** Compañía no figura como columna y el contenido se presenta centrado en la página.

### User Story 2 - Configurar una actividad sin asignaciones vigentes (Priority: P1)

Como SuperAdmin, quiero modificar los criterios de aprobación de una actividad que no tenga asignaciones vigentes, para preparar su seguimiento sin cambiar los datos de HubSpot. Los campos propios y Compañía se abordan en la historia 3.

**Why this priority**: Es el valor principal de la historia RUT-01.

**Independent Test**: Abrir una actividad elegible, guardar un criterio admitido y volver a consultarlo; comprobar que los datos de origen permanecen iguales. La historia 3 prueba los campos propios y Compañía por separado.

**Acceptance Scenarios**:

1. **Given** una actividad sin asignaciones vigentes y una persona SuperAdmin autenticada, **When** edita y guarda configuración local válida, **Then** puede volver a consultarla.
2. **Given** una actividad con asignaciones históricas o referencias en rutas y sin asignaciones vigentes, **When** se guarda una configuración local válida, **Then** se permite la edición y se preserva el historial existente.
3. **Given** una actividad con una asignación vigente, **When** se intenta guardar un cambio local, **Then** se rechaza y se explica el motivo; la configuración anterior se conserva.
4. **Given** una actividad que recibe una asignación vigente después de abrir el formulario, **When** se intenta guardar, **Then** se verifica nuevamente la elegibilidad y se rechaza el cambio.
5. **Given** que se intenta modificar el nombre u otro dato proveniente de HubSpot, o que la persona carece de autorización, **When** se envía el cambio, **Then** se rechaza y no se modifica la actividad ni sus datos de última edición.
6. **Given** que el tipo tiene criterios predeterminados disponibles, **When** se crea la actividad por sincronización, **Then** esta recibe los criterios vigentes y puede sobrescribirlos localmente; cambios posteriores en el tipo no modifican los criterios ya conservados por la actividad.
7. **Given** una actividad elegible, **When** se configura un criterio de nota mínima, asistencia, aprobado/reprobado o completitud de módulos, **Then** se conserva el criterio configurado y puede consultarse posteriormente.
8. **Given** una actividad modificada que figura en una ruta, **When** se hace una nueva asignación de esa ruta, **Then** se usa la configuración actual de la actividad y se conserva el historial de asignaciones anteriores.
9. **Given** una actividad existente sin correspondencia para una futura escritura en HubSpot, **When** una persona SuperAdmin autorizada la configura, o una persona autorizada intenta asignarla, **Then** la ausencia de esa correspondencia no bloquea la operación; se siguen aplicando todas las demás reglas de configuración y asignación.

### User Story 3 - Configurar campos propios y Compañía (Priority: P2)

Como SuperAdmin, quiero distinguir los campos propios de la actividad y la configuración de Compañía, para mantener los datos locales separados de los que podrían sincronizarse en el futuro.

**Why this priority**: Evita confundir el seguimiento local con la integración y satisface los criterios específicos del backlog.

**Independent Test**: Configurar un campo propio y revisar Compañía con el valor predeterminado del tipo y una sobrescritura local; volver a consultar la configuración.

**Acceptance Scenarios**:

1. **Given** un campo especial definido directamente en una actividad, **When** se configura y se usa posteriormente en un resultado, **Then** su valor pertenece al seguimiento local y no se prepara para sincronización con HubSpot.
2. **Given** que el tipo de actividad tiene un valor predeterminado de Compañía, **When** la actividad usa ese valor o lo sobrescribe localmente, **Then** la configuración elegida se puede consultar sin modificar el tipo.
3. **Given** un campo propio de texto, texto de varias líneas, selección única o selección múltiple, **When** se guarda su configuración, **Then** el tipo se conserva y puede consultarse; en los campos de selección se conservan también las opciones configuradas.
4. **Given** que se modifica una configuración local, **When** se guarda, **Then** no se crea ni modifica ninguna actividad o propiedad en HubSpot.

### Edge Cases

- Una asignación histórica o una referencia a una ruta no bloquea la edición si no hay asignaciones vigentes. El cambio no debe borrar ni alterar el historial y los resultados existentes.
- Si la fuente externa falla o no está disponible, se informa el problema y se conserva la configuración local ya guardada.
- Una respuesta válida pero incompleta puede ocultar temporalmente actividades ausentes; una consulta fallida no debe tratarse como una respuesta válida vacía.
- La falta de correspondencia de escritura futura no bloquea la configuración ni la asignación de la actividad; se aplican las demás reglas, incluidos los criterios efectivos, y no se habilitan escrituras en HubSpot.
- Los datos de ejemplo no constituyen datos productivos. La actividad de ejemplo de ACT-03 requiere definición antes de incorporarla a un catálogo con datos reales.
- Una actividad sin criterios efectivos no es asignable; el detalle de asignación y la evaluación de resultados corresponden a otras historias.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El catálogo debe obtener actividades de las opciones de las propiedades principales de los tipos de actividad configurados. Debe permitir actualizar el catálogo con esas opciones y consultar las actividades resultantes. Una propiedad sin opciones no genera actividades.
- **FR-002**: Cada actividad debe conservar su asociación al tipo y al valor de la opción de origen. Una actualización debe reconocer la misma opción dentro de su tipo, evitar duplicados, actualizar su nombre visible y conservar su configuración local. Las actividades marcadas como ocultas o ausentes de una respuesta válida dejan de ofrecerse en nuevas selecciones; se conservan su configuración y su historial. Si reaparecen activas, vuelven a ofrecerse. Una consulta fallida no se trata como una respuesta válida.
- **FR-003**: Solo las personas SuperAdmin autenticadas pueden consultar el catálogo, actualizarlo y consultar la configuración de una actividad; el sistema debe comprobar la autorización en el servidor para cada operación.
- **FR-004**: El nombre y los demás datos provenientes de HubSpot deben mostrarse en modo de solo lectura y el sistema debe rechazar su modificación mediante las operaciones de esta feature.
- **FR-005**: Solo las personas SuperAdmin pueden guardar cambios en criterios de aprobación, campos especiales propios y configuración de Compañía de una actividad sin asignaciones vigentes. Se validan permisos y elegibilidad al guardar y se conserva la configuración anterior si se rechaza la operación.
- **FR-006**: Una actividad con al menos una asignación vigente no admite edición local. Mientras no exista la funcionalidad de asignaciones, el responsable autorizó editar; antes de habilitar asignaciones debe implementarse la comprobación y coordinación transaccional con la edición. Las asignaciones históricas y las referencias en rutas, por sí solas, no impiden editarla; sus resultados y el historial se conservan. Las nuevas asignaciones de rutas que contienen la actividad usan la configuración actual de la actividad al asignar.
- **FR-007**: La actividad permite configurar criterios de nota mínima, asistencia, aprobado/reprobado y completitud de módulos. Recibe los criterios predeterminados vigentes del tipo al crearse por sincronización, cuando existan, y permite sobrescribirlos localmente. Un cambio posterior en los valores predeterminados del tipo no altera los criterios ya conservados por la actividad. Se deben cumplir todos los criterios efectivos para la aprobación; su evaluación se implementa en la historia de resultados. Los valores y validaciones no confirmados quedan sujetos a P-07.
- **FR-008**: La configuración de Compañía puede usar el valor predeterminado del tipo o una sobrescritura local por actividad; se conserva el nombre interno que corresponda y no se modifica el tipo al sobrescribir.
- **FR-009**: Una actividad admite campos propios de texto, texto de varias líneas, selección única y selección múltiple; la configuración de cada campo de selección incluye sus opciones. Los campos definidos directamente en una actividad y sus futuros valores pertenecen al seguimiento local y no se preparan para sincronizar con HubSpot. La captura de resultados se implementa en su propia historia; las validaciones no confirmadas quedan sujetas a P-07.
- **FR-010**: El catálogo no muestra Compañía como columna, se presenta centrado y comunica estados vacíos, validaciones y errores comprensibles. Debe permitir filtrar por tipo de actividad y buscar por nombre. La configuración se abre en una página independiente y al guardar o cerrar se vuelve al catálogo.
- **FR-011**: La feature no crea ni modifica actividades o propiedades en HubSpot, ni habilita escrituras o sincronización de resultados.
- **FR-012**: Una actividad sin criterio efectivo no puede asignarse. La falta de correspondencia para una futura escritura en HubSpot no bloquea su configuración ni su asignación si se cumplen las demás reglas. Esta feature conserva su configuración; la operación de asignación y la evaluación de resultados pertenecen a historias posteriores.
- **FR-013**: La interfaz debe respetar el sistema visual del Hub, ser utilizable con teclado, comunicar estados sin depender solo del color y adaptarse a móvil, tableta y escritorio.
- **FR-014**: Al fallar una consulta externa o una validación, el sistema debe informar el problema sin perder la configuración local ya guardada ni presentar información no verificada como confirmada.
- **FR-015**: Cada actividad debe conservar el usuario y la fecha de su creación y de su última edición. Una edición local confirmada o un cambio confirmado de sincronización actualiza los datos de última edición con el usuario que realizó la operación y la fecha del cambio; una repetición sin cambios, una consulta fallida o un intento rechazado no los cambia. Esta feature no requiere un historial detallado de eventos del catálogo; los eventos de asignación y completitud se abordarán en sus features y los eventos de seguridad generales siguen sujetos a las reglas aplicables.

### Key Entities *(include if feature involves data)*

- **Actividad existente**: opción de la propiedad principal de un tipo configurado, identificada para este catálogo por su tipo y su valor de origen, con nombre y datos de origen de solo lectura; conserva usuario y fecha de creación y de última edición.
- **Configuración local de actividad**: criterios efectivos, campos especiales propios y configuración de Compañía asociados a una actividad.
- **Tipo de actividad**: clasificación existente con propiedad principal de HubSpot y posibles configuraciones predeterminadas; sus opciones dan origen a actividades.
- **Asignación de actividad**: vínculo con un negocio cuyo estado vigente determina si procede editar; su administración y resultados pertenecen a otras historias.

## Chequeo de constitución *(obligatorio)*

**Versión de la constitución revisada**: 4.0.0.

| Tema | Aplicación a esta feature y referencias |
|------|------------------------------------------|
| Alcance y trazabilidad | Backlog RUT-01 y criterios RUT-01-AC01–AC04; reglas ACT-01–ACT-07, TIP-02–TIP-03, TIP-07 y OTR-03. La regla RUT-01 sobre rutas es distinta de la historia RUT-01. RUT-02 del backlog aborda rutas; buzones quedan fuera. |
| Datos y reglas de negocio | FR-001–FR-009 preservan origen, solo lectura, separación de datos locales e historial. La identidad por tipo y valor es una suposición de trabajo que debe verificarse con CRM; el modelo conceptual es provisional. |
| Seguridad, permisos y privacidad | FR-003, FR-005 y FR-006 exigen autenticación y autorización por acción y actividad; FR-015 conserva usuario y fecha de creación y última edición. La decisión de limitar la trazabilidad del catálogo no elimina los eventos generales de seguridad aplicables; no se requieren datos personales reales para probar. |
| Arquitectura y límites | El acceso a datos y servicios se realiza por componentes autorizados conforme a la constitución; el diseño de contratos y almacenamiento corresponde al plan. |
| HubSpot, IA y efectos externos | FR-001 y FR-011 limitan el origen y prohíben escrituras; el acceso real requiere permisos y validación institucional. No se usa IA. |
| Interfaz y accesibilidad | FR-010 y FR-013 recogen ACT-04, ACT-06 y el sistema visual; no se muestran ayudas de simulación como comportamiento real. |
| Pruebas unitarias y documentación | Cubrir incorporación, repetición, permisos, edición, concurrencia, herencia, sobrescritura y fallos; actualizar decisiones y documentación afectada. |

## Decisiones pendientes *(obligatorio)*

| ID y fuente | Decisión o conflicto | Responsable | Impacto | Trabajo bloqueado y trabajo que puede avanzar | Estado / resolución |
|-------------|----------------------|-------------|---------|-----------------------------------------------|---------------------|
| TRAZA-CAT / decisión posterior del responsable y AUTH-02 FR-014 | El catálogo conserva solo usuario y fecha de creación y última edición; no requiere un historial detallado de eventos del catálogo. La trazabilidad de asignaciones y completitudes se definirá en otras features. | Responsable del producto | FR-015 y alcance de trazabilidad de RUT-01. | Diseñar y probar los cuatro datos; mantener los eventos generales de seguridad y los controles de acceso aplicables. | Confirmado en esta conversación; conciliar la delimitación con la documentación de AUTH-02. |
| TRAZA-SYNC / FR-015 | Los cambios confirmados de sincronización cuentan como edición y registran el usuario que inició la operación y la fecha; las repeticiones sin cambios y las consultas fallidas no modifican esos datos. | Responsable del producto | Atribución de cambios de origen. | Implementar y verificar junto con la reconciliación por tipo. | Confirmado en esta conversación. |
| CAT-01 / backlog RUT-01; TIP-01 RF-006 | El responsable eligió las opciones de las propiedades principales de los tipos configurados como origen de actividades. Se utiliza tipo y valor de opción como identidad de trabajo. | Responsable del producto | FR-001–FR-002. | La especificación y el diseño pueden avanzar; validar estabilidad e identidad con CRM antes de usar datos reales. | Origen confirmado en esta conversación; validación de identidad incluida en ACCESO-CRM. |
| CAT-02 / backlog RUT-01; ACT-02, ACT-05–ACT-07; TIP-02–TIP-03 | El responsable incluyó criterios de aprobación, campos propios y Compañía; los campos propios admiten texto, texto de varias líneas, selección única y selección múltiple, y los criterios admiten nota mínima, asistencia, aprobado/reprobado y completitud de módulos. | Responsable del producto | FR-005–FR-009. | El diseño puede avanzar; los valores y las validaciones sin confirmar siguen sujetos a P-07. | Alcance y tipos de campos confirmados en esta conversación. |
| PRO-10 / ACT-02 y revisión del prototipo | El responsable indicó que solo las asignaciones vigentes bloquean la edición; las históricas y las referencias en rutas no la bloquean. | Responsable del producto | FR-006 e historial. | Diseñar la preservación del historial y el uso de la configuración actual para nuevas asignaciones de rutas; no aplicar el bloqueo más amplio observado en el prototipo. La parte de PRO-10 relativa al estado de copias de rutas pertenece a RUT-02. | Resuelto para actividades en esta conversación. |
| CAT-03 / TIP-01 RF-017 y origen por opciones | Ocultar de nuevas selecciones las actividades explícitamente ocultas o ausentes de una respuesta válida; conservar configuración e historial y volver a ofrecerlas si reaparecen activas. Una respuesta válida incompleta puede ocultarlas temporalmente. | Responsable del producto | Actualización y disponibilidad de actividades. | Aplicar la regla a opciones principales; una consulta fallida conserva la información previa y no se interpreta como respuesta válida. | Resuelto en la sesión de aclaración del 2026-12-24. |
| P-07 / reglas SEG-08–SEG-09 y TIP-02–TIP-06 | Precisar valores y validaciones de criterios y campos propios que no estén ya confirmados. | Fundación Monge y Coordinación | FR-007 y FR-009. | Bloquea las configuraciones o validaciones no acordadas; diseño y reglas confirmadas pueden avanzar. | Pendiente; el responsable confirmó que aún no está definido. |
| INT-04 / alcance §3.1, ACT-01 y backlog D-03 | La falta de correspondencia para una futura escritura en HubSpot no bloquea la configuración ni la asignación local; siguen vigentes las demás reglas, incluidos los criterios efectivos. | Responsable del producto | FR-012 y comportamiento de asignación posterior. | Puede avanzar la configuración local; las escrituras siguen deshabilitadas y su habilitación requiere mapeo y autorización. | Resuelto en la sesión de aclaración del 2026-12-24. |
| ACT-03 / regla de actividad de ejemplo y constitución | Uso de un registro de muestra en un catálogo con datos reales. | Responsable del producto, propuesto | Datos de demostración. | No introducir el ejemplo como dato productivo sin decisión; usar datos sintéticos en pruebas. | Pendiente. |
| ACCESO-CRM / constitución y modelo §Decisiones pendientes | Validar por ambiente acceso, permisos, estabilidad de identidad por tipo y valor y condiciones institucionales de lectura. | TI y administración CRM | Lecturas e identificación reales. | Bloquea conexión y uso de datos reales sin validación; diseño y pruebas sintéticas pueden avanzar. | Pendiente. |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En el 100 % de los casos probados, cada opción presente de un tipo de prueba produce una sola actividad y al repetir la actualización conserva su configuración local.
- **SC-002**: En el 100 % de los casos probados, una persona SuperAdmin guarda y vuelve a consultar cambios válidos en criterios, campos propios y Compañía para actividades sin asignaciones vigentes, incluso con historial o referencias a rutas.
- **SC-003**: El 100 % de intentos probados de modificar datos de origen o editar una actividad con asignación vigente se rechaza y conserva los valores anteriores.
- **SC-004**: En el 100 % de los casos probados de uso predeterminado y sobrescritura de Compañía, se consulta el valor correcto y el catálogo no muestra una columna de Compañía.
- **SC-005**: En el 100 % de los casos probados, los campos propios quedan identificados como locales y no se preparan para sincronización; ninguna operación de esta feature escribe en HubSpot.
- **SC-006**: En una prueba con personas SuperAdmin autorizadas, al menos el 90 % localiza una actividad y guarda un cambio válido sin asistencia; registrar por separado fallos de disponibilidad del origen.
- **SC-007**: En el 100 % de los casos probados, una creación, una edición local válida y un cambio confirmado por sincronización conservan sus respectivos usuario y fecha; los intentos rechazados, fallos y repeticiones sin cambios mantienen los valores anteriores.

## Assumptions

- La autenticación del Hub y los tipos de actividad configurados estarán disponibles o se sustituirán por datos sintéticos en pruebas.
- Para reconocer una opción se usa provisionalmente la combinación del tipo configurado y el valor de origen; CRM debe validar su estabilidad antes del uso real.
- El alcance de esta historia es mantenimiento del catálogo local; la creación y asignación de rutas, el registro de resultados y la sincronización de resultados se cubren en otras historias.
- La configuración local y el historial existente se conservan ante errores; una respuesta válida incompleta puede ocultar temporalmente opciones ausentes (CAT-03).
- Las decisiones sin resolver bloquean solo los comportamientos afectados y no autorizan inferir reglas de producción.
