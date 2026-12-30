# Ajuste de alcance y reutilización — RUT-04

**Fecha**: 2026-12-30. **Autoridad**: decisión expresa de la persona responsable en la conversación. Sustituye el diseño anterior de control durable del lote, sin modificar la constitución 4.3.0 ni el comportamiento de RUT-03.

## Decisiones aprobadas

1. Conservar actividades asignadas, snapshots, vínculos con rutas, identificación derivada de extras e historial funcional.
2. Excluir registro de revisiones, orden de ejecución, operación completa y estados persistentes de confirmados/pendientes. Excluir recuperación de respuestas perdidas, continuación automática y cadenas de operaciones.
3. Ante un error o interrupción, informar y permitir una selección/revisión manual nueva. La persona consulta el estado actual y excluye el caso que falló cuando corresponda. No reconstruir automáticamente pendientes ni reenviar la confirmación.
4. Emular el comportamiento grupal de rutas: transacción por negocio; ante error individual con rollback confirmado, informar y continuar con otros elegibles; ante cambio compartido de catálogo, detener el resto del intento y conservar lo guardado.
5. Reutilizar la asignación de actividades de rutas en lo compatible. La incorporación adicional no asigna ni reemplaza una ruta. Se conserva la prioridad funcional previamente aprobada: concretas primero, después espacios por orden visible entre nuevas; una activa conserva su vínculo actual.

La revisión previa sigue siendo necesaria por la constitución II, que exige mostrar lo que se agregará. Su contenido y el orden de actividades se mantienen solo durante el intento. El historial de una asignación y la auditoría de seguridad siguen persistiendo en las estructuras existentes.

## Reutilización contrastada con código actual

| Pieza existente | Decisión |
|----------------|----------|
| `ActivityAssignmentSnapshotFactory` y `ActivityAssignment` | Reutilizar directamente para identidad nueva/configuración capturada, incluido `principalSource`. |
| Filas `ActivityAssignmentRow` y `RouteUnitLinkRow` | Reutilizar tablas/modelos. Extraer el staging común de creación/vínculo desde `RouteAssignmentRepository` para que ambos escritores usen los mismos mapeos, sin trasladar reglas de ruta completa. |
| `RouteSelectionSource` y consulta de candidatos | Reutilizar filtros/directorio; agregar una lectura de todos los IDs filtrados sin persistir selección para RUT-04. |
| Fuentes de contexto, caché, autorización y bloqueos | Reutilizar sus contratos y reglas; adaptar el límite transaccional sin dependencias de operaciones durables. |
| `BatchRouteAssignmentService` | Reutilizar su comportamiento de errores por negocio y detención global. No invocarlo completo: `StartAsync`, `RecordFailureAsync` y `GetResultAsync` exigen operación/resultado durable de rutas. Un coordinador síncrono adicional devuelve resultados transitorios. |
| `RouteAssignmentRepository.StageAsync` | No llamarlo completo: exige una ruta nueva, valida todas sus concretas y puede historizar la ruta anterior. Compartir únicamente staging compatible y mantener sus validaciones de RUT-03 intactas. |
| `RouteMatchingService` | Conservar su asignación inicial de rutas, que deja espacios pendientes. La prioridad automática de nuevas actividades adicionales continúa en un motor específico pequeño. |
| Vinculador manual | No llamarlo automáticamente: levanta exclusiones y tiene una intención distinta. |

Las extracciones afectan consumidores reales de RUT-03 y RUT-04 y se coordinarán en las tareas/PR con regresiones. No se declara que el código nuevo ya exista.

## Consecuencias documentales y de esquema

- Se revisan `spec.md`, plan, research, modelo, contratos HTTP/OpenAPI, protocolo, interfaz, quickstart y lista de calidad.
- Se eliminan las cinco tablas de workflow y la migración/script 023 previstos. No llegaron a generarse ni aplicarse; no se revierte SQL.
- Los scripts 020–022 aplicados al actualizar main corresponden a otras funcionalidades y permanecen vigentes.
- Backend y frontend siguen afectados. El repositorio DB es dependencia de lectura del esquema, sin cambio previsto para RUT-04.
- Se mantiene la evidencia histórica de 68 y 1.884 pruebas, rotulada como verificación de la base existente; no acredita esta revisión ni implementación de RUT-04.

## Riesgo aceptado y verificación

Al perder una respuesta no se puede recuperar el resultado histórico del lote. Una recarga pierde su estado transitorio. Consultar fichas y revisar manualmente es la vía acordada. La nueva selección opera sobre el estado actual: evita duplicar activas, pero puede reasignar una retirada con identidad nueva. No se promete ejecución exactamente una vez del lote ni cancelación retroactiva de commits ya realizados.

Se verificarán atomicidad por negocio, ausencia de duplicados activos, preservación del historial, mensajes de error, comportamiento grupal equivalente, comparación de propuesta antes del guardado y regresiones de la lógica compartida. Las pruebas de concurrencia con los demás escritores, incluida SEG-04, siguen siendo necesarias aunque desaparezca el control de lote.

Respaldo de los doce artefactos anteriores a la revisión: `/private/tmp/rut04-antes-ajuste-m8nf6xkv/`, con manifest de hashes. Es evidencia temporal local, no un artefacto de despliegue.

## Comprobación de esta revisión documental

Se revisaron trece artefactos de la feature, incluidos este registro y los dos informes históricos contextualizados. Se comprobaron enlaces locales, estructura de tablas/bloques Markdown, secuencia de 24 RF y siete SC, ausencia de marcadores pendientes y checklist 16/16 → 16/16. El YAML OpenAPI 3.0.3 define siete operaciones y 23 schemas; sus 75 referencias locales se resuelven y los POST incluyen Origin, seguridad y parámetros de ruta. Es validación estructural local, sin instalar un validador externo.

Se confirmó que frontend solo tiene cambios documentales de la feature y backend/DB permanecen limpios en sus ramas. No se generaron tareas, código o SQL, ni se ejecutaron de nuevo pruebas de producto por este ajuste documental.

## Precisiones A1/A2 autorizadas tras Analyze — 2026-12-30

- **A1**: la [matriz HTTP](contracts/api.md) distingue datos no disponibles solo para un negocio antes de mutar (`business_source_unavailable`, omisión), fallo de guardado probado como aislado y revertido (`assignment_failed`), proveedor compartido o aislamiento no demostrado (`source_unavailable`, detener incluso con rollback) y commit incierto (`outcome_unknown`, prioritario y sin fallo seguro). `Error.outcome` describe toda la solicitud; no niega commits previos por el rollback del detector. Resumen actual con corte solo si los desenlaces son conocidos; no se guarda un resultado de operación.
- **A2**: el aviso específico de resultado desconocido requiere que el intento siga en memoria. Toda entrada nueva, incluida primera visita/recarga, muestra la misma orientación general condicional para consultar fichas si se vuelve de una interrupción. No usa marcadores, reconstrucción ni almacenamiento del intento anterior.

Se mantienen tres historias, 24 RF, siete SC y 59 tareas pendientes, sin nuevos campos públicos, tablas, migraciones ni cambios a RUT-03. La distinción de códigos y mensajes precisa las reglas aprobadas. La corrección es documental; la implementación y las pruebas de producto no han comenzado. El reanálisis posterior se realiza en modo de solo lectura.
