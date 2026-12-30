# Modelo de datos: SEG-03, primera fase

**Actualización de envío real:** la implementación inicial conserva la selección y progreso grupal en memoria y reutiliza solicitudes, barreras y evidencia individuales de SEG-04; no añade tablas ni migraciones. Una aceptación usa una identidad individual durable, pero un guardado exclusivamente local o un resumen grupal perdido no tienen identidad durable adicional: consultar individualmente y no reintentar resultados inciertos sin evidencia. Las decisiones institucionales de retención y activación continúan pendientes. El modelo histórico siguiente no describe esta integración.

**Alcance histórico:** proyección de lectura de la primera fase. La sección «Tercera etapa: modelo propuesto» al final amplía este modelo y no descarta un posible cambio de esquema para las operaciones de esa etapa. Las identidades locales y los datos autorizados se obtienen de las fuentes existentes.

## Entidades y relaciones

| Concepto | Fuente prevista | Datos relevantes y reglas |
|----------|-----------------|----------------------------|
| Negocio / estudiante | Identidad local y `StudentCacheService` | `StudentId` identifica el negocio; perfil en caché incluye nombre, apellido, identificación, estado y coordinación. Solo pipeline SoyCambio configurado y datos autorizados. Un contacto puede tener varios negocios sin mezclar su información. |
| Asignación de actividad | `ActivityAssignment` / `ActivityAssignmentRow` | ID propio, `StudentId`, actividad y tipo, estado activa/retirada, instantáneas de criterio y plantilla. Cada asignación es una fila; una retirada y su reasignación son filas distintas. |
| Catálogo y tipo | Catálogo existente | Nombre de actividad y tipo se consultan de la fuente local. La consulta actual no garantiza captura histórica de nombres; no afirmar que esos nombres son históricos. |
| Ruta vigente | `RouteAssignment` activa y `RouteVersion` | Como máximo una ruta vigente por negocio. Todas las filas del mismo negocio muestran nombre y versión vigentes; ausencia confirmada es «-», indisponibilidad es distinta. No inferir la ruta del vínculo de la actividad ni de la auditoría de retiro. |
| Plantilla de asignación | `TemplateSnapshot` de asignación | Definiciones capturadas de campos especiales, campos locales y módulos. Validar deserialización; plantilla ausente o inválida es indisponible, no lista vacía confirmada. No reemplazar la plantilla histórica con la configuración actual. |
| Resultado y valores especiales | SEG-01, por ID de asignación | Resultado y estado usan valores guardados y snapshot; la guardia determina disponibilidad. La lectura de valores especiales queda pendiente. No deducir datos a partir de snapshots o valores CRM actuales. |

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

La lectura futura de cada valor usará la pareja **ID de asignación + ID del campo**. El ID del campo procede de la plantilla capturada de esa asignación, tanto para las propiedades especiales como para los campos locales de actividad. El nombre capturado se usa para presentar y filtrar, nunca para encontrar o asociar un valor. Una asignación retirada y otra reasignada conservan sus propias parejas y no comparten valores aunque utilicen el mismo ID de campo. La etapa actual no consulta esos valores.

La fuente recibe únicamente asignaciones previamente autorizadas; en esta etapa no devuelve valores de campos especiales. En su integración futura, una plantilla ilegible, un identificador ausente o inválido, una respuesta incompleta o un valor histórico que no puede consultarse se tratarán como no disponibles; no se emparejarán valores por nombre ni se usará el valor actual del negocio. Mostrar `-` exige una ausencia confirmada. Los identificadores son internos y no se muestran en la tabla.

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
# Tercera etapa: modelo propuesto

**Estado:** diseño conceptual para revisión; no acredita entidades o migraciones nuevas. Las identidades y políticas históricas se conservan en las secciones anteriores. Ver [spec.md](spec.md) y [contrato propuesto](contracts/api.md#edicion-masiva).

| Concepto | Identidad y datos mínimos | Reglas y transiciones |
|----------|---------------------------|-----------------------|
| Selección temporal | Actor/sesión y conjunto de IDs locales de asignación; no nombres como llave. | Permanece al filtrar, paginar y volver en la misma pestaña; se invalida al cambiar sesión/actor y se revalida al regresar. Una fila inelegible se retira con aviso; encabezado solo afecta seleccionables visibles y limpiar selección vacía el conjunto. |
| Campo capturado | `(assignmentId, fieldId)` procedente del snapshot de la asignación; nombre/tipo/opciones según esa configuración. | Valor local propio, ausencia confirmada o indisponibilidad; no mezclar retirada con reasignación ni asociar por nombre. Valores y etiquetas visibles alimentan el filtro antes de paginar. |
| Propuesta | Selección, un tipo de criterio general admitido y un valor explícito común; versión por asignación. | Mismo tipo en todas las filas elegidas; módulos excluidos. Nota 0–100, hasta dos decimales; se usa el mínimo propio de cada fila. Otros campos permanecen iguales. |
| Evaluación por fila | Identidad autorizada, versión, criterio, estado, campos requeridos faltantes y protección. | `Aprobados/Completados` si pasa y requeridos presentes; `Aprobados/Avance parcial` si pasa y faltan requeridos; `Reprobados` si no pasa. Solo completados reciben intención de simulación, marcada inicialmente. |
| Resultado por fila | Identidad, estado y motivo seguro; valor actual/propuesto solo bajo autorización. | Guardado, sin cambio confirmado, omisión conocida o indeterminado. No-op no genera cambio de nota innecesario; un conflicto se revisa antes de reintentar. La simulación no es evidencia real. |
| Identidad de operación propuesta | Identidad de operación asociada a actor y fila, solicitud consistente y resultado mínimo recuperable. | Acordar atomicidad con guardado/no-op, validación de repeticiones, aislamiento por actor, política de privacidad y retención. No se presupone que exista en el esquema actual. |

La lectura de snapshots y resultados existentes podría bastar para valores especiales, pero no demuestra que el protocolo de reintentos sea durable. Si se requiere esquema, seguir `../GMG-FM-HubDatabase_DB/README.md`, con modelo, migración EF, diseñador/snapshot y SQL idempotente coordinados. Conservar los datos anteriores y validar historiales sin reemplazar configuraciones capturadas.

## Campos de referencia para las tareas de la tercera etapa

Estos identificadores son conceptos del diseño, no nombres aprobados de columnas ni del contrato HTTP. Sus restricciones proceden de la tabla anterior y de [spec.md](spec.md); no añaden reglas productivas nuevas.

| Campo | Definición y restricción |
|-------|--------------------------|
| `Selección.actor` | Actor/sesión vigente al que se vincula el estado temporal; cambio de actor o sesión invalida la selección. |
| `Selección.assignmentIds` | Conjunto temporal de identidades locales de asignación; persiste entre filtros y páginas y al volver sin recarga completa, sujeto a revalidación. |
| `CampoCapturado.key` | Pareja de identidad de asignación y de campo obtenido de su snapshot; no se asocia por nombre. |
| `CampoCapturado.valueState` | Valor propio disponible, ausencia confirmada o indisponibilidad, sin sustituir valores históricos. |
| `Propuesta.criterionType` | Un tipo de criterio general por selección; no se admite completitud de módulos. |
| `Propuesta.value` | Valor explícito común compatible; nota entre 0 y 100 inclusive y hasta dos decimales; no se admite borrado. |
| `Propuesta.versions` | Versión opaca o ausencia por asignación para detectar cambios desde la revisión. |
| `Evaluación.classification` | Aprobados/Completados, Aprobados/Avance parcial o Reprobados según criterio y campos requeridos de cada asignación. |
| `Evaluación.missingFields` | Campos requeridos confirmados como faltantes en la configuración de esa asignación; indisponibilidad no es ausencia. |
| `ResultadoFila.status` | Guardado, sin cambio confirmado, omisión conocida o indeterminado; no se infiere éxito de un valor igual. |
| `ResultadoFila.simulationSelected` | Intención por fila, inicialmente marcada solo en Completados; no es evidencia de envío real. |
| `Operación.identity` | Identidad propuesta por actor y fila para atribuir resultados; atomicidad, datos, retención y política requieren acuerdo antes de implementarse. |

---
