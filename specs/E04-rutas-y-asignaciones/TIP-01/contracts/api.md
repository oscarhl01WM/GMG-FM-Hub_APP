# Contrato HTTP propuesto: TIP-01

## Ampliación pendiente: creación, configuración y resultados

Este contrato prevalece sobre los ejemplos y restricciones históricas incompatibles de abajo. La ampliación está implementada localmente y mantiene las rutas y la autorización de servidor existentes.

En `POST /activity-types`, `description` es opcional y admite hasta 250 caracteres; `customName` opcional personaliza el tipo y `customName` dentro de cada propiedad vinculada personaliza su etiqueta. Si se omite, se usa el nombre verificado de HubSpot; el servidor vuelve a consultar metadatos y no confía en tipos u opciones remotas suministrados por el cliente. La procedencia se conserva explícitamente incluso si un nombre personalizado coincide con el remoto. Se rechazan nombres vacíos o duplicados y descripciones mayores de 250; el índice único resuelve carreras.

`GET /activity-types/{id}` devuelve descripción y la información necesaria para presentar la configuración sin permitir la edición posterior de etiquetas o tipos. `PUT /activity-types/{id}/configuration` admite modificar la descripción con la versión de concurrencia y conserva las demás reglas de edición vigentes; rechaza intentos de personalizar nombres o cambiar tipos después de crear. La creación y edición de propiedades locales admiten teléfono de acuerdo con el origen y la inmutabilidad acordados; confirmar con TIP-02 los contratos de configuración existentes sin alterar su control de versión.

La lectura del resultado de asignación conserva el valor telefónico histórico incluso si es inválido. Las rutas existentes de evaluación, guardado y solicitud de envío validan el teléfono contra la configuración capturada; un valor inválido no vacío produce `400` con código `invalid_phone`, `fieldId` y mensaje sin el valor. Una ausencia puede guardarse como avance parcial; un requerido ausente impide completar o enviar. La advertencia de valor histórico inválido solo se presenta en el detalle de la asignación. No se introduce escritura externa adicional.

Todas las rutas usan prefijo `/api/v1`, sesión del Hub, comprobaciones de origen existentes y autorización `SuperAdmin` en servidor. DTOs propios, sin exponer entidades ni credenciales. Los nombres y rutas son parte del contrato propuesto para acordar antes de implementar.

## Consultar propiedad de negocio

`GET /activity-types/hubspot-properties/{internalName}`

Respuesta `200`:

```json
{
  "internalName": "centro_de_formacion",
  "name": "Centro de formación",
  "propertyType": "select",
  "options": [{ "value": "centro_a", "label": "Centro A", "hidden": false }]
}
```

Se codifica el segmento; opciones solo para propiedades de selección. Para uso principal el frontend ignora las opciones. Errores: `400` nombre inválido, `404` propiedad no encontrada, `422` tipo no soportado, `502` respuesta remota inválida, `503` indisponibilidad o permiso de HubSpot insuficiente. No se devuelven respuestas crudas del proveedor.

## Crear tipo

`POST /activity-types`

```json
{
  "internalName": "programa_de_ingles",
  "specialProperties": [
    { "isLocal": false, "internalName": "centro_de_formacion", "isRequiredForCompletion": true },
    { "isLocal": true, "name": "Observaciones", "propertyType": "textarea", "isRequiredForCompletion": false }
  ]
}
```

El servidor exige `isRequiredForCompletion` booleano explícito para cada propiedad especial local o vinculada. Vuelve a consultar HubSpot para la propiedad principal y cada propiedad vinculada, valida tipos, pertenencia y duplicados, y persiste en una transacción. Acepta etiquetas personalizadas mediante `customName` solo en creación; los tipos y opciones remotos siguen siendo verificados desde HubSpot. Responde `201` con representación y `Location`; `400` ante datos inválidos o ausencia de `isRequiredForCompletion`, `404` si no existe una propiedad, `409` por duplicados o reserva concurrente, `422` por tipo no soportado y `502`/`503` por fallos del proveedor. No guarda nada si falla la validación de creación.

## Listar y consultar tipos creados

`GET /activity-types` devuelve `200` con un arreglo de objetos que contienen `id`, `name`, `internalName` y `propertyType`. Si no hay tipos devuelve un arreglo vacío. La interfaz permite abrir el detalle de cada elemento mediante su identificador. Requiere sesión válida y rol `SuperAdmin`.

`GET /activity-types/{id}` devuelve `200` con `id`, `name`, `description`, `internalName`, `propertyType` y `specialProperties`; cada propiedad especial incluye `isRequiredForCompletion`. Devuelve `404` si no existe. Las propiedades remotas incluyen sus opciones y estado. La descripción y la configuración se pueden editar; las etiquetas y tipos no se personalizan después de crear el tipo.

## Sincronizar tipos

`POST /activity-type-synchronizations` ejecuta la sincronización de tipos de forma independiente y responde `200` con el resultado, incluso si hubo fallos por propiedad:

```json
{
  "status": "partial",
  "total": 3,
  "updated": 1,
  "unchanged": 1,
  "failed": 1,
  "errors": [{ "internalName": "nivel_de_ingles", "code": "hubspot_unavailable", "message": "No se pudo consultar la propiedad." }]
}
```

Estados y conteos se definen en [data-model.md](../data-model.md). `empty` indica cero referencias; `failed` indica que todas fallaron. `409` indica una ejecución de tipos concurrente si se aplica exclusión; `500` se reserva para fallo general no representable como resultado por propiedad. Una desconexión no garantiza entrega del resumen ni continuación del trabajo; lo ya confirmado permanece y el reintento es seguro. El resultado no se almacena como historial en esta fase.

Los errores de consulta por propiedad usan `unsupported_type` para un tipo no admitido, `property_not_found` para una propiedad inexistente, `invalid_response` para una respuesta inválida o sin metadatos, `hubspot_unavailable` para indisponibilidad o fallo de acceso e `invalid_configuration` para un nombre interno inválido. Cada fallo conserva la configuración anterior de esa referencia y no impide procesar las demás.

## Errores y seguridad

Cada error de negocio tiene código estable y mensaje en español; no incluir token, cuerpos remotos, trazas ni datos personales. `401` indica ausencia o sesión inválida y `403` falta de rol. Las respuestas no deben permitir que un usuario sin autorización consulte metadatos o inicie sincronización. Los controles de solo lectura de la interfaz no sustituyen validaciones del servidor.
