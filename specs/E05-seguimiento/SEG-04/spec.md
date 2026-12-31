# Feature Specification: SEG-04 — Envío controlado de resultados a HubSpot

> **Ampliación TIP-01:** La preparación del envío valida los teléfonos locales y vinculados según [TIP-01](../../E04-rutas-y-asignaciones/TIP-01/spec.md#ampliación-acordada-teléfonos-etiquetas-y-descripción); un teléfono inválido debe corregirse o borrarse antes del envío, y los campos locales no se envían. La implementación local no activa por sí misma escrituras reales.

**Feature Branch**: `OH_SEG-04_Envio-hubspot`

**Created**: 2026-12-29

**Status**: Borrador; activación de escrituras sujeta a decisiones y aprobaciones pendientes.

**Input**: Historia SEG-04 del backlog ajustado: enviar únicamente los campos aprobados a una cuenta de HubSpot y al negocio autorizado al completar una actividad, incluidos resultados por grupo.

## Clarifications

- Destino del envío individual: el identificador de negocio almacenado en el Hub corresponde al ID del negocio de HubSpot que se debe actualizar. El servidor lo obtiene de la identidad del estudiante (`StudentRecord.HubspotDealId`); no se recibe del cliente ni se selecciona otro negocio por inferencia.

### Session 2026-12-29

- Q: Si una actividad ya está completa y se guardó solo en el Hub, ¿cómo debería poder enviarse después a HubSpot? → A: Mediante un botón independiente en la pantalla de resultado, con ícono de carga y tooltip «Enviar a HubSpot»; si ya se envió, mostrar un check con su tooltip en lugar del botón; ocultar el botón cuando la actividad no esté lista para envío.
- Q: Si HubSpot tarda en responder después de pulsar «Enviar a HubSpot», ¿qué debe pasar mientras llega la confirmación? → A: Mostrar «Envío pendiente», impedir otra solicitud del mismo resultado y permitir salir de la pantalla mientras continúa el proceso.
- Q: Si a una persona se le revoca el permiso sobre un estudiante después de solicitar el envío, pero antes de que el sistema envíe los datos a HubSpot, ¿qué debe pasar? → A: Continuar el envío porque la persona tenía permiso cuando se aceptó la solicitud.
- Q: Al completar una actividad para un grupo, ¿cómo debe elegir la persona cuáles resultados enviar a HubSpot? → A: Elegir una vez «Guardar y enviar» para el grupo; se envían únicamente las filas que cumplan los requisitos y permisos.
- Q: ¿Qué debe pasar si alguien intenta modificar los campos que se enviarán mientras el envío está pendiente? → A: Bloquear los campos que determinan la aprobación y los que se enviarán hasta que se confirme o se resuelva el resultado del envío; los campos exclusivamente locales pueden seguir editándose según permisos.

### Session 2026-12-29 — planificación

- Q: Si la persona tiene cambios sin guardar y pulsa el botón independiente «Enviar a HubSpot», ¿qué debe pasar? → A: Pedirle que guarde los cambios antes de enviar.
- Q: ¿Cómo se actualiza una propiedad de selección múltiple del negocio? → A: Añadir las opciones enviadas que no estén presentes, sin eliminar ninguna existente; si la opción ya está, no modificar esa propiedad por ella.
- Q: ¿Cómo se actualizan las propiedades de selección única, texto, número y otros tipos aplicables? → A: Reemplazar el valor de HubSpot con el valor correspondiente del Hub.
- Q: ¿Qué permisos de HubSpot se asumen y qué ocurre ante un rechazo de escritura? → A: Se asume una cuenta administradora con acceso para modificar negocios; si HubSpot rechaza la escritura por permisos, informar que falló.
- Q: ¿Qué conexión de HubSpot debe usar SEG-04? → A: La misma cuenta y configuración que ya usa la API para estudiantes, tipos y actividades; se asume que tiene permisos de administración para escribir negocios.
- Q: Si un campo vinculado opcional está vacío en el Hub, ¿qué pasa con el valor de HubSpot? → A: No enviarlo y conservar el valor existente.
- Q: Si todas las opciones a enviar ya estaban en HubSpot y no hace falta modificar ninguna propiedad, ¿qué estado debe mostrar el Hub? → A: Mostrar «Ya estaba en HubSpot» con un check, sin afirmar que se hizo un envío.
- Q: Si alguien intenta retirar una actividad mientras su envío está pendiente, ¿qué debe pasar? → A: Cancelar el envío pendiente y luego retirar la actividad.
- Q: Si la solicitud ya se envió a HubSpot y aún no hay respuesta, ¿qué debe pasar al intentar el retiro? → A: Esperar a conocer o resolver el resultado antes de retirarla.

## User Scenarios & Testing

### Historia 1 — Guardar y enviar un resultado individual autorizado (P1)

Como persona autorizada de Fundación Monge, quiero guardar y enviar un resultado completo a HubSpot para que los datos aprobados de esa actividad queden reflejados en el negocio correcto.

**Por qué esta prioridad**: es el resultado central de SEG-04 y evita registros externos incompletos o en el negocio equivocado.

**Prueba independiente**: con datos sintéticos, permisos vigentes, un negocio activo válido y propiedades vinculadas, guardar y solicitar el envío de un resultado completo; verificar que solo los valores vinculados lleguen al negocio indicado y que la actividad se identifique como sincronizada solo tras una confirmación confiable.

**Escenarios de aceptación**:

1. **Dado** un resultado completo, un mapeo autorizado para su tipo y una persona con permisos por acción y negocio, **cuando** elige «Guardar y enviar a HubSpot», **entonces** se conserva el resultado local y se envían exclusivamente los valores autorizados al negocio correspondiente, en la única cuenta aprobada.
2. **Dado** un avance parcial o un resultado que no satisface el criterio o carece de algún campo requerido para captura, **cuando** se guarda, **entonces** se conserva localmente y no se envía a HubSpot.
3. **Dado** un resultado completo, **cuando** se elige «Guardar solo en el Hub», **entonces** se conserva localmente sin solicitar envío ni presentarlo como sincronizado; «Cancelar» no confirma el guardado ni solicita envío.
4. **Dada** una propiedad vinculada inexistente, incompatible o con opciones obsoletas, **cuando** se intenta el envío, **entonces** se informa el error y no se confirma la escritura; el guardado local autorizado sigue disponible.
5. **Dado** un resultado guardado únicamente en el Hub y listo para envío, **cuando** se consulta su pantalla, **entonces** aparece un botón independiente con ícono de carga y tooltip «Enviar a HubSpot»; al elegirlo se solicita el envío sin exigir modificar o volver a capturar los datos.
6. **Dado** un resultado que no está listo para enviar, **cuando** se consulta su pantalla, **entonces** el botón de envío independiente no se muestra. Tras un envío confirmado, un ícono de check con tooltip de envío confirmado reemplaza al botón; si una verificación confiable demuestra que no era necesaria ninguna escritura, se muestra el check con «Ya estaba en HubSpot» conforme a RF-021. Si hay una corrección local posterior a un envío confirmado, el tooltip indica «Último envío confirmado» y no afirma que los valores corregidos fueron enviados.
7. **Dado** que hay cambios sin guardar en un resultado, **cuando** la persona consulta la acción independiente de envío, **entonces** se le indica que debe guardarlos primero y no se ofrece el botón de envío independiente hasta que se guarden y el resultado sea elegible. La opción explícita de «Guardar y enviar a HubSpot» del diálogo conserva su comportamiento.
8. **Dada** una propiedad de selección múltiple con opciones existentes, **cuando** se envían opciones del Hub, **entonces** se agregan solo las que falten y nunca se eliminan opciones existentes; una opción ya presente no modifica esa propiedad por sí sola.
9. **Dada** una propiedad de selección única, texto, número u otro tipo admitido no múltiple, **cuando** se envía su valor del Hub, **entonces** el valor de HubSpot se reemplaza con el valor enviado.
10. **Dada** una solicitud rechazada por HubSpot por falta de permisos, **cuando** se informa el resultado, **entonces** se indica que la escritura falló, se conserva el resultado local y no se muestra como confirmada.
11. **Dado** un campo opcional vinculado sin valor en el Hub, **cuando** se envía el resultado, **entonces** ese campo se omite y el valor que ya tiene el negocio en HubSpot se conserva.
12. **Dado** que todas las opciones a enviar ya estaban presentes en HubSpot y ninguna otra propiedad requiere actualización, **cuando** se verifica esa situación con una lectura confiable del negocio correcto, **entonces** no se hace una escritura y se muestra un check con «Ya estaba en HubSpot», sin afirmar que se hizo un envío.

### Historia 2 — Completar para un grupo autorizado (P1)

Como persona coordinadora autorizada, quiero que los resultados de un grupo se traten por estudiante para que cada negocio reciba únicamente sus propios datos.

**Por qué esta prioridad**: SEG-04-AC04 incluye explícitamente el flujo grupal; la autorización y el resultado pueden variar por fila.

**Prueba independiente**: con dos filas sintéticas válidas con valores e identificadores distintos y una tercera no autorizada o incompleta, comprobar los destinos y valores individuales, sin enviar la tercera fila ni impedir las filas elegibles.

**Escenarios de aceptación**:

1. **Dado** un grupo permitido, **cuando** la persona elige una vez «Guardar y enviar» para el grupo, **entonces** se evalúan y autorizan individualmente cada fila, su resultado, su mapeo y su negocio vinculado; solo se solicitan envíos para las filas que cumplen las condiciones.
2. **Dado** una fila sin permisos, incompleta o sin correspondencia válida, **cuando** se procesa el grupo, **entonces** esa fila no se envía y su resultado se distingue del de las filas válidas, sin atribuirle un éxito ajeno. Un resultado ya guardado se conserva; no se guardan cambios no autorizados.

### Historia 3 — Conocer el resultado y proteger lo enviado (P1)

Como persona coordinadora, quiero distinguir un guardado local de un envío confirmado y conservar el resultado ante fallas para poder revisarlo sin perder información.

**Por qué esta prioridad**: un resultado local y una escritura externa son hechos distintos y el éxito debe poder comprobarse.

**Prueba independiente**: simular confirmación, fallo y resultado desconocido con datos sintéticos; comprobar la información visible, conservación local y protección de los campos efectivamente enviados.

**Escenarios de aceptación**:

1. **Dado** un envío confirmado por una fuente confiable, **cuando** se consulta la actividad, **entonces** se identifica como sincronizada y se conserva evidencia de la asignación, el éxito y los campos concretos enviados, con su fecha cuando conste.
2. **Dado** un fallo o resultado desconocido, **cuando** se consulta el resultado, **entonces** el avance local se conserva, no se declara un éxito y se comunica el estado disponible para revisión.
3. **Dado** un envío confirmado, **cuando** se consulta el resultado, **entonces** se protegen los campos de aprobación y los efectivamente enviados; la corrección autorizada conserva la advertencia y el historial previstos en SEG-01, sin reenvío automático.
4. **Dado** que se solicitó un envío y todavía no hay respuesta de HubSpot, **cuando** la persona consulta el resultado, **entonces** ve «Envío pendiente», no puede solicitar otro envío del mismo resultado y puede salir de la pantalla sin cancelar el proceso. Al regresar se muestra el estado disponible; no se muestra el check hasta contar con confirmación confiable o con la verificación sin escritura de RF-021.
5. **Dado** que una solicitud fue aceptada tras comprobar los permisos vigentes, **cuando** se revoca posteriormente el permiso de su solicitante antes de enviarla a HubSpot, **entonces** la solicitud continúa, siempre que siga cumpliendo las demás validaciones aplicables. La revocación impide nuevas solicitudes y consultas no autorizadas.
6. **Dado** un envío pendiente, **cuando** una persona intenta editar un campo que determina la aprobación o se enviará, **entonces** el cambio se impide hasta resolver el resultado; los campos exclusivamente locales que no determinan la aprobación siguen editables según permisos. Si el resultado es incierto, la protección continúa hasta resolverlo. Tras una confirmación se aplica la protección y corrección de SEG-01. Si se confirma que el envío no fue aplicado, termina el bloqueo temporal, sin eliminar una protección derivada de una confirmación previa.
7. **Dado** un envío pendiente que todavía no inició su despacho, **cuando** una persona autorizada retira la actividad, **entonces** se cancela la solicitud antes de retirar la asignación y no se envía a HubSpot. Si el despacho ya inició o no se puede descartar que haya iniciado, el retiro espera a que se conozca o resuelva el resultado; se explica el motivo y no se afirma una cancelación que no puede garantizarse.

### Casos límite

- Al aceptar una solicitud, si no pueden comprobarse la sesión, los permisos o la cobertura, se rechaza. Una revocación de permisos posterior no cancela una solicitud ya aceptada; se aplica a nuevas solicitudes y consultas. Si el estado del negocio o de la asignación deja de permitir la escritura o no puede comprobarse antes de efectuarla, no se realiza; negocios históricos son de solo lectura.
- Si existen varios negocios activos del mismo contacto en el pipeline SoyCambio configurado, o el destino es ambiguo o desconocido, no se elige uno por inferencia ni se envía a un negocio diferente. Se ignoran otros pipelines.
- Una propiedad inexistente, obsoleta o no aprobada, una opción o valor no autorizado, o un mapeo incompleto impiden el envío afectado; no se crean propiedades ni valores en CRM.
- El guardado local y la confirmación externa son independientes. Si no puede determinarse si HubSpot aplicó una solicitud, no se afirma ni éxito ni fracaso definitivo ni se repite de forma que pueda duplicar un envío ya aplicado; la resolución y reintento corresponden a SEG-05.
- Una corrección concurrente con la solicitud o confirmación no debe hacer que la evidencia describa como enviados valores posteriores. Los campos de aprobación y los que se enviarán permanecen protegidos mientras el resultado esté pendiente o incierto; una falla confirmada sin aplicación termina solo esa protección temporal. Si la evidencia o el estado de disponibilidad de envío no se pueden verificar, no se elude la protección de SEG-01.
- La corrección posterior conserva «Último envío confirmado» como hecho histórico y no acredita que los valores corregidos coincidan con HubSpot. Una reasignación no hereda silenciosamente evidencia de otra asignación.

## Requirements

### Functional Requirements

- **RF-001**: El sistema DEBE permitir solicitar el envío individual de un resultado completo al elegir expresamente «Guardar y enviar a HubSpot» o, si ya fue guardado solo en el Hub y está listo para envío, mediante un botón independiente en la pantalla de resultado, sin exigir modificar o volver a capturar los datos. El botón DEBE tener un ícono de carga y tooltip «Enviar a HubSpot»; no DEBE mostrarse cuando la actividad no esté lista para envío. Si hay cambios sin guardar, DEBE indicar que es necesario guardarlos primero y ocultar el botón independiente hasta guardarlos y verificar nuevamente la elegibilidad. Esto no elimina la opción explícita «Guardar y enviar a HubSpot» del diálogo. Tras una confirmación, DEBE sustituirse por un ícono de check con tooltip de envío confirmado; después de una corrección local, el tooltip DEBE decir «Último envío confirmado» sin afirmar que se enviaron los valores corregidos. También DEBE permitir guardar solo localmente y cancelar conforme al diálogo de SEG-01. [SEG-04-AC01–AC02; SEG-01 RF-006]
- **RF-002**: Para completar y poder enviar, el criterio efectivo de la asignación DEBE cumplirse y todos sus campos marcados como requeridos para captura, locales o vinculados, DEBEN estar presentes. Guardar avance parcial no envía información. Esta marca no implica que un campo local deba enviarse. [SEG01-D02; SEG-01 RF-003–RF-005]
- **RF-003**: El envío reutiliza la cuenta y las propiedades vinculadas existentes sin una habilitación manual por tipo. Antes de escribir DEBEN validarse el negocio, la correspondencia local y los metadatos vigentes de HubSpot; si una propiedad o sus opciones no existen o son incompatibles, el Hub informa el error. No se crean propiedades ni opciones ni se infieren correspondencias obsoletas. [Decisión posterior del responsable, 2026-12-30; SEG-04-AC01–AC03; D-03; INT-02]
- **RF-004**: El destino DEBE ser el negocio CRM correcto vinculado a la asignación y autorizado, dentro del pipeline SoyCambio configurado. La identidad, actividad y destino DEBEN comprobarse por fila; la ambigüedad o imposibilidad de verificación impide la escritura. [SEG-04-AC04; constitución II]
- **RF-005**: El sistema DEBE autenticar y autorizar cada solicitud por negocio y asignación, verificando permisos, vigencia de sesión y cobertura, estado de negocio y asignación antes de aceptarla. Si el permiso de la persona solicitante se revoca después de aceptar la solicitud, el envío aceptado DEBE continuar sin requerir que la persona conserve el permiso o la sesión; la revocación DEBE aplicarse a nuevas solicitudes y consultas. Antes de escribir, DEBE comprobarse que el negocio y la asignación aún permiten la operación; si no se puede comprobar o ya no la permiten, no se escribe. No DEBE modificar negocios históricos ni aceptar filas no autorizadas.
- **RF-006**: Para completar un grupo, el sistema DEBE permitir elegir una vez «Guardar y enviar» para el grupo y solicitar envío únicamente para las filas que cumplan los requisitos y permisos. El envío grupal DEBE conservar los valores propios y el destino de cada fila; evaluar elegibilidad y permisos individualmente; conservar los resultados ya guardados sin aceptar cambios no autorizados; y distinguir para cada fila solicitudes aceptadas, no elegibles y resultados conocidos, sin confundirlas con el resultado de otras filas. [SEG-04-AC04; SEG-03]
- **RF-007**: El guardado autorizado DEBE conservar el resultado local aunque falle o no pueda confirmarse el envío; el sistema DEBE distinguir el cierre local del estado de sincronización y comunicar el resultado conocido sin afirmar éxito sin evidencia. Mientras una solicitud espera respuesta, DEBE mostrar «Envío pendiente», impedir otra solicitud para el mismo resultado y permitir salir de la pantalla sin cancelar el proceso. Al volver DEBE mostrar el estado disponible; el check de envío confirmado solo aparece tras una confirmación confiable, y el check de «Ya estaba en HubSpot» requiere la verificación distinta de RF-021. [Alcance §4.3]
- **RF-008**: Una actividad solo DEBE marcarse sincronizada tras una confirmación de éxito confiable de la operación correspondiente. La evidencia DEBE identificar asignación, procedencia verificable de confirmación, resultado, campos concretos enviados y fecha cuando exista; una declaración del cliente no constituye confirmación. [SEG-01 RF-008; SEG04-D01]
- **RF-009**: El sistema DEBE coordinar la confirmación con correcciones concurrentes para conservar evidencia de lo efectivamente enviado, no atribuirle valores modificados después, proteger los campos de aprobación y enviados y mantener la trazabilidad de correcciones. [SEG-01 RF-008–RF-010]
- **RF-010**: La ausencia de confirmación solo puede considerarse autoritativa mientras no exista una vía de envío habilitada ni confirmaciones previas. La activación de SEG-04 o incorporación de confirmaciones DEBE coordinarse con esa condición, incluso ante concurrencia; si el estado o la evidencia necesaria no pueden verificarse, no se permite eludir la protección. [SEG-01, contrato de evidencia]
- **RF-011**: Las solicitudes cuyo resultado ya conste como aplicado NO DEBEN enviarse de nuevo por la misma operación. Un resultado desconocido no se trata como fracaso confirmado para repetirlo; la revisión y los reintentos operativos se coordinan con SEG-05. [SEG-05]
- **RF-012**: El sistema DEBE conservar trazabilidad de actor, fecha, acción, asignación, negocio y resultado conocido sin registrar secretos ni datos personales o valores sensibles innecesarios. Acceso y visualización se limitan a personas autorizadas.
- **RF-013**: La interfaz DEBE explicar el estado real de disponibilidad y envío, identificar las filas afectadas y presentar mensajes comprensibles que no dependan solo del color; DEBE ser usable con teclado y adaptarse a dispositivos móviles y escritorio.
- **RF-014**: Las escrituras reales DEBEN permanecer deshabilitadas por tipo hasta que se aprueben los elementos de D-03 y los permisos, condiciones y controles de SEG04-D01. Las pruebas previas usan datos sintéticos y no constituyen evidencia de una escritura real aprobada.
- **RF-015**: No se incluye crear propiedades o valores en CRM, importar archivos genéricos, conectar plataformas educativas ni desarrollar la revisión y reintentos operativos de SEG-05. Las correcciones posteriores de campos protegidos se replican manualmente según SEG-01, sin reenvío automático.
- **RF-016**: Desde la aceptación de una solicitud y mientras su resultado esté pendiente o incierto, el sistema DEBE impedir cambios en los campos que determinan la aprobación y los identificados para envío, también ante intentos concurrentes. Los campos exclusivamente locales que no determinan la aprobación permanecen editables con los permisos habituales. Con una confirmación de éxito rige la protección de SEG-01; cuando se confirma que el envío no se aplicó termina solo el bloqueo temporal, sin eliminar protecciones por confirmaciones anteriores. Si el resultado es desconocido, el bloqueo temporal continúa hasta resolverlo.
- **RF-017**: Para cada propiedad de selección múltiple destinada a HubSpot, el sistema DEBE añadir únicamente las opciones provenientes del Hub que aún no estén presentes en el negocio y NO DEBE eliminar opciones existentes. Si una opción ya está presente, no DEBE modificar esa propiedad por ella; otras propiedades de la misma solicitud pueden requerir actualización.
- **RF-018**: Para propiedades de selección única, texto, número y otros tipos admitidos que no sean selección múltiple, el sistema DEBE reemplazar el valor de HubSpot con el valor correspondiente del Hub. La configuración y captura actuales aún no admiten propiedades numéricas; habilitarlas requiere ampliar la compatibilidad y respetar las validaciones acordadas. Los tipos adicionales no se presumen implementados.
- **RF-019**: La integración DEBE reutilizar la cuenta y configuración de HubSpot ya utilizadas por la API en el ambiente correspondiente, sin requerir otra cuenta o credencial específica para SEG-04. Se asume que esa cuenta tiene permisos de administración para modificar negocios. Si HubSpot rechaza la escritura por permisos, el sistema DEBE informar que falló, conservar el resultado local y no afirmar éxito. Esta suposición no sustituye la autorización de cada persona usuaria del Hub ni convierte un rechazo real en éxito.
- **RF-020**: Un campo opcional vinculado que no tiene valor en el Hub NO DEBE enviarse ni borrar el valor existente en HubSpot. Para determinar ausencia se aplican las reglas de presencia vigentes de SEG-01: texto vacío o solo con espacios y selección múltiple vacía son ausentes; `0` y `false` explícitos no lo son. No modificar el valor guardado para realizar la comprobación.
- **RF-021**: Si una lectura confiable del negocio correcto verifica que todas las opciones a enviar ya estaban presentes y ninguna otra propiedad requiere actualización, NO DEBE efectuarse una escritura; el sistema DEBE mostrar un check con «Ya estaba en HubSpot», diferenciando esta verificación de una confirmación de envío exitoso. No fabricar evidencia de escritura ni atribuir como enviados campos que solo se comprobaron. Si cambian después los datos locales verificados, no afirmar que los valores actuales siguen comprobados sin una nueva verificación. Una protección por envío confirmado previo se conserva conforme a SEG-01.
- **RF-022**: Si una persona autorizada solicita retirar una actividad con una solicitud aún no despachada, el sistema DEBE cancelar la solicitud y retirar la asignación de forma coordinada, impidiendo que se despache. Si el despacho ya inició o no puede descartarse que haya iniciado, DEBE posponer el retiro hasta conocer o resolver el resultado e informar el motivo. Un resultado incierto no se considera cancelación confirmada. El retiro conserva resultados e historial y no revierte silenciosamente efectos externos ya realizados.

### Key Entities

- **Asignación y resultado**: actividad vinculada a un negocio, con criterio, campos, valores y revisión propios; la reasignación tiene identidad distinta.
- **Correspondencia vinculada**: propiedad principal del tipo, valor de origen de la actividad y propiedades especiales vinculadas; se valida al enviar sin una aprobación manual por tipo.
- **Solicitud de envío por fila**: intención autorizada de enviar un conjunto concreto de valores de una asignación a su negocio; su resultado puede ser pendiente, confirmado, fallido o desconocido según la evidencia disponible.
- **Confirmación**: evidencia confiable del éxito para la asignación y campos efectivamente enviados, distinguible de correcciones locales posteriores.

## Chequeo de constitución

**Versión de la constitución revisada**: 4.3.0.

| Tema | Aplicación a esta feature y referencias |
|------|------------------------------------------|
| Alcance y trazabilidad | SEG-04 del backlog y AC01–AC04; RF-001–RF-006. El ID SEG-04 de reglas describe el estado de seguimiento y no es esta historia. Excluir buzones y lectura de imágenes. |
| Datos y reglas de negocio | RF-002, RF-004 y RF-008–RF-010; negocio, asignación, resultado, identidad y evidencia separados; conservar historial. |
| Seguridad, permisos y privacidad | RF-005, RF-012, RF-014 y RF-016; autorización por acción y registro, cobertura, bloqueo de campos y minimización de datos. |
| Arquitectura y límites | RF-003–RF-004: una cuenta y un negocio autorizado; SEG-01 aporta captura y protección, SEG-03 flujo grupal y SEG-05 gestión de excepciones. |
| HubSpot, IA y efectos externos | RF-003, RF-007–RF-011 y RF-014–RF-015; solo escritura aprobada, sin inferir mapeos ni efectos sin confirmación; IA no aplica. |
| Interfaz y accesibilidad | RF-013 y escenarios; estados claros, teclado y adaptación a distintos dispositivos. |
| Pruebas unitarias y documentación | RF-001–RF-022; verificar reglas, permisos, estados, concurrencia y fallas con datos sintéticos y documentar decisiones antes de activar escrituras. |

## Decisiones pendientes

| ID y fuente | Decisión o conflicto | Responsable | Impacto | Trabajo bloqueado y trabajo que puede avanzar | Estado / resolución |
|-------------|----------------------|-------------|---------|-----------------------------------------------|---------------------|
| D-03 / backlog / INT-02 / SEG04-D01 | Uso para escritura de las propiedades y opciones configuradas por tipo y datos reales; validación de procedencia de confirmación y campos enviados. | Belkis, administración HubSpot, Fundación Monge y TI | RF-003, RF-008 y RF-014. | Reutilizar la conexión y configuración existentes y validar metadatos al enviar, sin habilitación por tipo. | Resueltos reglas de añadir/reemplazar y uso de la conexión existente con cuenta administradora asumida; validación de uso real y evidencia pendientes. |
| D-04 / backlog / constitución II | Validación institucional de acceso, identidad y datos necesarios para el negocio de destino; la regla vigente limita a SoyCambio y no selecciona automáticamente uno entre varios activos. | Fundación Monge, CRM y TI | RF-004–RF-005. | Bloquea destinos y accesos no validados; se puede diseñar el manejo de ambigüedad. | Regla de negocio activa confirmada; accesos y validaciones relevantes pendientes. |
| P-07 / SEG-01 | Campos por actividad y validaciones específicas todavía no aprobados; presencia de campos requeridos y escala de calificación ya tienen decisiones posteriores. | Fundación Monge y Coordinación | RF-002 y elegibilidad. | Bloquea reglas y valores no aprobados; no impide trabajar con configuraciones sintéticas o reglas confirmadas. | Parcialmente resuelto; otros campos y validaciones pendientes. |
| SEG04-D02 / SEG-01 y SEG-05 | Resolución de estados inciertos, control de duplicados y coordinación de correcciones concurrentes y evidencia; política operativa de reintentos. | Fundación Monge, administración HubSpot y TI (propuestos) | RF-008–RF-011. | Bloquea activar el comportamiento no definido; se pueden especificar prevención de éxito falso y preservación local. | Pendiente; coordinar con SEG-05 y contratos de SEG-01. |
| SEG04-D03 / SEG-01 y SEG-03 | Integración del flujo grupal, permisos y resultados por fila con SEG-03. | Responsable de producto y Coordinación (propuestos) | RF-006. | Coordinar los detalles de integración con SEG-03; avanzar con criterios individuales y pruebas sintéticas. | Resuelto el mecanismo de elección: «Guardar y enviar» una vez para el grupo y validar cada fila; detalles de integración pendientes. |
| SEG04-P04 / RF-008 y RF-017 | Estado visible cuando todas las opciones ya estaban presentes y no hizo falta escribir ninguna propiedad. | Responsable del producto | Distinguir evidencia de lectura de confirmación de envío; no fabricar un efecto remoto. | Implementar y probar el check «Ya estaba en HubSpot» con verificación confiable, sin escritura. | Resuelto: check con mensaje específico, sin afirmar que se hizo un envío. |

## Success Criteria

### Measurable Outcomes

- **SC-001**: En el 100 % de los escenarios de prueba con mapeo y permisos aprobados de forma sintética, cada envío confirmado corresponde a la asignación, negocio y campos autorizados de esa fila.
- **SC-002**: En el 100 % de pruebas de avance parcial, guardado solo local, mapeo incompatible, destino ambiguo o falta de permisos al solicitar, no se realizan escrituras externas. En el 100 % de pruebas de revocación posterior a una aceptación autorizada, el envío aceptado continúa sujeto a las demás validaciones y se rechazan nuevas solicitudes no autorizadas.
- **SC-003**: En el 100 % de escenarios de fallo o resultado desconocido, los resultados locales se conservan y no se muestra una confirmación de éxito inexistente. En el 100 % de pruebas con respuesta pendiente, salir y volver no cancela el proceso, se muestra el estado disponible y no se acepta otra solicitud para el mismo resultado mientras espera respuesta.
- **SC-004**: En el 100 % de pruebas grupales con al menos dos valores y destinos distintos, cada fila elegible conserva su correspondencia y las filas no elegibles no se envían.
- **SC-005**: En el 100 % de pruebas de concurrencia y corrección posteriores a confirmación, la evidencia conserva los campos realmente enviados y no presenta los valores corregidos como confirmados.
- **SC-006**: En una prueba con al menos cinco personas usuarias y datos sintéticos, al menos el 80 % identifica si un resultado quedó solo local, confirmado o sin confirmación y reconoce qué acción tomar, sin ayuda en cinco minutos.
- **SC-007**: En el 100 % de pruebas de envío pendiente o incierto, se rechazan cambios a los campos de aprobación y de envío, incluidos intentos concurrentes; los campos exclusivamente locales que no determinan la aprobación respetan los permisos habituales. Tras una falla confirmada sin aplicación se libera solo el bloqueo temporal; tras éxito se aplica la protección de SEG-01.
- **SC-008**: En el 100 % de pruebas de selección múltiple, las opciones existentes se conservan y solo se agregan las faltantes; repetir una opción presente no modifica esa propiedad. En el 100 % de pruebas de selección única, texto y números admitidos, el valor del Hub reemplaza el anterior. Un rechazo simulado por permisos se informa como fallo sin perder el resultado local.
- **SC-009**: En el 100 % de pruebas, los campos opcionales sin valor se omiten y conservan el valor remoto, mientras `0` y `false` explícitos no se tratan como ausencia. Si todas las opciones ya estaban presentes y ninguna otra propiedad requiere modificación, no se hace escritura y se muestra «Ya estaba en HubSpot» con check, sin registrar un envío ficticio.
- **SC-010**: En el 100 % de pruebas de concurrencia entre retiro y despacho, si se cancela antes de despachar no ocurre envío; si el despacho inició o pudo iniciar, no se confirma el retiro hasta conocer o resolver el resultado. No se pierde historial.

## Assumptions

- La historia SEG-04 del backlog es la fuente de alcance; no debe confundirse con la regla SEG-04 de cálculo del estado de seguimiento.
- SEG-01 provee captura individual, criterio, diálogo, historial y corrección; SEG-03 provee la selección y captura grupal y SEG-05 la revisión y reintentos. La disponibilidad real de estas dependencias debe verificarse antes de integrar.
- El flujo grupal pertenece al alcance por SEG-04-AC04; una elección explícita de «Guardar y enviar» aplica al grupo y cada fila se valida por separado. Los detalles restantes de integración y activación se coordinan con SEG-03. El guardado local no implica consentimiento para enviar.
- La confirmación histórica y la protección de campos se rigen por SEG-01; una corrección posterior requiere réplica manual y no genera un reenvío automático.
- Los escenarios, aprobaciones y pruebas sintéticas no son autorización institucional ni evidencia de efectos reales. Sin las aprobaciones identificadas, el envío real permanece deshabilitado.
- Fuentes en la raíz del proyecto: docs/insumos/backlog-propuesto-hub-y-buzones-fundacion-monge-ajustado.xlsx, docs/insumos/alcance-funcional-final-del-hub-fundacion-monge.pdf §§4.2–4.4 y 7, docs/insumos/reglas-negocio-y-decisiones-tecnicas.md, .specify/memory/constitution.md y specs/E05-seguimiento/SEG-01/spec.md y contracts/resultados.md. Las decisiones posteriores del proyecto prevalecen sobre propuestas anteriores en el documento de alcance.
