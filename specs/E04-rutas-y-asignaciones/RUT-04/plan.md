# Plan de implementación — RUT-04: actividades complementarias u optativas

**Rama**: `JS_RUT-04_Actividades-complementarias`. **Revisión**: 2026-12-31. **Entrada**: [spec.md](spec.md) y [ajuste de alcance aprobado](ajuste-alcance.md). Implementación local realizada; pruebas y límites en [verificacion.md](verificacion.md). Queda la comprobación manual de zoom nativo al 200 %; no hay habilitación institucional ni despliegue.

## Resumen

Añadir actividades existentes a uno o varios negocios autorizados, con revisión previa transitoria. Reutilizar identidades, captura de configuración, persistencia de asignaciones/vínculos, autorización y caché de rutas. Guardar todo el conjunto de un negocio en una transacción con su auditoría y preservar su historial. La asignación adicional no crea ni reemplaza una ruta.

El comportamiento grupal emula RUT-03: continuar ante denegaciones o errores propios de un negocio tras rollback confirmado; detener el resto del intento si cambia el catálogo o falla un proveedor compartido. La clasificación de [HTTP](contracts/api.md) distingue datos faltantes de un único negocio antes de mutar (`business_source_unavailable`), guardado aislado con rollback (`assignment_failed`), proveedor común o aislamiento no demostrado (`source_unavailable`) y commit incierto (`outcome_unknown`, prioritario). Un rollback por sí solo no demuestra aislamiento. Mostrar los resultados disponibles en la respuesta actual y conservar los cambios ya guardados. Ante interrupción o error, la persona consulta las fichas y realiza una selección/revisión manual nueva.

Se elimina el workflow durable antes propuesto: sin tablas de revisión/operación/resultado, claves de confirmación, consultas de recuperación ni continuaciones. El esquema actual cubre las asignaciones y el historial; **no se prevé una migración nueva de RUT-04**.

## Contexto técnico

| Aspecto | Diseño |
|---------|--------|
| Tecnologías | .NET 10, EF Core SQL Server 10.0.16 y `Gmg.Common.Core` 1.1.6; Next 16.5.3/React 19.3.1/TypeScript 6.0.3 y Node `>=24 <27`. Conservar dependencias fijadas. |
| Arquitectura | Api para HTTP/composición, Business para casos de uso/DTO/puertos, Repositories para transacciones y EF, Models para entidades actuales. `Program.cs` compone. |
| Persistencia | Reutilizar `ACTIVITY_ASSIGNMENT`, `ROUTE_UNIT_LINK`, exclusiones, ruta vigente y `SECURITY_EVENT`. Sin cambios de esquema ni almacenamiento del lote. |
| Revisión | DTO transitorio y versiones optimistas. El servidor calcula propuestas y las recalcula bajo protección antes de guardar; el navegador no decide vínculos ni permisos. |
| Grupo | Coordinador síncrono dentro de la solicitud HTTP; transacciones independientes por negocio y resumen en memoria. Sin worker ni ejecución durable en segundo plano. |
| Frontend | Páginas en `src/app`; estado solo en memoria para selección/revisión/respuesta. Compartir tabla/filtros del selector sin imponerle el transporte persistente de RUT-03. |
| Pruebas | xUnit y Jest/React Testing Library para reglas y errores, regresión de ambos consumidores del código extraído y validación SQL sintética. No elegir herramientas de integración/E2E. |
| Capacidad | Catálogo paginado a 20. No hay SLA ni máximo productivo de lote aprobado; medir respuesta/memoria/contención con datos sintéticos y coordinar límites operativos antes de habilitación. Un corte puede dejar respuesta desconocida: selección manual nueva, sin reintento automático. Aviso específico solo mientras el intento siga en memoria; toda entrada nueva ofrece la misma guía general, sin marcadores de un intento previo. |

Base al implementar: frontend `87e0be9`, backend `6709c29`, DB `bd5907c`; ver [registro de main](actualizacion-main-2026-12-30.md). Búsqueda compartida actual, snapshots con `principalSource` y compatibilidad con SEG-04/REP-02 siguen vigentes. La [integración posterior de main](integracion-main-2026-12-31.md) conserva estas decisiones e incorpora REP-01/REP-04 con verificaciones nuevas.

## Chequeo de constitución

**Versión**: 4.3.0. Revaluada tras el ajuste. No requiere excepción ni cambio de constitución.

| Principio | Aplicación y gate |
|-----------|-------------------|
| I: alcance y decisiones | Tres historias, 24 RF y siete SC. P-RUT04-05/06 sustituyen recuperación durable y confirman errores como rutas. Las features ajenas conservan su alcance. |
| II: datos e historial | Identidad por negocio/actividad, unicidad activa, snapshots y resultados históricos existentes. La revisión previa se mantiene transitoria; la constitución no exige un historial de lotes. |
| III: seguridad y privacidad | Cookie/sid y Origin, cuenta/cobertura/permiso revalidados por negocio, auditoría de cambios y denegaciones. Sin datos reales ni selección/resultados en almacenamiento del navegador. P-06 y validación institucional siguen vigentes. |
| IV: arquitectura y esquema | Cuatro proyectos, DTO propios, EF y SQL actuales. Sin `Infrastructure`, `src/features` ni cambio de esquema. Igualdad con el snapshot comprobada mediante EF; sin migración nueva. |
| V: integraciones | Contextos desde caché común; no escribir en HubSpot, crear resultados, solicitudes de envío ni depender de evidencia de sincronización para asignar. |
| VI: interfaz | Revisión clara, prioridad de actividades visible, teclado/foco, marca y diseño responsivo. Advertir respuesta desconocida sin prometer recuperación. |
| VII: pruebas y documentación | Unidades nuevas y regresiones, casos SQL R04-S01–13 y revisión visual. Las pruebas anteriores acreditan la base, no esta implementación. |

**Gate de planificación**: diseño compatible con el alcance aprobado y sin aclaraciones funcionales abiertas. Los gates técnicos de contrato, SQL y modelo tienen evidencia local. UI conserva pendiente la comprobación de zoom nativo al 200 %; habilitación institucional separada.

## Reutilización de la asignación de rutas

| Pieza | Acción prevista y límite |
|-------|-------------------------|
| `ActivityAssignmentSnapshotFactory`, `ActivityAssignment`, filas actuales | Reutilizar directamente; misma identidad y captura de configuración, incluido `principalSource`. |
| `RouteAssignmentRepository` | Extraer únicamente el staging de filas nuevas y vínculos a `ActivityAssignmentStaging`, usado por ruta completa y adicional. Preservar las validaciones de ruta completa en el repositorio actual; no llamar su `StageAsync` desde adicionales. |
| Contexto de negocio, propietario, caché, autorización, `SqlRouteAuthorizationLocks`, auditoría | Reutilizados. `IsolatedStateDataFailure` es evidencia interna de lectura local inválida, ignorada por JSON y sin cambio de esquema; solo permite omitir un negocio cuando la fuente acredita aislamiento. El escritor adicional no registra operaciones de rutas. |
| `RouteSelectionSource`, candidatos y filtros | Reutilizar consulta paginada y `FindAllFilteredAsync` mediante lectura sin persistencia para «Seleccionar todo». Selección adicional en memoria; rutas conservan su store y endpoints. |
| Grupo de rutas | Adoptar transacción por negocio, continuación ante fallo aislado y corte ante conflicto global. Su servicio completo requiere `OperationId` y repositorios durables; implementar el coordinador adicional síncrono sin esos contratos. |
| `RouteMatchingService` / vínculo manual | Mantener su comportamiento. El motor adicional conserva activas, prioriza concretas y distribuye espacios entre nuevas según orden visible; no invoca la acción manual que levanta exclusiones. |

La [investigación](research.md) y el [protocolo](contracts/integraciones.md) detallan las razones y el código contrastado. Reutilizar lógica compatible no implica crear una ruta ficticia ni eliminar garantías del flujo existente.

## Dependencias y bloqueos

| ID | Dependencia / responsable propuesto | Trabajo que condiciona | Condición de cierre |
|----|------------------------------------|------------------------|---------------------|
| G-RUT04-CONTRACT | Responsable de integración backend/frontend y dueños RUT-03/RUT-05/SEG-01/04/REP-02 | Cambios aditivos de ficha, extracción de staging y selector. No editar concurrentemente el mismo archivo compartido. | Contratos de esta revisión, ownership único y regresiones de ambos consumidores en PR coordinados. |
| G-RUT04-SQL | Responsables catálogo/asignaciones/retiro/resultados/envíos y TI para entorno | Integración segura del escritor por negocio. Eliminar el control del lote no elimina carreras de catálogo, vínculo, retiro, permiso ni envío. | Verificar R04-S01–13 en SQL sintético, ambos órdenes y rollback; validar modos/orden de bloqueo frente a SEG-04. Corregir protocolo si falla. |
| G-RUT04-UI | Responsable frontend | Reutilizar tabla/filtros sin acoplar adicionales a persistencia de selecciones o recuperación de rutas. Corregir el botón histórico de seleccionar todos según ASI-01. | Casilla «Seleccionar todo», capacidad de servidor incluso sin ruta/asignaciones, regresiones de rutas y estado de adicionales solo en memoria. |
| G-RUT04-MODEL | Responsable backend | Confirmar que la implementación no introduce cambios de esquema. | `has-pending-model-changes` sin diferencias. DB es referencia; no se genera migración ni se reserva el número 023 para RUT-04. |
| P-06 / acceso CRM | Fundación, CRM y TI según features proveedoras | Uso de datos/fuentes reales y habilitación institucional. | Evidencia de fuentes, mapeos y política de frescura; fallar sin datos necesarios. Puede avanzarse con fixtures sintéticos. |
| P-12 | Fundación y TI | Retención de auditoría e historial funcional; limpieza fuera de alcance. | Política explícita antes de añadir purga. Sin retención nueva de revisiones u operaciones porque no se almacenan. |

No hay dependencia nueva de `ACTIVITY_SYNC_CAPABILITY` para asignar ni activación de envío. Las migraciones publicadas 020–022 se conservan como base de otras features.

## Repositorios y archivos previstos

Frontend y backend contienen la implementación local. Las tres ramas coordinadas se conservan y DB permanece sin modificaciones. La tabla describe las áreas implementadas; las pruebas SQL se consolidan en una clase parcial con fixtures compartidos cuando corresponde.

| Área / integración con dueño único | Archivos propuestos |
|------------------------------------|---------------------|
| Business adicionales | `src/Hub.Business/DirectActivityAssignments/`: `DirectActivityAssignmentContracts.cs`, `DirectActivityAssignmentPlanner.cs`, `DirectActivityAssignmentReviewService.cs`, `DirectActivityAssignmentService.cs`, `DirectActivityAssignmentBatchService.cs`, `DirectActivityAssignmentPorts.cs`. |
| Persistencia adicionales | `src/Hub.Repositories/DirectActivityAssignments/`: `DirectActivityAssignmentStateReader.cs`, `DirectActivityAssignmentWriter.cs`, `DirectActivityAssignmentCatalogQuery.cs`, `DirectActivityAssignmentMutationAuthorizer.cs`, `DirectActivityAssignmentSessionValidator.cs`, `DirectActivityAssignmentLocks.cs`. Sin repositorios de previews/operaciones. |
| Reutilización backend | Nuevo `src/Hub.Repositories/RouteAssignments/ActivityAssignmentStaging.cs`; adaptar `RouteAssignmentRepository.cs` y ambos escritores para usarlo, sin `SaveChanges` anticipado. `SecurityEventAction.cs` agrega acción al final. No cambiar `HubDbContext` ni entidades de persistencia. |
| HTTP/composición | Nuevo `DirectActivityAssignmentsController.cs` y contexto HTTP de sesión. `Program.cs` registra directamente; DTO/OpenAPI, autenticación y Origin se implementan juntos. |
| Ficha compartida | `StudentActivityAssignmentsQuery.cs`, `SqlStudentActivityAssignmentsQuery.cs`, `ActivityAssignmentsController.cs`: ampliación aditiva `canAssignActivities`, `activityId`, `relation`, conservando contratos actuales. |
| Pruebas backend | Unidades en `tests/Hub.UnitTests/DirectActivityAssignments/` para motor, revisión, escritor, grupo, permisos y controlador. Regresiones del staging en rutas, snapshots, retiro, resultados, seguimiento, envíos y reportes. |
| Entradas frontend | `/shared/assign-students/activities` y `/shared/students/[id]/assign-activities`. Componentes/cliente/CSS/pruebas bajo `src/app/shared/activity-assignments/`; nombres en [interfaz](contracts/interfaz.md). |
| Selector compartido | Extraer tabla/filtros/resumen presentacional a `src/app/shared/assign-students/student-selection.tsx`. Adaptadores separados: rutas conservan store/cliente actual; adicionales mantienen IDs en memoria y consultan coincidencias. Coordinar `assign-students/page.tsx`, componentes de rutas y ficha con sus pruebas. |
| DB | Solo lectura de README, migraciones y snapshot actuales. No nueva migración, designer, snapshot ni SQL previsto. |

Las rutas backend se expresan desde `../GMG-FM-BackEndHub_APP/backend/`. Evitar generalizaciones amplias de workflows o cambios de constitución para este ajuste.

## Secuencia y verificación

1. Ejecutar en la fase posterior el [desglose de tareas](tasks.md) basado en este spec y contratos revisados, sin recuperar el workflow durable anterior.
2. Preparar unidades del motor adicional y lectura/revisión transitoria; reutilizar fuentes y factory actuales.
3. Extraer staging común con regresión de RUT-03. Implementar transacción autorizada por negocio, comparación de propuesta y auditoría usando el esquema existente.
4. Implementar coordinador grupal síncrono con la misma política de errores de rutas y la clasificación explícita de [HTTP](contracts/api.md): continuar solo omisiones/fallas aisladas comprobadas; detener catálogo, indisponibilidad compartida y commit incierto. Resumen inmediato solo con desenlaces conocidos, sin reintento o recuperación automática.
5. Integrar HTTP y selector/ficha compartidos con autorización y OpenAPI. Revisar teclado, tamaños y mensajes de resultado desconocido.
6. Ejecutar [quickstart](quickstart.md), unidades/lint/build, igualdad de modelo y evidencia SQL. Coordinar habilitación institucional por separado.

## Seguimiento de complejidad

Se retiran cinco tablas, repositorios de workflow, claves de idempotencia, persistencia de resultados y cadenas de continuación. Se mantienen únicamente motor adicional, adaptadores de lectura/escritura autorizada y coordinador síncrono. La revisión optimista evita aplicar vínculos distintos a los mostrados; no recupera operaciones ni constituye autorización.

**Entregables**: código frontend/backend, pruebas y documentación alineados con el alcance; [tasks.md](tasks.md) registra 57 tareas completas y T058/T059 abiertas exclusivamente por la comprobación de zoom nativo. [Verificación](verificacion.md) contiene resultados, matriz SQL, ownership y límites. Sin cambios de esquema ni efectos externos.
