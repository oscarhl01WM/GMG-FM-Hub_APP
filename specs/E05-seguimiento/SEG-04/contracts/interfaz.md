# Contrato de interfaz: SEG-04

## Resultado individual

- Con resultado listo, no enviado y capacidad aprobada, mostrar botón independiente con ícono de carga, nombre accesible y tooltip «Enviar a HubSpot». Sin elegibilidad o sin disponibilidad, no mostrar el botón independiente. El servidor determina capacidad, permisos y estado; el cliente no infiere aprobación por existencia de campos.
- El diálogo actual de tres opciones conserva «Guardar y enviar a HubSpot», «Guardar solo en el Hub» y «Cancelar». Habilitar la primera solo cuando el servidor confirme elegibilidad y se cumplan los bloqueos institucionales. Guardar y solicitar se realiza mediante una operación coordinada, no dos solicitudes independientes que puedan perder intención.
- Si hay cambios sin guardar, indicar que deben guardarse antes de enviar y ocultar el botón independiente hasta guardarlos y verificar nuevamente la elegibilidad (SEG04-P02). Mantener disponible el diálogo de guardado y su opción explícita «Guardar y enviar a HubSpot» cuando cumpla las condiciones. El refresco de estado nunca borra una captura sucia ni cambia silenciosamente el modo «Corregir». Ante conflicto, preservar entrada y explicar cómo revisar.
- Mientras se procesa, mostrar «Envío pendiente», no ofrecer nueva solicitud para ese resultado y permitir cerrar la página. Al regresar, recuperar estado del servidor. Si la consulta de estado falla, mostrar indisponibilidad sin afirmar que la escritura falló.
- Una confirmación confiable sustituye el botón por ícono de check con nombre y tooltip que identifiquen el envío confirmado. Tras una corrección local posterior, mostrar «Último envío confirmado» sin afirmar que los valores corregidos llegaron a HubSpot.
- Si una lectura confiable verifica que todas las opciones ya estaban en HubSpot y ninguna propiedad requiere escritura, mostrar check «Ya estaba en HubSpot», sin decir que se hizo un envío. Si cambian los valores locales verificados, no presentar los actuales como comprobados sin volver a verificar. Conservar cualquier protección por envío confirmado anterior.
- Resultado desconocido: comunicar que no se pudo confirmar, no mostrar check ni permitir reenvío automático. Un fallo confirmado sin aplicación conserva el resultado local y se comunica; revisión y reintento operativos pertenecen a SEG-05.

## Protección y accesibilidad

Mientras una solicitud esté pendiente o incierta, bloquear campos de criterio y los destinados al envío, sin que «Corregir» lo evada. Campos exclusivamente locales que no determinan aprobación siguen sujetos a permisos y versión. Tras éxito, conservar el comportamiento de corrección de SEG-01; ante no aplicación comprobada terminar solo la protección temporal.

Al retirar una actividad con envío sin despachar, confirmar el retiro y cancelar el envío de forma coordinada; mostrar el resultado real. Si ya pudo iniciarse el despacho, explicar que debe esperarse a que se conozca o resuelva su resultado antes de retirar, sin prometer cancelación remota.

Los iconos tienen nombre accesible sin depender del tooltip; el tooltip funciona con foco y dispositivo táctil, y los cambios de estado se anuncian con `role=status` o equivalente y los errores con `role=alert`. Mantener foco y retorno del diálogo, controles usables con teclado, contraste, alternativa textual y adaptación móvil/tableta/escritorio según sistema visual del Hub. Validar con lectores de pantalla en la fase de implementación.

## Grupo

La futura vista SEG-03 ofrece una elección grupal explícita «Guardar y enviar», muestra por fila permisos, elegibilidad y resultado conocido, sin trasladar estados o valores entre estudiantes. No implementar ni prometer la vista grupal antes de acordar la integración con SEG-03. Sincronización pendiente y error deben distinguirse por texto y no solo por color.
