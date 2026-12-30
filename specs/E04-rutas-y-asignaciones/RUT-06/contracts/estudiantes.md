# Contrato técnico: indicadores en Estudiantes

**Estado del artefacto**: completado. El contrato está implementado para RUT-06; la coordinación con HUB-02 fue confirmada por la persona usuaria. La actualización de documentos externos, la coordinación con SEG-01/SEG-02, SEG-03 y RUT-03 y la validación institucional de seguridad y concurrencia siguen pendientes. Base: [contrato de HUB-02](../../../E03-acceso-y-estudiantes/HUB-02/contracts/students-list.md).

## Solicitud: `GET /api/v1/students`

Conservar `state`, `page`, `coordination` y `filters[{column}]` de HUB-02. Cada llamada requiere sesión válida y autorización por negocio. Propuesta aditiva de parámetros:

| Parámetro | Formato y validación |
|---|---|
| `progressMin`, `progressMax` | Opcionales e independientes; porcentajes decimales de 0 a 100 inclusivos, hasta dos decimales, punto decimal en la URL y sin notación exponencial. Un límite omitido no restringe ese extremo; si ambos existen, el mínimo no puede superar el máximo. Cero es un valor explícito. Inválido, fuera de rango o repetido: `400`. La precisión de entrada no redondea la fracción del negocio evaluado. |
| `filters[trackingStatus]` | Opcional; la interfaz envía uno de los códigos `green`, `yellow`, `orange`, `red`, `no_results`, `insufficient_results` o `no_route` para seleccionar exactamente un estado. Por compatibilidad, otros valores se buscan parcialmente en las etiquetas actuales y en las etiquetas de rangos y colores anteriores, sin distinguir mayúsculas o acentos y manteniendo `ñ` distinta de `n`. Se combina con AND y no reemplaza `state`. Texto vacío se ignora. «No disponible» es un marcador, no una opción de origen. |
| `filters[route]` | Opcional; `none` selecciona negocios sin ruta y `ref:<guid>` selecciona exactamente una versión de ruta vigente. Una referencia inválida devuelve `400`. Se combina con los demás filtros antes de paginar. |

El servidor aplica autorizaciones, filtros y cálculo antes de paginar; la comparación del intervalo usa la proporción exacta, no el porcentaje formateado. Un negocio sin ruta confirmada equivale a 0 % para el filtro.

## Respuesta `200 OK`

Cada elemento conserva `id`, `name`, `identification`, `specialty` y `coordination` e incorpora los objetos de solo lectura siguientes. Los valores numéricos son JSON numéricos y los enumerados son cadenas literales; no se envían notas ni resultados individuales.

```json
{
  "items": [
    {
      "id": "00000000-0000-0000-0000-000000000001",
      "name": "Nombre Apellido",
      "identification": null,
      "specialty": null,
      "coordination": null,
      "currentRoute": {"status": "available", "name": "Ruta de ejemplo", "versionId": "00000000-0000-0000-0000-000000000002", "versionNumber": 1},
      "routeProgress": {"status": "available", "completed": 1, "total": 3, "percentage": 33.33},
      "trackingStatus": "green"
    }
  ],
  "page": 1,
  "totalPages": 1,
  "total": 1,
  "coordinationOptions": [],
  "selectedCoordination": null,
  "routeOptions": [{"ref": "00000000-0000-0000-0000-000000000002", "name": "Ruta de ejemplo", "version": 1}],
  "dataStatus": {"partial": false, "hubspotOutdated": false, "oldestFetchedAtUtc": null,
    "progressFilterPartial": false, "trackingFilterPartial": false, "routeFilterPartial": false, "routeOptionsPartial": false}
}
```

| Campo | Contrato |
|---|---|
| `currentRoute` | Ruta vigente del negocio autorizada, con `status` `available`, `no_route` o `unavailable`. En `available`, `name`, `versionId` y `versionNumber` identifican la versión asignada; en los demás casos son `null`. Se muestra en la columna «RUTA» como nombre y versión (por ejemplo, «Ruta · v1»), «Sin ruta» o «No disponible». Puede estar disponible aunque falle el cálculo de indicadores. |
| `routeOptions` | Versiones de ruta distintas entre los negocios autorizados que cumplen los filtros previos de estado del negocio, coordinación y texto, antes de paginar y aplicar los filtros de ruta, avance y estado de seguimiento. Cada opción incluye `ref`, `name` y `version` para distinguir versiones con el mismo nombre. |
| `routeProgress.status` | `available` para ruta válida; `no_route` para ausencia confirmada; `unavailable` si la fuente o los datos son inconsistentes o no están disponibles. |
| `completed`, `total` | En `available`, enteros `0 ≤ completed ≤ total` y `total > 0`. En `no_route` o `unavailable`, ambos son `null`: no representar una ruta sin unidades como `0/0`. |
| `percentage` | En `available`, `100 × completed / total` redondeado a dos decimales, empate hacia arriba; en `no_route`, `0`; en `unavailable`, `null`. Es un valor de presentación: el filtro usa la fracción exacta. La interfaz elimina ceros innecesarios, acompaña el porcentaje con `completed/total` y señala con «≈» y una explicación accesible cuando el porcentaje mostrado es aproximado. |
| `trackingStatus` | `green`, `yellow`, `orange`, `red`, `no_results`, `insufficient_results`, `no_route` o `unavailable`. Etiquetas visibles respectivamente: «Adecuado», «Atención», «Prioridad alta», «Crítico», «Sin resultados», «Sin resultados suficientes», «Sin ruta» y «No disponible». Los porcentajes se refieren a las actividades evaluadas; el color se conserva como apoyo. No exponer el historial de notas. |
| `dataStatus.progressFilterPartial`, `dataStatus.trackingFilterPartial`, `dataStatus.routeFilterPartial` | Booleanos independientes que indican que no se pudo evaluar el filtro activo correspondiente para al menos un candidato potencialmente coincidente. `dataStatus.partial` es `true` si cualquiera de ellos o la parcialidad de caché es verdadera. `routeOptionsPartial` indica por separado que faltan opciones posibles de ruta, incluso sin filtro activo. No se expone la identidad ni el número de negocios sin permiso. |

La respuesta amplía el contrato actual sin renombrar ni eliminar campos. Los campos nuevos deben agregarse al contrato del cliente, OpenAPI y pruebas de compatibilidad. No se fuerza una migración de base de datos ni una versión nueva del endpoint sin revisar los consumidores. Un cliente anterior puede ignorar los campos adicionales; el aviso genérico existente de `dataStatus.partial` sigue señalando que lista y totales son parciales.

## Evaluación de filtros y resultados parciales

1. Autorizar por negocio antes de agregar datos o calcular totales; la autorización denegada o no verificable falla cerrada y no revela identidad, indicadores ni conteos de datos no autorizados. Mantener el filtro de coordinación y el estado del negocio.
2. Para cada candidato autorizado, evaluar los filtros con tres resultados internos: coincide, no coincide o indeterminado. Una condición conocida falsa descarta al candidato aun si otra es indeterminada; si ninguna condición es falsa y un filtro activo no puede evaluarse, el candidato es indeterminado. No convertir indeterminado en 0 %, «Sin ruta» ni no coincidencia confirmada.
3. Ordenar y paginar solo las coincidencias confirmadas. Si existe cualquier candidato indeterminado que todavía podría coincidir, establecer `partial` y la bandera del filtro afectado. `total` y `totalPages` describen solo las coincidencias confirmadas disponibles, son valores parciales y no representan el total real; se indican como tales en todas las páginas. Si ambos filtros son indeterminados para el candidato, marcar ambas banderas. Si los datos CRM ya eran parciales, conservar su propia señal sin tratar datos faltantes como valores de indicador.
4. Si no hay coincidencias confirmadas y sí candidatos indeterminados, `items` está vacío, `total=0`, `totalPages=0` y `partial=true`. La interfaz muestra «No hay coincidencias confirmadas; la búsqueda es parcial porque algunos datos no están disponibles», no «No hay estudiantes» como afirmación definitiva. Ofrecer reintento. Si `partial=false`, se conserva el mensaje normal de ausencia.
5. Con un filtro de indicador sin activar, una celda indisponible se muestra «No disponible» sin alterar por sí sola la pertenencia al resultado; si un filtro del otro indicador sí está activo, aplicar sus propias banderas. Las demás columnas y filtros independientes permanecen utilizables. Las opciones de coordinación mantienen la semántica existente de HUB-02.

Cuando el estado es `green`–`red`, aplicar al texto visible y al color los rangos exactos de [data-model.md](../data-model.md). Si se decide mostrar la tasa de fallos, un valor redondeado sobre un límite debe identificarse como aproximado y describirse con texto accesible; no se requiere exponerla para el filtro de Estado.

## Disponibilidad, seguridad y coherencia

- `400`: parámetros de Avance inválidos, intervalo inválido y claves de filtro no admitidas; respuesta sanitizada. No cambiar por inferencia el tratamiento previo de otros parámetros. Mantener `401`/`403`, `202` con `Retry-After` para caché inicial y `503` para dependencia esencial indisponible según el controlador existente. Una falla parcial de indicadores con filtros activos devuelve `200` y banderas parciales solo cuando existe suficiente información autorizada para aplicar el contrato anterior; no reemplazar fallos de autenticación o autorización por `200`.
- La lectura de resultados debe respetar la guardia autoritativa `ACTIVITY_SYNC_CAPABILITY` y las comprobaciones vigentes de sesión y permiso; si no se puede verificar, el indicador afectado es indisponible o la operación falla cerrada según la causa, nunca se infiere ausencia. No asumir que un ID o la autorización de lista por sí solos habilitan datos de resultados sin evaluar el contrato aplicable.
- Estrategia implementada: transacción SQL Server `SERIALIZABLE`, bloqueo de la cuenta y revalidación de sesión y autorización, seguido de bloqueo de los negocios en orden de identificador, consultas de composición y resultados, y lectura bloqueada de guardia y evidencia. La sesión se revalida al finalizar. La alternativa no requiere habilitar `SNAPSHOT`; si la transacción o la guardia fallan, los indicadores afectados son indisponibles.
- Si la estrategia no puede garantizar ambas cosas —lectura coherente y guardia/permiso vigentes—, no devolver un indicador como válido: informar indisponibilidad. Revalidar permiso/sesión conforme a la autorización de la lista y resolver fallos sin exponer datos. Probar carreras de retiro, reemplazo, guardado y activación de guardia, incluidos bloqueos e interbloqueos, con entorno sintético autorizado. No se garantiza una instantánea global de las distintas páginas de solicitudes separadas.

No se consultan datos CRM directamente en la lista ni se envían o modifican datos en HubSpot.

## Responsabilidad de implementación

| Componente | Responsabilidad |
|---|---|
| `StudentsController` | Validar límites, filtros y errores de la API. |
| `CachedStudentDirectoryService` | Conservar caché y autorización; filtrar candidatos antes de paginar y advertir parcialidad. |
| `StudentDirectoryService` | Implementación alternativa compatible: no simula indicadores y rechaza filtros que no puede evaluar. |
| `SqlRouteProgressSource` y calculador | Revalidar acceso, leer las fuentes y calcular agregados sin exponer resultados individuales. |
| `students-api.ts` y `students-list.tsx` | Enviar filtros, presentar columnas y advertencias sin cambiar filtros previos. |

Los parámetros son opcionales y los campos nuevos no eliminan campos previos. La persona usuaria confirmó la coordinación con HUB-02; no se modifica aquí su contrato documental y la comprobación de OpenAPI no se acredita como realizada.
