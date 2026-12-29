# Guía de validación: caché de estudiantes

Esta guía conserva los escenarios previstos y los resultados sintéticos de implementación. La constitución mantiene pendiente la elección de herramientas de integración y E2E; las comprobaciones son unitarias y funcionales manuales, sin introducir una suite nueva ni conectarse a HubSpot real.

## Preparación

1. Revisar [plan.md](plan.md), [modelo](data-model.md) y [contrato](contracts/api.md). Confirmar que los tres repositorios tengan ramas coordinadas; al comenzar cambios de esquema crear `OH_HUB-01_Cache` desde `main` en `../GMG-FM-HubDatabase_DB/`, sin alterar trabajo ajeno.
2. Usar únicamente datos sintéticos y dobles de HubSpot, o una cuenta y datos reales explícitamente autorizados. No agregar claves, correos reales, cédulas ni contraseñas al repositorio, argumentos o registros.
3. Preparar un SQL local de pruebas aislado. Generar la migración EF, su designer y snapshot y un nuevo script SQL idempotente en el repositorio de BD, conforme a su README. Revisar su equivalencia y aplicarlos solo a la base local aislada o a un ambiente explícitamente autorizado; nunca modificar migraciones o scripts ya aplicados en ambientes compartidos.
4. Configurar fuera del repositorio el pipeline y credenciales autorizadas de HubSpot, la conexión SQL y el origen permitido. La provisión y rotación definitivas son pendientes de TI. El temporizador de la caché se ejecuta en la API y no requiere cambios en el worker.
5. Para validaciones deterministas, controlar el reloj y el origen con dobles; no esperar ocho o 24 horas reales. Dejar la concurrencia y el ritmo con límites conservadores configurables y verificar el presupuesto de la cuenta junto con sus demás integraciones.

## Comandos de pruebas unitarias y construcción

### Revisión inicial de la migración

Se generó `20261228230425_Hub01StudentCache` con EF Core 10.0.16 y el script incremental idempotente `011-hub-01-cache.sql`, desde `Rut02Routes`. La inspección estática confirmó que ambos contienen `AssociationGeneration`, las seis tablas nuevas, sus claves foráneas, los cinco índices y la restricción de intervalo de 1 a 8 horas. El SQL comprueba e incorpora el mismo ID en `__EFMigrationsHistory`.

La migración posterior `Hub01StudentCacheProgress` y `012-hub-01-cache-progreso.sql` agregan únicamente `LastProcessedTargetId` a la ejecución de caché. Se entregan después de 011 para conservar el avance confirmado al recuperar un barrido; ambos scripts deben revisarse y aplicarse en orden.

En SQL Server Express local se creó una base temporal aislada y se aplicaron por separado los scripts históricos de migración 001 y 003–010 con `QUOTED_IDENTIFIER ON`; después se aplicaron en orden los scripts 011 y 012, y se repitió la aplicación de ambos. Se comprobaron las seis tablas, las entradas de historial y las columnas de generación y avance; la base temporal se eliminó al finalizar. Un script acumulado generado desde `0` falló al compilar una referencia a `DefaultCriteria` de una migración histórica; por ello esta prueba utilizó los scripts incrementales existentes en orden. No se modificaron migraciones históricas ni bases compartidas.

Una segunda base temporal aislada permitió comprobar, con un ejecutable temporal y datos sintéticos, la exclusión entre titulares de lease, la primera oportunidad programada, la publicación de un perfil y la invalidación de lecturas y publicaciones al cambiar el contacto A→B→A. Se eliminó la base después de la prueba. Esta comprobación no cubre concurrencia bajo carga ni sustituye los escenarios funcionales posteriores.

La prueba SQL versionada también confirma un lote, simula el vencimiento del lease y comprueba que el nuevo titular reanuda después del último objetivo confirmado conservando los conteos. La publicación de una resolución de propietario se comprueba dos veces para detectar conteos duplicados.

También se comprobó la publicación condicionada de propietario, el rechazo de un correo anterior, la pausa `Retry-After` entre instancias y la retención del último contacto exitoso tras un fallo simulado. La API arrancó con una base temporal vacía: respondió `401` a una solicitud anónima y completó un barrido sin objetivos ni acceso CRM. En una prueba local de 100 perfiles sintéticos y 100 lecturas, `StudentCacheService` registró p50 de 2,69 ms y p95 de 4,58 ms; una repetición registró 3,98 ms y 5,22 ms. En esa repetición, 100 consultas al directorio completo con autorización local de SuperAdmin registraron p50 de 5,72 ms, p95 de 6,94 ms y tres consultas SQL por lectura. No hubo llamadas al CRM simulado durante las lecturas. La medición no incluye HTTP, validación de sesión, cartera de Coordinación, CPU, memoria ni concurrencia; no establece umbrales de producción ni sustituye CACHE-D03. Todas las bases temporales se eliminaron.

Una repetición posterior del mismo escenario incluyó además 100 lecturas de ficha con autorización local: el directorio registró p50 de 3,91 ms y p95 de 6,10 ms, y la ficha p50 de 1,24 ms y p95 de 2,00 ms; ambos promediaron tres consultas SQL por lectura y ninguna llamada al CRM simulado. Se mantienen las mismas limitaciones de cobertura y de representatividad.

Las pruebas SQL versionadas usan la variable `HUB_CACHE_TEST_CONNECTION` únicamente para una base temporal aislada cuyo nombre cumple `HubCacheTest_<guid>`. Sin esa variable se omiten esas pruebas; nunca configurarla con la base de la aplicación. El resto de la suite no necesita conexión SQL.

Desde `../GMG-FM-BackEndHub_APP/backend/`:

```powershell
dotnet restore Hub.sln
dotnet build Hub.sln --no-restore -m:1
dotnet test Hub.sln --no-restore -m:1
```

Desde `frontend/`:

```powershell
npm ci
npm run lint
npm run test
npm run build
```

Resultado de la implementación: 768 pruebas de backend aprobadas, sin omisiones, con las pruebas SQL versionadas conectadas a una base temporal aislada; 264 pruebas de frontend aprobadas, además de `npm run lint` y `npm run build`. Se ejecutó backend en configuración Release con dependencias ya restauradas (`--no-restore`); para frontend se utilizaron las dependencias ya instaladas. `dotnet ef migrations has-pending-model-changes` confirmó que el modelo coincide con la última migración. Durante esas pruebas no se aplicaron los scripts a la base de la aplicación. Posteriormente, con autorización expresa para el arranque local, se aplicaron 011 y 012 a `HubFM` en `.\SQLEXPRESS`; la primera ejecución registró 12 objetivos procesados, 12 exitosos y ninguno fallido.

Las pruebas deben cubrir lógica nueva y casos relevantes, incluidos cancelación, errores y límites, con dobles para reloj, HubSpot y persistencia. El éxito de pruebas unitarias no demuestra programación real, SQL compartido ni conectividad institucional.

## Escenarios funcionales manuales con datos sintéticos

| Caso | Acción | Resultado esperado |
|------|--------|--------------------|
| Caché vigente | Completar una actualización y consultar lista y ficha 100 veces, con filtros y permisos. | Mismos resultados funcionales de HUB-02, sin lecturas repetidas de los registros CRM utilizados. |
| Frecuencia | Simular 24 horas de reloj con la API activa y su temporizador interno. | Tres oportunidades separadas por ocho horas, una ejecución equivalente activa como máximo; cada oportunidad puede finalizar con éxito o fallo. |
| Refresco normal | Cambiar datos remotos y simular que pasaron ocho horas; consultar mientras se actualizan. | Se muestra el último dato inmediatamente sin advertencia; después aparece el nuevo valor. |
| Falla y 24 horas | Simular indisponibilidad de HubSpot antes y después de 24 horas desde el último éxito. | Se siguen mostrando los valores; solo al superar 24 horas aparece el aviso accesible. La edad se mide desde el último éxito por componente. |
| Primera carga | Iniciar sin caché y mantener la primera lectura pendiente. | Lista muestra «Cargando estudiantes…», sin advertencia; los sondeos no crean trabajos duplicados. Si termina con fallo, ver el caso siguiente. |
| Coordinador de sesión sin caché | Solicitar la lista con Coordinación cuando su propietario aún se está resolviendo; repetir con propietario ausente, ambiguo o fallo terminal. | Devuelve `202` durante la carga; devuelve `503` si termina sin una coordinación resoluble. No devuelve `404` por falta de caché ni selecciona un propietario arbitrario. |
| Búsqueda negativa de propietario | Simular una respuesta completa sin coincidencias y otra ambigua; repetir solicitudes dentro de ocho horas, avanzar el reloj y cambiar el correo de la cuenta. | No se repite la consulta CRM durante la vigencia; al vencer se programa una sola reevaluación. Al cambiar el correo se invalida el resultado y no se publica uno anterior. Las fallas y `429` no se guardan como ausencia y respetan espera y reintentos acotados. |
| Lista parcial | Simular fallo terminal en algunas identidades sin valor previo, manteniendo otras disponibles. | Se muestran registros autorizados disponibles y aviso de lista, filtros y totales parciales; no se revelan identidades no autorizadas. Si no hay ninguno utilizable, se informa indisponibilidad. |
| Ficha vacía | Solicitar una identidad sin perfil válido o con carga fallida. | Mensaje de indisponibilidad y reintento; no se devuelve `404` por una caché vacía. |
| Campo vacío | Devolver de CRM una propiedad solicitada como nula en una lectura completa. | El campo aparece como «No disponible» sin convertir el registro en fallo. |
| Contacto cambia | Consultar mientras una sincronización cambia contacto A→B y luego B→A. | Nunca se publican o muestran datos de la generación anterior, aunque un refresco viejo termine después; relaciones locales conservadas. |
| Negocios de un contacto | Preparar dos negocios con el mismo contacto. | Se mantienen identidades, campos de negocio, filtros y rutas independientes. |
| Propietario y permisos | Construir el contexto de una mutación con propietario activo, inactivo, ambiguo, estado de negocio desconocido y fallo prolongado; desactivar también una cuenta local. | El contexto se construye desde caché; se usan datos antiguos y aviso de >24 h según política. No se concede cartera propia por propietario desconocido/ambiguo, ni se autoriza mutación con estado de negocio desconocido. La cuenta local y permisos se revalidan en cada solicitud. No se necesita un endpoint de edición nuevo. |
| Exclusiones | Inventariar referencias a HubSpot en todo `../GMG-FM-BackEndHub_APP/backend/src/`; consultar metadata de propiedades y sincronizar actividades/tipos; consultar además el valor de negocio ligado a una actividad. | Cada consumidor ordinario de valores de contacto/negocio usa caché; metadata y sincronizaciones mantienen su flujo; los accesos directos quedan clasificados como refrescos, sincronizaciones o solicitudes explícitas autorizadas. |
| Ejecuciones y reinicio | Generar solicitudes y vencimientos simultáneos; detener la API durante una oportunidad, reiniciar y simular lease vencido. | Trabajo equivalente coalescido, como máximo una recuperación atrasada y rechazo de escrituras de generaciones antiguas; no se bloquea una transacción durante HubSpot. |
| Resultado operativo | Simular ejecución exitosa, parcial, fallida antes de procesar, sin objetivos e interrumpida con recuperación. | Se registra inicio, cierre, estado y conteos correctos; los no procesados no se cuentan, la recuperación no duplica resultados y no se guardan datos personales ni credenciales en eventos. |
| Límite de HubSpot | Simular `429`, `Retry-After`, fallas transitorias y error permanente. | Ritmo y reintentos acotados; no se marca éxito ni se altera la última fecha válida al fallar. |
| Parcialidad y objetos ausentes | Simular un ID ausente de un lote, un archivado confirmado y una respuesta incompleta. | Verificación acotada; ninguna lectura incompleta causa exclusión o eliminación inferida. |
| Lectura directa explícita | Usar la operación autorizada con SuperAdmin; repetir con Coordinación y simular fallo del origen. | Solo la solicitud autorizada lee directamente; falla sin sustituir silenciosamente por caché y respeta los límites globales. |
| Aviso localizado | Simular un fallo de un dato antiguo de un estudiante entre varios. | Aviso solo para resultados afectados y datos autorizados; no se declara caída global por un único fallo. |
| Accesibilidad | Navegar lista y ficha por teclado, usar lector de pantalla y revisar móvil. | Estados de carga y avisos son comprensibles y no aparecen avisos por el refresco normal. |

## Validación operativa posterior

- Confirmar que el servicio alojado en la API programe tres oportunidades diarias, comparta la coordinación entre instancias y recupere una oportunidad vencida tras reinicios. Si la API está detenida, no puede realizar refrescos durante ese período.
- Confirmar con TI que el alojamiento mantenga la API activa durante el horario requerido. El endpoint de sincronización de identidad sigue limitado a Development y no es el programador de esta caché.
- Acordar con TI y el responsable, antes de habilitar datos reales, el volumen sintético representativo, la concurrencia, la cuota compartida de HubSpot y los umbrales aceptables de latencia, consultas y carga SQL, CPU y memoria (CACHE-D03). No inferir cifras desde ejemplos.
- Medir con ese mismo perfil la línea base y el resultado: latencia de lista/ficha con percentiles, consultas SQL por lista y por autorización, duración, número de solicitudes y tasa de `429` de HubSpot, CPU y memoria. Registrar resultados y comparar con los umbrales; si se exceden, optimizar y repetir la medición antes de habilitar datos reales. Si se agrupa la consulta de autorización, conservar controles por registro, auditoría de denegaciones y revocación entre solicitudes.
- Revisar logs, respuestas y almacenamiento: no deben contener secretos ni datos personales innecesarios en eventos. La retención y protección definitiva de PII, disponibilidad del alojamiento y validación de datos reales requieren confirmación institucional.
