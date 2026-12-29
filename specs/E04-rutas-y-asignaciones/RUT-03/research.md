# Investigación y decisiones de diseño: RUT-03

**Estado**: investigación local del checkout y la especificación; decisiones técnicas propuestas, no aprobación de fuentes o contratos externos.

## Ruta y versión

- **Hallazgo**: RUT-02 ya aporta `RouteVersion`, `RouteVersionActivity`, `RouteVersionRequirement`, `RouteQueryService`, `RouteCreationRepository` y `RoutesController`. Su migración `20261228181924_Rut02Routes` y el script `010-rut-02-rutas.sql` existen; RUT-02 documenta su aplicación autorizada y validación parcial. No se repitieron esas pruebas. La edición directa devuelve `503 editing_unavailable`; la copia no consulta asignaciones.
- **Decisión**: reutilizar versión y elementos reales y sus proyecciones de lectura, ofreciendo todas las versiones activas elegibles por nombre y número. El token `RouteVersion.Version` y el bloqueo compartido de la fila de versión deben coordinarse con la primera asignación y la edición futura; la fuente de historial no existe todavía. No modificar migraciones aplicadas.
- **Orden**: RUT-02 valida y ordena `RouteVersionActivity.Position` y `RouteVersionRequirement.Position` separadamente; pueden coincidir entre listas. RUT-03 vincula primero las concretas y después los requisitos en orden de `RouteVersionRequirement.Position`; no asumir un orden global intercalado.
- **Alternativa descartada**: crear otra plantilla, imponer que solo la última versión activa es seleccionable o usar `rowversion` aislado como protección de primera asignación.

## Actividades concretas repetidas

- **Hallazgo histórico**: la implementación anterior permitía concretas duplicadas con `IsPlaceholder` activo y la vista previa no las informaba. El código local se ajustó y pasó unitarias; falta validación SQL y la integración de asignaciones.
- **Decisión**: prohibir toda repetición de una actividad concreta por identidad, con independencia del indicador. RUT-03 rechaza la asignación de versiones con duplicados. RUT-02 debe ajustar creación, vista previa y guardado de copia, UI, pruebas y documentación: la persona quita manualmente las repeticiones de la copia antes de guardarla; la fuente y su historial se conservan. Los requisitos por tipo sí pueden repetirse conforme a su regla.
- **Límite**: no asumir que hay datos reales duplicados ni que pueden borrarse. Una restricción SQL global sobre versiones existentes puede fallar o alterar su conservación; evaluar un mecanismo compatible y, si requiere cambio de esquema, una migración nueva, nunca modificar `010` aplicada.
- **Alternativa descartada**: eliminar duplicados automáticamente, modificar la versión original o seguir permitiéndolos cuando el tipo tiene el indicador activo.

## Malla y candidatos

- **Decisión**: motor determinista: primero asignaciones existentes de actividades concretas, después espacios en orden; entre candidatos, aprobadas primero y asignación más antigua; si no hay aprobadas, antigüedad. Un empate exacto se resuelve por ID interno estable en orden ordinal canónico, como desempate técnico. Una actividad cubre una unidad; espacios repetidos representan unidades distintas.
- **Configuración y ocultas**: cualquier actividad concreta oculta bloquea la asignación de toda la ruta, incluso si ya está asignada o fue excluida en revisión; cualquier concreta con configuración inválida también bloquea. Es distinta la copia RUT-02, que omite concretas ocultas y comunica la omisión. Una actividad oculta ya asignada al negocio puede cubrir un espacio compatible si la ruta no contiene concretas ocultas. Las actividades excluidas quedan fuera de toda la ruta hasta vinculación manual.
- **Estado aprobado**: no hay tablas ni proveedor de resultados en el checkout. Obtener estado y versión verificables del proveedor de seguimiento; ausencia o error no equivale a pendiente. Sin candidatos existentes que ordenar, esta dependencia no interviene en ese caso.
- **Alternativa descartada**: priorizar por nombre, inventar resultados o redistribuir vínculos cuando cambie la aprobación.

## Autorización y fuentes

- **Hallazgo**: AUTH-02/03 implementan evaluador y lector de coberturas; `StudentRecord` conserva IDs de negocio/contacto pero no estado ni propietario local. El estado se consulta en HubSpot. Autorización registra eventos mediante `SaveChangesAsync`; no garantiza por sí sola atomicidad con otra mutación.
- **Decisión**: evaluar por negocio y confirmar cambio, decisión permitida y auditoría en una unidad SQL explícita. Registrar denegaciones durables sin mutación. Revalidar sesión, permisos y cobertura frente a revocación; P-06 debe suministrar propietario local para propia/cobertura. Super admin y transversal mantienen vías independientes.
- **Límite**: consultar estado CRM antes de mutar no crea atomicidad entre HubSpot y SQL; documentar la ventana residual y resolver frescura antes de habilitación real. Si estado o fuente necesaria no se verifican, fallar cerrado.
- **Alternativa descartada**: comparar nombres, confiar en datos de cliente o asumir que el servicio masivo garantiza transacción.

## Revisión, lote y reintento

- **Decisión**: revisión identificada y vinculada a actor con propuesta y versiones verificables. Confirmación idempotente; operación y resultados por negocio durables para reintentar sin duplicar cambios tras caída. Cada negocio confirma mutación, resultado y auditoría en una unidad; no hay transacción global.
- **Conflictos**: cambio de ruta detiene el resto y exige nueva revisión; negocios ya confirmados se informan como tales. Cambio de asignaciones omite solo ese negocio. Permisos se revalidan por negocio.
- **Alternativa descartada**: lote totalmente atómico, o reintento sin resultado durable que pueda duplicar eventos y ocultar éxitos previos.

## Concurrencia con actividades

- **Hallazgo**: `ActivityCatalogRepository.UpdateTemplateAsync` y `UpdateAsync` usan versión de fila pero no consultan asignaciones; sincronización usa transacción y bloqueo de tipo. No existe almacén real de asignaciones.
- **Decisión**: coordinar edición, sincronización y creación/retiro con orden de bloqueos consistente; comprobar vigencia y configuración bajo la misma protección que el cambio. Capturar configuración vigente al crear; reutilizaciones conservan su copia.
- **Alternativa descartada**: consultar y guardar por separado o confiar solo en `rowversion`, que no detecta inserción concurrente de asignación.

## UI y validación

- **Decisión**: selector autorizado y confirmación accesible que muestra actividades nuevas/reutilizadas, espacios, omisiones, exclusiones y reemplazos; selección filtrada consistente con paginación. No abrir catálogo administrativo a Coordinación.
- **Hallazgo**: la lista de estudiantes es paginada y de solo lectura; no cubre búsqueda por correo, selección global ni elegibilidad. La ficha no administra rutas.
- **Validación**: unitarias con dobles; la estrategia de integración/E2E no está aprobada. Acordar verificación de carreras SQL en entorno sintético autorizado antes de habilitar. No fijar rendimiento, retención o capacidad sin aprobación.
