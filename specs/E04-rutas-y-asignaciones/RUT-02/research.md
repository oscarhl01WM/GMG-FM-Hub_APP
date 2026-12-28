# Investigación: RUT-02

**Estado**: diseño del incremento parcial aprobado; las decisiones de negocio abiertas no se resuelven por inferencia. Fuentes: [spec.md](spec.md), constitución 4.0.0, código presente en las tres ramas y [reglas de negocio](../../../docs/insumos/reglas-negocio-y-decisiones-tecnicas.md).

## Acceso a catálogos

**Decisión**: crear proyecciones de selección locales y específicas para rutas, autorizadas para Coordinación y SuperAdmin, con identificador, nombre, tipo y la capacidad `isPlaceholder` necesaria para repetir; filtrar actividades no disponibles y revalidar al guardar. Los detalles históricos de una versión conservan la referencia a una actividad ahora oculta.

**Fundamento**: los controladores existentes `ActivitiesController` y `ActivityTypesController` exigen SuperAdmin a nivel de clase. Reutilizar sus GET desde Coordinación devolvería 403 y relajar ese atributo expondría operaciones administrativas y metadatos no necesarios.

**Alternativas**: abrir los controladores existentes, descartada por exceso de permisos; consultar HubSpot al editar, descartada porque la feature consume catálogos locales y no añade integración externa.

## Historial y concurrencia

**Decisión de producto**: Coordinación y SuperAdmin pueden copiar cualquier versión, con asignaciones vigentes, históricas, sin asignaciones o con historial no disponible. La copia preserva la fuente y sus asignaciones y no consulta el historial para autorizarse. Se descartan el estado `AssignmentHistoryState` y el control externo de integridad propuestos solo para condicionar la copia.

**Edición futura**: permanece fuera del incremento. Toda asignación propia, actual o histórica, impide editar directamente la versión. Cuando se implemente, edición y primera asignación deben tomar en la misma transacción un bloqueo incompatible sobre la misma fila de versión; si asignar confirma primero, se rechaza la edición; si editar confirma primero, la asignación rechaza el token obsoleto y exige recargar y revisar. RUT-03 será responsable de la fuente autoritativa de asignaciones y de que todos sus escritores cumplan el protocolo. El diseño y las pruebas en SQL autorizado siguen pendientes.

**Concurrencia de copia**: mantener transacción, token de fuente, asignación atómica del número y bloqueo compatible con catálogo y reservas para que la fuente no se altere y no haya guardado parcial. Las reglas de disponibilidad, ocultación, repeticiones y mínimo de unidades siguen aplicando; una comprobación de asignaciones no es condición de copia.

## Nombres y versiones

**Decisión implementada**: reservar transaccionalmente la clave completa a favor de la ruta, compartible por sus versiones. Un índice no único de la huella localiza candidatas; `sp_getapplock` serializa por huella y compara la clave completa ordinalmente, incluso ante colisión. Todos los futuros escritores deben respetar este protocolo. Cada versión tiene nombre y número propios; distintas versiones activas y elegibles pueden ofrecerse. El nombre visible se conserva separado de la clave de comparación.

**Fundamento**: un índice único sobre nombre en versiones impediría que la misma ruta repita nombre. Las reglas ignoran mayúsculas, tildes y espacios exteriores; consideran iguales `ñ` y `n` y las formas Unicode canónicamente equivalentes, y distinguen espacios interiores y signos. Los tipos actuales usan otra comparación, por lo que no se reutiliza sin adaptación ni se presupone que una intercalación SQL represente exactamente las equivalencias deseadas. Debe verificarse en .NET y SQL Server autorizado con esos casos; no introducir equivalencias adicionales por accidente.

**Decisiones P-RUT02-08 y P-RUT02-09**: el responsable confirmó liberar el nombre cuando ninguna versión de la ruta lo usa y las equivalencias anteriores. Liberación, adquisición y modificación de versiones deben coordinarse de forma atómica; una versión histórica que conserva el nombre mantiene su reserva. La implementación, los límites técnicos de almacenamiento y su equivalencia en .NET y SQL siguen por verificar; no se ha aprobado un límite de negocio ni se debe truncar silenciosamente.

**Investigación técnica adicional**: [String.Normalize](https://learn.microsoft.com/en-us/dotnet/api/system.string.normalize) permite normalizar formas Unicode, pero por sí sola no implementa todas las equivalencias acordadas. Las opciones de comparación lingüística pueden introducir equivalencias adicionales; [CompareOptions](https://learn.microsoft.com/en-us/dotnet/api/system.globalization.compareoptions?view=net-10.0) debe evaluarse caso por caso, sin usar opciones que ignoren signos o espacios. SQL Server también aplica reglas de comparación de cadenas que deben comprobarse frente a la clave acordada, incluido el tratamiento de espacios; ver [comparación de cadenas](https://learn.microsoft.com/en-us/sql/t-sql/language-elements/string-comparison-assignment?view=sql-server-ver16). Las claves de índices tienen [límites de bytes](https://learn.microsoft.com/en-us/sql/sql-server/maximum-capacity-specifications-for-sql-server?view=sql-server-ver16); determinar una representación verificable para el ambiente admitido, sin truncar ni inferir una longitud comercial. Si se propone una huella como apoyo al índice, comprobar el valor completo ante coincidencias y proteger también las colisiones bajo concurrencia; una huella por sí sola no demuestra igualdad.

**Protocolo propuesto para reservas**: adquirir la clave nueva, actualizar la versión, comprobar todas las versiones de la ruta que usan la clave anterior y liberarla solo si ya no se usa, dentro de una transacción con exclusión para ambas claves; al cambiar solo grafía equivalente, conservar la misma reserva. Ordenar la adquisición de recursos de forma determinista, confirmar todo junto y hacer rollback completo ante error. Una carrera entre liberación y reclamación no puede producir dos propietarios ni borrar una reserva recién adquirida. El mecanismo final y su orden de bloqueos requieren validación SQL, sin asumir que un índice simple resuelve colisiones o comparación exacta.

**Alternativas**: índice único de nombre por versión, descartado; comparación solo en cliente o solo consulta previa, descartada por autorización y concurrencia; asumir que la colación predeterminada basta, descartada por semántica no verificada.

## Disponibilidad y copia

**Decisión**: obtener actividades y tipos del catálogo local; comprobar disponibilidad al guardar. La copia omite las actividades ocultas, comunica cuáles omitió y no altera la fuente; si no quedan unidades, requiere agregar una antes de guardar. Comprobar de nuevo al guardar porque una sincronización puede ocultar elementos después de la vista previa. RUT-03 verificará además criterios efectivos y visibilidad inmediatamente antes de asignar.

La implementación actual `ActivityCatalogRepository.ApplyAsync` toma `UPDLOCK, HOLDLOCK` sobre la fila `ACTIVITY_TYPE` para el tipo reconciliado dentro de su transacción. Una propuesta es que guardar o copiar tome los mismos recursos por tipo en orden determinista y los conserve hasta confirmar; otra estrategia es aceptable solo si demuestra exclusión equivalente. Acordar un orden global compatible entre tipos, versión y reservas, manejo de interbloqueo y rollback, y probar ambas secuencias en SQL. La lectura de disponibilidad o `rowversion` aislado no acredita esa exclusión.

**Alternativas**: borrar referencias históricas o escribir en HubSpot, descartadas; exigir criterios efectivos para crear la plantilla, no establecido en la especificación.

## Repetición y avance

**Decisión de producto**: se reincorpora P-RUT02-05 a RUT-02. Solo pueden agregarse varias apariciones de una actividad concreta si el tipo tiene activado «Permitir espacios reservados en rutas». Al desmarcarlo se conservan las apariciones guardadas y no se permiten nuevas mientras esté desmarcado. Cada aparición tiene identidad propia. Sus asignaciones y resultados independientes y potencialmente simultáneos son responsabilidad de RUT-03/RUT-06.

**Fundamento**: TIP-02 ya implementa `ActivityType.IsPlaceholder`, editable por SuperAdmin, con persistencia SQL y valor inicial `false`; el responsable confirmó expresamente su aplicación a esta regla. La existencia de la migración no demuestra que esté aplicada en ninguna base. El DTO administrativo de detalle expone el dato, pero no se autoriza ese controlador a Coordinación: RUT-02 proyectará únicamente la capacidad necesaria en sus propios selectores.

**Diseño propuesto**: el servidor valida las repeticiones al confirmar creación y copia, con el valor vigente del tipo bajo una exclusión transaccional compatible con el guardado de tipo y la sincronización de catálogo. Si se desmarca primero, se rechaza la repetición nueva; si la ruta confirma primero, se conservan sus apariciones y luego puede desmarcarse. Para copiar una fuente con duplicados de tipo desmarcado, presentar la propuesta sin eliminar elementos y exigir que se ajuste antes de guardar; la fuente no cambia. Los requisitos por tipo son independientes y pueden repetirse. No imponer unicidad de versión y actividad. Acordar orden de bloqueos y comprobar ambos órdenes, rollback e integridad en SQL autorizado; las pruebas con dobles no prueban exclusión.

**Alternativas**: permitir todos los duplicados contradice la decisión confirmada; borrar repeticiones al desmarcar destruye contenido guardado; leer la marca solo en el cliente o antes de la transacción permite una carrera; bloquear el cambio de tipo no corresponde a la decisión de conservar lo existente. PRO-15 y PRO-13 permanecen fuera del alcance del avance.

## Esquema y validación

**Decisión**: EF Core/SQL Server según constitución; agregar migración y diseñador, actualizar snapshot y generar script idempotente incremental nuevo en el repositorio de base de datos. El último script observado es `009-tip-02-criterios-plantillas.sql` y la migración previa observada es `Tip02ActivityTemplates`; verificar nuevamente al implementar antes de elegir el siguiente número libre, previsiblemente `010`. No aplicar en bases compartidas sin autorización institucional.

**Alternativas**: modificar migraciones aplicadas o incluir despliegue, descartadas por las reglas del repositorio. Pruebas unitarias con datos sintéticos; validación de SQL y concurrencia real solo en base autorizada. La herramienta y estrategia E2E institucionales siguen sin definir.

## Registro de implementación y bloqueos

La creación y copia bloquean los tipos de actividad por identificador en orden ascendente con `UPDLOCK, HOLDLOCK`, compatibles con la sincronización de catálogo; la copia bloquea después la ruta y la versión fuente, y finalmente la reserva de nombre mediante `sp_getapplock`. La creación no bloquea una ruta preexistente. El cambio de estado bloquea la versión y revalida el token en la misma transacción. Los bloqueos se mantienen hasta confirmar o revertir; un error de interbloqueo o tiempo de espera no confirma escrituras parciales. Los futuros escritores deben respetar el mismo orden y protocolo.

En HubFM se probaron con datos sintéticos las reservas concurrentes, una colisión simulada, la numeración de copias simultáneas y ambos órdenes de cambio de marca frente a creación y copia. También se verificó la sincronización real frente a creación y la respuesta de copia con una actividad ya oculta. Se verificaron además la sincronización real que espera a una copia y la copia cuando la sincronización ya ocultó la actividad; la liberación de nombres corresponde a la futura edición de contenido.

## Requisitos por tipo y espacios reservados

El responsable confirmó que solo se pueden agregar requisitos nuevos cuando `ActivityType.IsPlaceholder` está activo. Si se desmarca un tipo, la copia conserva los requisitos procedentes de la fuente, identificados y validados mediante `sourceElementId`, pero rechaza unidades nuevas de ese tipo. Crear y copiar revalidan la marca bajo el mismo bloqueo transaccional del tipo usado para coordinar la sincronización y los cambios de configuración. Se verificaron ambos órdenes de concurrencia en SQL con datos sintéticos, sin modificar datos existentes.
