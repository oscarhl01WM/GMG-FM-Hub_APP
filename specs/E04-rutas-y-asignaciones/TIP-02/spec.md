# Especificación: TIP-02 — criterios y plantillas de actividades

> **Ampliación posterior de TIP-01:** Las propiedades especiales del tipo admiten teléfono local o vinculado; sus etiquetas se personalizan únicamente al crear el tipo y los tipos de dato no se editan. La descripción del tipo es opcional y editable. Las copias de actividades existentes se conservan y los campos añadidos directamente a una actividad siguen siendo texto. La captura y el tratamiento de teléfonos anteriores se coordinan con [TIP-01](../TIP-01/spec.md#ampliación-acordada-teléfonos-etiquetas-y-descripción); la implementación local requiere validación de ambiente.

**Rama**: `MG_TIP-02_Editar-tipos-y-configurar-actividades`  
**Fecha**: 2026-12-28  
**Estado**: Actualizada con la decisión sobre espacios reservados en rutas  
**Fuentes**: solicitud del responsable; archivo `TIP-02-decisiones-acordadas.md` entregado en esta conversación; [TIP-01](../TIP-01/spec.md), [RUT-01](../RUT-01/spec.md) y [reglas de negocio](../../../docs/insumos/reglas-negocio-y-decisiones-tecnicas.md).

## Escenarios de usuario y validación

### Historia 1 — Crear y editar un tipo (P1)

Super admin configura el criterio predeterminado y la plantilla de un tipo al crearlo o editarlo, para que las nuevas actividades reciban su configuración vigente.

**Prueba independiente**: crear y editar un tipo y comprobar la plantilla y el criterio en una actividad nueva y en una existente.

1. Dado un tipo nuevo, al seleccionar nota mínima, se propone 70 y se exige una nota válida antes de guardar. El tipo también puede guardarse sin criterio.
2. Dado un tipo existente, Super admin puede cambiar o quitar el criterio, y agregar, modificar o quitar propiedades especiales de la plantilla. El cambio no altera actividades existentes.
3. Una propiedad especial del tipo puede ser local o vinculada a HubSpot conforme a las reglas de TIP-01. Compañía se configura mediante una propiedad especial cuando se necesita; no se configura como campo predeterminado independiente.
4. Al crear un tipo se muestra desmarcada la casilla «Permitir espacios reservados en rutas». Super admin puede marcarla, guardarla y cambiarla al editar; el valor guardado se muestra al volver a abrirlo.
5. La tabla ofrece acciones separadas «Ver» y «Editar»: Ver abre el detalle de solo lectura y Editar abre un diálogo de cuatro pasos (Información, Configuración, Propiedades especiales y Revisión), consistente con el de creación. El detalle ofrece volver al catálogo. Los cambios se guardan únicamente desde Revisión; Cerrar el diálogo solicita confirmación si hay cambios pendientes. La ruta de edición existente continúa disponible y abre el mismo diálogo.

### Historia 2 — Configurar una actividad (P1)

Super admin ajusta el criterio, los módulos y los campos locales de una actividad para reflejar su modalidad.

**Prueba independiente**: configurar una actividad con módulos y campos locales, guardar y volver a abrirla.

1. Una actividad nueva copia la plantilla y el criterio vigentes del tipo; sus modificaciones posteriores son independientes.
2. Al guardar la configuración de una actividad se exige un único criterio. Con completitud de módulos se exige al menos un módulo.
3. Cada módulo tiene nombre y un único criterio: nota mínima, asistencia o aprobado/reprobado. Si falta, se completa o elimina el módulo antes de guardar.
4. La actividad puede tener módulos aun con otro criterio. Los campos añadidos directamente a la actividad admiten texto, permanecen locales y sus valores no se envían a HubSpot.
5. Si existen asignaciones vigentes, no se pueden cambiar el criterio ni los módulos; al retirarse todas, pueden modificarse de nuevo. La comprobación debe coordinarse con asignaciones cuando exista esa funcionalidad.

### Historia 3 — Sincronizar el catálogo (P2)

Super admin inicia la actualización de actividades desde una pestaña dedicada en Sincronización de datos, siguiendo la experiencia de sincronización de tipos.

**Prueba independiente**: ejecutar la sincronización desde la pestaña de actividades y revisar su resultado, incluyendo errores y estado de ejecución.

1. El botón de actualizar se retira de la pantalla del catálogo y se ofrece en la nueva pestaña.
2. La sincronización mantiene las configuraciones de actividades existentes y no escribe en HubSpot.
3. La sincronización omite los tipos sin criterio predeterminado e informa cuáles se omitieron. Si el tipo tiene completitud de módulos, crea las actividades pendientes de configurar módulos; no se pueden asignar hasta que la configuración sea válida.

### Casos límite

- Notas mínimas de 0 y 100 son válidas; se aceptan hasta dos decimales, no valores fuera de rango ni mayor precisión.
- Completitud de módulos sin módulos y módulos sin criterio no se guardan como configuración válida.
- La sincronización o la edición concurrente no debe sobrescribir silenciosamente una configuración cambiada por otra persona.
- Los criterios múltiples heredados requieren corrección para cumplir la exclusividad; el responsable confirmó que no es necesario conservarlos. Los valores de Compañía independientes no necesitan conservarse.
- Una propiedad remota eliminada o no disponible debe tratarse conforme a las restricciones y reservas existentes de TIP-01, sin inventar correspondencias.

## Requisitos

### Requisitos funcionales

- **RF-001**: El tipo admite cero o un criterio predeterminado, seleccionado entre nota mínima, asistencia, aprobado/reprobado y completitud de módulos.
- **RF-002**: El criterio de nota mínima exige un valor entre 0 y 100 con hasta dos decimales; el valor inicial es 70 y puede cambiarse antes de guardar. Esta regla aplica a tipos, actividades y módulos.
- **RF-003**: La creación y edición del tipo permiten configurar el criterio predeterminado y las propiedades especiales de su plantilla; las actividades ya creadas conservan sus copias.
- **RF-004**: El tipo no define módulos. Cada actividad configura sus propios módulos en su plantilla independiente.
- **RF-005**: La configuración guardada de una actividad exige un único criterio; la configuración de cada módulo exige nombre y un único criterio permitido para módulos.
- **RF-006**: Completitud de módulos exige al menos un módulo. Una actividad con otro criterio también puede tener módulos, sin que su resultado determine por sí solo la aprobación de la actividad.
- **RF-007**: Cada campo especial creado directamente en una actividad es de texto, local al Hub y excluido de envíos a HubSpot. La captura de valores se coordina con la funcionalidad de resultados.
- **RF-008**: Eliminar la configuración independiente de Compañía del tipo y de la actividad; cuando corresponda, usar propiedades especiales locales o vinculadas configuradas en la plantilla. El responsable confirmó que no es necesario conservar los valores de las columnas independientes de Compañía.
- **RF-009**: Trasladar la sincronización del catálogo a una pestaña de actividades en Sincronización de datos, con presentación de progreso y resultados equivalente al enfoque de tipos y acceso de Super admin.
- **RF-010**: Aplicar las autorizaciones del lado del servidor y detección de conflictos de edición; conservar en la sincronización la configuración personalizada existente.
- **RF-011**: Mantener y actualizar la documentación de reglas, modelo y funcionalidades afectadas para reflejar las decisiones acordadas, identificando dependencias y reglas aún pendientes.
- **RF-012**: La sincronización omite los tipos sin criterio predeterminado e informa la omisión. Si el criterio heredado es completitud de módulos, crea la actividad pendiente de configurar módulos, visible pero no asignable hasta que cumpla todas las validaciones. Las actividades válidas quedan listas para usar o asignar.
- **RF-013**: Los criterios múltiples y las columnas independientes de Compañía existentes no necesitan conservarse. La migración no debe escoger arbitrariamente un criterio de una lista múltiple; debe dejar ese registro identificado como pendiente de configuración.
- **RF-014**: Las asignaciones, captura, evaluación e historial se implementan en funcionalidades posteriores; TIP-02 entrega configuración y registra los contratos y reglas de coordinación.
- **RF-015**: La creación y edición del tipo incluyen una casilla para indicar que se utiliza como placeholder, llamada «Permitir espacios reservados en rutas». La casilla inicia desmarcada (`false`), su valor se guarda y se puede modificar; los tipos existentes reciben `false` en la migración. El indicador se utilizará en una funcionalidad futura para crear espacios reservados de ese tipo en rutas; no modifica las reglas actuales de sincronización, asignación ni vinculación a HubSpot.

### Reglas acordadas para la evaluación y el historial

Estas reglas se registran para mantener trazabilidad y se implementarán en funcionalidades posteriores. Una nota igual o superior al mínimo cumple el criterio. Para asistencia y aprobado/reprobado, la respuesta positiva cumple, la negativa no cumple y la ausencia deja pendiente. Con completitud de módulos, un módulo reprobado reprueba la actividad incluso si otros están pendientes; todos aprobados la aprueban; algunos aprobados y otros pendientes la dejan en progreso, y todos pendientes sin resultados la dejan pendiente. Una corrección recalcula el estado del criterio. La falta de una propiedad requerida no cambia la evaluación del criterio; la decisión posterior de SEG-01/SEG-02 establece que la actividad solo se completa con el criterio aprobado y todos los campos marcados como requeridos en el snapshot presentes.

Solo se asignan actividades, no módulos. Las asignaciones copian la plantilla vigente y conservan criterio y resultados históricos; una reasignación usa la plantilla actual y resultados vacíos, preservando la asignación retirada. Su historial muestra resultado general y detalle y resultados de módulos aunque cambie la actividad; en notas muestra la nota obtenida, no el mínimo histórico. Decisión posterior para SEG-01/SEG-02: una corrección actualiza la nota vigente y conserva las revisiones anteriores con actor y fecha. El historial se autoriza a Super admin y Coordinación de cartera propia o cobertura vigente; el permiso transversal por sí solo no lo habilita. La marca `isRequiredForCompletion` del snapshot permite avance parcial pero exige el valor para completar y para el envío futuro.

### Entidades principales

- **Tipo de actividad**: criterio predeterminado opcional y plantilla de propiedades especiales, incluidas vinculaciones autorizadas.
- **Actividad**: copia independiente de plantilla y criterio, configuración de módulos y campos locales.
- **Módulo**: nombre y criterio individual dentro de una actividad.
- **Asignación y resultado**: copia histórica de configuración y resultados de una actividad por estudiante; su implementación pertenece a funcionalidades posteriores.

## Chequeo de constitución

**Versión revisada**: 4.0.0.

| Tema | Aplicación y referencias |
|------|--------------------------|
| Alcance y trazabilidad | TIP-02 y decisiones entregadas; RF-011 registra cambios y conflictos con RUT-01 y reglas anteriores. |
| Datos y reglas de negocio | RF-001–RF-008; copia independiente, exclusividad y preservación histórica. La migración refleja los datos que el responsable autorizó descartar. |
| Seguridad, permisos y privacidad | RF-010; Super admin en configuración y sincronización; datos sintéticos para validación. |
| Arquitectura y límites | Plantillas y configuración en los repositorios existentes; coordinación con migraciones y SQL en el repositorio de base de datos. |
| HubSpot, IA y efectos externos | RF-007–RF-009; los campos locales no se envían; escrituras CRM requieren aprobación y mapeo. No se incluye IA. |
| Interfaz y accesibilidad | Formularios y pestañas deben seguir el sistema visual, funcionar con teclado y adaptarse a móvil y escritorio. |
| Pruebas unitarias y documentación | Validar criterios, copias, permisos, concurrencia y sincronización con pruebas apropiadas; RF-011 actualiza fuentes afectadas. |

## Decisiones pendientes

| ID y fuente | Decisión o conflicto | Responsable | Impacto y trabajo bloqueado | Estado |
|-------------|----------------------|-------------|-----------------------------|--------|
| Q1 / decisiones y sincronización actual | Omitir tipos sin criterio; los de módulos generan actividades pendientes hasta configurar módulos. | Responsable del producto | Sincronización y condición de asignabilidad. | Resuelto en conversación. |
| Q2 / RUT-01 e implementación | No es necesario conservar criterios múltiples ni columnas independientes de Compañía. | Responsable del producto | Migración y corrección de registros existentes; no escoger un criterio arbitrariamente. | Resuelto en conversación. |
| Q3 / decisiones entregadas | Configuración en TIP-02; asignaciones, captura, evaluación e historial en funcionalidades futuras. | Responsable del producto | Delimita implementación y coordinación. | Resuelto en conversación. |
| Q4 / TIP-08 y decisiones entregadas | El criterio determina la aprobación; la completitud exige criterio aprobado y propiedades requeridas presentes, conforme a la decisión posterior de SEG-01/SEG-02. El dato requerido faltante se muestra por separado. | Responsable del producto | Actualizar reglas y coordinar captura con resultados. | Resuelto; la regla vigente quedó documentada en SEG-01/SEG-02. |
| Q5 / solicitud posterior del responsable | El indicador habilitará en el futuro la creación de espacios reservados del tipo en rutas; no cambia la sincronización, asignación ni vinculación a HubSpot. | Responsable del producto | TIP-02 guarda y edita el indicador; la funcionalidad de rutas definirá y utilizará los espacios reservados. | Resuelto en conversación. |
| P-03 / reglas y decisiones entregadas | Otros estados de seguimiento y reportes. | Fundación Monge y Coordinación | Coordinar con funcionalidades de seguimiento. | Parcialmente resuelto. |
| P-07 / reglas y decisiones entregadas | Escala y criterios acordados; otras validaciones aún no confirmadas. | Fundación Monge y Coordinación | Bloquea únicamente reglas no acordadas de resultados. | Parcialmente resuelto. |

## Criterios de éxito

- **SC-001**: En todos los casos de validación, se rechaza guardar una configuración de actividad sin criterio, o con módulos inválidos, y se informa el motivo.
- **SC-002**: En todos los casos de prueba, las actividades existentes conservan su configuración tras cambiar la plantilla o criterio del tipo.
- **SC-003**: Super admin puede crear, editar y consultar una plantilla con propiedades locales y vinculadas, y configurar una actividad con módulos y campos locales.
- **SC-004**: La sincronización de actividades se inicia desde su pestaña y presenta su resultado; el catálogo no ofrece el botón anterior.
- **SC-005**: Los casos de prueba de migración preservan o transforman los datos según la decisión Q2, dejando identificados los registros que requieren corrección.
- **SC-006**: La casilla «Permitir espacios reservados en rutas» aparece desmarcada en tipos nuevos y conserva el valor elegido al guardar y editar; los tipos existentes inician con valor falso.

## Supuestos

- Las actividades provienen del catálogo de HubSpot y su configuración local se administra por Super admin según ACT-01 y ACT-02.
- La edición de asignaciones y evaluación queda fuera de TIP-02; las reglas acordadas se conservan como requisitos de coordinación.
- Los detalles de propiedades y opciones vinculadas conservan las validaciones y reservas vigentes de TIP-01 salvo ajuste explícito.
