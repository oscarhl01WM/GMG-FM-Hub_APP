# Protocolo de integración y concurrencia — RUT-04

**Estado**: protocolo implementado y verificado en SQL sintético el 2026-12-31. [Decisión de alcance](../ajuste-alcance.md), [modelo](../data-model.md), [HTTP](api.md), [guía](../quickstart.md) y [evidencia](../verificacion.md). Las pruebas no habilitan fuentes ni envíos reales.

## Reutilización y límites

Usar `AssignmentBusinessContextSource`, `AssignmentOwnerLookup`, `BusinessAuthorizationService`, `SqlRouteAuthorizationLocks`, la protección de versión de ruta cuando exista, `ActivityAssignmentSnapshotFactory` e `ITransactionalSecurityEventWriter`. Compartir filas y staging de nuevas asignaciones/vínculos con rutas mediante extracción acotada `ActivityAssignmentStaging`.

El helper prepara filas en una transacción vigente sin `SaveChanges` ni commit. El llamador protege y verifica el catálogo/snapshots, pertenencia, unicidad y semántica de su intención. El repositorio de rutas conserva sus reglas de concretas completas, ruta nueva e historización; el escritor adicional conserva sus reglas de vínculos opcionales y no mueve rutas.

No usar los repositorios de previews/operaciones/selecciones persistidas de RUT-03 desde adicionales. El grupo de rutas conserva su flujo actual; el nuevo coordinador adopta su política de errores sin `StartAsync`, `RecordFailureAsync` ni `GetResultAsync` durables. Tampoco llamar a guardias que exigen versión de ruta activa o al vínculo manual que levanta exclusiones.

## Revisión sin persistencia del intento

1. Recibir IDs explícitos de negocios y actividades en orden. Las identidades vienen del cliente como selección, nunca como prueba de acceso.
2. Obtener contexto/propietario desde fuentes comunes y caché antes de transacciones; permisos de lectura/mutación según acción. Individual queda ligado a la URL.
3. Leer catálogo y estado por negocio de forma coherente. El catálogo elegido tiene una base común para el grupo; si cambia durante el cálculo, descartar la respuesta y exigir revisar nuevamente.
4. Ejecutar motor puro: conservar activas; concretas pendientes primero entre nuevas; luego espacios compatibles por orden visible; extras/sin ruta según relación real. No usar resultados ni aprobación.
5. Devolver propuesta, versiones de catálogo y `reviewVersion` por negocio elegible. No insertar filas de selección/revisión/operación ni mantener una transacción abierta mientras la persona decide.

`reviewVersion` es una precondición optimista del estado relevante y la propuesta canónica, ligada al actor/negocio y selección ordenada. Se recalcula al confirmar, sin recuperarla desde un store. No es una firma de autenticación, un permiso ni un mecanismo de replay.

## Transacción autorizada de un negocio

1. Obtener contexto común/caché y preleer identidades de tipo/ruta fuera de la transacción. Un fallo de fuente no concede permisos. Las prelecturas solo ordenan recursos y se verifican después.
2. Abrir contexto limpio y transacción `Serializable`. Proteger cuenta/coberturas con `SqlRouteAuthorizationLocks`, revalidar propietario y evaluar permiso de mutación por negocio con reglas actuales, conservando las vías Super admin/transversal/propia/cobertura.
3. Proteger y validar `USER_SESSION` de `sid` después de cuenta/coberturas; no introducir un orden inverso en revisión, guardado ni denegaciones. No consultar evidencia de sincronización.
4. Proteger `ACTIVITY_TYPE` por identidad estable, `ROUTE_VERSION` opcional y actividades seleccionadas en orden estable. No exigir que la versión asignada siga activa. Comparar versiones de catálogo comunes al intento antes de preparar snapshots.
5. Proteger `STUDENT`, ruta vigente o su ausencia y conjunto de asignaciones activas/vínculos/exclusiones. Usar rangos/índices compatibles con los escritores actuales. No adquirir tardíamente un tipo o versión diferente: abortar y pedir revisión nueva si cambiaron las identidades preliminares.
6. Releer el estado, recalcular toda la propuesta y `reviewVersion`; comparar con la precondición recibida. Una diferencia produce conflicto sin mutación, aunque una actividad concurrente ahora permita una propuesta distinta. Un cambio de nota por sí solo no cambia la propuesta.
7. Preparar solo las nuevas con `ActivityAssignmentSnapshotFactory` y el staging común. Preservar activas, retiradas/resultados, exclusiones y plantilla. Agregar vínculos previstos y actualizar la raíz de ruta solo si se agregaron vínculos; SQL no modifica rowversion del padre por cambios en hijos.
8. Preparar auditoría de creación por identidad nueva y decisión autorizada cuando hubo cambio real. Las activas conservadas no generan creación ni decisión de mutación exitosa ficticia. Revalidar autorización/sesión dentro de la misma transacción.
9. Guardar y hacer commit de asignaciones, vínculos y auditoría juntos. Devolver éxito solo tras commit. Cualquier fallo revierte el conjunto de ese negocio; no se guarda un resultado de operación. Una denegación sigue la auditoría de seguridad existente sin mutar asignaciones.

No usar `SaveChanges` anticipado desde un lector/autorizador ordinario. El autorizador completo de rutas tiene dependencias durables y su callback simple presume mutación: reutilizar componentes en una envoltura pequeña que distinga cambios/no cambios y conserve la transacción. No llamar a CRM bajo bloqueos SQL; mantener la ventana de frescura común aprobada.

## Grupo síncrono con política de rutas

Validar la forma de toda la petición antes de guardar. Recorrer los negocios elegibles de la revisión dentro de la solicitud, con contexto/transacción independiente por negocio. El orden de negocios es técnico y no constituye historial ni prioridad funcional.

- Éxito o todas ya asignadas: agregar el resultado inmediato disponible y continuar.
- Denegación o negocio cambiado: informar y continuar, sin contarlo como éxito. Datos no disponibles solo para ese negocio, con proveedor común operativo y antes de mutar: omisión `skipped/business_source_unavailable` y continuar. Fallo de guardado demostrado como aislado, con proveedor común operativo y rollback confirmado: `failed/assignment_failed` y continuar. No inferir aislamiento únicamente del rollback ni del texto de una excepción.
- Catálogo seleccionado cambiado, ahora oculto o inválido: revertir el negocio detector, devolver conflicto global y detener los negocios restantes de esta solicitud. Los commits previos permanecen. No invalidar una fila de preview ni escribir estados pendientes.
- Falla de un proveedor compartido/infraestructura, o aislamiento no demostrado: `source_unavailable` y detener aunque se confirme rollback. Con desenlaces conocidos, devolver resumen actual con `stopped: true` y causa; detector `skipped` si no inició mutación o `failed` si hizo rollback.
- Commit incierto: prevalece `outcome_unknown` sobre la clasificación de origen; detener y no fabricar un item `failed`. Responder 503/unknown si es posible. Cancelación: detener; la conexión puede impedir responder. Una falla compartida antes de procesar negocios puede responder 503/not_applied solo si ninguno guardó cambios. `Error.outcome` se refiere a toda la solicitud: el rollback del último no borra commits previos. Sin respuesta fiable después de un posible guardado, la persona consulta las fichas. Nunca reintentar automáticamente.

No se devuelve un resultado de éxito para negocios no procesados ni se crea una selección de pendientes. Las confirmaciones concurrentes son intentos independientes y cada una compara catálogo/estado bajo su propia transacción; no existe un bloqueo o invalidación durable de lote compartido.

## Nueva selección manual

Después de un error o interrupción, el usuario consulta asignaciones y crea otra selección/revisión. El aviso de resultado desconocido es específico solo mientras el intento siga en memoria. Tras recarga/cierre no se identifica el intento anterior: se muestra la misma orientación general de cualquier entrada nueva, sin marcadores ni recuperación. Si siguen activas, se conservan sin nueva creación; si se retiraron, una nueva selección puede reasignarlas con identidad nueva. La precondición antigua puede responder `business_changed`; no se interpreta como recuperación del éxito anterior.

Sin claves de idempotencia, `OperationId`, consulta/polling, reanudación, cadenas ni registro del orden de ejecución. Deshabilitar doble clic mientras exista solicitud en la pantalla; eso no sustituye índice/bloqueos ni promete ejecución exactamente una vez del lote.

## Compatibilidad con otros escritores

| Escritor / proveedor | Coordinación |
|---------------------|--------------|
| RUT-01/TIP-02/sincronización de catálogo | Tipos → versión opcional → catálogo → negocio. Validar valores protegidos y comparar revisiones. Una revisión transitoria no bloquea ediciones durante la espera de la persona. |
| RUT-03 | Compartir staging y snapshots; mantener motor/contratos/workflow y ruta completa. Mismos bloqueos/índice activo impiden duplicados. Añadir/regresar ruta concurrente produce revisión distinta. |
| Vínculo manual | Revisión de raíz, ocupación y exclusiones; adicionales no levantan exclusiones ni cambian vínculos de activas. |
| RUT-05 | Conservar negocio → ruta → asignación como orden relativo. Retiro antes del guardado cambia propuesta; retiro posterior conserva historial y un intento manual nuevo puede reasignar. |
| SEG-01/02 | Conservar negocio → asignación → resultado. No modificar resultados ni depender de aprobación o `ACTIVITY_SYNC_CAPABILITY` para crear actividades. |
| SEG-04 | Solicitud/despacho leen catálogo/tipo después de bloquear negocio/asignación. Verificar modos y compatibilidad reales en R04-S13; no afirmar interbloqueo sin evidencia. Conservar `principalSource`; no crear solicitudes, barreras ni evidencia. |
| REP-02 | Consume asignaciones/vínculos comunes; sin otro flag/historial. El período pertenece al scope `Report`, no se convierte en condición de asignación. |
| AUTH/caché | Cuenta/cobertura → sesión y reautorización por negocio. Contextos desde caché con política común; falta de datos falla cerrada y no se omite mediante lectura directa a HubSpot. |

## Verificación

Casos R04-S01–13 del [quickstart](../quickstart.md), con SQL sintético para atomicidad, unicidad y modos/orden de bloqueo. Desaparecen las pruebas de filas de preview/operación, replay y continuación; siguen las de consistencia por negocio y regresión de rutas. Los responsables coordinan cambios compartidos y validación institucional antes de habilitación.
