# Conciliación pendiente con otras funcionalidades

**Estado**: registro de coordinación de RUT-06; las decisiones funcionales indicadas fueron confirmadas por la persona usuaria, pero las integraciones, pruebas y actualización de documentos ajenos a RUT-06 siguen pendientes. Este archivo no modifica ni sustituye por sí mismo los contratos de otras funcionalidades, ni acredita implementación o validación.

Por instrucción de la persona usuaria, los cambios documentales de este trabajo se mantienen dentro de `specs/E04-rutas-y-asignaciones/RUT-06/`. Los documentos ajenos a esa carpeta son fuentes y puntos de coordinación: cualquier cambio posterior fuera de RUT-06 requiere una instrucción nueva que lo autorice. Se conservan los cambios previos que ya existían en SEG-03 y los demás archivos del espacio de trabajo.

## Decisiones de RUT-06 que deben coordinarse

- Las columnas de la lista de Estudiantes se llaman **Avance** y **Estado**. El avance cuenta unidades aprobadas sobre concretas más espacios de la ruta vigente. El estado agregado utiliza resultados evaluables de asignaciones activas vinculadas a esa ruta. Las actividades adicionales, retiradas e históricas no aumentan ninguno de los dos indicadores.
- Una actividad aprobada cuenta como completada para Avance aunque falten campos obligatorios para sincronizar con HubSpot. Esos campos no determinan la aprobación y condicionan la sincronización. Un módulo reprobado cuenta inmediatamente como fallo en el estado agregado, incluso si otro está pendiente. Esta decisión posterior, **RUT06-D03 / PRO-16**, debe conciliarse con la semántica previa de `IsComplete` y `WouldComplete`; no supone que la implementación compartida haya cambiado.
- Estado muestra «Sin ruta», «Sin resultados», «Sin resultados suficientes» o «No disponible» según [spec.md](spec.md). Los filtros de Avance y Estado se aplican antes de paginar. Si falta el indicador necesario para un filtro activo en candidatos potencialmente coincidentes, la lista y los totales se señalan como parciales; no se infiere cero ni ausencia definitiva. La aprobación para Avance y la preparación de sincronización son conceptos distintos.
- [contracts/estudiantes.md](contracts/estudiantes.md) documenta los campos, filtros, respuestas y precisión implementados. La lectura usa `SERIALIZABLE` con guardia; la coordinación con propietarios y las validaciones pendientes se registran en quickstart.

## Documentos afectados y trabajo por coordinar

| Documento existente | Conciliación necesaria | Estado |
|---|---|---|
| [HUB-02 — contrato de lista](../../E03-acceso-y-estudiantes/HUB-02/contracts/students-list.md) | Añadir, cuando se autorice su actualización, la referencia a las columnas y filtros de RUT-06, los campos de respuesta y las banderas de parcialidad de ambos filtros. Conservar autenticación, caché común, coordinación, compatibilidad y paginación. Coordinar nombres, errores y OpenAPI según [el contrato propuesto](contracts/estudiantes.md). | Pendiente de coordinación técnica y futura actualización autorizada. |
| [RUT-03 — integraciones](../RUT-03/contracts/integraciones.md) | Precisar que RUT-06 consume aprobación del criterio por asignación y snapshot, en lugar de usar la completitud histórica que exigía `isRequiredForCompletion`. Preservar ruta y vínculos vigentes, reglas de retiro, historial, autorización y guardia. | Decisión funcional confirmada; contrato y validación compartida pendientes. |
| [TIP-02 — especificación](../TIP-02/spec.md) | Conciliar su descripción de evaluación y Q4: la falta de campos de sincronización no cambia la aprobación; para RUT-06 una actividad aprobada cuenta en Avance. Conservar la regla modular: un módulo fallido reprueba la actividad. | Decisión funcional confirmada; actualización y pruebas pendientes. |
| [SEG-01/SEG-02 — especificación](../../E05-seguimiento/SEG-01/spec.md) | Documentar la decisión posterior RUT06-D03 frente a SEG01-D02 y revisar el uso de completitud en la ficha, flujos de guardado y consumidores. Los campos faltantes siguen condicionando la preparación de sincronización; preservar resultados e historial. | Conflicto conocido; conciliación de semántica e integración pendiente. |
| [SEG-01/SEG-02 — contrato de resultados](../../E05-seguimiento/SEG-01/contracts/resultados.md) | Identificar por separado estado de criterio, campos faltantes y preparación de sincronización. `WouldComplete`/`IsComplete` con la semántica anterior no es, por sí solo, la aprobación para RUT-06. Acordar compatibilidad de respuestas, guardia y consumidores antes de cambiar el contrato existente. | Contrato actual conservado; evolución y pruebas pendientes. |
| [SEG-03 — especificación](../../E05-seguimiento/SEG-03/spec.md) | Registrar que PRO-16/PRO-20 quedaron definidos para el agregado de RUT-06. La clasificación de su revisión grupal «Completados»/«Avance parcial» se relaciona con preparación para sincronización simulada y no determina la aprobación para Avance. Mantener sus cambios previos, controles de seguridad y simulación sin envío real. | Conciliación e integración pendientes; los cambios previos de SEG-03 se conservan. |
| [SEG-03 — contrato de edición masiva](../../E05-seguimiento/SEG-03/contracts/api.md#edicion-masiva) | Revisar el uso de campos requeridos, aprobación, protección de corrección y simulación para evitar interpretar la aprobación para Avance como habilitación de sincronización. Preservar la autorización por asignación y la ausencia de envío real. | Revisión pendiente; no se modificó este contrato durante la conciliación. |
| SEG-04 y reportes | Acordar cómo consumen aprobación, preparación para envío y estado agregado; mantener envío real sujeto a mapeo, autorización y evidencia de SEG-04. No presumir un contrato o implementación para una historia aún no definida. | Dependencia futura; responsables y validación de integración pendientes. |

## Criterios para cerrar la conciliación

1. Acordar el contrato técnico de lista y cómo se autorizan y leen resultados por negocio, sin omitir la caché CRM ni la guardia aplicable.
2. Validar que una actividad aprobada con campos faltantes aumente Avance, pero no se presente como sincronizada ni como lista para sincronización si no cumple sus requisitos.
3. Validar que un módulo reprobado con otros pendientes afecte de inmediato el estado agregado; que actividades adicionales o históricas no lo alteren; y que la revisión de SEG-03 conserve sus controles propios.
4. Probar ambos filtros con indicadores no disponibles, candidatos indeterminados y totales parciales, incluidos permisos no verificables. Registrar pruebas y resultados reales en [quickstart.md](quickstart.md).
5. Antes de habilitar, comprobar la estrategia de concurrencia y guardia propuesta. No atribuir aprobación institucional, pruebas de producción, cambios de HubSpot ni ejecución de migraciones a este registro.

## Cambio posterior del filtro de Estado

La persona usuaria solicitó sustituir el filtro de texto por un desplegable y aprobó los nombres «Adecuado», «Atención», «Prioridad alta» y «Crítico» para los rangos existentes. RUT-06 implementa selección exacta por código y conserva compatibilidad en la API con búsquedas textuales anteriores. La conciliación documental con HUB-02 sigue pendiente y no se modifica su especificación en este trabajo.
