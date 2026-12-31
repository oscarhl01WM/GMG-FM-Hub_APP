# Especificación: SEG-01 y SEG-02 — guardar y evaluar avance

> **Ampliación posterior de TIP-01:** Los teléfonos de propiedades especiales se capturan y validan con las reglas de Costa Rica de [TIP-01](../../E04-rutas-y-asignaciones/TIP-01/spec.md#ampliación-acordada-teléfonos-etiquetas-y-descripción). Un teléfono histórico inválido sigue siendo consultable; el aviso de corrección se muestra solo en el detalle de la asignación y no se guardan cambios ni se envía hasta corregirlo o borrarlo. Un campo requerido borrado permite guardar avance parcial sin completar. La implementación local requiere validación de ambiente.

**Rama**: `OH_SEG-01_SEG-02_Guardar-completar-actividad`  
**Fecha**: 2026-12-29  
**Estado**: Borrador para revisión.  
**Entrada**: SEG-01 y SEG-02 juntos; guardado, evaluación y completitud, opción visual de envío futuro y corrección de actividades sincronizadas.  
**Fuentes**: solicitud del responsable en esta conversación; backlog ajustado, SEG-01–SEG-02 y sus criterios de aceptación; alcance funcional §§ 4.1–4.2; [reglas de negocio](../../../docs/insumos/reglas-negocio-y-decisiones-tecnicas.md); [TIP-02](../../E04-rutas-y-asignaciones/TIP-02/spec.md); [RUT-03](../../E04-rutas-y-asignaciones/RUT-03/spec.md).

## Aclaraciones

### Consolidación de la ficha — implementación local

La persona usuaria solicitó una única sección de actividades, agrupadas visualmente entre las unidades de la ruta vigente y las actividades adicionales. Las unidades pendientes permanecen visibles y las tarjetas de asignaciones abren su seguimiento, conservando independientes sus acciones. La pestaña Historial reúne las asignaciones, retiros y revisiones de calificaciones y correcciones, mostrando las notas anterior y nueva cuando estén disponibles. Sus filtros principales incluyen tipo de evento, actividad, fechas y responsable. Se conservan los permisos SEG-P02 y la identidad independiente de las asignaciones retiradas y reasignadas.

La ficha integra el historial y los filtros mediante la consulta descrita en el contrato de resultados. La pantalla independiente de historial permanece disponible por compatibilidad con enlaces existentes. Esta aclaración sustituye la ubicación en página independiente indicada originalmente en RF-011. Las reglas de ruta y retiro se coordinan con RUT-03 y RUT-05; la validación SQL y visual de esta integración continúa pendiente.

### Sesión 2026-12-29

- Al corregir una calificación, el seguimiento muestra la vigente; los valores anteriores se conservan para auditoría autorizada.
- Por decisión posterior del responsable, el guardado evalúa el criterio de aprobación y los campos requeridos para captura; esa misma marca es condición para completar y para el futuro envío. La actividad se completa solo si cumple ambos; esta decisión sustituye las referencias anteriores que no exigían los campos requeridos para completarla.
- La opción visual de enviar a HubSpot se incluye en el alcance, pero la escritura real corresponde a SEG-04. Al existir una sincronización confirmada, los campos de aprobación y los enviados se protegen; «Corregir» permite modificarlos con advertencia de replicación manual.
- Mientras SEG-04 no esté disponible, un diálogo de tres botones identifica «Guardar y enviar a HubSpot» como predeterminado y lo muestra deshabilitado; también ofrece «Guardar solo en el Hub» y «Cancelar», con un aviso de indisponibilidad.
- Q: ¿Qué valores debe aceptar el Hub al registrar una calificación obtenida por un estudiante? → A: Valores de 0 a 100, inclusive, con hasta dos decimales, tanto para actividades como para módulos.
- Q: Después de guardar una corrección en una actividad sincronizada, ¿cuándo deben volver a bloquearse los campos protegidos? → A: Inmediatamente después de guardar correctamente; otra corrección requiere volver a pulsar «Corregir».
- Q: Después de corregir manualmente en HubSpot un dato que también se corrigió en el Hub, ¿cómo debe actualizarse su estado en el Hub? → A: No mostrar un estado pendiente después de guardar la corrección; mostrar solamente la advertencia inicial.
- Q: Para marcar una actividad como completada, ¿cuáles campos configurados como requeridos deben tener valor? → A: Todos los campos requeridos de la actividad, tanto locales como vinculados a HubSpot.
- Q: Si un campo está marcado como obligatorio solo para enviarlo a HubSpot y está vacío, ¿la actividad puede quedar completada en el Hub? → A histórica: No. Aclaración posterior: no existe una marca separada de requisito exclusivo de envío; la marca de requerido para captura rige tanto la completitud como la elegibilidad para el envío.

- Aclaración posterior: el mismo indicador de requerido para captura determina los campos necesarios para completar la actividad y para poder enviarla a HubSpot. El avance parcial se puede guardar localmente sin esos valores.
- Aclaración posterior A2: para determinar si un campo requerido tiene valor, el texto vacío o formado solo por espacios y una selección múltiple vacía se consideran ausentes; `0` y `false` explícitos son valores válidos. La comprobación no altera el texto guardado.
- Aclaración posterior SEG-P02: Super admin puede consultar el historial de calificaciones y Coordinación puede consultar el de estudiantes de su propia cartera o de una cartera bajo cobertura vigente. El permiso de edición transversal por sí solo no concede acceso al historial de otras carteras.

## Escenarios de usuario y validación

### Historia 1 — Guardar y recuperar avance parcial (P1)

Como persona coordinadora autorizada, quiero registrar y guardar datos incompletos de una actividad asignada para continuarlos después.

**Prueba independiente**: guardar algunos datos, cerrar el seguimiento y volver a abrir la asignación; verificar que se conservan y que no hay escritura en HubSpot.

1. Dada una asignación activa, al abrirla se muestran únicamente los campos, módulos y criterios de su configuración conservada. No se infieren campos a partir de ejemplos de actividades. [SEG-01-AC01, AC03]
2. Si falta un resultado del criterio, no se cumple o faltan campos marcados como requeridos para captura, al guardar se conservan localmente los valores válidos, se muestran los datos faltantes y la actividad no queda completada. No se envía información a HubSpot. [SEG-01-AC02, SEG-02-AC01]
3. Al reabrir la misma asignación se recuperan sus valores sin mezclarlos con los de otro negocio, actividad o asignación retirada. Una ausencia no se convierte en cero ni en una respuesta negativa o positiva.
4. Los negocios históricos son de solo lectura; una persona sin permiso de edición no puede modificar datos ni directamente mediante solicitudes.

### Historia 2 — Evaluar y completar automáticamente (P1)

Como persona coordinadora autorizada, quiero que el Hub evalúe los datos al guardar para saber si la actividad está completada y conocer las opciones de guardado.

**Prueba independiente**: guardar resultados que cumplen el criterio con campos requeridos ausentes y presentes; comprobar que solo el segundo caso queda completado y presenta las opciones de guardado.

1. Al iniciar el guardado de una asignación, el sistema evalúa el criterio aplicable y comprueba los campos marcados como requeridos para captura. Con criterio cumplido y todos los campos requeridos presentes, presenta las opciones de guardado; al confirmar el guardado local, la actividad queda completada.
2. Si el criterio está satisfecho pero falta un campo marcado como requerido para captura, sea local o vinculado a HubSpot, la evaluación del criterio puede indicar que está aprobado, pero la actividad no está completada; se identifica el campo faltante y se guarda localmente. Ese mismo dato también es necesario para habilitar el futuro envío.
3. Si el criterio no se cumple o no tiene datos suficientes, se guarda localmente y no se presenta la acción de envío como disponible. El estado expresa el resultado del criterio y los datos pendientes sin inventar aprobación.
4. Si el criterio se cumple y todos los campos requeridos están presentes, presentar un diálogo con «Guardar y enviar a HubSpot», identificado como predeterminado y deshabilitado hasta SEG-04, «Guardar solo en el Hub» y «Cancelar». Explicar que el envío aún no está disponible.
5. Guardar solo en el Hub conserva la actividad completada y comunica que no está sincronizada; no se presenta una confirmación de envío ni se cambia el estado a sincronizada.
6. Las calificaciones obtenidas en actividades o módulos aceptan valores de 0 a 100 inclusive con hasta dos decimales, y se evalúan contra el mínimo configurado, inclusive. Para asistencia o aprobado/reprobado se usa el valor explícito; si falta, queda pendiente. Si el criterio es completitud de módulos, se evalúa cada módulo con su propio criterio: un módulo reprobado reprueba la actividad, todos aprobados la aprueban, los demás casos quedan pendientes o en progreso según existan resultados. [TIP-02]

### Historia 3 — Corregir después de una sincronización confirmada (P1)

Como persona autorizada, quiero proteger los valores que ya se enviaron y corregirlos conscientemente cuando sea necesario para evitar diferencias inadvertidas con HubSpot.

**Prueba independiente**: con un estado de sincronización confirmado mediante datos de prueba, verificar campos bloqueados, edición local y advertencia de corrección, sin efectuar escrituras externas.

1. Una actividad se muestra sincronizada solo cuando existe una confirmación real de envío exitoso proporcionada por SEG-04. Seleccionar una opción visual, guardar o completar localmente nunca constituye esa confirmación.
2. En una actividad sincronizada, los campos que determinan aprobación y los campos efectivamente enviados se muestran de solo lectura; los campos propios exclusivamente locales permanecen editables por usuarios autorizados.
3. «Corregir» habilita la edición de los campos protegidos para quien conserva permisos y muestra una advertencia clara: cualquier corrección de esos campos deberá replicarse manualmente en HubSpot. La advertencia aparece antes de guardar la corrección.
4. Tras guardar correctamente una corrección de un campo protegido, se vuelven a evaluar el criterio y los campos requeridos; la completitud refleja los nuevos valores. Se conserva la confirmación histórica del último envío exitoso, sin mostrar un estado de corrección pendiente ni realizar un reenvío automático. La confirmación histórica no acredita que los valores corregidos estén actualizados en HubSpot. Después de corregir, mostrarla como «Último envío confirmado», con fecha solo si consta en la evidencia, sin introducir un estado pendiente ni afirmar que los valores actuales coinciden. Los campos protegidos vuelven inmediatamente a solo lectura; otra modificación exige pulsar «Corregir» y ver la advertencia nuevamente.
5. Al editar solamente campos propios locales no se habilitan ni modifican los campos protegidos; se mantiene la confirmación del envío anterior y se vuelve a evaluar la completitud si cambió un campo requerido.

### Historia 4 — Respetar permisos y preservar el historial (P1)

Como responsable del programa, quiero que las correcciones y el acceso se limiten a personas autorizadas y se mantenga la trazabilidad.

**Prueba independiente**: guardar y corregir con permisos distintos y con una versión desactualizada; comprobar rechazo sin cambios, última nota visible y acceso al historial por Super admin o por Coordinación de cartera propia o con cobertura vigente, denegado para otras carteras.

1. Super admin puede editar negocios activos. Coordinación edita su cartera activa, una cartera con cobertura vigente o cualquier cartera activa con permiso individual de edición transversal. Las reglas se verifican nuevamente al guardar o corregir.
2. Si el negocio, la asignación, la sesión o el permiso dejan de habilitar la edición, o si los datos cambiaron desde que se abrieron, el guardado se rechaza y se comunica el motivo; los valores guardados se conservan.
3. El seguimiento muestra la calificación vigente. Las calificaciones anteriores se preservan; Super admin puede consultar su historial y Coordinación puede consultar el de estudiantes de su propia cartera o de una cartera bajo cobertura vigente. La cobertura vencida o revocada y el permiso de edición transversal por sí solo no conceden acceso al historial de otras carteras. Los datos de asignaciones retiradas se conservan y una nueva asignación empieza sin resultados anteriores.

### Casos límite

- Una calificación de 0 o 100 es válida; valores menores que 0, mayores que 100 o con más de dos decimales se rechazan con un mensaje, sin alterar los valores guardados. La nota igual al mínimo configurado cumple. Un texto requerido vacío o que solo contiene espacios, así como una selección múltiple requerida sin opciones, impide completar aunque el criterio esté aprobado; `0` y `false` explícitos son valores válidos. La comprobación no elimina espacios del texto guardado.
- Si el criterio o un campo requerido cambia después de completar una actividad, el guardado vuelve a evaluar la completitud; una corrección que deja de cumplirla impide que siga mostrándose como completada.
- Una opción que dejó de estar disponible se conserva en resultados históricos; no se ofrece como opción nueva. Las reglas no confirmadas para editarla se mantienen sujetas a P-07.
- Una falla de guardado o un conflicto no debe informar éxito ni sobrescribir lo previamente guardado. Se muestra un mensaje que permite revisar y reintentar.
- Si no puede interpretarse la configuración de la asignación, se bloquea el guardado y se informa el problema; no se inventan criterios o campos.
- Si no existe confirmación de sincronización, no se activa la protección reservada a una actividad sincronizada ni se inventa que los datos llegaron a HubSpot.

## Requisitos

### Requisitos funcionales

- **RF-001**: El sistema DEBE permitir consultar y guardar resultados individuales asociados a un negocio y una asignación concreta, usando su configuración conservada. «Abrir seguimiento» abre una página independiente con el nombre del estudiante autorizado; al guardar correctamente permanece en ella, muestra confirmación y actualiza los datos y permisos. «Cerrar y volver» regresa a Seguimiento de actividades cuando se llegó desde esa tabla y a la ficha del estudiante cuando se llegó desde ella o no se conoce el origen. [SEG-01-AC01–AC03]
- **RF-002**: DEBE mostrar y distinguir criterio, módulos y campos configurados; admitir valores parciales y señalar los campos marcados como requeridos para captura que falten sin impedir el guardado local.
- **RF-003**: En cada guardado confirmado DEBE evaluar el criterio efectivo y comprobar que están presentes todos los campos de la actividad marcados como requeridos para captura, tanto locales como vinculados. La misma marca indica que el valor es necesario para la futura elegibilidad de envío a HubSpot; no existe una marca separada de requisito exclusivo de envío. La actividad queda completada si y solo si el criterio se cumple y todos esos campos están presentes. Para esta comprobación, texto vacío o solo con espacios y selección múltiple sin opciones cuentan como ausentes; `0` y `false` explícitos cuentan como valores válidos. No modificar el texto almacenado solo por comprobar su presencia.
- **RF-004**: La evaluación distingue resultado del criterio y completitud: criterio cumplido con campos requeridos faltantes no equivale a actividad completada. Un criterio ausente o incumplido tampoco permite completar; los datos válidos se guardan localmente.
- **RF-005**: DEBE aceptar calificaciones obtenidas entre 0 y 100 inclusive, con hasta dos decimales, tanto en actividades como en módulos; rechazar valores fuera de rango o con mayor precisión. DEBE aplicar los criterios de TIP-02: nota mayor o igual al mínimo; asistencia o aprobado/reprobado con valor explícito; y, para completitud modular, todos los módulos aprobados. Una corrección recalcula resultados y completitud.
- **RF-006**: Cuando los datos cumplen criterio y campos requeridos, antes de guardar DEBE presentar un diálogo con los botones «Guardar y enviar a HubSpot», «Guardar solo en el Hub» y «Cancelar». El envío se identifica como predeterminado, pero permanece deshabilitado con aviso hasta SEG-04; el guardado local se confirma con su botón.
- **RF-007**: Esta feature NO DEBE enviar información a HubSpot, crear una solicitud de envío diferida ni afirmar que se envió. El envío efectivo, la confirmación y las autorizaciones y mapeos correspondientes son de SEG-04; guardar localmente no marca sincronizada una actividad.
- **RF-008**: La actividad solo se marca sincronizada mediante confirmación de envío exitoso de SEG-04. Con esa confirmación, DEBE proteger de edición los campos de aprobación y los que se enviaron efectivamente; los campos exclusivamente locales siguen editables conforme a permisos.
- **RF-009**: «Corregir» DEBE habilitar los campos protegidos solo para quien tenga permiso e informar antes de guardar que sus correcciones deben replicarse manualmente en HubSpot. Al guardar correctamente una corrección, esos campos DEBEN volver inmediatamente a solo lectura aunque la réplica siga pendiente; una nueva modificación exige pulsar «Corregir» y mostrar otra vez la advertencia. No debe escribir ni reenviar automáticamente a HubSpot.
- **RF-010**: Guardar correcciones de campos protegidos DEBE conservar la evidencia del último envío exitoso y recalcular criterio y completitud, sin mostrar un estado de corrección pendiente ni enviar cambios. La confirmación histórica del envío no acredita que los valores corregidos estén actualizados en HubSpot; tras una corrección se presenta como «Último envío confirmado», con fecha solo si consta en la evidencia, y no DEBE afirmarse que los valores corregidos fueron verificados o enviados sin evidencia nueva.
- **RF-011**: DEBE conservar los valores anteriores de calificaciones y mostrar en seguimiento la calificación vigente. El historial se consulta en la ficha y debe corresponder al estudiante y la asignación indicados; la página independiente anterior se conserva para enlaces existentes. Super admin puede consultar el historial de calificaciones y Coordinación puede consultar el de estudiantes de su propia cartera o de una cartera bajo cobertura vigente. El permiso de edición transversal por sí solo no otorga acceso al historial de otras carteras. El servidor revalida la sesión, la pertenencia a la cartera y, cuando corresponda, la vigencia y revocación de la cobertura; si no puede determinar la autorización, deniega la consulta de Coordinación. Las asignaciones retiradas y sus resultados conservan su historial; una reasignación comienza sin resultados anteriores.
- **RF-012**: DEBE autenticar y autorizar consulta y cambios por acción y negocio, considerando ACC-02–ACC-05, vigencia de sesión, cartera, permisos, cobertura, estado del negocio y estado de asignación. Los negocios históricos son de solo lectura.
- **RF-013**: DEBE rechazar un guardado con datos obsoletos o validaciones aprobadas incumplidas, identificar el motivo y preservar lo ya guardado. Solo se aplican valores y rangos aprobados; los pendientes se rigen por P-07.
- **RF-014**: La interfaz DEBE identificar negocio y actividad, informar resultados, faltantes y disponibilidad real del envío, y ser usable con teclado y en dispositivos móviles, tabletas y escritorio; los estados no dependen solo del color.
- **RF-015**: La feature DEBE documentar dependencias y decisiones, aplicar pruebas unitarias a permisos, criterios, campos requeridos, completitud, correcciones, sincronización simulada, concurrencia y errores; las pruebas usan datos sintéticos.
- **RF-016**: Quedan fuera los envíos y reintentos reales de SEG-04, operaciones grupales de SEG-03, cálculo de avance de ruta y estado agregado, importación genérica, integraciones educativas y convalidaciones.

### Entidades principales

- **Negocio**: contexto del estudiante y unidad de autorización; sus datos de CRM son de solo lectura.
- **Asignación de actividad**: vínculo entre negocio y actividad con configuración y estado conservados; cada reasignación tiene identidad propia.
- **Configuración de seguimiento**: criterio, módulos y campos aplicables, incluidos indicadores de captura requerida y los datos locales o vinculados.
- **Resultado y evaluación**: valores de una asignación, resultado del criterio, faltantes y completitud; las correcciones conservan trazabilidad.
- **Confirmación de sincronización**: evidencia futura de SEG-04 de envío exitoso y de los campos efectivamente enviados, diferenciada de posteriores correcciones locales.

## Chequeo de constitución

**Versión de la constitución revisada**: 4.3.0.

| Tema | Aplicación a esta feature y referencias |
|------|------------------------------------------|
| Alcance y trazabilidad | SEG-01 y SEG-02 del backlog; RF-001–RF-007 y RF-016. La decisión posterior sustituye parcialmente las reglas SEG-02–03 y TIP-08; ver decisiones y dependencias. |
| Datos y reglas de negocio | RF-003–RF-005 y RF-011; criterio, campos requeridos y completitud separados; historial y correcciones preservados. |
| Seguridad, permisos y privacidad | RF-008–RF-013: autorización por negocio y acción, restricciones en campos sincronizados, historial de calificaciones y uso de datos sintéticos. |
| Arquitectura y límites | RF-001, RF-008 y RF-016; catálogo, asignación y confirmación futura de SEG-04 son dependencias; coordinar sus contratos antes de implementar. |
| HubSpot, IA y efectos externos | RF-006–RF-010: opción visual sin escritura; ninguna marca de sincronización sin confirmación real; la corrección muestra advertencia inicial, sin estado pendiente ni reenvío. No se utiliza IA. |
| Interfaz y accesibilidad | RF-014: sistema visual y marca, estados comprensibles, advertencia, teclado y adaptación responsiva. |
| Pruebas unitarias y documentación | RF-015; comprobar evaluación, campos, permisos, corrección, concurrencia y ausencia de envío; documentar y conciliar fuentes afectadas. |

## Decisiones pendientes

| ID y fuente | Decisión o conflicto | Responsable | Impacto | Trabajo bloqueado y trabajo que puede avanzar | Estado / resolución |
|-------------|----------------------|-------------|---------|-----------------------------------------------|---------------------|
| P-07 / SEG-08–09 / TIP-02 | Lista efectiva de campos por actividad y rangos o validaciones de captura no aprobados. TIP-02 define el criterio único y el mínimo configurable; el responsable aprobó las calificaciones de 0 a 100 con hasta dos decimales y la regla de presencia para texto, selección múltiple, 0 y false. | Fundación Monge y Coordinación | RF-002, RF-005 y RF-013. | Bloquea validaciones y campos no aprobados; pueden diseñarse los comportamientos con configuraciones y datos sintéticos. | Parcialmente resuelto: escala de calificación y regla general de presencia acordadas; pendientes los demás campos y validaciones no acordados. |
| SEG01-D01 / constitución II / TIP-02 | La constitución exige historial y TIP-02 aludía a conservar la última nota. | Responsable del producto | RF-011. | Conservar valores anteriores para consulta por Super admin y Coordinación de cartera propia o bajo cobertura vigente; coordinar actualización de TIP-02. | Resuelto por el responsable y ampliado posteriormente a Coordinación para su cartera y carteras bajo cobertura vigente. |
| SEG01-D02 / SEG-02–03 / TIP-06 / TIP-08 / TIP-02 | Las reglas anteriores indicaban que los campos requeridos para captura no impedían completar. | Responsable del producto | RF-003–RF-005; impactos en ruta, reportes y envío. | Aplicar la decisión posterior: criterio satisfecho y campos marcados como requeridos para captura presentes para completar y habilitar el envío futuro; coordinar reglas, TIP-02, RUT-06, reportes y SEG-04 antes de integrar. | Resuelto por el responsable en esta conversación, 2026-12-29. |
| SEG04-D01 / INT-02 / backlog SEG-04 | Falta definir y habilitar envío real, mapeos, confirmación y qué campos se envían. | Fundación Monge, administración HubSpot y TI | RF-007–RF-010. | Bloquea envío real; esta feature entrega opción visual y comportamiento condicionado a confirmaciones reales o datos sintéticos de prueba. | Pendiente; propiedad de SEG-04. |

### Alcance pendiente de P-07

La lista definitiva de campos por actividad, sus rangos o validaciones no aprobados y la edición de opciones históricas ocultas requieren decisión de Fundación Monge y Coordinación. La escala de calificación y la comprobación general de presencia aprobadas se implementan; no se inventan campos ni validaciones productivas adicionales. La ausencia de esta decisión no bloquea el manejo independiente de la configuración ya aprobada.

## Criterios de éxito

### Resultados medibles

- **SC-001**: En el 100 % de los casos probados se recuperan los datos guardados de la asignación correcta, sin confundir ausencias con valores explícitos.
- **SC-002**: En el 100 % de los escenarios probados, la actividad queda completada únicamente cuando su criterio se cumple y todos los campos marcados como requeridos para captura están presentes; la misma condición se aplica al envío futuro.
- **SC-003**: En el 100 % de guardados de esta entrega no ocurre escritura en HubSpot ni se muestra como sincronizada una actividad sin confirmación real. Para resultados completos se presenta el diálogo de tres botones, con envío predeterminado deshabilitado, aviso y guardado local funcional.
- **SC-004**: En el 100 % de los escenarios sintéticos de sincronización confirmada, los campos protegidos requieren «Corregir», muestran la advertencia y vuelven a solo lectura al guardar correctamente; los campos exclusivamente locales respetan los permisos de edición.
- **SC-005**: En el 100 % de intentos probados sin autorización o con datos desactualizados no se modifican valores y se comunica el motivo.
- **SC-006**: En una prueba con al menos cinco personas usuarias y datos sintéticos, al menos el 80 % guarda y recupera un avance, identifica un faltante y entiende el estado de envío sin ayuda en cinco minutos.

## Supuestos y dependencias

- El flujo es individual; SEG-03 aborda operaciones grupales. El catálogo, las plantillas de TIP-02, RUT-03, la autenticación y las autorizaciones deben estar disponibles para habilitar el flujo completo.
- Los campos requeridos son los marcados para captura en la configuración aplicable a la asignación, tanto locales como vinculados a HubSpot. Esa marca es la única condición de obligatoriedad para completar y para el futuro envío; no habilita escritura en esta entrega ni significa que un campo local deba enviarse a HubSpot.
- La evaluación del criterio y la completitud son conceptos diferenciados: un criterio puede estar aprobado mientras la actividad permanece incompleta por campos requeridos faltantes.
- La función futura SEG-04 debe aportar evidencia confiable de qué campos se enviaron y cuándo. Las pruebas de SEG-01/SEG-02 usan confirmaciones sintéticas, que no son envíos reales.
- La regla anterior de TIP-02 que vinculaba completitud exclusivamente al criterio queda sustituida para esta feature por la decisión posterior; actualizar documentos y coordinar impactos en planificación.
