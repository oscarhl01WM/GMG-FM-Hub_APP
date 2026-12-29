# Modelo de datos propuesto: RUT-02

**Estado**: modelo de rutas implementado; migraciones TIP-02 y RUT-02 aplicadas a HubFM con autorización. La integración de asignaciones y edición continúa diferida. Los resultados y las validaciones pendientes constan en [quickstart.md](quickstart.md).

## Entidades

### Ruta

`Id` estable, `CreatedByUserId`, `CreatedAt`; agrupa una o más versiones y no contiene período. No guarda un nombre ni estado global que sobrescriba versiones. La integridad de autor y fechas sigue el patrón local de usuarios y fechas; no incluir datos personales de estudiantes.

### Versión de ruta

`Id`, `RouteId`, `VersionNumber`, `Name`, `IsActive`, `BasedOnVersionId` opcional, creador y fecha, token de concurrencia. La pareja `(RouteId, VersionNumber)` es única; número estable. La fuente debe pertenecer a la misma ruta. Cada versión conserva su propio nombre, estado, elementos y relación con el origen. Crear primera versión activa; una copia hereda el estado observado de origen sin alterarlo. Los números se asignan atómicamente dentro de la ruta; no se presupone reutilización después de errores o cancelación.

### Elemento concreto y requisito

- `RouteVersionActivity`: identidad por unidad concreta, referencia a versión y actividad y posición estable. La regla vigente prohíbe duplicar la identidad de actividad en una versión, independientemente de `IsPlaceholder`. Las versiones con duplicados ya guardadas se conservan sin alteración y no se asignan; se corrigen manualmente en una copia antes de guardarla. No imponer una restricción física global que invalide datos existentes; la validación se implementó en el código local y se probó mediante unitarias; su comprobación SQL está pendiente.
- `RouteVersionRequirement`: identidad propia por unidad, referencia a versión y tipo existente, posición. Admitir múltiples unidades del mismo tipo si `ActivityType.IsPlaceholder` está activo al agregarlas. Si se desmarca después, los requisitos existentes se conservan en la fuente y en sus copias mediante referencias verificadas a la fuente; no se agregan unidades nuevas mientras siga desmarcado. La comprobación se hace bajo el bloqueo transaccional del tipo. Requisito no crea asignación.
- La versión requiere al menos una unidad concreta o requisito. Una actividad oculta puede permanecer como referencia histórica; no admitirla como selección nueva. Su nombre y estado de catálogo se consultan sin conceder acceso a configuración administrativa.

### Reserva de nombre por ruta

Entidad de reserva con clave completa de comparación y `RouteId` propietario. Un índice no único sobre su huella permite localizar candidatas; un bloqueo transaccional de aplicación por huella y la comparación ordinal de la clave completa garantizan la exclusión entre escritores que siguen el protocolo, incluso ante colisiones. Así varias versiones de la **misma ruta** pueden usar el mismo nombre. Una operación de crear o renombrar obtiene la reserva dentro de la misma transacción que guarda la versión y devuelve conflicto si pertenece a otra ruta. La reserva permanece mientras alguna versión de la ruta use ese nombre y se libera cuando la última deja de usarlo; adquisición, comprobación y liberación deben coordinarse atómicamente incluso ante operaciones concurrentes. Una versión histórica que conserva el nombre mantiene la reserva. Garantizar la pertenencia de la reserva a la ruta de la versión y que `BasedOnVersionId` pertenezca a esa misma ruta mediante claves compuestas o validación transaccional equivalente; una comprobación previa aislada no basta. La comparación ignora mayúsculas, tildes y espacios extremos, considera iguales `ñ` y `n` y formas Unicode canónicamente equivalentes, y distingue espacios interiores y signos. Verificar la igualdad coherente entre .NET y SQL y los límites técnicos sin truncar; no suponer que la colación predeterminada cumple estas reglas.

Al renombrar, reservar la nueva clave y liberar la anterior solo después de verificar en la misma transacción que ninguna otra versión de la ruta la usa; si ambas grafías tienen la misma clave, conservar la reserva existente. Bloquear claves de forma ordenada, confirmar o revertir todas las modificaciones juntas y comprobar que una adquisición concurrente no se pierda. Probar los límites del índice del ambiente; si se usa una huella como auxiliar, tratar colisiones comparando la clave completa bajo exclusión y sin convertir una colisión en igualdad.

### Campos canónicos para trazabilidad de tareas

Los nombres siguientes identifican los campos del diseño propuesto; no fijan por sí solos tipos físicos ni límites de longitud. Las restricciones son las descritas en las secciones de entidades anteriores.

| Entidad | Campos del diseño |
|---------|-------------------|
| `Route` | `Route.Id`, `Route.CreatedByUserId`, `Route.CreatedAt` |
| `RouteVersion` | `RouteVersion.Id`, `RouteVersion.RouteId`, `RouteVersion.VersionNumber`, `RouteVersion.Name`, `RouteVersion.IsActive`, `RouteVersion.BasedOnVersionId`, `RouteVersion.CreatedByUserId`, `RouteVersion.CreatedAt`, `RouteVersion.Version` (token de concurrencia) |
| `RouteVersionActivity` | `RouteVersionActivity.Id`, `RouteVersionActivity.RouteVersionId`, `RouteVersionActivity.ActivityId`, `RouteVersionActivity.Position` |
| `RouteVersionRequirement` | `RouteVersionRequirement.Id`, `RouteVersionRequirement.RouteVersionId`, `RouteVersionRequirement.ActivityTypeId`, `RouteVersionRequirement.Position` |
| `RouteNameReservation` | `RouteNameReservation.ComparisonKey`, `RouteNameReservation.RouteId` |

### Asignaciones futuras — límite de contrato

El futuro registro persistente de asignaciones de RUT-03 será la fuente autoritativa del historial vigente e histórico y permitirá comprobar por `versionId` si existe cualquiera. Una asignación de ruta identifica la versión concreta; por negocio y actividad solo puede existir una asignación activa, que se reutiliza con su configuración y resultados. Las versiones ya guardadas con duplicados no se asignan. El cálculo de avance se coordina con RUT-06.

## Transiciones e invariantes

1. Coordinación y SuperAdmin crean rutas y pueden copiar cualquier versión, tenga o no asignaciones y aunque su historial no esté disponible. Solo SuperAdmin cambia estado. La edición de contenido sigue fuera de este incremento; verificar rol y sesión en servidor.
2. La disponibilidad es por versión: ninguna versión inactiva se ofrece a nuevas asignaciones; varias activas elegibles sí pueden ofrecerse. El cambio de estado no altera contenido ni asignaciones históricas.
3. Una versión con cualquier asignación propia queda inmutable incluso si toda asignación luego es histórica. Al implementar edición y primera asignación, ambas toman un bloqueo incompatible sobre la misma fila de versión y lo conservan hasta confirmar o revertir. La edición comprueba el historial bajo el bloqueo; si asignar confirma primero se rechaza. RUT-03 verifica el token revisado y, si editar ganó, exige recargar y revisar. Todas las vías de asignación deben respetar el protocolo. Acordar aislamiento y orden de bloqueos con catálogo y reservas y validar ambos órdenes en SQL antes de habilitar la integración.
4. El token de versión evita sobrescribir cambios concurrentes de la versión; cambios de hijos deben actualizar el token de la raíz. No reemplaza la coordinación con asignaciones o catálogo.
5. La copia reevalúa disponibilidad al confirmar, omite actividades ocultas y notifica cuáles; si queda vacía no se persiste. La copia conserva requisitos y datos editables admitidos; la versión fuente y asignaciones no cambian.
6. La validación al guardar y la reconciliación que oculta actividades requieren coordinación transaccional; el fallo conserva el estado previo. Rechazar duplicados concretos por identidad independientemente de `IsPlaceholder`. El tipo y su marca sí se revalidan bajo bloqueo compatible para requisitos nuevos y heredados, y la disponibilidad se coordina con la sincronización. Acordar orden determinista para tipos, versión y reserva y comprobar rollback. Antes de asignar se verifican disponibilidad, criterios y permisos.
7. La copia no consulta ni infiere historial de asignaciones: valida sesión, rol, origen, token, nombre y composición y preserva la fuente. La edición futura debe fallar de forma segura si no se puede comprobar el historial; las pruebas con dobles no prueban exclusión SQL.

## Persistencia y evolución

Configurar entidades y relaciones en `HubDbContext`, con restricciones para propiedad de versiones y reservas. La migración EF, diseñador, snapshot y script SQL incremental idempotente pertenecen al repositorio `../GMG-FM-HubDatabase_DB/`. Una sola persona coordina archivos compartidos y verifica equivalencia. No alterar migraciones aplicadas; los cambios posteriores de esquema requieren una nueva migraci?n. La aplicaci?n en HubFM fue autorizada expresamente.
