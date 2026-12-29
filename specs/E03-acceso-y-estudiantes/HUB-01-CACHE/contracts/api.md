# Contratos HTTP: caché de estudiantes

**Estado**: diseño propuesto; coordinar los contratos de frontend y backend antes de implementarlos. Todos los endpoints requieren HTTPS, sesión válida y autorización de servidor. Mantener respuestas `Cache-Control: no-store`; la caché de datos es interna. No exponer IDs de HubSpot, secretos, trazas ni detalles de cuentas no autorizadas.

## Lectura de lista

`GET /api/v1/students?state=Activo&page=1&filters%5Bname%5D=...&coordination=...`

Se conservan parámetros, filtros por columna, filtro inicial de cartera, orden y paginación de HUB-02. El servicio autoriza cada identidad antes de usarla para la respuesta y calcula opciones y totales sobre los registros autorizados disponibles.

### Resultado disponible: 200

Se conservan `items`, `page`, `totalPages`, `total`, `coordinationOptions` y `selectedCoordination`. Se agrega `dataStatus` al nivel de respuesta:

```json
{
  "items": [
    { "id": "00000000-0000-0000-0000-000000000001", "name": "Nombre Ejemplo", "identification": null, "specialty": "Redes", "coordination": "Coordinación A" }
  ],
  "page": 1,
  "totalPages": 1,
  "total": 1,
  "coordinationOptions": ["Coordinación A"],
  "selectedCoordination": null,
  "dataStatus": { "partial": false, "hubspotOutdated": false, "oldestFetchedAtUtc": null }
}
```

`partial` es verdadero únicamente cuando una carga necesaria terminó con fallo y hay datos autorizados utilizables. Totales y opciones se calculan sobre los disponibles; el cliente debe advertir que la lista, filtros y totales son parciales. Si todo el conjunto autorizado se consultó correctamente y no coincide ningún filtro, el resultado es una lista vacía completa, no un error ni un parcial.

`hubspotOutdated` es verdadero únicamente si al menos un dato autorizado que intervino en la página, sus filtros, opciones o totales tiene más de 24 horas desde su última actualización exitosa y existe evidencia de indisponibilidad de HubSpot para ese dato. `oldestFetchedAtUtc` contiene el momento UTC más antiguo entre esos datos afectados solo cuando `hubspotOutdated` es verdadero; es `null` en los demás casos. El cliente muestra un aviso accesible en ese caso. El estado no expone conteos, IDs ni datos de registros no autorizados. La información de coordinación usada para el filtro inicial también participa en esta evaluación.

El aviso no aparece durante un refresco normal ni por el mero vencimiento de ocho horas. El servidor no renueva los timestamps ante errores y retira el aviso cuando los datos afectados se actualizan satisfactoriamente. Los filtros que dependen de datos ausentes nunca los tratan como si fueran valores vacíos.

### Carga inicial: 202

Si faltan datos necesarios y su primera carga está pendiente o en curso, incluida la resolución inicial del propietario de la cuenta de Coordinación:

```http
HTTP/1.1 202 Accepted
Retry-After: 2
Cache-Control: no-store
Content-Type: application/json

{"status":"loading"}
```

El cliente conserva el estado existente «Cargando estudiantes…» y reintenta la misma consulta respetando `Retry-After`, con intervalo limitado y limpieza al desmontar o cambiar filtros. No muestra aviso por actualización. La API coalesce solicitudes, no genera una tarea nueva por cada sondeo y atiende el trabajo independientemente de la cancelación de la petición. Mientras la carga inicial siga activa o pendiente con recuperación viable se mantiene la carga; no se interrumpe por un plazo arbitrario del sondeo. El servidor detecta procesadores abandonados, agota reintentos acotados y cambia a fallo cuando ya no pueda completar la carga. Un resultado parcial solo se entrega después de que la carga necesaria termine en fallo; nunca presentar un resultado incompleto como completo.

### Otros resultados

- `400`: estado, página o filtros inválidos, como hoy.
- `401`/`403`: sesión o permisos inválidos, sin revelar estudiantes.
- `503`: carga inicial fallida sin datos utilizables, servicio de caché no disponible o fallo terminal al resolver la coordinación necesaria, incluido un propietario ausente o una correspondencia ambigua; mensaje genérico y reintento permitido. La resolución del propietario pendiente o en curso devuelve `202`, no `503`. Una búsqueda completa con cero o múltiples coincidencias se conserva por la frecuencia configurada, inicialmente ocho horas; durante ese período la respuesta `503` no desencadena una nueva consulta a HubSpot en cada intento. Una falla transitoria conserva el último éxito y utiliza espera y reintentos acotados, sin convertirla en ausencia. El backend distingue internamente faltante, error de origen y exclusión confirmada.

## Lectura de ficha

`GET /api/v1/students/{id}/profile`, donde `id` es el GUID local. Mantener el contrato actual (`id`, `name`, `identification`, `specialty`, `coordination`, `email`, `phone`) y añadir `dataStatus` con `hubspotOutdated` y `oldestFetchedAtUtc`, con igual semántica que para la lista. `200` presenta el último perfil válido inmediatamente, sin aviso durante el refresco normal. Si HubSpot está indisponible y un dato presentado supera 24 horas, el cliente muestra el aviso accesible.

Si no hay snapshot válido para la asociación actual, se solicita una carga y se responde `503` con mensaje de indisponibilidad y opción de reintento. Un cambio de contacto invalida el perfil previo. `404` se reserva a un estudiante local inexistente o un negocio confirmado fuera de alcance según las reglas actuales; un fallo, una respuesta parcial de HubSpot o una caché vacía no son `404`. `401`/`403` se preservan.

## Actualización periódica

La actualización cada ocho horas se programa y ejecuta dentro de la API; no requiere un endpoint de disparo ni cambios en el worker de sincronización. Las oportunidades periódicas y las solicitudes bajo demanda comparten coordinación y límites; la próxima oportunidad se conserva en SQL para recuperarla al reiniciar. Si todas las instancias de API están detenidas, no se ejecutan refrescos hasta que la API vuelva a estar disponible.

La API registra el estado agregado de cada ejecución (`pending`, `running`, `completed`, `partial`, `failed`), sus momentos y conteos, sin IDs externos, valores de perfil ni errores crudos. La exposición administrativa de ese estado no es requisito para programar el refresco y se define únicamente si hace falta para la operación autorizada.

## Lectura directa explícita autorizada

Para satisfacer la excepción solicitada sin permitir que las consultas normales omitan la caché, se propone `POST /api/v1/students/{id}/direct-profile-reads`, accesible solo a SuperAdmin, sin acción nueva en la interfaz ordinaria. El servidor usa exclusivamente la identidad local asociada al GUID y los campos aprobados; no acepta IDs de HubSpot ni propiedades arbitrarias. Revalida permisos y usa la misma coordinación, límites y reglas de publicación por asociación/generación que cualquier refresco.

- `200`: lectura directa completa y perfil resultante del registro solicitado; se valida la asociación antes de publicar y responder. No sustituir con caché ante error, pues se solicitó explícitamente el origen.
- `401`/`403`: sesión o rol no autorizado; `404` solo para identidad inexistente o exclusión confirmada.
- `429` o `503`: capacidad agotada, falla de HubSpot o tiempo de espera; incluir `Retry-After` solo cuando corresponda. Registrar operación y resultado sin PII ni valores.

La lectura explícita tiene tiempo máximo configurable y no cancela o duplica un trabajo compartido ya aceptado. El plan de implementación debe probar el caso de cambio de contacto durante la lectura. No se introduce un botón o sincronización real de escritura en CRM.

## Tratamiento en frontend

- `frontend/src/shared/utils/students-api/students-api.ts`: distinguir `202` antes de parsear la lista; transportar `dataStatus`, respetar `Retry-After`, limitar la frecuencia y propagar cancelación del sondeo. Mantener tipos del contrato HTTP propios del frontend.
- `students-list.tsx`: conservar carga inicial, filtros y paginación; mostrar aviso accesible solo ante `partial` o `hubspotOutdated`, sin advertencia normal por refresco. Si ambos aplican, explicar ambas condiciones sin revelar registros omitidos.
- `student-profile.tsx`: presentar aviso solo para `hubspotOutdated`; mostrar indisponibilidad y reintento cuando no exista perfil válido.
- Mantener mensajes de error genéricos, navegación por teclado y `role="status"`/`role="alert"` según corresponda; no agregar detalles operativos que la persona usuaria no necesite.
