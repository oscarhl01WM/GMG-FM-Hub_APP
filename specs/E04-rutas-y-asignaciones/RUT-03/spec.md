# Especificación de funcionalidad: RUT-03 — Asignar rutas a negocios

**Rama**: `MG_RUT-03_asignar_rutas`.  
**Fecha**: 2026-12-28.  
**Estado**: borrador para revisión; el responsable confirmó RUT-02 concluido. El ajuste de duplicados y el rechazo de versiones legadas pasaron pruebas unitarias y SQL sintéticas parciales. La confirmación individual y el protocolo de edición existen internamente; la habilitación e integración completa siguen pendientes. Los filtros masivos de especialidad y coordinación usan los valores reales visibles del directorio, no UUID locales, según aclaración posterior del responsable.  

**Conciliación posterior:** el responsable dio por completada la conciliación con RUT-02 y confirmó la validación de permisos de Coordinación. Las pruebas técnicas no ejecutadas y la edición HTTP diferida conservan su estado; estas confirmaciones no constituyen habilitación para producción.
**Entrada**: historia RUT-03 del backlog del Hub, constitución 4.0.0, reglas y decisiones posteriores del responsable en esta conversación.

La historia **RUT-03 del backlog** trata de la asignación de rutas; la regla identificada como RUT-03 en el documento de reglas trata de creación y edición de rutas. Las decisiones posteriores del responsable recogidas aquí prevalecen sobre comportamientos anteriores del prototipo y deben conciliarse con las fuentes afectadas antes de implementar.

## Clarifications

### Aclaración posterior del responsable

- En la ficha del estudiante se presenta una lista unificada de actividades y una pestaña de historial. El responsable solicitó retirar el control «Desvincular actividad» de esa ficha y usar «Retirar» para las asignaciones; el retiro elimina el vínculo vigente. Los espacios reservados pendientes conservan la opción de vincular una actividad. Una unidad concreta retirada se oculta de la lista, sin modificar su inclusión en el cálculo de avance. Esta aclaración de interfaz no elimina el contrato HTTP existente de desvinculación.
- Al asignar una ruta desde la ficha de un estudiante, abrir un flujo individual para ese estudiante, sin presentar el selector masivo ni permitir agregar otros negocios. La revisión debe conservar la exclusión de actividades y la confirmación de reemplazo cuando corresponda. «Asignar estudiantes» permanece como acceso independiente para lotes.
- En la revisión de asignación, tanto individual como masiva, no es necesario mostrar la fecha de registro de las actividades. Conservar tipo y etiquetas estables para distinguir homónimos.
- La selección masiva se conserva al cambiar filtros o páginas y muestra un resumen con todos los estudiantes seleccionados, incluidos los que no están visibles. Se puede quitar cualquiera o limpiar toda la selección; si no se pueden consultar nombres, se ofrece reintentar o quitar las selecciones afectadas antes de revisar.
- Al asignar una ruta, todos sus espacios reservados quedan pendientes, aunque el estudiante tenga actividades compatibles. Coordinación elige después la actividad manualmente desde la ficha. La revisión y la confirmación no dependen de la aprobación de actividades; esta decisión sustituye la prioridad automática anterior para la asignación inicial.

### Session 2026-12-28

- Q: ¿Qué debe incluir la primera entrega de RUT-03 respecto a la vinculación de actividades? → A: Incluye la vinculación automática inicial y la vinculación y desvinculación manual posterior; las historias que implementen asignaciones y retiros posteriores incorporarán las reglas automáticas correspondientes. La confirmación previa permite quitar cursos para no asignarlos al asignar la ruta.
- Q: ¿Qué debe pasar si una ruta contiene dos veces la misma actividad concreta? → A: No se permite que la ruta contenga la misma actividad concreta dos veces; si se detecta, se bloquea su asignación hasta corregirla.
- Q: ¿Qué regla aplicar si RUT-02 permite repetir una actividad concreta, pero RUT-03 lo prohíbe? → A: Prohibir las apariciones repetidas y ajustar RUT-02 para que coincida con la regla de RUT-03; tampoco se permiten asignaciones activas simultáneas de la misma actividad para un negocio.
- Q: ¿Qué debe pasar si una ruta contiene una actividad concreta que fue ocultada después de crearla? → A: Bloquear la asignación de toda la ruta mientras contenga esa actividad oculta, siguiendo RUT-02. Esta aclaración sustituye la respuesta anterior que permitía asignarla omitiendo o reutilizando la actividad oculta.
- Q: Si ya existe una versión de ruta con actividades concretas repetidas, ¿cómo debe corregirse para poder asignarla? → A: Crear una nueva versión y quitar manualmente las repeticiones antes de guardarla, conservando la versión original sin cambios.

## Escenarios de usuario y pruebas

### Historia 1 — Asignar una malla con revisión previa (P1)

Como persona coordinadora autorizada, quiero seleccionar una ruta y revisar las actividades que se asignarán a un negocio, para confirmar una malla pertinente y saber qué unidades quedarán pendientes.

**Prueba independiente**: seleccionar un negocio activo autorizado y una ruta activa con actividades válidas; revisar, excluir una actividad y confirmar. La ruta y los elementos aceptados quedan asignados, y la unidad excluida queda pendiente.

**Criterios de aceptación**:

1. Dada una ruta activa con actividades concretas y espacios reservados, al revisar una asignación se muestran las unidades, las actividades nuevas, las ya asignadas que se reutilizarán y las unidades que quedarán pendientes.
2. Dada una actividad concreta seleccionada, al confirmar se asigna al negocio si todavía no tiene una asignación activa de esa actividad.
3. Dada una actividad concreta existente, al confirmar se reutiliza su asignación y resultados, sin crear un duplicado.
4. En la pantalla de confirmación, Coordinación puede quitar cursos u otras actividades concretas para no asignarlos al confirmar; sus unidades quedan pendientes. Si una actividad ya estaba asignada, permanece activa para el negocio con sus resultados y queda excluida de toda la ruta hasta una vinculación manual.
5. Dada una ruta que solo contiene espacios reservados, se permite su asignación; todos los espacios quedan pendientes para vincularse manualmente.
6. Dada una ruta sin actividades concretas ni espacios reservados, se rechaza su asignación y se comunica el motivo.
7. Si cualquier actividad concreta de la ruta tiene configuración incompleta o inválida, se bloquea la asignación de la ruta y se identifica la actividad, incluso si está oculta o se quitó de la revisión.
8. Si la misma actividad concreta aparece dos veces en la ruta, se rechaza la asignación y se informa que la ruta debe corregirse.
9. Si una ruta tiene varias versiones activas elegibles, cada una se ofrece con su nombre y número de versión para que Coordinación elija cuál asignar; las versiones inactivas no se ofrecen.
10. Si la ruta contiene una actividad concreta oculta, se bloquea la asignación completa y se informa el motivo, incluso si la actividad ya está asignada al negocio o se quitó de la revisión.
11. Si una versión ya guardada contiene actividades concretas repetidas, se conserva sin cambios y no se asigna; para corregirla se crea una nueva versión y se quitan manualmente las repeticiones antes de guardarla.
12. Una confirmación individual interrumpida puede reintentarse sin duplicar la asignación ni registrar dos veces su éxito. La nueva asignación conserva una copia de la configuración válida al confirmar; la reutilizada mantiene su copia y resultados anteriores.

### Historia 2 — Vincular actividades a espacios reservados (P1)

Como persona coordinadora, quiero que las actividades ya asignadas se relacionen con las unidades adecuadas de la malla, para aprovechar sus resultados sin contarlas dos veces.

**Prueba independiente**: asignar una ruta con una actividad concreta y dos espacios del mismo tipo a un negocio con varias actividades de ese tipo; verificar que la concreta se asigna o reutiliza y los dos espacios quedan pendientes para elección manual.

**Criterios de aceptación**:

1. Una actividad concreta y dos espacios del mismo tipo constituyen tres unidades independientes.
2. Al asignar la ruta se vinculan las actividades concretas que ya existan en el negocio; una actividad solo cubre una unidad de la ruta.
3. Todos los espacios reservados quedan pendientes al asignar la ruta; la existencia o aprobación de actividades compatibles no cambia ese resultado.
4. Coordinación puede elegir manualmente una actividad compatible para cada espacio desde la ficha del estudiante.
5. Una actividad oculta que ya está asignada al negocio puede vincularse a un espacio compatible y conserva sus resultados, siempre que la ruta no contenga actividades concretas ocultas, que bloquean toda la asignación.
6. Una actividad excluida expresamente permanece fuera de toda la ruta, incluso si hay otros espacios compatibles, hasta que Coordinación decida vincularla manualmente.
7. Una actividad ya vinculada permanece en su unidad aunque cambie su estado de aprobación.

### Historia 3 — Asignar rutas a varios negocios (P1)

Como persona coordinadora, quiero revisar y asignar una ruta a varios negocios elegibles, para operar casos generales y conocer las omisiones.

**Prueba independiente**: seleccionar negocios con y sin permiso, con y sin ruta vigente; confirmar una operación y verificar resultados y motivos por negocio.

**Criterios de aceptación**:

1. La selección usa negocios activos; admite búsqueda y filtros combinados, conserva la selección al cambiar filtros y permite seleccionar los resultados filtrados. Muestra todos los seleccionados y cuántos están fuera de la página visible, y permite quitar personas o limpiar la selección.
2. La revisión masiva permite cambios generales para el grupo. Un tratamiento especial por estudiante se realiza en una operación individual.
3. La revisión identifica los negocios con ruta vigente y pide confirmación para reemplazarlas. Si no se confirma, esos negocios se omiten y los demás elegibles continúan.
4. El sistema comprueba el permiso y la elegibilidad de cada negocio al confirmar; los no elegibles se omiten con su motivo.
5. Si las asignaciones de un negocio cambiaron desde la revisión, se omite ese negocio, se explica el motivo y se solicita una nueva revisión; los demás continúan.
6. Si falla el guardado de un negocio, no queda ninguna parte de esa operación aplicada a ese negocio; se informa el motivo y se continúa con los demás.
7. La asignación masiva se inicia desde una página independiente llamada «Asignar estudiantes», accesible desde la navegación principal; no desde la tabla de estudiantes. La ficha abre un flujo individual para su estudiante. La página permite buscar una ruta activa antes de seleccionar negocios y mantiene la revisión previa a la confirmación.

### Historia 4 — Reemplazar una ruta y conservar el historial (P1)

Como persona coordinadora autorizada, quiero reemplazar una ruta vigente con confirmación, para actualizar la malla del negocio sin perder su historial ni sus resultados.

**Prueba independiente**: reemplazar una ruta y consultar tanto la nueva como el historial, las actividades reutilizadas y las complementarias.

**Criterios de aceptación**:

1. La ruta anterior se conserva en el historial y el negocio mantiene una sola asignación de ruta vigente.
2. Las actividades existentes correspondientes a la nueva ruta se reutilizan conforme a las reglas de vinculación; conservan sus resultados.
3. Las actividades de la ruta anterior que no quedan vinculadas a una unidad de la nueva permanecen activas como complementarias, con sus resultados, y no cuentan en el avance de la nueva ruta.
4. Las exclusiones se limitan a la ruta anterior: la nueva revisión puede proponer vincular esas actividades nuevamente.
5. Si se intenta asignar la misma versión de ruta ya vigente, no se crea una asignación adicional ni se alteran las actividades; se muestra «La ruta ya está asignada».

### Historia 5 — Ajustar vínculos después de asignar (P2)

Como persona coordinadora autorizada, quiero vincular o desvincular una actividad de la malla, para corregir la correspondencia sin perder la actividad ni sus resultados.

La vinculación y desvinculación manual se entregan en RUT-03. Las reglas automáticas para actividades asignadas o retiradas posteriormente deben incorporarse en las historias que implementen esas operaciones.

**Prueba independiente**: desvincular una actividad, verificar que permanece asignada con sus resultados y vincularla manualmente a una unidad compatible.

**Criterios de aceptación**:

1. Se puede desvincular una actividad sin retirarla del negocio ni borrar sus resultados; la unidad queda pendiente.
2. La actividad desvinculada queda fuera de toda esa ruta hasta una vinculación manual; no se vuelve a vincular automáticamente a otra unidad compatible.
3. Una persona autorizada puede vincular manualmente una actividad existente a una unidad pendiente compatible, conservando sus resultados y sin vincular la actividad a dos unidades.
4. Si posteriormente se asigna una actividad nueva que corresponde a una unidad concreta pendiente, se vincula automáticamente a esa unidad.
5. Si posteriormente se asigna una actividad nueva y hay espacios pendientes de su tipo, se vincula al primer espacio pendiente por orden de ruta, respetando la prioridad de unidades concretas y las exclusiones explícitas.
6. Si se retira una actividad que cubría un espacio, este queda pendiente; no se sustituye automáticamente por otra actividad ya existente. El historial y los resultados de la asignación retirada se conservan.
7. Al vincular una unidad pendiente, una persona autorizada puede consultar las actividades activas compatibles ya asignadas al mismo negocio, incluidas las excluidas expresamente de esa ruta. No se ofrecen actividades retiradas, de otro negocio ni vinculadas a otra unidad de la ruta. Si no hay candidatas se informa sin modificar la ruta; antes de vincular se vuelven a comprobar compatibilidad, permisos y cambios.
8. Para un espacio reservado pendiente, el diálogo también ofrece actividades visibles y correctamente configuradas de su tipo que nunca se hayan asignado al estudiante. Al elegir una, se crean la asignación y el vínculo en una sola transacción. Las actividades retiradas no se ofrecen y las que corresponden a una unidad concreta pendiente se reservan para esa unidad. La vinculación de una actividad ya asignada conserva sus resultados.

### Casos límite

- Solo se permite una asignación activa de la misma actividad por negocio, identificada por la identidad interna del catálogo, no por el nombre visible.
- Una actividad retirada puede reasignarse si no existe otra asignación activa de la misma actividad. La nueva asignación comienza sin resultados; la retirada y sus resultados permanecen en el historial.
- Si dos actividades distintas tienen el mismo nombre visible, mostrar su tipo. En la revisión de asignación no se muestra la fecha de registro. Si además comparten tipo, mostrar a cada una una etiqueta temporal diferenciadora como «Opción 1» u «Opción 2», estable durante la misma revisión y sus actualizaciones. La etiqueta permite distinguir las opciones de esa revisión, no describe diferencias de contenido; indicar cuando el catálogo no ofrece más detalles. No mostrar la identidad interna ni el valor técnico de origen.
- Si la ruta cambia después de abrir la revisión, se detiene la confirmación y se solicita revisar la ruta actualizada.
- Una ruta inactiva no admite nuevas asignaciones. Los negocios históricos son de solo lectura.
- La ausencia de mapeo para escritura futura en HubSpot no bloquea una asignación local válida.
- Para asignación y seguimiento no se consultan negocios anteriores del estudiante ni se muestra el aviso de curso previo entre negocios.
- Para ordenar actividades cuya fecha y hora de asignación coincidan exactamente se necesita un desempate estable; la selección concreta de ese desempate es una decisión de diseño.
- Una ruta no puede contener más de una vez la misma actividad concreta; repetir espacios reservados del mismo tipo sí representa unidades distintas.

## Requisitos

### Requisitos funcionales

- **RF-001**: El sistema DEBE permitir seleccionar una versión activa y elegible de una ruta y uno o varios negocios activos, para los que la persona tenga autorización de edición. Cuando varias versiones estén activas y sean elegibles, DEBEN ofrecerse con su nombre y número; no se ofrece una versión inactiva.
- **RF-002**: El sistema DEBE presentar una revisión previa comprensible, con actividades concretas, espacios, reutilizaciones, omisiones, exclusiones y reemplazos antes de confirmar.
- **RF-003**: En operaciones masivas los cambios hechos durante la revisión DEBEN aplicarse al grupo; los casos especiales por negocio se gestionan individualmente.
- **RF-004**: La pantalla de confirmación DEBE permitir quitar cursos u otras actividades concretas antes de confirmar, para no asignarlos al negocio; sus unidades quedan pendientes y la plantilla de ruta no se modifica. Para actividades ya asignadas aplica RF-005.
- **RF-005**: Si la actividad excluida ya está asignada, DEBE conservarse activa y mantener sus resultados; DEBE quedar excluida de toda la ruta hasta una vinculación manual, y esto DEBE informarse a Coordinación.
- **RF-006**: El sistema DEBE rechazar rutas sin unidades y permitir rutas que solo contengan espacios reservados.
- **RF-007**: La asignación DEBE bloquearse si cualquier actividad concreta de la ruta carece de configuración válida, incluso cuando está oculta o se haya quitado de la revisión.
- **RF-008**: El sistema NO DEBE crear dos asignaciones activas de una misma actividad para el mismo negocio; DEBE comprobar la identidad interna de la actividad y no depender de su nombre.
- **RF-009**: Una actividad concreta ya asignada DEBE reutilizarse y conservar su configuración y resultados, salvo exclusión expresa.
- **RF-010**: Al asignar la ruta, el sistema DEBE vincular las actividades concretas y dejar pendientes los espacios reservados. Una actividad puede cubrir como máximo una unidad de la ruta.
- **RF-011**: La revisión y confirmación inicial NO DEBEN consultar ni priorizar aprobación para ocupar espacios; Coordinación elige manualmente la actividad compatible desde la ficha.
- **RF-012**: Las actividades concretas y los espacios reservados DEBEN representar unidades adicionales entre sí. Cada espacio puede completarse manualmente de forma independiente.
- **RF-013**: Si la ruta contiene una actividad concreta oculta, el sistema DEBE bloquear la asignación de toda la ruta e informar el motivo, incluso si esa actividad ya está asignada o se quitó de la revisión. Una actividad oculta ya asignada al negocio puede vincularse a un espacio compatible cuando la ruta no contenga actividades concretas ocultas; RF-007 sigue aplicando.
- **RF-014**: Una actividad nueva asignada posteriormente DEBE vincularse a su unidad concreta pendiente o, en su defecto, al primer espacio pendiente compatible, sin contravenir exclusiones explícitas.
- **RF-015**: Una vez vinculada, la actividad DEBE permanecer en su unidad ante cambios en el estado de aprobación; no se sustituye automáticamente por otra mejor clasificada.
- **RF-016**: Se DEBE permitir vincular manualmente una actividad existente compatible a una unidad pendiente y desvincularla sin retirarla ni borrar sus resultados. Una desvinculación excluye la actividad de toda esa ruta hasta una vinculación manual posterior.
- **RF-017**: Una actividad retirada puede reasignarse sin resultados en una nueva asignación, siempre que no exista una activa duplicada. El registro y los resultados retirados DEBEN conservarse.
- **RF-018**: Al retirar una actividad de un espacio, la unidad DEBE quedar pendiente y no DEBE ocuparse automáticamente con otra actividad ya existente.
- **RF-019**: Un negocio puede tener una ruta vigente. Su reemplazo requiere confirmación, preserva la ruta anterior en el historial y conserva activas como complementarias las actividades no vinculadas a la nueva ruta.
- **RF-020**: Las exclusiones pertenecen a la ruta de la que se excluyó la actividad; una nueva asignación de ruta puede volver a considerarla y DEBE mostrar la propuesta.
- **RF-021**: Reasignar la misma versión ya vigente NO DEBE crear una nueva asignación ni modificar actividades; se DEBE informar «La ruta ya está asignada».
- **RF-022**: Las operaciones masivas DEBEN procesar negocios elegibles, omitir los no elegibles o cuyo reemplazo no fue confirmado y mostrar el motivo por negocio.
- **RF-023**: Si cambia la ruta revisada, se DEBE detener la confirmación y solicitar una nueva revisión. Si cambian las asignaciones de un negocio, se DEBE omitir ese negocio y solicitar revisión nueva sin detener los demás.
- **RF-024**: Un error al guardar un negocio DEBE cancelar toda la operación de ese negocio, preservar su estado anterior e informar el motivo; otros negocios del lote pueden continuar.
- **RF-025**: Las asignaciones nuevas DEBEN conservar la configuración de actividad vigente al asignar; las reutilizadas conservan su configuración y resultados existentes.
- **RF-026**: El sistema DEBE validar permisos en el servidor por acción y negocio, revalidarlos al confirmar y conservar la trazabilidad de asignaciones y cambios: actor, fecha, acción y registro afectado.
- **RF-027**: Las vistas DEBEN respetar el sistema visual del Hub, ser accesibles por teclado, comunicar estados sin depender solo del color y adaptarse a móvil, tableta y escritorio.
- **RF-028**: La funcionalidad NO DEBE consultar negocios anteriores para asignación o seguimiento, ni habilitar escrituras en HubSpot o automatizar convalidaciones.
- **RF-029**: Los tipos con `IsPlaceholder = true` pueden usarse para crear espacios reservados. Si se cambia a `false`, no se agregan espacios nuevos de ese tipo; los existentes, incluidos los copiados a una nueva versión, se conservan y pueden seguir utilizándose. Coordinar esta regla con RUT-02.
- **RF-030**: Una ruta NO DEBE contener la misma actividad concreta más de una vez, identificada por su identidad interna. Si RUT-03 detecta un duplicado, DEBE bloquear la asignación e informar que la ruta debe corregirse. Para una versión ya guardada, la corrección consiste en crear una nueva versión y quitar manualmente las repeticiones antes de guardarla, conservando la original sin cambios. Esta restricción no impide repetir espacios reservados del mismo tipo; coordinar la prevención y corrección en RUT-02.

### Entidades principales

- **Negocio del estudiante**: registro operativo del pipeline SoyCambio configurado; el estado y la autorización determinan su elegibilidad.
- **Ruta y versión**: malla sin período, compuesta por actividades concretas y espacios reservados ordenados; sus versiones y estado son responsabilidad de RUT-02.
- **Unidad de ruta**: actividad concreta o espacio de un tipo. Puede estar pendiente o vinculada a una actividad; una actividad vinculada no cubre otra unidad de la misma ruta.
- **Asignación de ruta**: relación vigente o histórica entre negocio y versión.
- **Asignación de actividad**: relación activa o retirada entre negocio y actividad, con configuración capturada y resultados propios.
- **Vínculo y exclusión**: relación entre asignación de actividad y unidad; una exclusión expresa impide vincular automáticamente esa actividad a toda la ruta hasta una decisión manual.
- **Revisión y resultado de lote**: propuesta previa y resultado por negocio, con cambios previstos, omisiones y motivos.

## Chequeo de constitución

**Versión revisada**: 4.0.0.

| Tema | Aplicación |
|------|------------|
| Alcance y trazabilidad | RUT-03 del backlog; reglas ASI-01–ASI-08, RUT-01–RUT-08 y decisiones posteriores del responsable. El identificador RUT-03 de las reglas tiene otro significado. Buzones fuera del Hub. |
| Datos y reglas | Ruta sin período; negocio del pipeline SoyCambio; una ruta vigente, unidades aditivas, identidad de actividad e historial preservado. RF-006–RF-021 y RF-029. |
| Seguridad y privacidad | Autenticación y permisos por acción y negocio, validación al confirmar, auditoría y datos sintéticos en pruebas. RF-026. |
| Arquitectura y límites | La API es límite de autorización y datos. La implementación y coordinación transaccional corresponden al plan; no se infiere un esquema definitivo. |
| HubSpot, IA y efectos externos | Los datos CRM son de referencia y solo lectura; no se habilitan escrituras ni IA en esta funcionalidad. RF-028. |
| Interfaz y accesibilidad | Revisión transparente, información de omisiones y reemplazos, diseño responsivo y accesible. RF-002, RF-022 y RF-027. |
| Pruebas y documentación | Pruebas unitarias de permisos, duplicados, vinculación, exclusiones, estados, historial, concurrencia y errores. Documentar decisiones y coordinar especificaciones afectadas antes de implementar. |

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o dependencia | Responsable propuesto | Impacto y trabajo bloqueado | Estado |
|-------------|-------------------------|-----------------------|------------------------------|--------|
| RUT-02 / backlog | El responsable confirmó RUT-02 concluido y dio por completada la conciliación con RUT-03; el incremento disponible incorpora localmente el ajuste posterior de duplicados y hay validación SQL sintética parcial. | Responsable de producto | La declaración cierra la conciliación; no acredita pruebas adicionales ni habilita la edición HTTP. La evidencia de bloqueo e historial se conserva por separado. | Conciliación completada según el responsable; edición HTTP diferida y evidencias técnicas adicionales sin acreditar. |
| P-RUT02-05 / RUT-02 y conversación | El comportamiento anterior de RUT-02 admitía repeticiones de una actividad concreta; el responsable confirmó prohibirlas y el ajuste local de creación/copia pasó unitarias. RUT-03 implementó la unicidad SQL de asignación activa y la probó con datos sintéticos. Los espacios reservados del mismo tipo sí pueden repetirse. Las versiones ya guardadas con repeticiones se conservan; se corrigen quitando manualmente las repeticiones de una nueva versión. | Equipo RUT-02 y responsable de producto | La documentación se concilió y el ajuste local de creación/copia pasó unitarias; hay comprobaciones SQL sintéticas parciales; falta completar la integración y habilitación de RUT-03. No habilitar la integración contradictoria ni modificar automáticamente las versiones guardadas. | Decisión y cambio local confirmados; validación SQL e integración pendientes. |
| AUTH-02 / P-06 / EST-07 | La autorización por cartera propia o cobertura requiere resolver la identidad del responsable de cartera y conectar la evaluación real por negocio. | Equipo de autorización, CRM y TI | Bloquea habilitar las modalidades afectadas sobre negocios reales; Super admin y permiso transversal se evalúan por sus propias reglas. | Fuente y evaluación local implementadas; validación de CRM/TI y habilitación pendientes. |
| RUT-01 / TIP-02 / ASIGNACIONES | Fuente de asignaciones vigentes y coordinación con cambios de criterio y módulos; una actividad vigente no permite editar esa configuración. | Equipos de catálogo y asignaciones | La comprobación y el protocolo están implementados y probados parcialmente en SQL sintético; falta la aceptación institucional antes de habilitar. | Integración local implementada; validación institucional pendiente. |
| RUT-04–RUT-06 / conversación | RUT-03 vincula concretas al asignar la ruta y deja los espacios pendientes para elección manual. Las historias posteriores incorporan las reglas de RF-014 y RF-018 y la reasignación sin resultados de RF-017; resultados y avance deben respetar RF-010–RF-018. | Equipos de rutas y seguimiento | RUT-03 no depende de entregar las operaciones posteriores; sus equipos deben integrar los contratos correspondientes al implementarlas. | Alcance confirmado por el responsable; la integración técnica posterior sigue pendiente. |
| P-07 / TIP-02 | Quedan validaciones de resultados no acordadas; TIP-02 ya define criterio único, escala de nota y requisitos de módulos. | Fundación Monge y Coordinación | Bloquea únicamente validaciones de resultados aún no definidas; aplicar la condición de configuración válida ya acordada. | Parcialmente resuelto. |
| PRO-15 / conversación | El modelo y prototipo discrepaban sobre unidades y actividades directas. | Responsable del producto | Una actividad concreta más dos espacios suma tres; la vinculación se rige por RF-010–RF-015. | Resuelto en esta conversación; conciliar documentos. |
| PRO-17 / conversación | El prototipo retiraba actividades existentes al desmarcarlas. | Responsable del producto | La exclusión conserva asignación y resultados; RF-004–RF-005. | Resuelto en esta conversación; conciliar documentos. |
| RUTA-OCULTA / RUT-01 / RUT-02 | El responsable confirmó seguir RUT-02: una actividad concreta oculta bloquea la asignación de toda la ruta, sin importar si ya está asignada o se quitó de la revisión. Las reglas de copia de RUT-02 son independientes. | Responsable del producto y equipos RUT-02/RUT-03 | Actualizar las tareas y pruebas de RUT-03; validar la integración con el catálogo antes de habilitarla. | Decisión implementada y probada con datos sintéticos; habilitación institucional pendiente. |
| PRO-14 / ASI-07 / conversación | Aviso por curso previo en otro negocio. | Responsable del producto | No se consultan negocios anteriores en asignación ni seguimiento; no mostrar dicho aviso. | Fuera del alcance por decisión posterior. |
| ACCESO-CRM / modelo | Validación por ambiente del acceso, identidad de catálogo y permisos CRM; conexiones reales sujetas a validación institucional. | TI y administración CRM | Bloquea uso real no validado; pruebas sintéticas y diseño independiente pueden avanzar. | Pendiente. |
| RETENCIÓN / P-12 | Plazos institucionales para eventos y datos. | Fundación Monge y TI | Bloquea definir política final de retención o purga, no la trazabilidad requerida. | Pendiente. |

## Criterios de éxito

- **SC-001**: En el 100 % de los escenarios probados, la revisión identifica las actividades nuevas, reutilizadas, excluidas y pendientes antes de confirmar.
- **SC-002**: En el 100 % de los escenarios probados no existen dos asignaciones activas de la misma actividad por negocio ni una actividad cuenta para dos unidades de la misma ruta.
- **SC-003**: En el 100 % de los casos probados, las concretas se asignan o reutilizan según corresponda y los espacios reservados quedan pendientes sin consultar aprobación.
- **SC-004**: En el 100 % de los reemplazos y retiros probados se conservan el historial y los resultados, y las actividades complementarias no cuentan para la ruta vigente.
- **SC-005**: En el 100 % de los lotes probados, cada negocio omitido presenta su motivo y un error de un negocio no deja una operación parcial ni impide procesar los demás elegibles.
- **SC-006**: En el 100 % de las pruebas, los cambios de ruta o de asignaciones desde la revisión producen el tratamiento de RF-023 y no se confirma una propuesta obsoleta.
- **SC-007**: En el 100 % de las pruebas, una exclusión o desvinculación explícita se conserva para toda la ruta hasta una vinculación manual.

## Suposiciones y límites

- Las decisiones del responsable en esta conversación son posteriores a los documentos existentes. Deben trasladarse y conciliarse con ellos antes de modificar código o pruebas de los cambios afectados, identificando la decisión como comportamiento objetivo pendiente; la lectura y el diseño sin modificar código pueden avanzar; después de implementar se registran por separado las evidencias reales, sin declarar validaciones que no se hayan ejecutado.
- El cálculo detallado y la presentación del avance pertenecen a RUT-06; esta especificación fija las unidades y vínculos que ese cálculo debe respetar.
- La vinculación y desvinculación manual se entregan en RUT-03; la asignación y el retiro posteriores de actividades y el registro de resultados corresponden a historias relacionadas y no se presupone que ya existan.
- La ruta se asigna al negocio activo del pipeline SoyCambio; no se infiere una regla global sobre negocios de otros pipelines.
- El diseño de contratos, persistencia, resolución de empates exactos y mecanismos de concurrencia corresponde a planificación.
