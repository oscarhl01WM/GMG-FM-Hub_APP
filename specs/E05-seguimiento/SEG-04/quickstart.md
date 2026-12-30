# Guía de validación: SEG-04

**Estado**: se han ejecutado pruebas unitarias sintéticas y comprobaciones autorizadas en el ambiente local; quedan pendientes las validaciones SQL y de ambiente indicadas abajo. Las pruebas automatizadas usan datos sintéticos y dobles de HubSpot que no puedan registrarse como proveedores productivos. No modificar ambientes compartidos ni crear nuevas suites de integración/E2E sin aprobación institucional.

## Activación del envío individual

El código usa el `StudentRecord.HubspotDealId` almacenado para identificar el negocio y reutiliza `HubSpot:ServiceKey` y `HubSpot:PipelineId`. Los scripts incrementales `020-seg01-inicializacion-capacidad.sql` y `021-seg-04-envios.sql` deben aplicarse en orden dentro del procedimiento de despliegue correspondiente; no se aplicaron durante las pruebas unitarias.

El envío permanece deshabilitado si faltan `HubSpot:ActivitySend:Enabled = true` o `HubSpot:ActivitySend:HistoryVerified = true`. No se requiere activación ni aprobación de versiones por tipo: el envío usa las propiedades vinculadas existentes y verifica sus metadatos actuales en HubSpot. Si falta una propiedad, cambió su tipo o una opción ya no es válida, se muestra un error. Estos valores son por ambiente y deben ser coherentes entre instancias.

Para desactivar nuevos despachos, poner `Enabled = false`; mantener `HistoryVerified` mientras existan evidencias y no presumir cancelada una llamada ya iniciada. La configuración y los valores capturados por la asignación se validan antes de despachar; no se crean propiedades ni opciones en HubSpot.

`HistoryVerified` es una declaración operativa, no una comprobación automática: solo establecerla después de verificar, con las fuentes autoritativas, el historial previo y cualquier vía de envío o importación. Antes de habilitar también deben verificarse la política de retención de valores congelados, la identidad ante fusiones de HubSpot, los permisos reales y el procedimiento para resolver `unknown`. Coordinar el reemplazo de lectores antiguos y probar migraciones y carreras en una base SQL descartable autorizada. La habilitación y cualquier prueba que escriba en HubSpot requieren el procedimiento y ambiente autorizado de la Fundación.

El lector de evidencia exige `HistoryVerified = true` incluso cuando la capacidad está en `State = 1`; la inicialización de la fila no demuestra que no haya confirmaciones anteriores. Sin esa verificación, la lectura y edición de resultados fallan cerradas y el seguimiento no presenta una ausencia como confirmada. La lista general de estudiantes se valida por separado. Si el origen de la propiedad principal no puede verificarse, no se ofrece el envío; si otras propiedades remotas cambiaron o dejaron de existir, se informa al intentar enviarlas.

## Resultados de verificación de la implementación individual

- Backend: 1.274 pruebas unitarias aprobadas y 21 omitidas por el entorno; se usó una configuración de compilación separada para no detener la API durante las pruebas. La regresión SQL sobre historial y origen principal se probó por separado con una transacción local revertida.
- Frontend: 77 suites y 492 pruebas aprobadas; `tsc --noEmit` y lint finalizaron correctamente.
- EF confirmó que el snapshot coincide con el modelo. Los scripts `020` y `021` se aplicaron en orden a la base local `HubFM` de `.\SQLEXPRESS` y se ejecutaron una segunda vez sin errores; el singleton existente conservó `State = 1`. La prueba de carreras sigue pendiente.
- En el ambiente local autorizado se registraron dos envíos confirmados y se verificó posteriormente en lectura que sus valores coincidían con HubSpot. Permanecen pendientes las pruebas SQL de migración en una base descartable y de carreras, la validación funcional más amplia, la resolución operativa de resultados inciertos y la prueba de accesibilidad con personas.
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
11. En bases SQL descartables autorizadas, aplicar por separado la migración nueva y su script equivalente: con la tabla de capacidad vacía, verificar que se crea solo `Id = 1, State = 1`; repetir y comprobar que no se duplica. Probar que las filas existentes con estados `0`, `1`, `2` y `3` no cambian. Verificar la lectura de estudiantes y la apertura de resultados de una actividad, registrando por separado los resultados: el código actual consulta la capacidad directamente para resultados, no para el listado general de estudiantes. Comprobar también que al habilitar SEG-04 el proveedor confiable mantiene la evidencia previa y no utiliza una fila recreada para negar confirmaciones reales.
