# Guía de validación: SEG-04

**Estado**: se han ejecutado pruebas unitarias sintéticas, validaciones SQL en una base descartable y una prueba manual confirmada en el sandbox dev. Quedan pendientes validaciones de accesibilidad, decisiones institucionales y escenarios de operación indicados abajo. Las pruebas automatizadas usan datos sintéticos y dobles de HubSpot que no puedan registrarse como proveedores productivos. No modificar ambientes compartidos ni crear nuevas suites de integración/E2E sin aprobación institucional.

## Activación del envío individual

El código usa el `StudentRecord.HubspotDealId` almacenado para identificar el negocio y reutiliza `HubSpot:ServiceKey` y `HubSpot:PipelineId`. Los scripts incrementales `020-seg01-inicializacion-capacidad.sql` y `021-seg-04-envios.sql` deben aplicarse en orden dentro del procedimiento de despliegue correspondiente; no se aplicaron durante las pruebas unitarias.

El envío y la lectura de evidencia no requieren habilitación manual ni una declaración de historial. El envío usa las propiedades vinculadas existentes y verifica sus metadatos actuales en HubSpot; si una propiedad falta o cambió, se informa el error. Los valores capturados se validan antes de despachar; no se crean propiedades ni opciones en HubSpot.

Al iniciar la API, el proceso de fondo puede procesar solicitudes ya en cola. Las comprobaciones de autorización, estado SQL, evidencia y barreras siguen vigentes; una operación en curso puede terminar aunque se detenga el proceso. La falta de una declaración manual no demuestra que la base conserve el historial anterior: si este está incompleto, la protección solo puede basarse en la evidencia disponible.

El lector de evidencia valida la consistencia de las operaciones y sus barreras; si una fuente resulta inconsistente o no está disponible, la lectura y edición fallan de forma conservadora. Si el origen de la propiedad principal no puede verificarse, no se ofrece el envío. Las pruebas que escriban en HubSpot deben realizarse en el ambiente autorizado correspondiente.
## Resultados de verificación de la implementación individual

- Backend: 1.274 pruebas unitarias aprobadas y 21 omitidas por el entorno; se usó una configuración de compilación separada para no detener la API durante las pruebas. La regresión SQL sobre historial y origen principal se probó por separado con una transacción local revertida.
- Frontend: 77 suites y 492 pruebas aprobadas; `tsc --noEmit` y lint finalizaron correctamente.
- EF confirmó que el snapshot coincide con el modelo. Los scripts `020` y `021` se aplicaron en orden a la base local `HubFM` de `.\SQLEXPRESS` y se ejecutaron una segunda vez sin errores; el singleton existente conservó `State = 1`.
- En el ambiente local autorizado se registraron dos envíos confirmados y se verificó posteriormente en lectura que sus valores coincidían con HubSpot. Permanecen pendientes las pruebas SQL de migración en una base descartable y de carreras, la validación funcional más amplia, la resolución operativa de resultados inciertos y la prueba de accesibilidad con personas.
- **Prueba manual grupal posterior en el sandbox dev:** se seleccionaron dos asignaciones sintéticas desde SEG-03. La interfaz mostró ambas primero como «Guardado · Envío pendiente» y después como «Guardado · Enviado a HubSpot». El responsable verificó después los registros en el sandbox y confirmó que los valores remotos coincidían en ambas asignaciones (**2/2**). Esta prueba valida el flujo feliz por fila; no cubre errores, carreras ni reintentos.
- **Validación SQL en base descartable:** se aplicaron los scripts `001`–`022` en orden, omitiendo `002` porque es aprovisionamiento manual. Los scripts `020` y `021` se reaplicaron sin error. Para `020`, se verificó la inserción como `(Id=1, State=1)` con fila ausente, la preservación de un estado existente (`State=3`), una segunda aplicación idempotente y dos ejecuciones simultáneas que dejaron una sola fila y una sola entrada de historial. Después se ejecutaron **30 pruebas SQL de retiro, envío grupal, barreras y concurrencia; 30 aprobadas, 0 omitidas**. La base `HubRut05Test_*` se eliminó. Quedan fuera de esta ejecución las comprobaciones de consulta general de estudiantes frente a consulta de resultados y las rutas de activación/importación del proveedor confiable.
- Se consultó el negocio de una asignación local completa en el ambiente HubSpot configurado: estaba activo, pertenecía al pipeline configurado y la opción de su actividad existía en la propiedad vinculada. La prueba de escritura y de permisos aún no se había ejecutado durante esa comprobación.
- Tras la confirmación del responsable de que es el primer envío en el Hub local, se configuraron los indicadores de activación e historial en los secretos de desarrollo. La elegibilidad de una asignación completa se comprobó con el servicio real y una transacción SQL revertida; no se requiere aprobación individual de tipos.

## Prerrequisitos

1. Trabajar en `OH_SEG-04_Envio-hubspot` en los tres repositorios. Consultar [contratos](contracts/resultados-y-envios.md), [interfaz](contracts/interfaz.md) y [modelo](data-model.md).
2. Disponer de snapshots sintéticos válidos de SEG-01, asignaciones activas/retiradas, roles y cobertura; crear mapeos sintéticos por tipo, negocio y campo sin reutilizarlos en producción.
3. Una base SQL descartable y autorizada es necesaria para validar carreras y migraciones; coordinar migración EF, diseñador y snapshot con el nuevo script SQL idempotente según `../GMG-FM-HubDatabase_DB/README.md`. No alterar scripts 018/019 ni migraciones previas.
4. Reutilizar por ambiente la cuenta y configuración de HubSpot de la API; no se requiere otra credencial. Mantener deshabilitada la escritura real durante pruebas sintéticas. La habilitación real conserva las validaciones de D-03, D-04, SEG04-D01/D02/P01/P03 y de operación; grupo depende de SEG-03 y conciliación de SEG-05. No usar credenciales ni negocios reales en pruebas sintéticas. Un rechazo real por permisos debe informarse como fallo.

## Comandos después de implementar

Desde `../GMG-FM-BackEndHub_APP/backend/`:

```bash
dotnet restore Hub.sln
dotnet build Hub.sln --no-restore -m:1
dotnet test Hub.sln --no-restore
```

Desde `frontend/`:

```bash
npm ci
npm run lint
npm run test
npm run build
```

No detener procesos activos ni reemplazar dependencias o salidas compartidas sin coordinación. Registrar resultados reales, ambiente y pruebas omitidas; comandos unitarios no acreditan seguridad, carreras SQL ni integración remota. Validar migración/script equivalentes y script idempotente únicamente en SQL descartable autorizado.

## Escenarios pendientes de ejecutar

1. Guardar parcial, completo solo local y completo con envío elegido; verificar que solo la última opción aceptada crea intención y que guardado y solicitud son atómicos. Con aprobación sintética y versión guardada, probar el botón independiente y ausencia de botón cuando no está listo. Editar sin guardar: comprobar que se pide guardar, se oculta el botón independiente y no se envía silenciosamente la versión guardada; tras guardar se revalida elegibilidad. Verificar también la opción explícita «Guardar y enviar» del diálogo.
2. Repetir la misma operación con el mismo ID/cuerpo después de perder la respuesta: devuelve el mismo estado sin segundo despacho. Con el mismo ID y cuerpo distinto, o una segunda operación mientras está activa/incierta, verificar conflicto y ausencia de cambios.
3. Aceptar un envío y revocar permiso después; con negocio/asignación/mapeo aún válidos, el trabajo aceptado continúa; nuevas solicitudes y consultas del actor se rechazan. Repetir rechazo si la autorización ya faltaba al aceptar.
4. Mantener HTTP sintético sin respuesta: comprobar «Envío pendiente», navegación y reapertura, una sola solicitud, bloqueo de criterio/campos a enviar aun con `correctionConfirmed`, y edición local permitida sin perder captura. Inyectar concurrencia con guardado y retiro: si gana el retiro antes del despacho, cancelar sin escritura; si el despacho inició o pudo iniciar, esperar a que el resultado se conozca o resuelva antes de retirar. Conservar el historial en ambos casos.
5. Simular reinicio antes y después de marcar despacho, pérdida de respuesta, éxito remoto con fallo al persistir y respuesta con ID de negocio distinto. Las fases potencialmente despachadas quedan inciertas, sin segundo despacho ni desbloqueo; no afirmar éxito ni fracaso. Probar éxito confiable, evidencia por campos y protección SEG-01; probar no aplicación demostrada sin eliminar confirmaciones anteriores.
6. Con una guardia cerrada y sin confirmaciones previas verificar ausencia solo si es autoritativa. Activar capacidad o importar confirmaciones en carrera con lecturas/guardados; exigir proveedor confiable y fallo cerrado ante estado desconocido. Verificar que ningún proveedor sintético sea registrable como evidencia productiva.
7. Para dos asignaciones con el mismo negocio y propiedad, probar exclusión y bloqueo cuando una queda incierta; no confundir evidencias. Para grupo, una selección envía únicamente filas autorizadas/completas, respeta valores individuales y registra cada resultado; ejecutar con SEG-03 cuando esté disponible.
8. Probar estados e iconos por teclado, foco y lector de pantalla, etiquetas y tooltips, sin depender solo de color, con móvil/tableta/escritorio. El refresco no debe borrar texto no guardado. Medir SC-006 con al menos cinco personas y registrar resultados.
9. Antes de activar un ambiente, revisar cuenta, origen del actor, protección de datos, permisos, condición de negocio/fusión y protocolo de retiro/despacho, y política para desactivar o drenar despachos ya iniciados. No se garantiza revertir un efecto externo ya iniciado. Comprobar que las propiedades vinculadas faltantes o incompatibles producen un error visible al enviar.
10. Con valores sintéticos de selección múltiple, verificar que se agregan opciones ausentes sin eliminar otras, que una opción existente no produce una escritura de esa propiedad y que otras propiedades sí pueden actualizarse. Simular cambios concurrentes externos y comprobar que no se pierden opciones. Para selección única, texto y número cuando sea admitido, verificar reemplazo exacto. Probar el rechazo de permisos como fallo con resultado local conservado. Si todas las opciones ya existen y no hay otros cambios, verificar ausencia de escritura y check «Ya estaba en HubSpot», sin fabricar confirmación de envío. Omitir campos opcionales vacíos sin borrar sus valores remotos; comprobar `0` y `false` explícitos como presentes.
11. **Pendiente parcial:** probar por separado las lecturas generales de estudiantes y de resultados, y la coordinación del proveedor confiable al activar/importar capacidad conforme a T023/T025. En la validación SQL anterior se cubrieron la fila ausente, preservación de `State=3`, idempotencia y concurrencia del singleton, pero no todos los estados `0`–`3` ni la lectura de evidencia de una activación previa.
