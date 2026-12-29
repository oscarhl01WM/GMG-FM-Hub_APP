# Investigación de RUT-05

**Estado**: investigación local para el plan; no aprueba las propuestas técnicas ni las decisiones de negocio pendientes.

## Hallazgos

### Estado de la asignación

**Decisión propuesta**: reutilizar ActivityAssignment.Status y la transición Active → Retired que ya existen. No implementar borrado físico ni una segunda lógica de retiro.

**Evidencia**: backend/src/Hub.Models/RouteAssignments/ActivityAssignment.cs tiene estado Active/Retired y Retire() solo cambia el estado. backend/tests/Hub.UnitTests/RouteAssignments/ActivityAssignmentSnapshotTests.cs verifica que al retirar se conservan identidad y snapshots de criterio/plantilla. No prueba persistencia, resultados, actor/fecha del retiro, autorización ni auditoría.

**Alternativas consideradas**: borrar la fila (contradice SEG-05, RUT-09 y constitución II); crear otro estado paralelo (duplica el modelo existente).

### Autorización y auditoría

**Decisión propuesta**: el servidor obtiene negocio, actor y estado; consulta las reglas de mutación actuales; persiste el evento de retiro con la mutación.

**Evidencia**: BusinessAuthorizationService aplica Super admin y Coordinación según negocio activo, cartera propia, permiso transversal o cobertura; AUTH-02/P-06 y EST-07 indican que la resolución de propietario todavía debe integrarse/validarse para algunas modalidades reales. SecurityEvent contiene actor, acción, fecha, resultado y objetivo. SecurityEventAction aún no tiene una acción de retiro. SECURITY_EVENT.Action es int en la migración de AUTH-02, por lo que agregar una acción al final del enum no requiere por sí mismo una nueva columna; verificar snapshot y mapeo cuando RUT-03 defina el esquema de asignaciones.

**Decisión RUT05-D06, aprobada por la persona usuaria**: retiro, eliminación del vínculo vigente si existe, auditoría de éxito y resultado recuperable se confirman en una transacción. El fallo previo al commit revierte los cambios; una denegación se registra de forma durable por separado sin mutación. Un resultado perdido tras el commit se recupera con la misma clave conforme a RUT05-D01.

**Patrón existente a evaluar**: CoverageUnitOfWork envuelve la operación en transacción serializable y el servicio añade SecurityEvent dentro de esa operación. SecurityEventRepository llama SaveChangesAsync; hay que coordinar contexto, transacción y orden de guardado para garantizar atomicidad. BusinessAuthorizationService registra una decisión de permiso, que no equivale a un retiro confirmado; no usarla como auditoría de éxito funcional. La propiedad exacta del UnitOfWork y la validación SQL se acuerdan con RUT-03.

**Alternativas consideradas**: agregar RetiredBy y RetiredAt a la entidad de asignación duplicaría actor/fecha ya representables en SecurityEvent y requeriría esquema adicional. Se prefiere el evento existente como fuente de auditoría, sujeto a que sea consultable para el historial requerido.

### Vínculo con la ruta

**Decisión funcional**: al retirar una actividad vinculada, su unidad queda pendiente y no se reemplaza automáticamente por otra actividad ya asignada (RUT-03 RF-018 e integración). Una asignación posterior crea un registro nuevo sin resultados, según el modelo propuesto de RUT-03.

**Decisión RUT05-D03, aprobada por la persona usuaria**: eliminar el vínculo de la ruta vigente y conservar en auditoría un evento que identifique qué actividad cubría qué unidad. Guardar el evento con la mutación en la misma transacción; conservar asignación, resultados y vínculos de rutas históricas. La unidad queda pendiente sin modificar RouteVersion ni sus unidades.

**Alternativa considerada**: conservar la relación como vínculo histórico con estado o intervalo temporal. Se eligió conservar el antecedente en auditoría; el mapeo del evento y su consulta se coordinan con RUT-03/RUT-06, incluida la política de retención P-12. RUT-03 documenta la migración 20261228224436_Rut03AssignmentPersistence y el script 011-rut-03-asignaciones.sql, probados en SQL sintético; no prueban el retiro completo ni la consulta de este antecedente.

### API y UI

**Decisión RUT05-D05, aprobada por la persona usuaria**: usar `POST /api/v1/activity-assignments/{assignmentId}/retirements`. Un controlador de asignaciones de actividad recibe la solicitud y delega en un servicio de negocio que reutiliza la persistencia compartida con RUT-03. En frontend, la ficha presenta la acción y un cliente HTTP realiza la solicitud. La API deriva el actor de sesión y comprueba negocio y permisos. Los nombres de archivos y el trabajo compartido se coordinan con RUT-03.

**Evidencia y decisión RUT05-D04**: RUT-03 especifica confirmación autenticada, errores estructurados, cambios atómicos por negocio y rutas bajo /api/v1. El perfil actual de estudiante, frontend/src/app/shared/students/[id]/student-profile.tsx, presenta identidad y compone `StudentRoute` para consultar y presentar unidades de ruta. La persona usuaria aprobó colocar «Retirar» en esa ficha junto a cada actividad asignada activa; esa composición no demuestra el flujo completo de retiro ni los resultados por asignación. Faltan coordinar las lecturas y la integración con RUT-03/HUB-02/seguimiento.

**Alternativas consideradas**: añadir botón de retiro a route-review sería incorrecto porque esa pantalla confirma asignación de ruta, no gestiona asignaciones vigentes. Definir otra página de seguimiento requiere primero un owner/feature de esa superficie.

### Persistencia y validación

**RUT05-AT06, aprobada**: no agregar otra fuente de asignaciones; reutilizar el esquema de RUT-03 y evaluar con sus responsables y auditoría lo necesario para motivo separado, antecedente estructurado y operación durable. Solo si faltan estructuras, diseñar una migración nueva y aditiva con metadatos, snapshot y script idempotente equivalente; no modificar migraciones o scripts aplicados. El diseño físico y la necesidad efectiva de migración siguen pendientes.

**Evidencia**: AGENTS.md y constitución IV definen stack/límites. El README de GMG-FM-HubDatabase_DB exige modelo, migración EF y script SQL equivalente en el mismo PR para cambios de esquema. El árbol actual incluye estructuras de asignación y vínculo y migraciones de RUT-03; su existencia no acredita que cubran el retiro, su auditoría o su operación durable. `SecurityEvent.Reason` existe, pero el motivo de retiro requiere un campo propio según RUT05-AT04. Las operaciones existentes de RUT-03 están vinculadas a una revisión; se debe evaluar su compatibilidad con RUT-05 sin asumirla.

## Preguntas que siguen abiertas

- **Resuelta — RUT05-D10**: la persona usuaria aprobó reutilizar las reglas del Hub y verificarlas al confirmar el retiro. La constitución 4.3.0 y HUB-01-CACHE requieren obtener el contexto de negocio y propietario mediante la caché común; `AssignmentBusinessContextSource` ya consulta `StudentCacheService` con alcance de autorización. El último dato disponible sigue la política de HUB-01-CACHE y los cambios externos se conocen tras su refresco. La integración específica con RUT-05 y la validación de datos reales siguen pendientes; las bases de Super admin y permiso transversal se evalúan independientemente de cartera propia/cobertura.
- **Resuelta — RUT05-D08**: la persona usuaria aprobó que RUT-05 consulte y actualice la fuente autoritativa de asignaciones de RUT-03. `ExistingActivityAssignmentSource.FindActiveAsync` consulta las activas desde `HubDbContext.ActivityAssignments`; su revisión de lectura no serializa la confirmación y no incluye retiradas. Permanecen pendientes la mutación transaccional, consulta autorizada de historial, coordinación con RUT-03 y validación integrada.
- **Resuelta — RUT05-D07**: la persona usuaria aprobó conservar el resultado confirmado antes del retiro y rechazar la edición posterior sobre una asignación retirada; las operaciones de asignación, vínculo y configuración revalidan sus condiciones. Se reutiliza el esquema de RUT-03 y se agrega una migración nueva si hace falta. La elección funcional no fija el orden físico de bloqueos ni prueba la concurrencia; estos se coordinan con todos los escritores y se validan en SQL sintético autorizado.
- **Resuelta — RUT05-D01 y RUT05-AT03**: la persona usuaria aprobó distinguir el reintento con la misma clave y contenido de una operación nueva y utilizar un registro durable coordinado con RUT-03. El primero recupera el resultado y la segunda informa que la asignación ya estaba retirada; reutilizar la clave con contenido distinto produce conflicto. Quedan por definir diseño físico, serialización, comparación —incluido motivo omitido/vacío—, recuperación y retención, e implementar y validar el enfoque.
- **Resuelta — RUT05-D06 y RUT05-AT02**: transacción única para el retiro, vínculo, auditoría de éxito y resultado; denegación durable por separado. Se aprueba el enfoque de protección y revalidación compartidas con los escritores afectados. Siguen pendientes la coordinación del protocolo físico, su implementación por cada participante y su validación en SQL aislado con datos sintéticos.
- **Resuelta — RUT05-D09 y RUT05-AT05**: la persona usuaria aprobó combinar en la ficha las lecturas autorizadas de asignaciones de RUT-03 con resultados de su funcionalidad propietaria por identidad de asignación. La asignación retirada conserva sus resultados y una reasignación nueva empieza sin copiarlos. Permanecen pendientes el proveedor real, los contratos y lecturas autorizadas de activos e históricos y la coordinación del retiro con el escritor de resultados; los contratos de aprobación de RUT-03 no demuestran por sí solos esa consulta.
- **Resuelta — RUT05-D02 y RUT05-AT04**: motivo opcional en campo propio asociado al evento, de hasta 500 valores escalares Unicode válidos contados igual en cliente y servidor, visible en historial autorizado y fuera de logs técnicos. Los antecedentes del vínculo se guardan como datos estructurados asociados al evento. Siguen pendientes el mapeo físico, la capacidad de almacenamiento y la consulta autorizada; distinguirlo del código de autorización y evitar que el log del sink actual anuncie éxito antes de confirmar la transacción.
- **Resuelta — RUT05-D04**: acción en la ficha del estudiante junto a cada actividad asignada activa. Siguen pendientes las fuentes de actividades, resultados, vínculo, permiso y la coordinación de archivos compartidos.
- **Resuelta — RUT05-D12**: el retiro local conserva auditoría e historial sin modificar ni revertir datos de HubSpot. La revisión de posibles discrepancias queda para un procedimiento separado por definir con Fundación Monge, CRM y TI; no se presupone un flujo de excepciones ni se autoriza revertir datos. La política de convalidación D-06 sigue pendiente y no bloquea por sí sola el retiro local.
- **Resuelta provisionalmente — RUT05-D13**: conservar los eventos de auditoría de RUT-05, con acceso autorizado y sin purga automática mientras P-12 siga pendiente. Verificar procesos existentes con auditoría y TI. La política institucional P-12 y sus plazos y tratamiento siguen pendientes antes de producción; no se ha aprobado conservación permanente.
