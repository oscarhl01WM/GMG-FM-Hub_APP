# Contrato HTTP propuesto — REP-02

Contrato objetivo de diseño, aún no implementado. Base `/api/v1`, JSON, HTTPS y sesión Hub; documentar en OpenAPI. No contiene datos individuales. El grupo sin ruta incluye actividades directas, desvinculadas y complementarias sin vínculo vigente, según REP-02-P01.

## Entrega incremental

En el MVP de US1 y US3, GET admite `page` y `pageSize`, con paginación navegable; los filtros de período, ruta, tipo, coordinación y sin ruta se incorporan en US2. Antes de US2, el servidor rechaza explícitamente con 400 parámetros de filtro aún no admitidos y OpenAPI no anuncia esos parámetros. Las pruebas de US1 cubren únicamente el contrato disponible en ese incremento. US2 habilita y documenta el contrato completo descrito a continuación.

## GET /api/v1/reports/activity-tracking

Devuelve filas agregadas y opciones de filtros dentro del universo autorizado. Incluye todas las versiones activas y versiones inactivas con al menos una asignación de ruta vigente de negocio activo, con independencia de los filtros de período y coordinación. Une actividades concretas de esas versiones y actividades efectivamente vinculadas de asignaciones elegibles; consolida las versiones de cada ruta por identidad y actividad. Una fila definida puede mostrar tres ceros aunque ningún negocio coincida con los filtros de período y coordinación. No se crea una actividad ficticia por un espacio reservado vacío. Cálculo antes de paginar; orden determinista por nombre de ruta o etiqueta de grupo sin ruta, nombre de actividad y tipo con IDs como desempate. Para la comparación textual se usa el comportamiento del proyecto; las identidades no dependen del nombre visible. No hay exportación en este endpoint.

| Parámetro | Tipo / valores | Semántica |
|-----------|----------------|-----------|
| `period` | string opcional | Valor estable de período de permanencia; ausente = todos, incluidos vacíos confirmados. |
| `routeId` | UUID opcional | Ruta seleccionada. Ausente = todas las rutas y el grupo sin ruta. |
| `withoutRoute` | boolean opcional, por defecto false | Si true limita al grupo sin ruta; no se combina con `routeId`. Incluye las asignaciones activas sin vínculo a una ruta vigente, conforme a REP-02-P01. |
| `activityTypeId` | UUID opcional | Tipo de actividad. |
| `coordinatorId` | string opaco opcional | Identificador de coordinación proveniente de la caché, nunca nombre como identidad. |
| `page` | entero positivo, 1 por defecto | Página de resultados; todos los filtros activos se combinan mediante AND para las asignaciones contadas. |
| `pageSize` | 10, 25 o 50; 25 por defecto | Número máximo de filas por página. |

La implementación valida sintaxis y límites; los casos mal formados producen 400. Una selección de ruta o tipo sin actividades y sin asignaciones sin ruta elegibles retorna 200 con filas vacías. Una selección de período o coordinación sin asignaciones puede conservar filas de actividades definidas con tres ceros. Los selectores y las cantidades se obtienen aplicando autorización; opciones se calculan del universo disponible autorizado, no de la página actual. Una opción inexistente pero sintácticamente válida no revela si existe en otro ámbito: ruta/tipo sin coincidencias devuelve filas vacías; período/coordinación sin coincidencias puede conservar filas definidas con tres ceros. Si los datos son parciales también se marcan parciales las opciones y cantidades: ningún cero se presenta como confirmado; la interfaz debe indicar claramente que las cifras y opciones son parciales.

### 200 OK

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `items` | array | Filas de la página, sin información individual. |
| `items[].routeId` | UUID o null | Identidad de ruta compartida por las versiones incluidas, o null para grupo sin ruta. |
| `items[].routeName` | string | Nombre de la versión incluida con el número más alto de la ruta; o «Sin ruta · directa» para asignaciones activas sin vínculo a ruta vigente. El mismo nombre se usa en el filtro. |
| `items[].activityId` | UUID | Identificador de actividad de catálogo, no de estudiante ni asignación. |
| `items[].activityName` | string | Nombre visible. |
| `items[].activityTypeId` / `activityTypeName` | UUID / string | Tipo de la actividad. |
| `items[].assigned`, `inProgress`, `completed` | enteros >= 0 | Cantidades por fila; assigned = inProgress + completed. |
| `page`, `pageSize`, `totalRows`, `totalPages` | enteros | Metadatos de paginación. `totalRows` cuenta filas, no estudiantes o asignaciones; sin coincidencias: `totalRows=0`, `totalPages=0`. |
| `filters.periods[]` | { value, label } | Valores de períodos disponibles; no incluye un período inventado para datos no cargados. |
| `filters.routes[]` | { id, name } | Una opción por identidad de ruta incluida, con el nombre de la versión incluida de número más alto; grupo sin ruta como opción separada. |
| `filters.activityTypes[]` | { id, name } | Tipos elegibles disponibles. |
| `filters.coordinators[]` | { id, name } | IDs opacos y etiquetas de coordinación. |
| `dataStatus.partial` | boolean | true si filas, cantidades u opciones son parciales. |
| `dataStatus.hubspotOutdated` | boolean | true ante falla de HubSpot y datos usados con más de 24 horas desde su última lectura exitosa. |
| `dataStatus.oldestFetchedAtUtc` | fecha ISO 8601 UTC o null | Fecha más antigua afectada cuando se advierte antigüedad. |

Las opciones duplicadas por nombre se distinguen por ID estable. Registros con estado/pipeline desconocidos no se consideran activos sin evidencia: su falta afecta la parcialidad o la disponibilidad. Registros con período realmente vacío están incluidos cuando no se filtra período; no aparecen en una opción inventada de período.

### Otros resultados

| Estado | Significado |
|--------|-------------|
| 202 | Primera carga de caché en curso, cuerpo `{ "status": "loading" }`, `Retry-After`; no devolver cifras. |
| 400 | Parámetros inválidos o combinación `routeId`/`withoutRoute` incompatible, mensaje genérico. |
| 401 / 403 | Sesión ausente/no válida / cuenta o acción no autorizada; el backend es la autoridad. |
| 503 | No se puede recuperar o calcular una respuesta segura; mensaje genérico sin valores sensibles ni trazas. |

Normal refresh sin aviso; falla con última lectura de más de 24 h conserva último dato y advierte, sin límite máximo arbitrario de visualización. Si falta primera carga, esperar; si falla y hay cobertura disponible, respuesta parcial explícita conforme a caché común. Una revisión transaccional/coherente de los datos de asignación/resultado evita duplicaciones o mezclas internamente inconsistentes en una respuesta; el plan debe verificar comportamiento de concurrencia con las fuentes reales.

## Seguridad y límites

- Permitir solo SuperAdmin y Coordination activos; comprobar sesión y autorización de lectura por negocio antes de cargar/contar. No conceder edición ni usar la UI como control de seguridad. Denegaciones de lectura se auditan conforme a AUTH-02, sin datos sensibles.
- Toda consulta ordinaria de valores de negocio usa caché común; no ejecutar lectura directa por solicitud.
- Una página que quedó fuera de rango tras cambios de datos devuelve 200 con `items=[]`, metadatos actuales y página solicitada. Si `totalPages > 0`, la UI solicita la última página válida; si `totalPages = 0`, establece página 1 y muestra el estado vacío sin solicitar página 0 ni repetir la consulta en bucle. Los filtros cambiados reinician página 1.
- No incluir nombres, identificaciones de estudiantes, notas ni un total general de asignaciones. No incluir valores sensibles en registros o errores.
