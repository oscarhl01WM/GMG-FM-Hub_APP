# Modelo de datos — REP-02

El reporte es de lectura y agrupa sobre entidades existentes; los nombres de elementos son conceptuales y no constituyen migraciones ejecutadas.

| Entidad / proyección | Campos relevantes | Relaciones y validación |
|---------------------|-------------------|-------------------------|
| Negocio / identidad de estudiante | Identificador local, contacto asociado; pipeline, estado, archivado, coordinación y período de permanencia de la caché | Solo pipeline SoyCambio configurado y negocios no archivados con `estado = Activo`, con autorización por registro. Contacto y negocio no se confunden. El período es valor de negocio EST-05, no período de ruta. |
| Perfil de caché | Período opcional y marca persistida que indique que este campo fue leído con éxito; fecha de éxito y estado de componente existentes | La marca desconocida tras migración exige refresco; valor vacío leído con éxito es distinto de no cargado. Una falla no cambia la última lectura exitosa ni renueva antigüedad. Aplicar CACHE-D01. |
| Asignación de actividad | Identificador, negocio, actividad, tipo, estado Active/Retired, snapshots de criterio y plantilla | Solo Active. Un negocio no tiene dos asignaciones activas de una misma actividad. Una actividad retirada y su resultado se conservan fuera del conteo. |
| Ruta y versión | Identidad común de ruta; versión con número, nombre, estado y actividades concretas | Incluir versiones activas e inactivas con al menos una asignación de ruta vigente de negocio activo; combinar por ID de ruta, nunca por nombre. Mostrar nombre de la versión incluida con número más alto. |
| Ruta asignada y vínculo | Ruta/versión, negocio, estado Active/Historical; vínculo de unidad concreta o requisito a asignación | Una ruta vigente por negocio; atribuir usando únicamente sus vínculos. No atribuir relaciones de rutas históricas a la ruta vigente. Toda asignación vigente sin vínculo con la ruta vigente se cuenta en «Sin ruta · directa»; una nueva vinculación la mueve a la fila de esa ruta sin doble conteo (REP-02-P01). |
| Resultado vigente | Asignación, valores capturados y revisión vigente | Evaluar contra los snapshots, no contra catálogo actualizado. Aprobado con todos los requeridos = completada; sin resultado, faltantes o reprobado = en curso. No usar envío como estado de completitud. |
| Fila agregada | Identidad de agrupación de ruta y actividad o grupo sin ruta y actividad; nombres y tipo; asignados, en curso, completados | Unir actividades concretas de versiones incluidas con actividades efectivamente vinculadas de asignaciones elegibles. Consolidar versiones de la misma ruta; contar cada asignación como máximo una vez. Una actividad definida puede tener tres ceros; `asignados = enCurso + completados`. No exponer identidades de estudiantes, calificaciones ni total general de asignaciones. |
| Estado de respuesta | Página, tamaño, número de filas y páginas, indicador de parcialidad, advertencia de antigüedad y fecha afectada si aplica | El total de filas sirve solo a paginación; no es un total general de asignaciones o estudiantes. Los filtros y opciones se generan del ámbito autorizado y de la cobertura disponible. |

## Campos conceptuales y restricciones trazables

Estos identificadores expresan el contrato del modelo para las tareas; no exigen que el esquema o las clases usen literalmente los mismos nombres. Los campos y reglas concretos de HTTP siguen en [contracts/reporte.md](contracts/reporte.md).

| Campo conceptual | Restricción o significado |
|------------------|----------------------------|
| Business.State | Para conteos, solo el valor de estado activo confirmado; vacío o desconocido no se presume activo. |
| Business.Pipeline | Únicamente el pipeline SoyCambio configurado en el ambiente. |
| Business.Archived | Excluir negocios archivados. |
| Cache.Period | Valor de período de permanencia opcional; vacío confirmado es distinto de no leído. |
| Cache.PeriodRead | Marca de lectura exitosa para el período; los registros preexistentes no se marcan leídos automáticamente. Diferenciar valor leído, vacío confirmado y lectura no acreditada o fallida según el contrato validado de HubSpot; no inferir el significado de una propiedad omitida. |
| Cache.LastSuccessfulAtUtc | Fecha de última lectura exitosa; una falla no la renueva. |
| RouteVersion.Status | Incluir activas e inactivas con al menos una asignación de ruta vigente de negocio activo. |
| RouteVersion.Number | Número de versión estable y positivo; el mayor de las incluidas aporta el nombre visible. |
| RouteAssignment.Status | Solo las asignaciones de ruta vigentes determinan la pertenencia actual; no usar asignaciones históricas. |
| ActivityAssignment.Status | Solo Active contribuye; Retired no se cuenta. |
| Result.IsComplete | Completada si criterio aprobado y todos los campos requeridos están presentes, conforme a snapshots. |
| ReportRow.RouteId | UUID de ruta o null para el grupo sin ruta. |
| ReportRow.ActivityId | UUID de actividad del catálogo; no es ID de estudiante o asignación. |
| ReportRow.Assigned | Entero no negativo igual a la suma de en curso y completadas. |
| ReportRow.InProgress | Entero no negativo; asignaciones elegibles que no están completas. |
| ReportRow.Completed | Entero no negativo; asignaciones elegibles completas. |
| ReportPage.Page | Entero positivo, 1 por defecto. |
| ReportPage.PageSize | 10, 25 o 50; 25 por defecto. |
| ReportPage.TotalRows | Entero no negativo que cuenta filas, no estudiantes ni asignaciones. |
| ReportPage.TotalPages | Entero no negativo; 0 cuando no hay filas. |
| ReportPage.Partial | Booleano que identifica resultados, opciones o cantidades parciales. |
| ReportPage.HubspotOutdated | Booleano de aviso por indisponibilidad de HubSpot con datos usados de más de 24 horas. |
| ReportPage.OldestFetchedAtUtc | Fecha UTC o null; identifica antigüedad cuando se advierte. |

## Cambios y transiciones

- No hay mutaciones de asignaciones, rutas, resultados o CRM desde el reporte. Un cambio previo de resultado o retiro se refleja en una consulta posterior sin sobrescribir historia.
- En la evolución de caché: registro anterior con cobertura desconocida → refresco pendiente → valor confirmado (vacío o no vacío) tras lectura exitosa; un fallo conserva el último valor válido y su antigüedad. No marcar lectura exitosa por defecto mediante la migración. La cobertura de período es necesaria para REP-02; las lecturas existentes de lista, ficha y autorización que no requieren período mantienen sus alcances y no se bloquean solo porque falte esa cobertura.
- Un resultado con configuración o valores corruptos no se clasifica como completado ni como cero; se registra diagnóstico sin datos sensibles y se evita presentar su agregado como completo.
- Ruta y tipo restringen el universo de filas. Período y coordinación restringen las asignaciones contadas, sin eliminar actividades definidas en versiones elegibles que deban mostrarse con ceros. Evaluar elegibilidad de versiones con independencia de esos dos filtros; agrupar y luego paginar. Cambiar filtros reinicia a página 1.

## Dependencias

La cadena de caché, evaluación de SEG-01/SEG-02, asignaciones RUT-03 y política de permisos deben estar integradas en la rama de implementación. La base local observada está limpia en `main` e incluye SEG-03; su DTO de seguimiento y su estado de criterio no bastan por sí solos para la identidad, el vínculo o la completitud de REP-02. Verificar nuevamente la base antes de implementar.
