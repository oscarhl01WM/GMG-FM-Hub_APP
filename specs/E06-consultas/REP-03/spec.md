# Feature Specification: REP-03 — Consulta de resultados por estudiante y actividad

**Feature Branch**: `OH_REP-03_Consulta_resultados_estudiante`  
**Created**: 2026-12-30  
**Status**: Borrador validado para planificación.  
**Input**: REP-03. Crear en «Consultas» una consulta que tome como base visual la pantalla existente de seguimiento de actividades, sin su funcionalidad operativa.

**Fuentes**: solicitud del responsable; backlog ajustado REP-03 y REP-03-AC01–AC04; alcance funcional §8.3, según trazabilidad del backlog; [reglas CON-07 y CON-09, SEG-02 y SEG-03](../../../docs/insumos/reglas-negocio-y-decisiones-tecnicas.md); [SEG-01/SEG-02](../../E05-seguimiento/SEG-01/spec.md); pantalla existente de seguimiento de actividades. La exportación corresponde a REP-04.

**Aclaraciones del responsable (2026-12-30)**: El período es el de permanencia del negocio; la consulta incluye negocios activos e históricos y excluye actividades retiradas.

## Clarifications

### Session 2026-12-30

- Q: ¿Qué ruta debe mostrar la consulta para cada actividad de un estudiante? → A: La ruta vigente del negocio al momento de la consulta, aunque la actividad no esté vinculada a ella; si no tiene ruta vigente, mostrar «Sin ruta».
- Q: ¿Cómo debe distinguir la consulta dos negocios del mismo estudiante que tienen la misma actividad? → A: Mostrar el período de permanencia y el estado del negocio en cada fila.
- Q: Al abrir la consulta, ¿qué estados de negocio deben mostrarse inicialmente? → A: Solo activos inicialmente; el filtro permite consultar los demás estados y todos los estados.
- Q: ¿Qué ocurre si dos coordinaciones tienen el mismo nombre en el filtro? → A: Se muestran y pueden seleccionarse ambas aunque sus etiquetas sean idénticas; cada opción conserva su identidad y filtra únicamente los registros de esa coordinación.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consultar resultados individuales (Priority: P1)

Como persona autorizada de coordinación, quiero consultar las actividades y resultados de cada estudiante para identificar sus datos registrados y faltantes sin modificar el seguimiento.

**Why this priority**: La consulta individual y de solo lectura es el propósito central de REP-03.

**Independent Test**: Con datos sintéticos de varios estudiantes, actividades y tipos, abrir la opción desde «Consultas» y contrastar filas y valores con las asignaciones y resultados autorizados.

**Acceptance Scenarios**:

1. **Given** una persona autorizada con sesión activa, **When** selecciona «Resultados por estudiante y actividad» en «Consultas», **Then** accede a la nueva consulta con una presentación visual basada en seguimiento de actividades.
2. **Given** un negocio con varias actividades asignadas, **When** se muestran sus resultados, **Then** aparece una fila por negocio y actividad vigente elegible, tanto de negocios activos como históricos, y el mismo estudiante puede aparecer en varias filas; dos negocios asociados al mismo contacto no se fusionan.
3. **Given** un estudiante con actividades en negocios de períodos o estados diferentes, **When** se consultan sus filas, **Then** cada fila muestra el período de permanencia y el estado correspondientes a su propio negocio.
4. **Given** actividades de distintos tipos, **When** se muestran resultados y campos especiales, **Then** se presentan solo los campos aplicables a la configuración conservada de cada actividad y los valores registrados para esa asignación. [REP-03-AC02]
5. **Given** un resultado sin valor, **When** se muestra, **Then** se identifica como dato ausente, sin convertirlo a cero, negativo o aprobado. El valor cero y la respuesta negativa explícita se distinguen de un dato ausente.
6. **Given** una consulta abierta, **When** la persona revisa sus filas, **Then** no se ofrece selección operativa, edición, corrección, guardado, retiro, actualización masiva ni envío a HubSpot; consultar no modifica datos de negocio; el mantenimiento técnico de la caché sigue su política vigente.
7. **Given** todas las actividades de una ruta, **When** se consulta el resultado, **Then** no se calcula una calificación global de ruta. [REP-03-AC04]

### User Story 2 - Distinguir captura de aprobación (Priority: P1)

Como persona autorizada, quiero distinguir los datos requeridos faltantes de la evaluación académica para interpretar correctamente cada resultado.

**Why this priority**: Una captura completa no demuestra aprobación y una captura incompleta no equivale a reprobación.

**Independent Test**: Consultar actividades sintéticas aprobadas, reprobadas y pendientes con campos requeridos presentes y ausentes y comparar los indicadores con sus datos y reglas vigentes.

**Acceptance Scenarios**:

1. **Given** uno o más campos requeridos de captura sin valor, **When** se consulta la fila, **Then** la completitud identifica que faltan datos sin declarar por ello aprobación ni reprobación. [REP-03-AC03]
2. **Given** todos los campos requeridos presentes pero un criterio reprobado, **When** se consulta la fila, **Then** la captura completa no se presenta como aprobación académica.
3. **Given** un criterio aprobado y un campo requerido faltante, **When** se consulta la fila, **Then** se distingue la evaluación del criterio de la captura incompleta y no se presenta la actividad como completada.

### User Story 3 - Acotar y recorrer resultados (Priority: P2)

Como persona autorizada, quiero combinar filtros y recorrer las filas para encontrar resultados pertinentes.

**Why this priority**: Los filtros permiten usar la consulta con poblaciones y actividades extensas.

**Independent Test**: Usar datos sintéticos de varias rutas, actividades y coordinaciones; aplicar los filtros por separado y combinados, recorrer las páginas y contrastar con los datos de origen.

**Acceptance Scenarios**:

1. **Given** filtros de ruta, actividad y coordinación seleccionados, **When** se consulta, **Then** cada fila satisface simultáneamente los filtros aplicados. [REP-03-AC01]
2. **Given** negocios activos e históricos con distintos períodos de permanencia y actividades vigentes o retiradas, **When** se selecciona un período junto a otros filtros, **Then** se muestran únicamente actividades vigentes de negocios cuyo período de permanencia coincide con el seleccionado, y que satisfacen los demás filtros. [REP-03-AC01]
3. **Given** negocios activos e históricos autorizados, **When** se abre la consulta, **Then** se muestran inicialmente solo los activos; la persona puede seleccionar un estado histórico o todos los estados mediante el filtro de estado del negocio. Al limpiar los filtros se restablece «Activo».
4. **Given** un negocio con una ruta vigente y una actividad vinculada a otra ruta o sin vínculo, **When** se consulta o se filtra por ruta, **Then** se usa la ruta vigente del negocio; si el negocio cambia de ruta, las consultas posteriores reflejan el cambio. Si no tiene ruta vigente se muestra «Sin ruta».
5. **Given** filtros sin coincidencias, **When** termina la consulta, **Then** se informa que no hay resultados; una falla de recuperación se comunica como error y no como ausencia de resultados.
6. **Given** múltiples páginas, **When** la persona cambia de página o selecciona 10, 25 o 50 filas, **Then** se conservan los filtros y se muestran las filas correspondientes; el tamaño inicial es 25.
7. **Given** dos coordinaciones autorizadas con el mismo nombre, **When** se abre el filtro, **Then** se muestran ambas opciones seleccionables aunque sus etiquetas sean iguales; al elegir cada una, solo aparecen los registros de esa coordinación que cumplen los demás filtros. «Todas» incluye ambas.

### User Story 4 - Proteger datos individuales (Priority: P1)

Como responsable de la información, quiero que únicamente se muestren datos autorizados para proteger los resultados personales.

**Why this priority**: Los resultados y la identidad son datos individuales que requieren protección desde el primer acceso.

**Independent Test**: Consultar con sesiones y permisos sintéticos distintos, incluidos registros fuera del ámbito permitido, y verificar que no se devuelven datos no autorizados.

**Acceptance Scenarios**:

1. **Given** una cuenta desactivada o sin sesión válida, **When** intenta acceder, **Then** se rechaza la solicitud.
2. **Given** una persona sin permiso para la consulta o para un registro, **When** solicita los resultados, **Then** se deniega la consulta o se excluye el registro conforme a las autorizaciones vigentes; ocultar la opción no sustituye el control.
3. **Given** datos individuales de resultados, **When** se consultan, **Then** solo se presentan los datos necesarios y autorizados para la finalidad del reporte; consultar no habilita acceso al historial de calificaciones.

### Edge Cases

- Si no hay resultado guardado o un campo obligatorio está vacío, se muestra como faltante. Cero y falso explícitos son valores; texto vacío o solo espacios y selección múltiple vacía son ausencias según SEG-01/SEG-02.
- Si dos coordinaciones tienen el mismo nombre, se muestran las dos opciones con la misma etiqueta; se conserva su identidad individual y la selección de una no incluye la otra. La decisión transversal SEG03-PROJ-01 sobre desambiguación visual de otras pantallas sigue pendiente.
- Si dos negocios de un mismo estudiante comparten período y estado, ambas filas conservan sus datos propios; esos dos atributos por sí solos pueden no distinguirlos visualmente.
- La columna y el filtro de ruta usan la ruta vigente del negocio, no el vínculo individual de la actividad. Si el negocio no tiene ruta vigente, se muestra «Sin ruta»; si no se puede recuperar ese dato, se indica que no está disponible.
- Se incluyen negocios históricos y activos según el filtro de estado, inicialmente «Activo»; se excluyen las asignaciones retiradas, aunque conserven resultados. Las actividades vigentes de negocios históricos permanecen en solo lectura.
- Al faltar datos de origen o haber información parcial, se informa su indisponibilidad o carácter parcial; no se inventan resultados ni se presenta un conjunto incompleto como completo.
- Si deja de existir una página por cambios en los datos o filtros, se vuelve a una página válida conservando los filtros y se informa cuando corresponda.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El Hub DEBE ofrecer «Resultados por estudiante y actividad» dentro del menú «Consultas» a las personas autorizadas.
- **FR-002**: La consulta DEBE presentar una fila por negocio y actividad elegible, conservando la identidad del negocio y su contacto sin fusionar negocios distintos. Incluye negocios activos e históricos y exclusivamente asignaciones vigentes; excluye las retiradas aunque conserven resultados.
- **FR-003**: La fila DEBE mostrar estudiante, identificación, período de permanencia y estado del negocio, coordinación, actividad, estado de la actividad, ruta, resultado y campos especiales pertinentes, con la organización visual de la pantalla existente de seguimiento como referencia. La columna Ruta muestra la ruta vigente del negocio, independientemente del vínculo de la actividad; si no tiene ruta vigente muestra «Sin ruta» y si el dato no está disponible lo indica. El estado, cuando se muestre, DEBE mantener su significado vigente y distinguirse de la completitud de captura.
- **FR-004**: La consulta DEBE mostrar los resultados y campos correspondientes al tipo y configuración conservada de la asignación, incluyendo módulos cuando apliquen; DEBE mostrar los valores vigentes sin inventar valores o mostrar campos de tipos ajenos.
- **FR-005**: La consulta DEBE indicar si faltan datos requeridos para captura, de acuerdo con la configuración efectiva de la asignación, independientemente de la evaluación del criterio. La ausencia no implica aprobación ni reprobación.
- **FR-006**: La actividad solo puede mostrarse como completada cuando su criterio esté aprobado y todos los campos requeridos estén presentes; la captura completa por sí sola no constituye aprobación. No se calcula nota global de ruta.
- **FR-007**: La consulta DEBE permitir combinar filtros de ruta, actividad y coordinación mediante intersección y limpiar los filtros. El filtro de estado del negocio inicia en «Activo» y permite seleccionar un estado histórico o todos los estados; al limpiar los filtros vuelve a «Activo». Las coordinaciones homónimas DEBEN aparecer como opciones seleccionables separadas con su misma etiqueta, y cada selección DEBE filtrar por la identidad de esa coordinación, no por el texto mostrado. El filtro de ruta usa la ruta vigente del negocio, igual que la columna. DEBE permitir filtrar además por período de permanencia del negocio; el período se combina con los demás filtros por intersección.
- **FR-008**: La consulta DEBE permitir recorrer resultados paginados, con 25 filas por defecto y opciones de 10, 25 y 50, conservando los filtros al navegar.
- **FR-009**: La consulta DEBE ser de solo lectura: no permite selección operativa ni modificar asignaciones, resultados u otros datos de negocio, ni realizar correcciones, guardado, retiro, acciones masivas o envíos a HubSpot. Las lecturas pueden programar y ejecutar los refrescos y escrituras técnicas de la caché conforme a su política vigente; el refresco usa únicamente las lecturas externas autorizadas.
- **FR-010**: El acceso DEBE requerir sesión y autorización vigentes, verificar permisos por consulta y registro y excluir los datos que la persona no esté autorizada a ver. El acceso al historial de calificaciones se rige por sus permisos existentes y no se concede por esta consulta.
- **FR-011**: El Hub DEBE diferenciar resultados vacíos, carga, error y datos parciales; los datos ausentes deben mostrarse como tales y no como cero, falso o una evaluación.
- **FR-012**: La consulta DEBE respetar el ámbito SoyCambio y las reglas de identidad, frescura y autorización vigentes. La exportación a Excel pertenece a REP-04 y no se incluye aquí.

### Key Entities *(include if feature involves data)*

- **Negocio y estudiante**: negocio del programa y contacto asociado; sus identidades son distintas y un contacto puede tener negocios históricos. Cada fila muestra el período de permanencia y estado de su propio negocio.
- **Asignación de actividad**: vincula una actividad y su configuración conservada a un negocio; puede tener ruta o no y tener estado vigente o retirado.
- **Resultado**: valores actuales, criterio y campos de captura de una asignación; sus revisiones históricas son distintas de los valores consultados.
- **Coordinación y ruta**: atributos de contexto y filtros sujetos a las reglas y autorizaciones vigentes; ruta es la ruta vigente del negocio al consultar, independientemente del vínculo de la actividad.
- **Período**: período de permanencia del negocio, usado para acotar la consulta de negocios activos e históricos.

## Chequeo de constitución *(obligatorio)*

**Versión de la constitución revisada**: 4.3.0.

| Tema | Aplicación a esta feature y referencias |
|------|------------------------------------------|
| Alcance y trazabilidad | REP-03 y AC01–AC04, CON-07 y CON-09; REP-04 es separada. REP03-D01 registra la decisión temporal e histórica aprobada por el responsable. |
| Datos y reglas de negocio | Un negocio no se confunde con su contacto; campos y criterio corresponden a la configuración conservada; captura y aprobación son distintas (FR-002–FR-006). |
| Seguridad, permisos y privacidad | Sesión activa y autorización por acción y registro; mínima información y controles vigentes de historial (FR-010–FR-012). |
| Arquitectura y límites | Consulta de solo lectura y uso de fuentes vigentes; detalles técnicos se reservan para el plan (FR-009 y FR-012). |
| HubSpot, IA y efectos externos | Las lecturas de contacto y negocio siguen la política de caché vigente; no se modifica CRM ni hay uso de IA o efectos externos (FR-009 y FR-012). |
| Interfaz y accesibilidad | Referencia visual de seguimiento, menú Consultas, etiquetas comprensibles, navegación accesible y adaptación al tamaño de pantalla (FR-001, FR-003 y FR-008). |
| Pruebas unitarias y documentación | Las reglas de filtros, autorización, datos faltantes y completitud se verificarán con datos sintéticos; documentación y decisiones se mantendrán actualizadas. |

## Decisiones pendientes *(obligatorio)*

| ID y fuente | Decisión o conflicto | Responsable | Impacto | Trabajo bloqueado y trabajo que puede avanzar | Estado / resolución |
|-------------|----------------------|-------------|---------|-----------------------------------------------|---------------------|
| REP03-D01; CON-09, REP-03-AC01 y alcance §8.3 | Definición del período y población histórica; las rutas no tienen período. | Responsable funcional | Define población y filtro temporal; FR-002 y FR-007. | Decisión resuelta para la planificación de la consulta. | Resuelta el 2026-12-30: usar período de permanencia del negocio, incluir negocios activos e históricos y excluir actividades retiradas, por decisión del responsable en esta conversación. |
| REP03-D02; SEG03-PROJ-01 y aclaración del responsable | Tratamiento de coordinaciones con el mismo nombre en REP-03. | Responsable funcional | Evita agrupar coordinaciones distintas o inferir su identidad por el nombre; afecta FR-007. | REP-03 muestra ambas opciones con la misma etiqueta y filtra cada identidad por separado; no bloquea otros filtros. | Resuelta para REP-03 el 2026-12-30 por decisión del responsable. La desambiguación visual transversal para otras pantallas sigue pendiente. |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En una prueba con al menos 10 asignaciones sintéticas de distintos estudiantes y tipos, el 100 % de las filas autorizadas elegibles muestra la identidad y valores correctos, sin fusionar negocios.
- **SC-002**: En todos los casos de prueba de campos faltantes, cero, respuesta negativa, captura completa y criterio reprobado, la consulta distingue correctamente ausencia, completitud y evaluación.
- **SC-003**: Al menos 9 de cada 10 personas participantes pueden localizar una actividad específica con los filtros disponibles en menos de 2 minutos al primer intento.
- **SC-004**: El 100 % de los intentos de consulta sin autorización o de acceso a registros fuera del ámbito permitido se rechaza o excluye; el 100 % de las consultas de prueba deja intactos los datos de negocio, aunque puedan programarse los refrescos técnicos de caché permitidos.
- **SC-005**: En al menos 95 % de las consultas de prueba con hasta 1.000 filas elegibles, la primera página visible aparece en menos de 5 segundos, en condiciones de prueba acordadas.

## Assumptions

- Se reutilizan la autenticación y las autorizaciones vigentes; no se crea un permiso adicional por esta especificación.
- Se incluyen asignaciones vigentes de negocios activos e históricos; una asignación retirada no aparece aunque conserve resultados.
- Los filtros y la navegación son operaciones de consulta, no funcionalidades operativas de seguimiento. La apariencia toma como referencia la pantalla existente sin copiar sus controles de edición o selección.
- SEG-01/SEG-02 aportan resultados y criterios; su disponibilidad condiciona las partes correspondientes de la consulta. La exportación real se trata en REP-04.
