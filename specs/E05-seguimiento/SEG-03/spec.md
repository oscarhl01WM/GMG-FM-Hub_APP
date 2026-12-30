# SEG-03 — Vista de seguimiento de actividades, primera fase

**Rama de trabajo:** pendiente de definir.
**Creada:** 2026-12-29
**Estado:** borrador; decisiones de visualización pendientes.
**Entrada:** SEG-03 introduce la tabla de Seguimiento de actividades, con una fila por estudiante y actividad. La primera fase comprende la tabla, paginación y filtros por columnas. La etapa actual abre desde cada fila la pantalla individual de SEG-01 y refleja resultado y estado en la tabla. La actualización masiva queda fuera de esta etapa.

## Clarifications

### Ajuste de presentación y selección de filas

- El responsable solicitó titular la columna «Estado» y ubicarla inmediatamente después de «Actividad», ampliar el espacio disponible para la tabla y mostrar «-» para valores vacíos, incluida una lista vacía de campos especiales. La indisponibilidad de una fuente sigue identificándose como «No disponible».
- La selección mediante casillas es local a la página visible: la casilla del encabezado selecciona o deselecciona sus filas y la selección se limpia al cambiar de página o filtros. No ejecuta actualizaciones masivas ni modifica datos.
- El responsable solicitó abrir desde cada fila la pantalla existente de seguimiento individual de esa asignación y estudiante. El nombre de actividad también es un enlace accesible; usar las casillas no abre la pantalla. Los permisos se vuelven a comprobar en el destino.
- La pantalla individual muestra el nombre del estudiante y «Cerrar y volver» regresa a la tabla cuando se abrió desde Seguimiento de actividades, o a la ficha cuando se abrió desde ella. El mensaje de tabla sin coincidencias se centra.
- Al abrir una actividad desde la tabla y volver en la misma pestaña sin recargarla, se recuperan los filtros, la coordinación y la página. Se consulta de nuevo la información y se validan las referencias; si una ha caducado o la página ya no existe, se aplican los comportamientos habituales de la tabla.
- Para la etapa actual el responsable confirmó únicamente la navegación individual y la actualización de Resultado y Estado; la actualización masiva queda fuera de alcance y la integración de valores de campos especiales se mantiene pendiente.
- La tabla muestra el nombre de la actividad destacado y el tipo en una línea secundaria; el filtro sigue buscando ambos. Las opciones generales de coordinación, estado y ruta emplean etiquetas breves con el contexto de la columna. Los encabezados y filtros permanecen visibles al desplazarse dentro de la tabla. No se muestran un contador ni un botón adicional para limpiar la selección.
- Los estados Aprobada, Reprobada, Pendiente y En progreso se muestran como etiquetas con fondo verde, rojo, gris y azul, respectivamente, conservando siempre el texto del estado.
- Al cambiar filtros o página, la tabla conserva los controles visibles y muestra un estado de carga en lugar de las filas y la paginación anteriores, hasta recibir los resultados correspondientes. Durante la espera no es posible abrir una actividad de la consulta anterior.

### Session 2026-12-29

- Q: ¿Qué asignaciones de actividades debe mostrar la tabla? → A: Las vigentes por defecto, con un filtro para incluir también las retiradas, identificándolas como retiradas.
- Q: ¿Debe aparecer en la tabla un estudiante que no tiene ninguna actividad asignada? → A: No aparece en esta tabla.
- Q: ¿Cómo debe funcionar el filtro de la columna «Resultado»? → A: Texto libre sobre el resultado mostrado, con coincidencia parcial.
- Q: ¿Qué estados debe mostrar la columna «Estado de la actividad» cuando estén disponibles los resultados? → A: Pendiente, En progreso, Aprobada y Reprobada, según las reglas de TIP-02. La condición retirada es independiente.
- Q: ¿Debe esta primera fase incluir métricas encima de la tabla? → A: No; las métricas quedan para una fase posterior.

### Session 2026-12-29

- Q: ¿Cómo debe mostrar la columna «Resultado» una actividad que se evalúa mediante varios módulos? → A: Un resumen de módulos aprobados sobre el total, por ejemplo «1 de 2 módulos aprobados».
- Q: Si una actividad se retira y después se vuelve a asignar al mismo estudiante, ¿cómo debe aparecer al incluir las asignaciones retiradas? → A: En dos filas, una por asignación, identificando la retirada y conservando los datos de cada una.
- Q: ¿Cómo debe mostrar la columna de campos especiales un campo configurado que todavía no tiene valor? → A: Mostrar el nombre y «-»; además, titular la columna «Campos especiales». El responsable sustituyó después el texto «Sin dato» por un guion.
- Q: ¿Qué debe suceder si la tabla está lista antes de que exista la fuente de resultados de SEG-01? → A: Entregar la tabla e indicar «No disponible» en Resultado y Estado de la actividad hasta integrar la fuente.
- Q: Si la fuente de resultados está completamente indisponible, ¿qué debe pasar con los filtros de esas dos columnas? → A: Mantenerlos habilitados sin mostrar advertencias adicionales; esta versión aún no va a producción.

## Historias de usuario y escenarios de aceptación

### US1 — Consultar la tabla (P1)

Como persona de Coordinación o Super admin, quiero consultar las actividades de cada estudiante en una tabla de seguimiento para localizar una combinación de estudiante y actividad y conocer su información disponible.

**Prueba independiente:** con estudiantes y actividades sintéticos asociados a negocios autorizados en distintos estados y coordinaciones, abrir la vista y comprobar las filas y el estado inicial.

1. Dada una sesión autorizada, al abrir Seguimiento de actividades se muestra una fila por estudiante y actividad del negocio autorizado del pipeline SoyCambio configurado; el filtro de estado inicia en Activo.
2. Dados negocios sin datos de un campo, al consultar la tabla se distingue el valor no disponible de un valor existente; una fuente de resultados no implementada o indisponible no se presenta como ausencia confirmada de resultados.
3. Dado un usuario sin sesión válida o sin autorización para un registro, al solicitar la vista o sus datos se rechaza el acceso correspondiente.
4. Dados dos negocios autorizados de un contacto, la tabla conserva la asociación de cada actividad con su negocio y no mezcla sus datos de seguimiento.
5. Dada una persona de Coordinación con su coordinación identificada, al abrir la vista se aplica el filtro de su propia cartera. Dado un Super admin, al abrirla no se aplica un filtro de coordinación.
6. Dado un estudiante con dos actividades, se muestra una fila para cada actividad, con los datos del estudiante correspondientes en cada fila.
7. Dada una actividad de tipo gira con los campos especiales Precio y Comentarios, al consultar su fila la columna «Campos especiales» presenta cada campo en una línea separada, con el nombre destacado y su valor correspondiente; por ejemplo, «Precio: 5000 colones» y «Comentarios: ocupa permiso del padre».
8. Al consultar la tabla se muestran, en este orden, Estudiante, Cédula, Coordinación, Actividad, Estado, Ruta, Resultado y Campos especiales, precedidas por la selección de filas. Ruta muestra la ruta vigente vinculada al negocio del estudiante, con independencia de la vinculación individual de la actividad.
9. Dado un negocio con asignaciones vigentes y retiradas, al abrir la vista se muestran las vigentes; al activar el filtro para incluir retiradas se muestran ambas y se identifican las retiradas. Esto aplica también a los negocios históricos seleccionados por el filtro de estado.
10. Dado un estudiante sin actividades asignadas, no se crea una fila sin actividad para ese estudiante.
11. Dada una fuente de resultados disponible, el estado de la actividad se presenta como Pendiente, En progreso, Aprobada o Reprobada conforme a TIP-02. La condición de asignación retirada se muestra por separado y no reemplaza ese estado.
12. Al abrir la vista se presentan la tabla y sus controles, sin métricas superiores en esta primera fase.
13. Dada una actividad cuyo criterio es completitud de módulos y cuya fuente de resultados está disponible, si uno de sus dos módulos está aprobado, Resultado muestra «1 de 2 módulos aprobados»; el estado general se determina conforme a TIP-02.
14. Dada una actividad retirada y luego reasignada al mismo estudiante, al incluir retiradas se muestran dos filas: una por cada asignación. La fila retirada se identifica y cada fila conserva sus propios datos y resultados.
15. Dado un campo especial configurado sin valor, cuando se confirma su ausencia la celda muestra su nombre seguido de «-». Si la fuente no está disponible, se indica la indisponibilidad sin afirmar que el valor está ausente.
16. Si la tabla está lista y la fuente de resultados aún no existe o está indisponible, la vista puede entregarse y muestra «No disponible» en Resultado y Estado de la actividad para las filas afectadas. Las demás columnas y filtros independientes se mantienen disponibles según sus propias fuentes.
17. Dado un negocio con ruta vigente y actividades vigentes o retiradas, todas sus filas muestran la misma ruta vigente. Si la ruta del negocio cambia, al consultar de nuevo las filas muestran la nueva ruta, incluidas las asignaciones retiradas.
18. Dada una actividad retirada y posteriormente reasignada con valores distintos en sus campos especiales, cada fila muestra los campos y valores de su propia asignación. La retirada conserva los datos históricos disponibles aunque haya cambiado la configuración de la actividad.
19. Si se confirma que un campo histórico no tenía valor, se muestra «-»; si no es posible consultar su valor histórico, se muestra «No disponible», sin sustituirlo por el valor actual de la actividad o del negocio.
20. Dada una actividad cuyo criterio es nota mínima, Resultado muestra la nota obtenida; si es asistencia, muestra «Asistió» o «No asistió»; si es aprobado/reprobado, muestra «Aprobado» o «Reprobado», según el valor registrado.
21. Cuando la fuente confirma que no hay resultado para el criterio de una actividad no modular, Resultado muestra «-»; si la fuente está indisponible, muestra «No disponible». Una nota registrada de cero se muestra como «0».
22. Si una actividad tiene módulos pero su criterio general no es completitud de módulos, Resultado muestra el valor de ese criterio general; no sustituye ese valor por el resumen de módulos.

### US2 — Filtrar y paginar (P1)

Como persona usuaria, quiero filtrar las columnas y recorrer las páginas para encontrar actividades de estudiantes sin revisar toda la lista.

**Prueba independiente:** con suficientes filas sintéticas para varias páginas, combinar filtros, navegar y limpiar los filtros.

1. Dados filtros de texto en las columnas confirmadas, al escribir en uno o varios, se buscan coincidencias parciales sin distinguir mayúsculas ni acentos, conservando `ñ` como letra distinta de `n`, y se combinan con los demás filtros antes de paginar.
2. Al elegir una coordinación desde el encabezado y un estado desde el control separado de la tabla, se muestran las filas de estudiantes y actividades que cumplen ambos y los demás filtros. Se puede elegir un estado a la vez: Activo, Egresado, Excluido o Retiro voluntario.
3. Al cambiar de página se conservan los filtros y se muestran las filas correspondientes, sin repetir ni omitir filas para un conjunto de datos estable.
4. Al cambiar un filtro se vuelve a la primera página; al limpiar los filtros se restablece el estado inicial de la vista, incluida la cartera propia para Coordinación y ninguna coordinación seleccionada para Super admin.
5. Si ninguna fila cumple los filtros, se informa que no hay coincidencias y se permite modificarlos o limpiarlos.
6. Una persona de Coordinación puede cambiar el filtro inicial para consultar otra coordinación conforme a sus permisos de lectura; al paginar se conserva la selección.
7. Dada una fila con tipo y nombre de actividad, la columna «Actividad» muestra el nombre destacado y el tipo en una línea secundaria. Al escribir parte del tipo o del nombre en su filtro de texto libre, la fila coincide sin distinguir mayúsculas de minúsculas y sigue sujeta a los demás filtros.
8. Al filtrar por Ruta o Estado de la actividad mediante sus selectores, las filas coincidentes respetan también los demás filtros. Al escribir en Campos especiales, se buscan coincidencias en los nombres y valores visibles de los campos especiales.
9. Al cambiar de página se conserva la opción de incluir asignaciones retiradas; al limpiar los filtros se vuelve a mostrar solo las vigentes.
10. Dado un resultado visible «70», al escribir «70» en el filtro de Resultado la fila coincide; también coinciden otros resultados visibles que contengan esos caracteres, siempre sujetos a los demás filtros.
11. Si la fuente de resultados está completamente indisponible, los filtros de Resultado y Estado de la actividad siguen habilitados y no se muestra una advertencia adicional por ello. Las celdas afectadas mantienen «No disponible» conforme a RF-009.
12. Al filtrar por Ruta se usa la ruta vigente del negocio del estudiante, también para actividades retiradas o no vinculadas individualmente a esa ruta.
13. Al filtrar por Campos especiales se buscan los nombres y valores visibles que corresponden a cada asignación; una reasignación y la asignación retirada se evalúan por separado.

### US3 — Usar la vista accesiblemente (P2)

Como persona usuaria, quiero leer y operar la tabla en distintos dispositivos y con teclado.

**Prueba independiente:** recorrer filtros y paginación con teclado y consultar la tabla en móvil y escritorio.

1. Los controles tienen etiquetas comprensibles, orden de foco y foco visible; la información de estado no depende únicamente del color.
2. En pantallas pequeñas la tabla se mantiene legible y operable mediante adaptación o desplazamiento localizado, sin desbordar horizontalmente toda la página.

### Casos límite

- Sin filas de estudiante y actividad disponibles para la persona autorizada se muestra un estado vacío distinto de un error de carga y de una búsqueda sin coincidencias.
- Un estudiante sin actividades asignadas no aparece en la tabla. Si solo tiene asignaciones retiradas, se muestra cuando se incluye ese tipo de asignación mediante el filtro correspondiente.
- Si falla la consulta, se comunica la indisponibilidad y se permite reintentar; no se presenta como lista vacía.
- Si los datos disponibles son parciales, se informa que filas, filtros y totales pueden estar incompletos. Se aplica la política de frescura de HUB-01-CACHE para los datos CRM.
- Si la caché no tiene los datos necesarios o está indisponible, la vista informa la carga, parcialidad o indisponibilidad que corresponda según HUB-01-CACHE, sin consultar directamente la API de HubSpot.
- Si cambia el conjunto entre páginas, se actualiza el resultado y, si la página ya no existe, se muestra una página válida con aviso comprensible.
- Si falta coordinación o no se puede resolver la coordinación inicial, no se asigna una cartera por nombre supuesto ni se amplían permisos por error.
- Si una actividad no tiene campos especiales o si sus valores no están disponibles, la celda «Campos especiales» distingue esa situación de un error de consulta y no inventa valores. Un valor confirmado como ausente se muestra como «-».
- Si el negocio no tiene una ruta vigente, Ruta muestra «-»; si la fuente necesaria no está disponible, muestra «No disponible» sin presentar la falla como ausencia confirmada de ruta.

## Requisitos

### Requisitos funcionales

- **RF-001:** La vista DEBE estar disponible para Super admin y Coordinación con sesión válida. La autorización de lectura se comprueba por solicitud y registro conforme a ACC-02 y ACC-03; un filtro no concede acceso.
- **RF-002:** La unidad de la tabla DEBE ser una asignación de actividad a un estudiante, asociada al negocio autorizado correspondiente del pipeline SoyCambio configurado. Un estudiante con varias actividades ocupa una fila por asignación; uno sin actividades asignadas no aparece en la tabla. Los negocios históricos son consultables y permanecen en solo lectura. Por defecto se muestran las asignaciones vigentes del negocio seleccionado; un filtro permite incluir también las retiradas, que se identifican como tales. Si una actividad retirada se reasigna al mismo estudiante, se presentan filas separadas al incluir retiradas, cada una con la identidad y los datos de su propia asignación.
- **RF-003:** La tabla DEBE presentar, en este orden, las ocho columnas confirmadas por el responsable:

  | Columna | Contenido | Filtro |
  |---------|-----------|--------|
  | Estudiante | Nombre y apellido | Texto libre |
  | Cédula | Identificación del estudiante | Texto libre |
  | Coordinación | Coordinación responsable del negocio | Selector |
  | Actividad | Nombre destacado y tipo en una línea secundaria | Texto libre sobre ambos valores |
  | Estado | Pendiente, En progreso, Aprobada o Reprobada según TIP-02; fuente indisponible se informa por separado | Selector |
  | Ruta | Ruta vigente vinculada al negocio del estudiante; se actualiza si cambia la ruta | Selector sobre la ruta vigente |
  | Resultado | Valor registrado del criterio o resumen de módulos aprobados, según RF-017 y RF-019 | Texto libre sobre el valor mostrado |
  | Campos especiales | Campos especiales y valores de la actividad, según RF-014 | Texto libre |

  Una columna inicial permite seleccionar filas. Los valores nulos o vacíos y la ausencia de campos especiales se representan con «-» y una descripción accesible; la indisponibilidad de una fuente mantiene su indicación específica. La especialidad no forma parte de esta lista. Los valores, fuentes y reglas de las columnas se rigen por las decisiones pendientes y RF-009; no se inventarán datos ni resultados.
- **RF-004:** Los filtros confirmados DEBEN aparecer en los encabezados correspondientes. Los filtros de texto buscan coincidencias parciales sin distinguir mayúsculas ni acentos, conservando `ñ` como letra distinta de `n`. El de «Actividad» busca en el tipo o el nombre; el de «Campos especiales», en los nombres o valores visibles de sus campos especiales; el de «Resultado», en el resultado mostrado. Basta una coincidencia dentro de la columna. Los filtros de distintas columnas y el estado del negocio se combinan con AND y se aplican al conjunto autorizado antes de paginar. Los filtros de Resultado y Estado de la actividad permanecen habilitados aun cuando la fuente de resultados esté completamente indisponible; no se muestra una advertencia adicional por esa indisponibilidad. «No disponible» no se trata como resultado o estado real para las coincidencias. Esta decisión corresponde a la versión previa a producción indicada por el responsable.
- **RF-005:** El filtro de estado separado DEBE iniciar en Activo y permitir un estado a la vez: Activo, Egresado, Excluido o Retiro voluntario. La selección de estado no cambia los permisos.
- **RF-006:** La tabla DEBE proporcionar navegación entre páginas, indicar la página actual y permitir conservar filtros al navegar, incluido el de asignaciones retiradas. Un cambio de filtro vuelve a la primera página; limpiar restablece los valores iniciales, incluidas solo las asignaciones vigentes. El tamaño de página es configurable o se fija durante el diseño, sin alterar estos comportamientos.
- **RF-007:** Para filas de coordinación y estado, los valores ausentes deben distinguirse de errores de consulta. La vista distingue carga, vacío real, sin coincidencias, datos parciales y error, y ofrece reintento ante error.
- **RF-008:** La vista DEBE utilizar la caché compartida existente para los datos de HubSpot y NO DEBE realizar llamadas directas a la API de HubSpot para consultar la tabla, sus filtros, paginación o datos asociados, ni desde la interfaz ni desde el servidor que atiende la consulta. Las fuentes locales de actividades y resultados se consultan conforme a sus contratos. Se DEBE aplicar la política de lectura y frescura de HUB-01-CACHE: durante la primera carga necesaria permanece cargando; ante fallo y datos parciales advierte que lista, filtros y totales son parciales; ante indisponibilidad de HubSpot con datos de más de 24 horas muestra los últimos datos con aviso de antigüedad. La ejecución normal del mecanismo de refresco de la caché mantiene sus reglas propias.
- **RF-009:** La información de resultados, avance o estado de seguimiento solo se muestra cuando su fuente y cálculo sean confiables y estén definidos. La primera fase puede entregarse antes de integrar la fuente de resultados de SEG-01. Una fuente inexistente, no implementada o indisponible se identifica como «No disponible» en Resultado y Estado de la actividad de las filas afectadas, sin afirmar «Sin resultados», cero avance o aprobación. Las demás columnas y filtros independientes permanecen disponibles según sus propias fuentes; la integración real se incorpora cuando exista la fuente.
- **RF-010:** La vista DEBE seguir el sistema visual del Hub, permitir el uso de teclado y pantallas pequeñas y expresar estados mediante texto además de cualquier color.
- **RF-011:** Esta fase permite seleccionar filas individualmente o seleccionar las filas de la página visible mediante el encabezado. La selección se limpia al cambiar filtros o página y no modifica datos. Cada fila permite abrir la pantalla existente de seguimiento individual de SEG-01 para la asignación y el estudiante correspondientes; el nombre de la actividad funciona como enlace para uso con teclado. La tabla no ejecuta mutaciones, y el destino revalida permisos y pertenencia. La actualización masiva y las métricas superiores quedan fuera de esta etapa.
- **RF-012:** El filtro de coordinación DEBE iniciar con la cartera propia para Coordinación y sin coordinación seleccionada para Super admin, siguiendo HUB-02. Coordinación puede cambiar el filtro para consultar otra coordinación conforme a ACC-03. Al limpiar los filtros se restablecen esos valores iniciales. La resolución de la coordinación y el tratamiento de indisponibilidad siguen la política aplicable a Estudiantes y la caché; el filtro no modifica los permisos de lectura.
- **RF-013:** Esta primera fase NO DEBE mostrar métricas superiores. Su definición y alcance se tratarán en una fase posterior conforme a PRO-11.
- **RF-014:** La columna «Campos especiales» DEBE agrupar los campos y valores correspondientes a la asignación de la fila. Para asignaciones retiradas DEBE usar su configuración y valores históricos conservados, aunque haya cambiado la actividad; para una reasignación DEBE usar sus propios datos. Cada campo DEBE aparecer separado visualmente en su propia línea, con su nombre destacado seguido de dos puntos y su valor; para un campo configurado cuyo valor se confirme ausente DEBE mostrar «-», con una descripción accesible que comunique la ausencia del dato. Si no es posible consultar un valor histórico o la fuente está indisponible, DEBE indicar «No disponible» sin afirmar que el valor está ausente ni sustituirlo por el valor actual de la actividad o del negocio. El filtro se aplica a nombres y valores visibles de cada asignación. La presentación DEBE mantenerse legible con textos largos y en pantallas pequeñas. El ejemplo de precio y comentarios ilustra el formato y no establece campos obligatorios para todas las actividades.
- **RF-015:** Si los datos de HubSpot necesarios para las columnas o filtros de esta fase no están almacenados en la caché, se PUEDEN incorporar los campos necesarios al mecanismo de caché existente, por autorización del responsable. El plan DEBE identificar los campos y sus fuentes, verificar permisos, privacidad, frescura e impacto en los consumidores actuales, y aplicar la política de carga, actualización y fallas vigente que corresponda. Las consultas de la vista seguirán usando la caché conforme a RF-008; su mecanismo de refresco conserva sus propias reglas.
- **RF-016:** El estado de cada actividad DEBE usar los valores Pendiente, En progreso, Aprobada y Reprobada conforme a las reglas de evaluación de [TIP-02](../../E04-rutas-y-asignaciones/TIP-02/spec.md). El selector de estado de actividad permite filtrar por dichos valores. Si la fuente de resultados está indisponible o no implementada, se indica que el estado no está disponible, sin inferirlo. La condición de asignación retirada se comunica por separado y conserva el estado histórico disponible de esa asignación.
- **RF-017:** Para una actividad cuyo criterio es completitud de módulos y cuya fuente de resultados está disponible, «Resultado» DEBE presentar un resumen de módulos aprobados sobre el total de módulos configurados para esa asignación, por ejemplo «1 de 2 módulos aprobados». La aprobación de los módulos y el estado general siguen TIP-02. El filtro de Resultado busca sobre el resumen mostrado. Si la fuente está indisponible o no implementada, se aplica RF-009 sin inventar conteos.
- **RF-018:** La columna y el filtro «Ruta» DEBEN usar la ruta vigente asociada al negocio del estudiante al momento de la consulta, tanto para asignaciones vigentes como retiradas e independientemente de que la actividad esté vinculada a una unidad de dicha ruta. Al cambiar la ruta del negocio, consultas posteriores reflejan la nueva ruta en todas sus filas. Si se confirma que el negocio no tiene ruta vigente, mostrar «-»; si la fuente no está disponible, mostrar «No disponible». No se usa la ruta histórica de la asignación para esta columna.
- **RF-019:** Para una actividad cuyo criterio general no es completitud de módulos, Resultado DEBE mostrar el valor registrado para ese criterio de la asignación: la nota obtenida para nota mínima, «Asistió» o «No asistió» para asistencia, y «Aprobado» o «Reprobado» para aprobado/reprobado. Una nota cero se muestra como «0». Si la fuente confirma que no hay resultado, DEBE mostrar «-», con una descripción accesible de la ausencia; si la fuente está indisponible, DEBE mostrar «No disponible» conforme a RF-009. Si la actividad tiene módulos pero su criterio general es otro, se muestra el valor de ese criterio; el resumen de RF-017 se usa cuando el criterio es completitud de módulos. El filtro de Resultado busca sobre la presentación visible, conforme a RF-004.

### Entidades principales

- **Negocio:** contexto autorizado de la actividad, con estado y coordinación, asociado a un contacto; pertenece al pipeline configurado.
- **Contacto o estudiante:** persona asociada al negocio, identificada en cada una de sus filas de actividad.
- **Asignación de actividad:** actividad asignada al negocio de un estudiante, con identidad y datos propios; cada asignación visible ocupa una fila. Las vigentes se muestran por defecto y el filtro permite incluir también las retiradas, incluso si se reasignó la misma actividad.
- **Seguimiento:** información derivada de asignaciones y resultados del negocio; sus fuentes, columnas y cálculos se definen antes de representar valores productivos.

## Chequeo de constitución

**Versión revisada:** 4.3.0.

| Tema | Aplicación a esta fase |
|------|------------------------|
| Alcance y trazabilidad | Ticket SEG-03 del backlog; su actualización grupal y criterios SEG-03-AC01–AC03 quedan en fase 2 por decisión del responsable. Los identificadores SEG de reglas no son necesariamente tickets. Ver SEG03-D01 y PRO-11. |
| Datos y reglas de negocio | RF-002–RF-009; reglas EST-02, SEG-01, SEG-04 y RUT-07. PRO-16 y PRO-20 afectan el cálculo de seguimiento. |
| Seguridad, permisos y privacidad | RF-001–RF-002; ACC-02 y ACC-03. Datos sintéticos para validación; no revelar registros no autorizados. |
| Arquitectura y límites | La vista usa la caché común de HUB-01-CACHE y autorización por solicitud; no consulta directamente la API de HubSpot. El responsable autoriza incorporar los campos necesarios a la caché según RF-015; el plan identificará cambios e impacto en consumidores. |
| HubSpot, IA y efectos externos | Sin llamadas directas a la API de HubSpot desde las consultas de esta vista; el mecanismo existente refresca la caché bajo sus propias reglas. Sin escritura al CRM ni uso de IA en esta fase. Validar datos reales según las decisiones institucionales. |
| Interfaz y accesibilidad | RF-010 y sistema visual del Hub; texto, teclado y diseño responsivo. |
| Pruebas unitarias y documentación | Cubrir filtros, paginación, permisos, estados vacíos y fallos; actualizar documentación de la feature y decisiones antes de implementar el comportamiento afectado. |

## Decisiones pendientes

| ID y fuente | Decisión o conflicto | Responsable | Impacto | Trabajo bloqueado y trabajo que puede avanzar | Estado / resolución |
|-------------|----------------------|-------------|---------|-----------------------------------------------|---------------------|
| SEG03-D01; instrucción del responsable | Confirmar la lista de columnas de fase 1. | Responsable del Hub | Define las ocho columnas y su orden en RF-003. | La estructura y los filtros confirmados pueden especificarse y planificarse; los valores y reglas pendientes se tratan en las decisiones correspondientes. | Resuelta por el responsable en esta sesión. |
| SEG03-D05; instrucción del responsable | Autorizar la incorporación de campos necesarios a la caché existente para esta vista. | Responsable del Hub | Permite adaptar los datos almacenados para la tabla y los filtros, sin lectura directa de HubSpot por la vista. | El plan debe identificar y justificar los campos y evaluar el impacto conforme a RF-015. | Resuelta por el responsable en esta sesión; campos específicos por determinar. |
| SEG03-D04; decisión del responsable | El filtro de Resultado busca texto libre con coincidencia parcial sobre el valor mostrado. | Responsable del Hub | Define la búsqueda por resultado; su contenido depende de una fuente y representación disponibles. | Planificar el filtro; la integración de resultados reales depende de SEG-01 / SEG-02. | Resuelta por el responsable en esta sesión. |
| SEG03-D06; decisión del responsable y TIP-02 | Estado de la actividad y valores de su filtro. | Responsable del Hub | Determina los cuatro estados y distingue la condición retirada de la evaluación. | Planificar conforme a RF-016; los resultados reales dependen de la integración de SEG-01 / SEG-02. | Resuelta por el responsable en esta sesión. |
| SEG03-D07; decisión del responsable | Presentación del resultado de una actividad evaluada mediante módulos. | Responsable del Hub | Define un resumen de módulos aprobados sobre el total en la columna Resultado. | Planificar según RF-017; la fuente real depende de SEG-01 / SEG-02. | Resuelta por el responsable en esta sesión. |
| SEG03-D08; decisión del responsable | Mantener habilitados los filtros de Resultado y Estado de la actividad, sin advertencia adicional cuando la fuente esté completamente indisponible. | Responsable del Hub | Define el comportamiento de esta versión previa a producción; las celdas siguen mostrando «No disponible». | Planificar conforme a RF-004 y RF-009; la preparación para producción sigue sujeta a las validaciones institucionales. | Resuelta por el responsable en esta sesión. |
| SEG03-D09; decisión del responsable | La columna Ruta muestra la ruta vigente vinculada al negocio del estudiante, aunque la asignación de actividad esté retirada o la ruta haya cambiado. | Responsable del Hub | Define la presentación y el filtro de Ruta en todas las filas. | Planificar la lectura de la ruta vigente conforme a RF-018. | Resuelta por el responsable en esta sesión. |
| SEG03-D10; decisión del responsable y TIP-02 | Mostrar en Campos especiales la configuración y los valores propios de cada asignación, incluidos los históricos de las retiradas. | Responsable del Hub | Evita mezclar los datos de una asignación retirada con los de su reasignación o con valores actuales. | Planificar la lectura histórica y el filtro por asignación conforme a RF-014; identificar la disponibilidad de la fuente, sin fabricar valores ni presentar indisponibilidad como ausencia. | Comportamiento resuelto por el responsable; disponibilidad e integración de valores históricos pendientes de verificación. |
| SEG03-D11; decisión del responsable y TIP-02 | Presentación de resultados cuando el criterio general no es completitud de módulos. | Responsable del Hub | Define los valores visibles según el criterio y distingue ausencia confirmada de indisponibilidad. | Planificar conforme a RF-019; la consulta de resultados reales depende de la fuente propietaria. | Comportamiento resuelto por el responsable; integración de la fuente pendiente. |
| SEG03-PROJ-01; revisión del plan y decisión del responsable | Definir a nivel de proyecto cómo distinguir visualmente coordinaciones con el mismo nombre en los selectores del Hub, incluida la vista de Estudiantes, sin revelar identificadores de HubSpot ni asumir qué dato adicional está autorizado. | Responsable del Hub, Coordinación y responsables de datos, propuestos | Afecta la elección de coordinación en SEG-03 y otros flujos que presenten opciones homónimas. | Mantener identidades separadas y autorización por registro; el diseño visual de opciones homónimas queda pendiente. La tabla y los demás filtros pueden avanzar independientemente. | Pendiente transversal del proyecto; registrado aquí por la restricción de editar solo esta carpeta. |
| SEG03-D03; granularidad y filtro confirmados por el responsable | Alcance de las filas y tratamiento de estudiantes sin actividades y de reasignaciones. | Responsable del Hub | Determina las asignaciones visibles y evita filas sin actividad. | Planificar una fila por asignación, con vigentes por defecto y opción de incluir retiradas; un estudiante sin actividades no aparece. | Resuelta por el responsable en esta sesión. |
| PRO-11; reglas de negocio y decisión del responsable | Coordinación inicial: cartera propia para Coordinación; sin filtro para Super admin, como en Estudiantes. | Responsable del Hub | Define el filtro inicial y su restablecimiento. | El filtro inicial puede especificarse y planificarse conforme a RF-012. | Resuelta por el responsable en esta sesión. |
| PRO-11; reglas de negocio y decisión del responsable | Las métricas superiores quedan fuera de esta primera fase; su contenido, universo y filtros se definirán posteriormente. | Responsable del Hub; Fundación Monge y Coordinación para la fase posterior | Delimita la vista y posterga las decisiones de las métricas. | Planificar tabla y filtros sin métricas; definir las métricas antes de su fase. | Alcance de esta fase resuelto por el responsable; definición posterior pendiente. |
| PRO-16 y PRO-20; reglas de negocio | Resolver el tratamiento de resultados faltantes y el universo del estado general de seguimiento, incluidas actividades complementarias y negocios sin ruta. Este indicador es distinto del estado individual de actividad de RF-016. | Fundación Monge y Coordinación | Afecta el cálculo agregado de seguimiento en las funciones que lo utilicen. | No implementar el cálculo agregado afectado sin resolución; la tabla de esta fase usa el estado individual de TIP-02 y puede avanzar independientemente. | Pendiente para las funciones que utilicen ese cálculo. |
| SEG-01 / SEG-02; decisión del responsable | La etapa actual integra resultado y estado desde los datos locales de SEG-01, sin actualización masiva. | Responsable de seguimiento, propuesto | Usa el snapshot de la asignación y respeta la guardia; la indisponibilidad no confirma ausencia. | Validar lectura, permisos y filtros en escenarios autorizados. Los valores de campos especiales permanecen pendientes. | Resultado y estado implementados; validación funcional pendiente. |
| HUB-01-D02; HUB-01-CACHE y constitución | Validar acceso, correspondencias y datos reales autorizados. | TI, Seguridad y administración CRM, propuestos | Operación con datos reales. | Pruebas sintéticas y diseño pueden avanzar; uso real sujeto a validación institucional. | Pendiente. |

## Criterios de éxito

- **CE-001:** En los escenarios de aceptación, el 100 % de las filas presentadas identifica un estudiante y una actividad asociados a un negocio autorizado y al estado seleccionado.
- **CE-002:** En datos sintéticos de varias páginas, el 100 % de las asignaciones que cumplen los filtros combinados aparece una sola vez al recorrer las páginas, para un conjunto estable; una retirada y su reasignación se contabilizan por separado.
- **CE-003:** En el 100 % de los escenarios de fuente ausente o caída, la vista comunica indisponibilidad o parcialidad sin presentar resultados inventados.
- **CE-004:** En una validación con personas usuarias, al menos 4 de 5 participantes encuentran una actividad de un estudiante mediante filtros y paginación sin ayuda y en menos de dos minutos.
- **CE-005:** Todos los controles de la tabla, filtros y paginación se pueden alcanzar y utilizar con teclado en móvil y escritorio durante la validación funcional.

## Supuestos y dependencias

- La etapa actual incluye el acceso al seguimiento individual existente y la presentación de resultado y estado; la actualización masiva queda fuera de su alcance.
- El responsable confirmó las ocho columnas y su orden en RF-003; las fuentes y reglas de resultados permanecen sujetas a las decisiones indicadas.
- Se reutilizan autenticación, autorizaciones de lectura y caché existentes; el plan revisará la cobertura de datos y podrá incorporar los campos necesarios a la caché conforme a RF-015, sin sustituirla por consultas directas a HubSpot.
- La selección de filas es temporal y limitada a la página visible; no implica acciones sobre las asignaciones.
- Las métricas superiores quedan para una fase posterior; los cálculos agregados no confirmados no se consideran aprobados por aparecer en el prototipo.
