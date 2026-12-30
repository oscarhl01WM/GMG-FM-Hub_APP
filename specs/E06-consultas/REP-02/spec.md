# Feature Specification: REP-02 — Seguimiento agregado por actividad

**Feature Branch**: `OH_REP-02_Consulta_seguimiento_agregado`

**Created**: 2026-12-30

**Status**: Especificación aclarada; plan de implementación preparado.

**Input**: Planificar REP-02 mediante Spec Kit en una carpeta temporal y mostrarlo como opción del submenú «Consultas», preparado para incluir más reportes en el futuro; alcance tomado del backlog ajustado REP-02 y sus criterios AC01–AC03, el alcance funcional §8.2 y las reglas CON-02, CON-03, CON-06, CON-09 y PRO-19.

## Clarifications

### Session 2026-12-30

- Q: ¿Debe el reporte mostrar actividades de una ruta que tienen cero asignaciones vigentes para los filtros seleccionados? → A: Sí; mostrar también las actividades definidas en las rutas aunque ninguna asignación vigente cumpla los filtros, con las tres cantidades en cero.
- Q: ¿Qué versiones de ruta debe incluir el reporte al mostrar actividades con cero asignaciones? → A: Todas las versiones activas y las versiones inactivas que tengan asignaciones de ruta vigentes.
- Q: ¿Cómo debe mostrar el reporte una actividad que aparece en varias versiones de la misma ruta? → A: Combinar las versiones de una misma ruta en una sola fila por actividad y sumar sus cantidades.
- Q: ¿Qué nombre debe mostrar el reporte cuando las versiones combinadas de una misma ruta tienen nombres diferentes? → A: El nombre de la versión incluida con el número más alto, tanto en la tabla como en el filtro.
- Q: Si una versión de ruta está inactiva y sus únicas asignaciones vigentes pertenecen a negocios históricos, ¿debe aparecer en el reporte? → A: No; una versión inactiva aparece solo si tiene al menos una asignación de ruta vigente de un negocio activo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Comparar seguimiento de actividades (Priority: P1)

Como integrante autorizado del equipo gerencial, quiero comparar las cantidades asignadas, en curso y completadas para cada actividad y ruta o grupo sin vínculo con una ruta vigente, para localizar dónde se concentra el seguimiento pendiente.

**Why this priority**: Es el objetivo principal de REP-02.

**Independent Test**: Preparar asignaciones y resultados sintéticos para una misma ruta con actividades de cantidades distintas y una actividad directa; consultar y contrastar cada fila con los datos de origen y las reglas aprobadas.

**Acceptance Scenarios**:

1. **Given** actividades asociadas a una ruta, **When** se consulta el seguimiento, **Then** se muestra una fila por combinación de ruta y actividad con ruta, actividad, tipo y cantidades asignadas, en curso y completadas correspondientes a esa actividad.
2. **Given** una actividad asignada directamente o una actividad vigente desvinculada o complementaria sin vínculo con la ruta vigente, **When** aparece en la consulta, **Then** la columna Ruta indica «Sin ruta · directa» y sus cantidades corresponden a esa actividad dentro de ese grupo.
3. **Given** dos actividades de la misma ruta con conjuntos distintos de asignaciones o resultados, **When** se consulta el seguimiento, **Then** las cantidades se calculan para cada actividad y no se repiten automáticamente los conteos de la ruta.
4. **Given** la consulta agregada, **When** se visualizan sus resultados, **Then** no se muestran nombres de estudiantes, calificaciones individuales ni total general.
5. **Given** asignaciones vigentes de negocios activos con resultados aprobados completos, reprobados, incompletos y sin resultado, y asignaciones retiradas, **When** se consulta la actividad, **Then** las aprobadas completas cuentan como completadas, las otras vigentes como en curso y las retiradas no se cuentan.
6. **Given** negocios activos y negocios históricos, **When** se consulta el reporte, **Then** se consideran solo los activos.
7. **Given** una actividad vigente que se desvincula de la ruta o queda complementaria al reemplazarla, **When** se consulta el reporte, **Then** se cuenta en «Sin ruta · directa» y no en la ruta anterior ni en la vigente sin vínculo. Si después se vincula a una ruta vigente, se cuenta en la fila de esa ruta y deja de contarse en el grupo sin ruta.
8. **Given** una actividad definida en una ruta incluida en el reporte y ninguna asignación vigente que cumpla los filtros, **When** se consulta esa actividad, **Then** se muestra la fila con asignados, en curso y completados iguales a cero.
9. **Given** versiones de ruta activas, versiones inactivas con asignaciones de ruta vigentes de negocios activos y versiones inactivas sin asignaciones de ruta vigentes de negocios activos, **When** se consulta el reporte, **Then** se incluyen las dos primeras y se excluye la última, incluso si tiene asignaciones vigentes de negocios históricos.
10. **Given** una misma actividad presente en varias versiones incluidas de una misma ruta, **When** se consulta el reporte, **Then** aparece una sola fila por actividad y ruta que suma las cantidades de esas versiones, sin contar dos veces una misma asignación.
11. **Given** versiones incluidas de la misma ruta con nombres distintos, **When** se muestra la ruta en la tabla y en el filtro, **Then** se usa el nombre de la versión incluida con el número más alto.
12. **Given** una cuenta activa de Super admin o Coordinación, **When** abre el submenú «Consultas» y selecciona «Seguimiento agregado», **Then** accede a REP-02.

### User Story 2 - Acotar y recorrer la consulta (Priority: P2)

Como persona autorizada, quiero combinar filtros y recorrer los resultados para comparar el subconjunto pertinente.

**Why this priority**: Hace útil la comparación para los distintos ámbitos de gestión.

**Independent Test**: Usar un conjunto sintético con más de una ruta, tipo y coordinación, aplicar filtros individualmente y combinados y verificar que las páginas muestran solo filas correspondientes.

**Acceptance Scenarios**:

1. **Given** filtros de ruta, tipo de actividad y coordinación seleccionados, **When** se ejecuta la consulta, **Then** se muestran las actividades de rutas incluidas que cumplen los filtros de ruta y tipo, y las cantidades solo incorporan asignaciones que cumplen todos los filtros; pueden mostrarse filas con cantidades en cero.
2. **Given** una consulta sin actividades de ruta incluidas que cumplan los filtros de ruta y tipo ni asignaciones elegibles sin ruta, **When** se visualizan sus resultados, **Then** se informa que no hay resultados y no se presentan cantidades inventadas.
3. **Given** más de una página de resultados, **When** se navega entre páginas y se seleccionan tamaños de 10, 25 o 50 filas, **Then** se conservan los filtros y se muestran las filas correspondientes; inicialmente se ofrecen 25 filas por página.
4. **Given** negocios activos con distintos períodos de permanencia, **When** se selecciona un período, **Then** se incluyen solo los negocios cuyo período coincide con el seleccionado, en combinación con los demás filtros.
5. **Given** una página posterior que queda fuera de rango porque ya no hay filas, **When** se reciben cero páginas, **Then** la interfaz vuelve al estado de página 1 y muestra el vacío sin solicitar una página inválida ni repetir solicitudes.

### User Story 3 - Proteger la consulta (Priority: P1)

Como responsable de la información, quiero que solo se incluyan registros que la persona tenga autorizados, para que el reporte agregado respete los permisos y la privacidad.

**Why this priority**: La agregación no sustituye la autorización y debe protegerse desde la primera consulta.

**Independent Test**: Consultar con sesiones válidas y no válidas y datos sintéticos de diferentes ámbitos; comprobar la política aprobada antes de construir las cantidades.

**Acceptance Scenarios**:

1. **Given** una persona sin sesión válida o con cuenta desactivada, **When** solicita el reporte, **Then** se rechaza el acceso.
2. **Given** una cuenta activa de Super admin o Coordinación y negocios activos de distintas carteras, **When** consulta el reporte, **Then** puede consultar los agregados de todas las carteras, respetando los demás filtros.
3. **Given** una persona sin autorización vigente para la consulta o registros fuera de su ámbito autorizado, **When** intenta consultar el reporte, **Then** se deniega el acceso o se excluyen dichos registros según corresponda; ocultar la opción no sustituye la autorización.

### Edge Cases

- Una actividad puede estar vinculada a una ruta o no estar vinculada a la ruta vigente; son agrupaciones distintas. «Sin ruta · directa» incluye también las actividades vigentes desvinculadas y complementarias y no afirma que todas se originaran como asignaciones directas.
- Las asignaciones sin resultado o con resultado reprobado o incompleto cuentan en curso si están vigentes; las retiradas quedan fuera. No se deben contar asignaciones históricas retiradas como vigentes.
- Los resultados de actividades con datos obligatorios faltantes no deben interpretarse como completos por la ausencia de valores (SEG-03).
- Solo se incluyen negocios activos; los históricos quedan fuera. El período es el período de permanencia del negocio (EST-05).
- Una actividad definida en una ruta incluida puede mostrarse con tres ceros si no hay asignaciones vigentes que cumplan los filtros; una falla que impida recuperar datos debe informarse y no presentarse como cero confirmado.
- La inclusión futura de otros reportes en «Consultas» no implica que estén implementados o disponibles en esta feature.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El Hub DEBE ofrecer a las personas autorizadas una consulta agregada de seguimiento con una fila por actividad y ruta incluida conforme a FR-012 y FR-013, o por actividad sin vínculo con una ruta vigente.
- **FR-002**: Cada fila DEBE mostrar ruta, actividad, tipo de actividad y las cantidades de asignados, en curso y completados de esa actividad; las asignaciones vigentes sin vínculo con una ruta vigente se identifican como «Sin ruta · directa».
- **FR-003**: Los conteos DEBEN basarse en las asignaciones vigentes de negocios activos que correspondan a la actividad y al ámbito de la fila. Asignados cuenta esas asignaciones; completados cuenta las que tienen criterio aprobado y todos los campos requeridos completos; en curso cuenta las demás asignaciones vigentes, incluidas las que carecen de resultado o tienen resultados reprobados o incompletos. Las asignaciones retiradas no se cuentan. No se deben repetir conteos por ruta como si fueran conteos por actividad.
- **FR-003A**: Las asignaciones vigentes sin vínculo con una ruta vigente, incluidas las directas, las desvinculadas y las complementarias después de un reemplazo, DEBEN contarse en el grupo «Sin ruta · directa». Una misma asignación NO DEBE contarse simultáneamente en ese grupo y en una ruta; si se vincula a la ruta vigente, se cuenta en esa ruta.
- **FR-004**: La consulta DEBE permitir filtrar por ruta, tipo de actividad y coordinación y combinar todos los filtros activos mediante AND para determinar las asignaciones que se cuentan; no incorpora un filtro de actividad (CON-02). Las filas con cero cumplen FR-012.
- **FR-005**: La consulta DEBE filtrar por el período de permanencia del negocio y solo incluir negocios activos; los negocios históricos se excluyen. La fuente confirmada del período de permanencia es la propiedad del negocio identificada en EST-05. El filtro se combina con los demás filtros activos.
- **FR-006**: Super admin y Coordinación con cuenta activa y sesión válida DEBEN poder consultar el reporte para todas las carteras. La consulta DEBE validar la sesión y la autorización por acción y por registro antes de agregar los datos, conforme a la política vigente.
- **FR-007**: La vista NO DEBE mostrar nombres de estudiantes, calificaciones individuales ni un total general.
- **FR-008**: La consulta DEBE mostrar un estado sin resultados cuando no hay coincidencias y un mensaje diferenciado cuando los datos no puedan consultarse.
- **FR-009**: La tabla DEBE permitir paginación de 10, 25 o 50 filas, con 25 como valor inicial, conservando los filtros al navegar (CON-04).
- **FR-010**: Los datos de CRM usados por la consulta DEBEN respetar la política vigente de caché y frescura; la autorización se evalúa en cada solicitud (INT-01A).
- **FR-011**: El Hub DEBE presentar la opción «Seguimiento agregado» dentro de un submenú llamado «Consultas», disponible para Super admin y Coordinación con acceso al reporte. El submenú debe poder incluir otras opciones de reportes en el futuro; esta feature no implementa esos reportes.

- **FR-012**: El Hub DEBE incluir las actividades definidas en todas las versiones de ruta activas y en las versiones inactivas que tengan al menos una asignación de ruta vigente de un negocio activo. DEBE mostrarlas aunque ninguna asignación de actividad vigente cumpla los filtros seleccionados, con asignados, en curso y completados iguales a cero. Una versión inactiva sin asignaciones de ruta vigentes de negocios activos queda fuera, incluso si tiene asignaciones vigentes de negocios históricos. Si los datos necesarios no están disponibles, NO DEBE presentarse un cero como confirmado.
- **FR-013**: El Hub DEBE combinar las versiones incluidas de una misma ruta en una sola fila por actividad y ruta, sumar sus cantidades y contar cada asignación elegible como máximo una vez. La identidad de la ruta, no el nombre visible de una versión, determina qué versiones se combinan.
- **FR-014**: La tabla y el filtro de ruta DEBEN usar como nombre visible de cada ruta combinada el nombre de la versión incluida con el número más alto.

### Key Entities *(include if feature involves data)*

- **Actividad**: Elemento de seguimiento con tipo, que puede estar vinculada a una ruta vigente o agruparse sin ruta.
- **Ruta y versión**: Plantilla sin período propio aprobado; sus versiones tienen estado activo o inactivo y contienen actividades definidas. El reporte incluye las versiones previstas en FR-012.
- **Asignación y resultado**: Vínculos y datos del negocio y actividad utilizados para determinar las cantidades, conforme a las reglas aprobadas.
- **Negocio y coordinación**: Unidad operativa y coordinación asociada, sujetos a autorizaciones y filtros; el negocio no es equivalente al contacto.
- **Fila agregada**: Combinación de actividad e identidad de ruta, sumando sus versiones incluidas, o de actividad y grupo sin ruta, con las tres cantidades solicitadas.

## Chequeo de constitución *(obligatorio)*

**Versión de la constitución revisada**: 4.3.0

| Tema | Aplicación a esta feature y referencias |
|------|------------------------------------------|
| Alcance y trazabilidad | REP-02 y AC01–AC03, alcance §8.2, CON-02/03/06/09 y PRO-19; REP-01, REP-03 y exportación REP-04 son funcionalidades separadas. |
| Datos y reglas de negocio | El negocio es la unidad operativa; los conteos son por actividad y usan asignaciones vigentes de negocios activos. El filtro utiliza el período de permanencia; no se crea período de ruta (FR-002–005; EST-05). |
| Seguridad, permisos y privacidad | Super admin y Coordinación activos acceden a todas las carteras; se exige sesión válida y autorización por acción y registro. Los nombres y notas no se exponen (FR-006–007; REP-02-D03). |
| Arquitectura y límites | El reporte consulta información del Hub y no modifica asignaciones, resultados ni CRM; las decisiones de diseño corresponden al plan. |
| HubSpot, IA y efectos externos | Los campos CRM se rigen por la caché común vigente; no se requiere IA ni escritura externa (FR-010). |
| Interfaz y accesibilidad | Usar sistema visual vigente, accesibilidad y comportamiento responsivo exigidos por la constitución; submenú, filtros, estados y paginación deben ser utilizables (FR-004–009 y FR-011). |
| Pruebas unitarias y documentación | Verificar conteos aprobados, filtros, autorizaciones, límites y errores con datos sintéticos; documentar decisiones y actualizar su trazabilidad. |

## Decisiones pendientes *(obligatorio)*

| ID y fuente | Decisión o conflicto | Responsable | Impacto | Trabajo bloqueado y trabajo que puede avanzar | Estado / resolución |
|-------------|----------------------|-------------|---------|-----------------------------------------------|---------------------|
| REP-02-D01; CON-03, CON-06, PRO-19, SEG-03 y alcance §8.2 | Conteos por actividad: asignaciones vigentes de negocios activos; aprobadas con campos completos son completadas y las demás vigentes están en curso; retiradas excluidas. | Responsable del producto | FR-003 y exactitud de cantidades. | La regla queda definida para REP-02; no modifica los conteos por ruta de CON-03. | Resuelto por el responsable durante esta conversación, 2026-12-30. |
| REP-02-D02; CON-09, D-01, EST-05 y alcance §8.2 | El reporte filtra por período de permanencia e incluye solo negocios activos, no históricos. EST-05 identifica la propiedad de origen. | Responsable del producto | FR-005. | La decisión aplica a REP-02; no define períodos para otras consultas ni crea períodos de ruta. | Resuelto por el responsable durante esta conversación, 2026-12-30. |
| REP-02-P01; RUT-03 RF-016/019 | Las actividades vigentes desvinculadas o complementarias sin vínculo a la ruta vigente se agrupan junto con las directas bajo «Sin ruta · directa»; la etiqueta no implica conocer su origen. | Responsable de producto | Atribución y etiquetado de filas; FR-003A. | Si se vinculan a una ruta vigente pasan a contarse en ella, sin doble conteo; conservar historial. | Resuelto por el responsable durante esta conversación. |
| REP-02-D03; constitución III y AUTH-02 | Super admin y Coordinación pueden consultar todas las carteras en REP-02, sujetas a sesión y autorización vigentes. | Responsable del producto | FR-006 y universo visible. | Define el acceso de REP-02; no concede permisos de edición ni define el acceso a otros reportes. | Resuelto por el responsable durante esta conversación, 2026-12-30. |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100 % de las filas del conjunto de aceptación coincide con las cantidades por actividad y ámbito calculadas manualmente según REP-02-D01.
- **SC-002**: En el 100 % de las combinaciones de filtros probadas, los conteos incorporan únicamente asignaciones que cumplen todos los filtros activos, incluido el período de permanencia; las actividades de rutas incluidas pueden mostrarse con cantidades en cero conforme a FR-012.
- **SC-003**: Ningún caso de aceptación presenta nombres de estudiantes, calificaciones individuales o un total general; ninguna consulta incorpora registros fuera del ámbito autorizado aprobado.
- **SC-004**: Al menos 9 de cada 10 personas autorizadas participantes en una prueba representativa encuentran «Seguimiento agregado» en «Consultas» y localizan la actividad con mayor cantidad en curso en menos de 2 minutos, sin ayuda.

## Assumptions

- La especificación utiliza datos sintéticos para validación; el acceso a datos reales queda sujeto a aprobaciones institucionales y a la resolución de permisos.
- RUT-03 y SEG-02 proporcionan asignaciones y resultados; la consulta depende de sus reglas y disponibilidad.
- El filtro utiliza el período de permanencia definido en EST-05; no implica un catálogo local de períodos de ruta.
- La exportación a Excel corresponde a REP-04, con formato acordado y solo columnas visibles o aprobadas, respetando filtros y permisos; esta especificación no la declara implementada.
- El submenú «Consultas» puede recibir reportes adicionales en el futuro; su incorporación y permisos se definirán en sus respectivas features.
