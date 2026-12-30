# Especificación: RUT-06 — avance de ruta y estado de seguimiento

**Estado del artefacto**: completado. La funcionalidad está implementada y la persona usuaria confirmó el funcionamiento general de la tabla y de RUTA, Avance y Estado, además de la coordinación con HUB-02. Las tareas y coordinaciones no cerradas se detallan en [tasks.md](tasks.md) y [quickstart.md](quickstart.md).
**Entrada**: historia RUT-06 y criterios AC01–AC03 del backlog; solicitud de conciliar su alcance.  
**Fuentes**: [reglas de negocio](../../../docs/insumos/reglas-negocio-y-decisiones-tecnicas.md), [RUT-03](../RUT-03/spec.md), [contrato de integraciones de RUT-03](../RUT-03/contracts/integraciones.md), [SEG-01/SEG-02](../../E05-seguimiento/SEG-01/spec.md) y [TIP-02](../TIP-02/spec.md). El identificador RUT-06 de la historia es distinto de la regla homónima de cumplimiento.

## Escenarios de usuario y validación

### Historia 1 — Consultar avance de la ruta (P1)

Como persona autorizada, quiero ver en la tabla existente de Estudiantes las unidades completadas y el total de la ruta vigente de un negocio, además de su porcentaje, para conocer el avance sin contar actividades ajenas a esa ruta. El encabezado de esta columna es «Avance».

1. Dada una ruta con una actividad concreta y dos espacios, el total es tres; si solo una unidad tiene una actividad vinculada y completada, el avance es una de tres.
2. Una unidad sin vínculo, una unidad cuya actividad vinculada está incompleta y una unidad cuyo vínculo fue retirado siguen pendientes en el total.
3. Una actividad complementaria, una asignación retirada o una unidad de una ruta histórica no aumenta el avance de la ruta vigente. Una asignación no cuenta para dos unidades.
4. Un negocio que efectivamente no tiene ruta muestra 0 %; la indisponibilidad de la fuente no prueba que no exista ruta.
5. Una versión asignada sin unidades se informa como «No disponible» y se trata como inconsistencia; no se calcula 0/0 ni se presenta como un negocio sin ruta.
6. Una actividad aprobada vinculada a una unidad cuenta como completada en Avance aunque falten campos obligatorios para sincronizar con HubSpot.

### Historia 2 — Consultar estado general de seguimiento (P1)

Como persona autorizada, quiero ver en la tabla existente de Estudiantes el estado general de seguimiento por separado del avance de ruta, para identificar la proporción de fallos de las actividades elegibles. El encabezado de esta columna es «Estado».

1. Con resultados elegibles, calcular la proporción de actividades fallidas respecto de las actividades elegibles con resultado y presentar el estado correspondiente.
2. Aplicar verde de 0 a 10 %, amarillo más de 10 a 30 %, naranja más de 30 a 60 % y rojo más de 60 a 100 %. Mostrar «Adecuado», «Atención», «Prioridad alta» y «Crítico», respectivamente, con el color como apoyo y el rango disponible como descripción accesible.
3. Cuando no hay ningún valor capturado para las actividades consideradas, mostrar «Sin resultados», incluso si existe un registro vacío. Si hay algún valor capturado pero ningún resultado de criterio es elegible, mostrar «Sin resultados suficientes». La falta de un campo obligatorio de captura para sincronización no impide evaluar la aprobación ni excluye por sí sola un resultado del cálculo. Una fuente de resultados indisponible se muestra como «No disponible» y no se presenta como ausencia confirmada.
4. Una actividad adicional o complementaria no vinculada a una unidad de la ruta vigente no entra en el cálculo del estado, aunque tenga un resultado registrado. Solo se consideran asignaciones activas vinculadas a unidades de la ruta vigente; se excluyen retiradas y rutas históricas.
5. Un negocio que efectivamente no tiene ruta muestra «Sin ruta» en Estado. Su Avance sigue siendo 0 %.
6. Si el criterio es completitud de módulos, un módulo reprobado determina que la unidad está reprobada y cuenta de inmediato como fallo en el agregado, incluso si otro módulo está pendiente. La ausencia de campos obligatorios de captura para sincronización no modifica esa evaluación ni excluye ese fallo.

## Requisitos funcionales

- **RF-001**: El sistema DEBE calcular y presentar el avance de la ruta vigente y el estado general de seguimiento como indicadores distintos. El avance se expresa como unidades completadas sobre total y porcentaje.
- **RF-002**: El denominador del avance DEBE ser la suma de actividades concretas y espacios reservados de la versión vigente asignada. Los espacios repetidos son unidades separadas; una actividad vinculada satisface como máximo una unidad.
- **RF-003**: El numerador DEBE contar exclusivamente unidades vinculadas a asignaciones activas cuya actividad tenga el criterio aprobado. Una actividad aprobada cuenta como completada para Avance aunque falten campos obligatorios para sincronizar con HubSpot. Esta decisión posterior sustituye para RUT-06 la condición contraria de SEG01-D02; conciliar los contratos y consumidores afectados antes de habilitar la integración. Los campos faltantes siguen condicionando la sincronización, sin que eso implique que haya ocurrido un envío.
- **RF-004**: El retiro o desvinculación deja pendiente la unidad de la ruta vigente, sin sustituir automáticamente la actividad; se conserva el historial. Las actividades complementarias y las de versiones históricas no aumentan el avance vigente.
- **RF-005**: Un negocio sin ruta DEBE presentar 0 % de avance y «Sin ruta» en Estado, una vez confirmada su ausencia. Una ruta asignada sin unidades DEBE presentarse como «No disponible» y tratarse como inconsistencia; NO DEBE calcularse 0/0 ni mostrarse como un negocio sin ruta.
- **RF-006**: El estado general DEBE usar los umbrales del escenario 2 y considerar exclusivamente asignaciones activas vinculadas a unidades de la ruta vigente. Las actividades adicionales, retiradas o de rutas históricas NO DEBEN contar en el numerador ni en el denominador del estado. Para completitud de módulos, un módulo reprobado DEBE contar inmediatamente como fallo aunque otros módulos no tengan resultado. La ausencia de campos de captura obligatorios para sincronización NO DEBE modificar la aprobación ni excluir del agregado un resultado evaluable, incluso reprobado. Esta decisión posterior sustituye para este cálculo la exclusión de SEG-04 por falta de esos campos; debe conciliarse con sus consumidores. NO DEBE permitir sobreescritura manual sin aprobación.
- **RF-007**: Resultados y criterios DEBEN consultarse por identidad de asignación y su configuración histórica, respetando permisos por negocio. Las fuentes no disponibles NO DEBEN presentarse como 0 %, ruta ausente o «Sin resultados»; distinguir ausencia confirmada, indisponibilidad y falta de autorización.
- **RF-008**: El registro y corrección de resultados, la asignación y retiro, el envío real a HubSpot y las consultas gerenciales corresponden a sus historias propietarias. Esta historia integra sus fuentes y no habilita escrituras en HubSpot.
- **RF-009**: La interfaz DEBE agregar a la tabla existente de Estudiantes dos columnas con los encabezados «Avance» y «Estado». «Avance» muestra unidades completadas, total y porcentaje de ruta; «Estado» muestra el estado general de seguimiento con texto además de color. Este último es distinto del estado del negocio (Activo, Egresado, Excluido o Retiro voluntario), cuyo filtro separado se conserva. La tabla DEBE ser utilizable por teclado y adaptarse a móviles y escritorio. El contrato de lectura se define durante la planificación.
- **RF-010**: Los porcentajes DEBEN mostrarse con hasta dos decimales, redondeando al más cercano y los empates hacia arriba, sin ceros innecesarios; las comparaciones con umbrales y filtros DEBEN utilizar la proporción sin redondear. El filtro de Avance DEBE admitir un intervalo inclusivo, combinarse con los demás filtros activos y aplicarse antes de paginar, conforme a EST-03 y HUB-02. Si un valor aproximado coincide con un límite que la proporción exacta ha superado, se DEBE explicar la aproximación cuando se muestre ese valor; no depender solo del color. El conteo de unidades acompaña el porcentaje de Avance, incluso cuando el redondeo muestre 0 % o 100 %.
- **RF-011**: Al existir valores capturados pero ningún resultado de criterio elegible, el Estado DEBE mostrar «Sin resultados suficientes»; cuando no hay ningún valor capturado para las actividades consideradas, «Sin resultados», incluso si existe un registro vacío. Los datos parciales no se confunden con indisponibilidad de la fuente.
- **RF-012**: La columna «Estado» de seguimiento DEBE tener un filtro desplegable propio con selección exacta, separado del filtro de estado del negocio. Mostrar opciones descriptivas para los rangos y los estados sin resultados o sin ruta; combinar el filtro con los demás antes de paginar. La API conserva por compatibilidad la búsqueda textual anterior. El marcador «No disponible» no constituye un valor de origen para filtrar.
- **RF-013**: Si un filtro activo requiere Avance o Estado y la fuente no permite evaluar ese indicador para uno o más negocios candidatos, DEBEN mostrarse las coincidencias confirmadas disponibles y advertir que la lista y los totales son parciales. No convertir el dato desconocido en 0 % ni presentarlo como una coincidencia o no coincidencia confirmada. Si no hay coincidencias confirmadas y existen candidatos indeterminados, la tabla informa que la búsqueda es parcial sin afirmar que no existen coincidencias. El tratamiento de permisos sigue siendo independiente y cerrado ante autorización no verificable.

### Entidades clave

- **Ruta asignada y versión vigente**: composición de unidades asociada al negocio actual; las versiones históricas conservan sus vínculos.
- **Unidad y vínculo**: actividad concreta o espacio reservado; un vínculo conecta una unidad con una asignación activa del mismo negocio.
- **Asignación y resultado**: identidad, estado, criterio y plantilla históricos y resultado asociado; una reasignación tiene identidad nueva y no copia resultados anteriores.
- **Estado agregado**: proporción de fallos entre resultados elegibles de asignaciones activas vinculadas a la ruta vigente; las actividades adicionales no cuentan. Un módulo reprobado cuenta inmediatamente como fallo y la ausencia de campos obligatorios de captura para sincronización no altera la aprobación ni excluye por sí misma el resultado.

## Chequeo de constitución

**Versión revisada**: 4.3.0.

| Tema | Aplicación |
|------|------------|
| Alcance y trazabilidad | RUT-06 y sus criterios AC01–AC03; RUT-03, SEG-01/SEG-02 y TIP-02; conflictos y decisiones en la tabla siguiente. Buzones fuera de alcance. |
| Datos y reglas | Indicadores independientes por negocio; composición de versión y resultados por asignación; conservar historial. Una aprobación cuenta para Avance aunque falten campos de sincronización; conciliar esta decisión posterior con SEG01-D02 antes de habilitar la integración. RF-001–RF-007. |
| Seguridad y privacidad | Autenticación y autorización de lectura por negocio; minimizar información y no exponer resultados individuales fuera de sus permisos. RF-007. |
| Arquitectura y límites | API .NET y frontend Next.js según constitución; contratos y disponibilidad de fuentes por acordar durante planificación. RF-007–RF-008. |
| HubSpot, IA y efectos externos | Lecturas ordinarias de datos CRM mediante caché común cuando correspondan; sin escritura CRM ni uso de IA en esta historia. RF-008. |
| Interfaz y accesibilidad | Columnas «Avance» y «Estado» en la tabla de Estudiantes; conservar el filtro separado de estado del negocio. Sistema visual del Hub, texto además de color, teclado y diseño responsivo. RF-009. |
| Pruebas unitarias y documentación | Probar cálculos, límites, permisos, ausencia y fallos con datos sintéticos y documentar evidencias; la estrategia general de integración sigue pendiente. |

## Decisiones pendientes

| ID y fuente | Decisión o conflicto | Responsable propuesto | Impacto y trabajo bloqueado | Estado |
|---|---|---|---|---|
| PRO-20 / SEG-04 / decisión de la persona usuaria | El estado usa asignaciones activas vinculadas a la ruta vigente; excluye adicionales, retiradas e históricas. Sin ruta muestra «Sin ruta». | Persona usuaria; equipos propietarios para integración | Aplicar estas exclusiones a ambos términos de la tasa y probar el negocio sin ruta. | Decisión confirmada en esta conversación; integración pendiente. |
| PRO-16 / SEG-03–SEG-04 / TIP-02 / decisión de la persona usuaria | Con completitud de módulos, un módulo reprobado cuenta inmediatamente como fallo aunque falten otros módulos. Los campos obligatorios de captura no determinan aprobación: condicionan la sincronización con HubSpot y su ausencia no excluye un resultado evaluable del estado. | Persona usuaria; equipos de seguimiento y reportes para conciliación | Sustituye para el agregado la exclusión de SEG-04 en esos casos; conciliar contratos y consumidores antes de habilitar la integración. | Decisión posterior confirmada en esta conversación; conciliación documental y técnica pendiente. |
| RUT06-D03 / SEG01-D02 / decisión de la persona usuaria | Una actividad aprobada cuenta como completada para Avance aunque falten campos obligatorios para sincronizar con HubSpot; la falta de esos campos condiciona la sincronización. Esto sustituye la condición contraria de SEG01-D02 para Avance. | Persona usuaria; equipos SEG-01/SEG-02, RUT-06, SEG-04 y reportes para conciliación | Alinear los contratos y consumidores con la aprobación y la elegibilidad de sincronización por separado; el comportamiento existente y su integración requieren adaptación y validación. | Decisión posterior confirmada en esta conversación; conciliación e integración pendientes. |
| RUT06-D01 / RUT-03 modelo / decisión de la persona usuaria | Mostrar hasta dos decimales y comparar con proporciones sin redondear. | Persona usuaria; equipos de interfaz y API para integración | Definir formato coherente y probar umbrales y filtros en sus límites. | Confirmada en esta conversación; validación pendiente. |
| PRO-13 / RUT-02 / decisión de la persona usuaria | Una versión asignada sin unidades se muestra «No disponible» y se trata como inconsistencia. La creación normal exige al menos una unidad. | Persona usuaria; equipo de datos para tratamiento operativo | No calcular 0/0 ni confundir con ausencia de ruta. | Comportamiento de presentación confirmado; tratamiento operativo e integración pendientes. |
| RUT06-D02 / SEG-04 / decisión de la persona usuaria | Cuando hay datos parciales pero ningún resultado elegible, mostrar «Sin resultados suficientes». | Persona usuaria | Un módulo reprobado sí es elegible de inmediato según PRO-16; campos de captura faltantes no excluyen un resultado evaluable. | Texto confirmado en esta conversación; integración pendiente. |
| RUT06-D04 / HUB-02 / decisión de la persona usuaria | El Estado de seguimiento tiene un filtro desplegable propio; el estado del negocio conserva su filtro separado. | Persona usuaria; equipos HUB-02 y RUT-06 para integración | Aplicar selección exacta, combinación AND y paginación posterior; conservar compatibilidad con la búsqueda parcial de la API. | Confirmado e implementado; coordinación documental con HUB-02 pendiente. |
| RUT06-D05 / HUB-02 / decisión de la persona usuaria | Si el filtro de Avance no puede evaluarse para algunos negocios por información indisponible, mostrar datos disponibles y advertir lista y total parciales. | Persona usuaria; equipos HUB-02 y RUT-06 para integración | No inferir el porcentaje desconocido ni reportar totales completos; comunicar la limitación. | Confirmado en esta conversación; contrato e integración pendientes. |
| RUT06-D06 / SEG-01 / decisión de la persona usuaria | Sin ningún valor capturado: «Sin resultados»; con algún valor y ningún criterio evaluable: «Sin resultados suficientes». | Persona usuaria; equipos de resultados y RUT-06 para integración | Diferenciar registros vacíos de valores capturados; la presencia de `0` o `false` explícitos cuenta como valor. Un módulo reprobado entra inmediatamente como fallo. | Confirmado en esta conversación; implementación y validación pendientes. |
| RUT06-D07 / decisión de la persona usuaria | Aplicar también la advertencia de resultados y totales parciales al filtrar por Estado cuando su valor sea indisponible. | Persona usuaria; equipos HUB-02 y RUT-06 para integración | Incluir filtro de Estado, filtros combinados y caso sin coincidencias confirmadas en el contrato y las pruebas. | Confirmado en esta conversación; implementación y validación pendientes. |
| RUT-03 / SEG-01–SEG-02 / AUTH-02 | Coordinar las fuentes de unidades, vínculos, resultados y permisos, y su disponibilidad real. | Equipos propietarios y responsables de CRM/TI | No habilitar resultados o acceso real sin integración y validación; el diseño y pruebas con datos sintéticos pueden avanzar. | Pendiente de integración. |

## Criterios de éxito

- **SC-001**: En todos los casos probados de rutas válidas, numerador y denominador respetan las unidades, vínculos y aprobación; una actividad aprobada cuenta aunque falten campos obligatorios de sincronización.
- **SC-002**: En todos los casos probados, las actividades ajenas a la ruta vigente no incrementan su avance y retirar una vinculada deja pendiente su unidad.
- **SC-003**: Los límites de todos los umbrales y del filtro inclusivo se comprueban con proporciones sin redondear y resultados elegibles; probar un módulo reprobado con otro pendiente y resultados evaluables con campos de captura faltantes.
- **SC-004**: En los casos probados se distingue una ausencia confirmada de una fuente indisponible y no se revelan datos a personas sin autorización.
- **SC-005**: En todos los casos probados, agregar o modificar un resultado de una actividad adicional no altera el numerador, denominador ni estado general de seguimiento.
- **SC-006**: Los filtros de Estado y Avance se aplican antes de paginar; si no es posible evaluar un filtro activo para candidatos, la lista y los totales se identifican como parciales, sin convertir el valor desconocido en cero ni afirmar ausencia definitiva de coincidencias.

## Supuestos y límites

- Los encabezados «Avance» y «Estado» en la tabla de Estudiantes fueron indicados por la persona usuaria durante la definición de esta historia; no implican cambiar el filtro existente de estado del negocio.
- La persona usuaria aprobó una presentación de Estudiantes coherente con Seguimiento de actividades: aprovechar el ancho disponible, filas alternas, tabla desplazable con encabezados fijos y controles compactos. Las casillas de selección se omiten hasta definir una acción.
- La persona usuaria solicitó la columna «RUTA» con el nombre de la ruta vigente y un filtro desplegable por versión de ruta o «Sin ruta», aplicado antes de paginar. Una ausencia confirmada se muestra como «Sin ruta» y una fuente no verificable como «No disponible»; las rutas se obtienen con la misma autorización de lectura por negocio. La interfaz advierte si faltan opciones o coincidencias por información indisponible.
- La persona usuaria confirmó que las actividades adicionales no cuentan ni para el progreso de ruta ni para el estado general de seguimiento; se consideran para el estado solo asignaciones activas vinculadas a la ruta vigente. Un negocio sin ruta presenta «Sin ruta» en Estado y 0 % en Avance.
- Por decisión posterior, los campos de captura obligatorios para HubSpot no alteran la aprobación y condicionan la sincronización; una actividad aprobada cuenta como completada para Avance aun si faltan. La integración con SEG01-D02 requiere conciliación y validación.
- La persona usuaria aprobó la advertencia para resultados parciales y, posteriormente, solicitó cambiar el filtro textual de Estado por un desplegable y usar las etiquetas «Adecuado», «Atención», «Prioridad alta» y «Crítico», manteniendo colores como apoyo.
- Los porcentajes se limitan a los casos definidos; la evidencia automatizada y los límites de validación constan en quickstart.
- No se consultan negocios anteriores para la asignación y el seguimiento; las actividades y resultados se relacionan con el negocio correspondiente.
