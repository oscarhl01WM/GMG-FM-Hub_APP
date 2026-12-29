# Modelo de datos: SEG-03, primera fase

**Alcance:** proyección de lectura; no se define una nueva tabla de resultados ni se declara una migración necesaria. Las identidades locales y los datos autorizados se obtienen de las fuentes existentes. El diseño de campos nuevos de caché es condicional a identificar una necesidad en la implementación.

## Entidades y relaciones

| Concepto | Fuente prevista | Datos relevantes y reglas |
|----------|-----------------|----------------------------|
| Negocio / estudiante | Identidad local y `StudentCacheService` | `StudentId` identifica el negocio; perfil en caché incluye nombre, apellido, identificación, estado y coordinación. Solo pipeline SoyCambio configurado y datos autorizados. Un contacto puede tener varios negocios sin mezclar su información. |
| Asignación de actividad | `ActivityAssignment` / `ActivityAssignmentRow` | ID propio, `StudentId`, actividad y tipo, estado activa/retirada, instantáneas de criterio y plantilla. Cada asignación es una fila; una retirada y su reasignación son filas distintas. |
| Catálogo y tipo | Catálogo existente | Nombre de actividad y tipo se consultan de la fuente local. La consulta actual no garantiza captura histórica de nombres; no afirmar que esos nombres son históricos. |
| Ruta vigente | `RouteAssignment` activa y `RouteVersion` | Como máximo una ruta vigente por negocio. Todas las filas del mismo negocio muestran nombre y versión vigentes; ausencia confirmada es «-», indisponibilidad es distinta. No inferir la ruta del vínculo de la actividad ni de la auditoría de retiro. |
| Plantilla de asignación | `TemplateSnapshot` de asignación | Definiciones capturadas de campos especiales, campos locales y módulos. Validar deserialización; plantilla ausente o inválida es indisponible, no lista vacía confirmada. No reemplazar la plantilla histórica con la configuración actual. |
| Resultado y valores especiales | Fuente propietaria futura de SEG-01, por ID de asignación | Estados explícitos: disponible con valor, ausencia confirmada, no implementado y fallo/no disponible. La primera entrega usa proveedor no implementado. No deducir datos a partir de snapshots o de valores CRM actuales. |

## Campos de referencia para las tareas

Los nombres siguientes identifican conceptos del contrato y de la proyección de lectura; no imponen una nueva tabla ni sustituyen la fuente propietaria.

| Campo | Definición y restricción |
|-------|--------------------------|
| `Negocio.StudentId` | Identidad local del negocio; solo se leen y presentan negocios autorizados, asociados al contacto correcto y al pipeline configurado. |
| `Negocio.businessState` | Estado de negocio seleccionado: `Activo`, `Egresado`, `Excluido` o `Retiro voluntario`; inicio `Activo`. |
| `Asignación.Id` | Identidad local propia de cada asignación; una asignación visible ocupa una fila y una reasignación conserva identidad distinta de la retirada. |
| `Asignación.Status` | Vigente o retirada; por defecto solo vigentes y, con inclusión habilitada, ambas identificando las retiradas. |
| `Asignación.TemplateSnapshot` | Configuración capturada por asignación; ilegible o inválida significa no disponible, no ausencia de campos o valores. |
| `Asignación.CriterionSnapshot` | Criterio capturado para evaluar y representar resultados de esa asignación; no se reemplaza por la configuración actual. |
| `CampoEspecial.fieldId` | Identidad capturada del campo especial o local dentro de la plantilla de la asignación; no se identifica por el nombre. |
| `CampoEspecial.valueState` | Disponible, ausencia confirmada o no disponible; se presenta `-` solo ante ausencia confirmada. |
| `Resultado.state` | Disponible, ausencia confirmada o no disponible; si no existe proveedor se representa no disponible, sin inventar resultados ni estado evaluado. |
| `Ruta.state` | Ruta vigente disponible, ausencia confirmada o no disponible, evaluada por negocio independientemente de la asignación de actividad. |
| `Coordinación.selection` | Propia por defecto para Coordinación y `all` para Super admin; la referencia protegida no es autorización y se revalida. |
| `Tabla.page` | Entero desde 1; página solicitada se ajusta a la última válida cuando corresponda, con aviso. |
| `Tabla.pageSize` | Tamaño fijo de 20 asignaciones para esta entrega. |

## Identidad de los campos especiales

Cada valor se consulta internamente mediante la pareja **ID de asignación + ID del campo**. El ID del campo procede de la plantilla capturada de esa asignación, tanto para las propiedades especiales como para los campos locales de actividad. El nombre capturado se usa para presentar y filtrar, nunca para encontrar o asociar un valor. Una asignación retirada y otra reasignada conservan sus propias parejas y no comparten valores aunque utilicen el mismo ID de campo.

La fuente propietaria recibe únicamente asignaciones previamente autorizadas y devuelve, para cada pareja solicitada, valor disponible, ausencia confirmada o indisponibilidad. Una plantilla ilegible, un identificador de campo ausente o inválido, una respuesta incompleta o un valor histórico que no puede consultarse se tratan como no disponibles; no se emparejan valores por nombre ni se usa el valor actual de la actividad o del negocio. Mostrar `-` exige una ausencia confirmada para esa pareja. Los identificadores son internos y no se muestran en la tabla.

## Proyección por fila

- Identidad opaca de asignación y estado de asignación; datos visibles: estudiante, cédula, coordinación, tipo · actividad, ruta vigente, estado de actividad, resultado y campos especiales.
- Los campos especiales son una lista ordenada según la plantilla capturada. Cada entrada tiene nombre, disponibilidad y valor de presentación; `-` solo ante ausencia confirmada, «No disponible» ante falta de fuente o valor histórico no recuperable. Con configuración no disponible, toda la celda indica indisponibilidad. Una plantilla disponible sin campos produce un estado vacío de celda diferenciado.
- Para estados de actividad y resultado, distinguir proveedor no implementado o fallido de un resultado conocido ausente. Con fuente válida se aplican los estados y criterios de TIP-02: nota obtenida, asistencia, aprobado/reprobado o recuento de módulos aprobados. Las etiquetas visibles y la comparación del filtro se generan desde la misma proyección.
- La proyección es de solo lectura. No modifica asignaciones, resultados, catálogo o CRM, y no contiene motivo de retiro, datos de auditoría, identificadores CRM ni plantillas JSON sin procesar.

## Identidades y filtro de coordinación

La coordinación se agrupa internamente por identidad estable de propietario, nunca por nombre visible. El contrato usa una referencia opaca protegida con ASP.NET Core Data Protection (`coordinationRef`) que representa al propietario y está vinculada al actor y a una vigencia limitada; no expone el ID de HubSpot. El servidor valida la referencia en cada solicitud. Para la coordinación propia de la sesión, comprueba su correspondencia con el propietario resuelto en caché sin exigir negocios asociados; para las demás, comprueba que el grupo exista en negocios autorizados y en la caché. Si la referencia falla, vence o deja de ser válida, devuelve conflicto y exige recargar opciones. Las opciones incluyen la coordinación propia resuelta incluso con cartera vacía; las demás proceden de negocios autorizados y los propietarios homónimos permanecen separados. Omitir el filtro usa la cartera propia en Coordinación y todas en Super admin; `all` permite consultar todas las autorizadas y `ref:<token>` el grupo elegido. Limpiar restaura el valor inicial. La referencia no concede acceso por sí misma.

La referencia puede renovarse en cada respuesta. El servidor resuelve la selección por identidad y devuelve `selectedCoordination` con el token de la opción correspondiente de esa misma respuesta, o `all`. La interfaz reemplaza opciones y selección conjuntamente, ignora respuestas obsoletas y conserva el grupo lógico al paginar o cambiar otros filtros sin desencadenar una consulta solo por la renovación. Si una referencia inválida o vencida impide recuperar la selección, la persona vuelve a elegir entre opciones actualizadas y los demás filtros se conservan.

La distinción visual entre coordinaciones homónimas es el pendiente transversal `SEG03-PROJ-01`. La separación técnica por identidad no determina por sí sola qué dato de apoyo está autorizado para presentarlas; no se debe inferir ni exponer un identificador CRM para resolverlo.

## Estados, orden y dependencias

- Un negocio sin actividades no produce filas; una asignación retirada se excluye salvo inclusión solicitada. No se agrega una unidad de ruta sin asignación como fila.
- Se filtra el conjunto autorizado completo antes de paginar. Orden por nombre de estudiante, nombre de actividad e ID local de asignación; desempate único y comparación de texto coherente. Las solicitudes sucesivas pueden reflejar cambios; si desaparece una página solicitada, responder la última válida y avisar del ajuste.
- Las opciones, conteos, totales y advertencias se derivan de negocios autorizados. Parcialidad/antigüedad CRM siguen HUB-01-CACHE; falta de resultados se presenta según SEG03-D08, sin advertencia adicional.
- Una ampliación de caché, si se identifica, requiere revisar esquema, refresco, no regresión, migraciones y consumidores; las instantáneas no se reescriben. El diseño físico se acuerda antes de cualquier migración y se acompaña de script SQL idempotente en el repositorio de base de datos.
