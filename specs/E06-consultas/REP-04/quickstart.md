# Guía de validación: REP-04

> **Indicación posterior del responsable:** la consulta y exportación no requieren una instantánea coherente ante cambios concurrentes y permiten bloqueos breves de lectura, sin bloqueos globales. El diseño serializable y las comprobaciones de instantánea global que aparecen abajo son antecedentes, no requisitos actuales; la estrategia de lectura sigue en definición. Se mantienen las verificaciones de acceso habituales.

## Requisitos

- Repositorios hermanos en revisiones coordinadas; consultar [plan](plan.md), [contrato HTTP](contracts/exportacion.md) y [modelo](data-model.md).
- Node >=24 <27 y .NET 10; configuración local autorizada y base SQL descartable si las pruebas la requieren. Sin datos personales reales ni acceso CRM real sin autorización.
- El responsable confirmó los campos ya existentes y descartó una instantánea global. REP-04 conserva los accesos y cálculos existentes; las evidencias ejecutadas se detallan al final de este documento.
- En Windows, usar una terminal en el directorio indicado y las instrucciones de cada repositorio. La estrategia de pruebas de integración/E2E automatizadas no está aprobada: los recorridos siguientes son manuales y no agregan una suite nueva.

## Comandos

Backend, desde `../GMG-FM-BackEndHub_APP/backend/`:

```powershell
dotnet restore Hub.sln
dotnet build Hub.sln --no-restore -m:1
dotnet test Hub.sln
```

Frontend, desde `frontend/`:

```powershell
npm ci
npm run lint
npm run test
npm run build
```

Para revisión manual, ejecutar la API con `dotnet run --project src/Hub.Api` desde backend y `npm run dev` desde frontend, con configuración sintética local autorizada. No registrar credenciales ni datos personales en evidencia.

## Escenarios de aceptación

1. Preparar 27 filas sintéticas autorizadas en cada consulta, con filtros y tamaño de página 25. Exportar desde la primera y segunda página; abrir el XLSX y comparar 27 filas únicas, orden y columnas con el resultado completo. Repetir con tamaño 10 y 50.
2. Agregar y quitar columnas en cada reporte; comprobar valores, encabezados, orden, al menos una columna y que filtros/página se mantienen. Cerrar y abrir la consulta: regresan los valores predeterminados. REP-01 y REP-03 ofrecen campos permitidos del inventario validado; REP-02 no expone información individual.
3. Usar cero, falso, datos ausentes y no disponibles, identificaciones con ceros a la izquierda, textos con `= + - @`, fechas y caracteres especiales. Abrir el libro y verificar valores literales, tipos y representación compuesta de REP-01/REP-03; ninguna celda de texto ejecuta fórmulas o crea hipervínculos.
4. Preparar un resultado parcial detectable solo fuera de la primera página: al exportar debe aparecer aviso antes de descargar. Cancelar no descarga; continuar produce todas las filas disponibles autorizadas. Probar también cero confirmados con parcialidad: libro con encabezados después del aviso. Vacío confirmado deshabilita exportación.
5. Simular 202, 400, 401/403, referencias 409, 422, 503, cancelación y falla de generación; verificar mensaje, ausencia de archivo truncado y conservación del estado de vista. Repetir con permiso revocado o cambio de fuente durante captura, y con permiso revocado mientras se genera el libro: fallar cerrado. Provocar por separado datos parciales válidos y una excepción de recuperación de resultados de REP-03: solo la parcialidad válida permite continuar tras aviso.
6. Con dos negocios de un contacto y actividades múltiples, asegurar que no se fusionan filas. En agregado, verificar ceros de filas elegibles y ausencia de nombres o resultados individuales. Consultas y exportaciones no modifican negocio o CRM.
7. Revisar teclado, foco, lector de pantalla, etiquetas y aviso en escritorio y móvil. Agregar/quitar columnas y cambiar zoom: contenedor ocupa ancho disponible; el desplazamiento horizontal pertenece a la tabla.
8. Verificar de forma sintética el corte de 1.048.575 filas por hoja mediante prueba del planificador de hojas sin reservar un millón de celdas; comprobar encabezados, continuidad y orden. Comprobar rechazo de una celda fuera del límite sin archivo. Medir memoria y tiempos con volúmenes acordados y concurrencia representativa, documentando condiciones y resultados.

9. Realizar una prueba de uso con al menos 10 participantes: pedir a cada persona seleccionar una columna y exportar el resultado completo por primera vez; registrar tiempos, éxitos y condiciones. SC-005 pasa si al menos 9 de cada 10 participantes lo completan en menos de dos minutos; si no se realiza, registrar el criterio como pendiente.

No se debe marcar como aprobada una puerta institucional o técnica solo por haber ejecutado pruebas sintéticas.

## Evidencia parcial de implementación

- 2026-12-30: `dotnet test tests/Hub.UnitTests/Hub.UnitTests.csproj -c Release --no-restore --filter ...` para catálogo, valores, lectura de caché y rechazo seguro de captura: 12/12. El proveedor de prueba no demuestra coherencia SQL ni orden de bloqueo.
- 2026-12-30: `dotnet test tests/Hub.UnitTests/Hub.UnitTests.csproj -c Release --no-build --no-restore --filter "FullyQualifiedName~Hub.UnitTests.Students.StudentCache"`: 86/86.
- La configuración Debug estaba bloqueada por una instancia local de `Hub.Api`; se usó Release sin detenerla. REP04-CONS-01 sigue pendiente.
- 2026-12-30: `dotnet test Hub.sln -c Release --no-restore`: 1.505 aprobadas, 38 omitidas por falta de configuración SQL sintética; antes de las últimas dos pruebas de captura. Pruebas posteriores de captura: 8/8. Los dobles no prueban aislamiento SQL real.
- La fuente `SqlRouteProgressSource` rechaza transacciones externas y adquiere bloqueos de actor/negocio; antes de integrar REP-01 debe acordarse y validarse el orden conjunto de bloqueos. La escritura de auditoría de denegaciones usa el mismo contexto y debe conservarse aun si se revierte la captura. REP04-CONS-01 sigue bloqueada.
- 2026-12-30: por indicación del responsable se verificó la conexión a `HubFM` en `.\SQLEXPRESS`. Una comprobación manual con identidades, asignación y resultado sintéticos dentro de la transacción de `ReportReadSnapshot` ejercitó `SqlRouteProgressSource.ReadForSnapshotAsync` y `StudentActivityResultsValuesSource.ReadAsync`; se forzó la reversión y se comprobó por claves sintéticas la ausencia posterior de cuenta, estudiante y asignación. Se usaron dobles de sesión, guardia y evidencia; no valida revocación real, auditoría durable ni concurrencia con escritores. Las pruebas SQL que alteran estado global siguen omitidas.
- 2026-12-30: pruebas de selector de columnas: 6/6; pantallas de consultas existentes: 13/13; `npm run lint` sin errores. El selector aún no está conectado y no se ha validado visualmente.
- 2026-12-30: selector conectado a las columnas actuales de las tres consultas; pruebas de selección y redimensionamiento 10/10, pruebas de semántica y selector 10/10, tipado `npx tsc --noEmit --incremental false` y lint sin errores. Continúan pendientes catálogo de campos adicionales, exportación y revisión visual manual.
- 2026-12-30: generador XLSX independiente: 10/10 pruebas con 27 filas, selección, texto literal, celdas compuestas, tipos y límites. Todavía no está conectado a las consultas y no demuestra el volumen operativo máximo.
- 2026-12-30: cliente y control de exportación independientes: 13/13 pruebas; cubren aviso previo, selección congelada, cancelación, foco, errores y liberación de recursos. No están conectados a las consultas ni hay endpoint de exportación habilitado.

- 2026-12-30: servicio de exportación desacoplado y generador XLSX: 15/15 pruebas, incluidas 27 filas y revocación de permisos después de generar. El servicio usa dobles, no cuenta con fuente ni proveedor de bloqueos SQL integrados y no habilita un endpoint.
- 2026-12-30: `dotnet test Hub.sln -c Release --no-restore`: 1.531 aprobadas y 38 omitidas. Las pruebas omitidas requieren configuración SQL de prueba aislada y algunas modifican estado global, por lo que no se ejecutaron contra HubFM.
- 2026-12-30: `npm run test`: 97 suites y 643 pruebas aprobadas.
- Pruebas de accesibilidad del control independiente: 4/4; nombres, descripción, foco y teclado en los tres reportes. El control aún no está conectado a las pantallas.

- Lecturas completas desacopladas de los tres servicios: las pruebas verificaron 27 filas, filtros, orden, ceros y parcialidad fuera de la página. Las excepciones de indicadores y resultados se propagan al preparar exportación; la vista paginada conserva su comportamiento. Los métodos aún no están conectados al endpoint.
- Consulta agregada sin transacción serializable global: pruebas de consulta y escenarios 8/8. La suite backend previa a la última prueba adicional registró 1.537 aprobadas y 38 omitidas; las seis pruebas de exportación/parcialidad posteriores pasaron. Las guardias de las consultas individuales siguen pendientes de adaptación.
- Verificación final posterior: `dotnet test Hub.sln -c Release --no-build --no-restore`: 1.538 aprobadas y 38 omitidas; `npm run lint` sin errores. El binario de pruebas fue compilado por la ejecución dirigida inmediatamente anterior.

- La fuente desacoplada de exportación reutiliza las consultas y aplica el conjunto de negocios autorizado; la proyección XLSX conserva orden de columnas, ceros, estados y valores compuestos. Se probó la proyección de las tres tablas y una fuente agregada con 27 filas. El endpoint y el botón siguen sin conectar.
- Suite completa backend después de este avance: `dotnet test Hub.sln -c Release --no-restore`: 1.544 aprobadas, 38 omitidas.

- Tras la confirmación del responsable, los campos existentes de identidad, estudiante y negocio se añadieron como columnas opcionales en REP-01 y REP-03; se mantienen las columnas predeterminadas. La descarga XLSX continúa sin conexión a la interfaz.
- Verificación posterior a las columnas adicionales: `dotnet test Hub.sln -c Release --no-restore` 1.548 aprobadas, 38 omitidas; `npm run test` 98 suites y 647 pruebas aprobadas; `npm run lint` y `npx tsc --noEmit --incremental false` sin errores. La descarga Excel sigue pendiente de conexión.
- Fuente desacoplada de Excel: pruebas con 27 filas para cada una de las tres consultas, comprobando además el conjunto autorizado y la selección de columnas: 3/3. La descarga todavía no está conectada.

## Estado de integración posterior

El coordinador añadido durante el diseño anterior fue retirado por indicación del responsable. Las tres consultas incorporan el mismo botón de exportación, que llama al controlador compartido y usa los filtros y columnas visibles. La preparación usa las consultas existentes antes de paginar; avance y resultados se leen en lotes de hasta 25.

- Pruebas de flujo con sesión, selección y generación XLSX: 3/3, con 27 filas para cada reporte. Pruebas de la interfaz del botón: 3/3.
- `dotnet test Hub.sln -c Release --no-restore`: 1.566 aprobadas, 38 omitidas. `npm run test`: 98 suites, 647 pruebas aprobadas; posteriormente se ajustaron dos referencias de estado y las tres pruebas de pantalla afectadas pasaron. `npm run lint` y `npx tsc --noEmit --incremental false`: sin errores.
- No se realizó una comprobación visual del navegador: el host de navegador no estaba disponible. Las pruebas de flujo utilizan datos sintéticos y dobles de consulta; no equivalen a una prueba interactiva de la API con la base local.
- `npm run build` completó la compilación de producción. La comprobación con registros sintéticos en `HubFM` volvió a ejecutar avance, agregado y resultados dentro de una transacción de prueba y verificó su reversión; utiliza dobles para sesión, guardia y evidencia.
- Pruebas de interfaz desde la segunda página: 3/3; ninguna envía número o tamaño de página al exportador. El flujo de Excel comprobó 27 filas en cada reporte con datos sintéticos.
- Pruebas adicionales de respuesta HTTP y nueva lectura tras aviso parcial: 14/14.
- Verificación final: `dotnet test Hub.sln -c Release --no-build --no-restore` 1.569 aprobadas y 38 omitidas; `npm run test` 647 aprobadas y, tras añadir la prueba de segunda página, 3/3 adicionales; lint, tipos y compilación de producción sin errores. La sesión de reportes se lee sin transacción prolongada y tiene pruebas con estados vigente, vencido y revocado.
- Comprobación manual en `HubFM` con cuenta y sesión sintéticas: el validador de reportes aceptó la sesión vigente, rechazó la revocada mediante lectura ordinaria y se verificó la reversión de ambos registros. No se cambió la configuración de la base.
