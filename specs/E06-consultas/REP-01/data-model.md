# Modelo de datos: REP-01

Modelo lógico de lectura; no propone tablas ni migraciones. Las identidades CRM no se muestran en la interfaz.

## Negocio y estudiante

- `StudentIdentity.Id` identifica la fila y el negocio local; contacto e identidad de negocio no son intercambiables. Dos negocios del mismo contacto permanecen como filas distintas.
- `StudentCrmCacheRecord`: identidad de negocio/contacto coincidente con directorio, pipeline, archivado, estado del negocio, nombre, identificación, especialidad, `Period` y referencia de coordinación. La caché de propietario aporta nombre de coordinación.
- Usar solo negocios autorizados del pipeline configurado, no archivados y con identidad validada. Estados permitidos: Activo, Egresado, Excluido, Retiro voluntario. No asumir que histórico equivale a archivado.
- Datos de presentación: `available(value)`, `missing` para ausencia confirmada y `unavailable` para fuente no verificable. Una omisión sin evidencia no se representa como ausencia confirmada.

## Ruta e indicadores

- Una ruta vigente corresponde a la asignación activa y su versión. `currentRoute`: `available(name, versionId, versionNumber)`, `no_route` o `unavailable`. Una inconsistencia se representa como no disponible.
- `routeProgress`: estado `available`, `no_route` o `unavailable`; `completed`, `total`, `percentage`. Para disponible: enteros 0 ≤ completadas ≤ total y total > 0; porcentaje de presentación redondeado a dos decimales máximo. Sin ruta: 0 %, conteos nulos. Indisponible: valores nulos. RUT-06 define unidades, vínculos, aprobación y precisión.
- `trackingStatus`: `green`, `yellow`, `orange`, `red`, `no_results`, `insufficient_results`, `no_route`, `unavailable`. Los siete primeros son seleccionables; `unavailable` solo representa fallo. Se muestran texto y color.
- Los resultados individuales de actividad y los valores de evidencia se usan internamente por la fuente de indicadores; no forman parte de la respuesta de REP-01.

## Consulta y opciones

- Filtros `businessState`, `period`, `coordination`, `route`, `trackingStatus`, página y tamaño. Estado de negocio inicialmente Activo; los demás filtros inicialmente todos; 25 filas iniciales, tamaños 10/25/50.
- Período coincide exactamente con un valor confirmado de permanencia; sin selección incluye vacíos confirmados. Coordinación por identidad mediante referencia protegida, no nombre; homónimos son opciones independientes. Ruta por identidad de versión o `none`.
- Opciones de período, coordinación y ruta se calculan sobre universo autorizado elegible completo, antes de paginar, y conservan referencias estables o renovadas conforme al contrato. Sus ausencias y datos indeterminados informan parcialidad; nunca incluyen registros no autorizados.
- Predicados: verdadero, falso, indeterminado. Cualquier falso descarta; si no hay falso y hay indeterminado, la fila no se cuenta como confirmada y la respuesta es parcial. De lo contrario se incluye.
- Orden determinista por nombre normalizado para ordenación y desempate por ID local de negocio; la comparación de permisos e identidades no usa ese texto. Paginación solo sobre coincidencias confirmadas.

## Estados y concurrencia

La consulta no cambia el ciclo de vida de negocio, ruta ni resultado. Se pueden producir escrituras técnicas de refresco de caché bajo la política vigente. La fuente de indicadores conserva sesión, permisos, guardias y lectura serializable de RUT-06. Revocaciones o fallas de autorización no se convierten en datos parciales accesibles.

## Referencias canónicas de campos para implementación

Las entidades siguientes son nombres lógicos para las restricciones descritas arriba; no implican tablas nuevas. Se enlazan con los objetos existentes o del contrato HTTP.

| Entidad.campo | Definición canónica |
|---------------|---------------------|
| `StudentIdentity.Id` | Identidad local de una fila por negocio. |
| `StudentCrmCacheRecord.Pipeline` | Pipeline SoyCambio configurado. |
| `StudentCrmCacheRecord.Archived` | Debe confirmar que el negocio no está archivado para incluirlo. |
| `StudentCrmCacheRecord.State` | Uno de Activo, Egresado, Excluido o Retiro voluntario. |
| `StudentCrmCacheRecord.Period` | Período de permanencia; un valor vacío confirmado se incluye cuando no se filtra. |
| `StudentCrmCacheRecord.CoordinatorId` | Identidad de coordinación; no se usa el nombre como clave. |
| `FieldValue.state` | `available`, `missing` o `unavailable`; `value` solo acompaña `available`. |
| `FieldValue.value` | Valor presente únicamente cuando `FieldValue.state` es `available`. |
| `CurrentRoute.status` | `available`, `no_route` o `unavailable`; identidad de versión únicamente cuando está disponible. |
| `CurrentRoute.versionId` | Identifica la versión vigente cuando la ruta está disponible. |
| `CurrentRoute.versionNumber` | Número de la versión vigente cuando la ruta está disponible. |
| `RouteProgress.status` | `available`, `no_route` o `unavailable`. |
| `RouteProgress.completed` | Entero entre cero y total para ruta disponible; nulo para sin ruta o indisponible. |
| `RouteProgress.total` | Entero positivo para ruta disponible; nulo para sin ruta o indisponible. |
| `RouteProgress.percentage` | Porcentaje de presentación hasta dos decimales; 0 para ausencia de ruta confirmada y nulo si indisponible. |
| `RouteSummary.trackingStatus` | Uno de los ocho códigos descritos en «Ruta e indicadores»; `unavailable` no es seleccionable. |
| `ReportQuery.businessState` | Estado de negocio; Activo por defecto o uno de los estados indicados, o todos. |
| `ReportQuery.period` | Período de permanencia opcional, coincidencia exacta. |
| `ReportQuery.coordination` | Todas o identidad de coordinación protegida. |
| `ReportQuery.route` | Todas, versión vigente o ausencia de ruta confirmada. |
| `ReportQuery.trackingStatus` | Todos o uno de los siete códigos de seguimiento seleccionables, por coincidencia exacta. |
| `ReportQuery.page` | Página inicial 1; paginación después de filtros. |
| `ReportQuery.pageSize` | Inicial 25, opciones 10, 25 o 50. |
