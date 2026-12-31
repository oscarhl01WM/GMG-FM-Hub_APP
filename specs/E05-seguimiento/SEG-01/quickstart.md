# Guía de validación: SEG-01 y SEG-02

Esta guía distingue la evidencia ejecutada de los escenarios y validaciones todavía pendientes. Usar exclusivamente datos sintéticos y entornos autorizados. No crear suites nuevas de integración o E2E mientras la estrategia institucional esté pendiente. La sincronización de resultados real pertenece a SEG-04.


## Avance de implementación local (2026-12-29)

- La línea base del backend se ejecutó en `artifacts/seg01`: 997 pruebas aprobadas y 2 omitidas. La salida aislada evita interferir con la API que ya estaba ejecutándose.
- En la última ejecución focalizada de `Hub.UnitTests/ActivityResults` pasaron 82 pruebas, sin fallos. Cubren snapshots, evaluación, estados de sincronización sintéticos, versiones y autorización aislada; no acreditan concurrencia real en SQL Server.
- Las dos pruebas del componente `result-evaluation.test.tsx` pasan y el linter de ese componente también. El componente se conectó posteriormente a la ficha y a la evaluación del servidor.
- EF generó las migraciones `Seg01Seg02ActivityResults` y `Seg01ClosedSyncCapability` y los scripts incrementales `018-seg-01-seg-02-resultados.sql` y `019-seg-01-capacidad-sincronizacion.sql`, después de `017-rut-05-retiros.sql`. Se revisó su equivalencia; en la base local `HubFM` se aplicaron las migraciones EF, como se indica más abajo. Falta verificar la aplicación idempotente de ambos scripts y las carreras en SQL descartable autorizado.
- La tabla de capacidad de sincronización se crea sin una declaración de ausencia; sin una verificación institucional y un estado autoritativo, la lectura falla cerrada. La activación de SEG-04 o importación futura debe coordinarse con el mismo bloqueo y reemplazar la guardia por un proveedor confiable. No se han ejecutado envíos reales.

## Verificación local posterior

- Backend: `dotnet test Hub.sln --artifacts-path artifacts/seg01 --no-restore --verbosity quiet` compiló y ejecutó la solución: **1.077 aprobadas y 2 omitidas**; después se agregaron dos pruebas focalizadas y la ejecución de resultados pasó 82 casos. La salida aislada evita los archivos ocupados por la API que ya estaba activa.
- Frontend: `npm run lint` pasó y `npm run test` ejecutó **63 suites y 361 pruebas**, todas aprobadas. Las dependencias ya estaban instaladas; no se ejecutó `npm ci` para no modificar las dependencias del servidor activo.
- `npm run build` pasó en una copia de validación sin archivos `.env`, con dependencias enlazadas y `turbopack.root` ajustado solo en esa copia. Se generaron las 20 páginas; no se detuvo ni se modificó la salida del servidor Next.js activo.
- `dotnet ef migrations has-pending-model-changes` informó que el modelo coincide con el snapshot. Las migraciones `Seg01Seg02ActivityResults` y `Seg01ClosedSyncCapability` corresponden a los scripts incrementales `018-seg-01-seg-02-resultados.sql` y `019-seg-01-capacidad-sincronizacion.sql`, por tablas, restricciones e índices. Las migraciones EF se aplicaron en `HubFM` local; la ejecución idempotente de ambos scripts y las carreras de escritura, retiro, cobertura, sesión y cambio de capacidad siguen sin verificar en SQL descartable autorizado.
- La migración crea la guardia sin declarar ausencia. En una instalación sin verificación autoritativa y estado confiable, abrir o guardar un resultado devuelve indisponibilidad; no se han fabricado ni enviado confirmaciones. Para `HubFM` local se recibió después la confirmación del responsable y se configuró el estado cerrado. SEG-04 debe coordinar la activación con el mismo bloqueo y proporcionar evidencia confiable.
- Las pruebas focalizadas `PartialResultServiceTests` (3 casos) y `partial-result.test.tsx` (2 casos) pasaron; la suite completa incluye también evaluación, corrección, historial y controladores. La cobertura aislada adicional de lectura y guardado de T024 sigue pendiente.
- Pendientes: pruebas aisladas adicionales de concurrencia y de lectura/guardado, validación manual con teclado y lector de pantalla, recorrido SC-006 con al menos cinco personas, reglas P-07 no acordadas y validación institucional de datos y operación. No se afirma que esas comprobaciones se hayan ejecutado.

## Aplicación local de migraciones

A solicitud del responsable se aplicaron en `HubFM` de `.\SQLEXPRESS` las migraciones pendientes `Rut03AssignmentPersistence`, `Rut03DurableWorkflow`, `Rut03RouteSelections`, `Rut03PreviewOmissions`, `Seg01Seg02ActivityResults` y `Seg01ClosedSyncCapability`. Se verificó su presencia en `__EFMigrationsHistory`; las tablas nuevas de asignación, resultado y guardia estaban vacías al comprobarlas. Esta aplicación local no sustituye la prueba de carreras ni la verificación de idempotencia en una base descartable autorizada.

La API se reconstruyó y quedó disponible en `https://localhost:7200`; el frontend se reconstruyó y quedó disponible en `https://localhost:3000`. El certificado local existente se verificó y se reutilizó. En la reconstrucción posterior solicitada por el responsable también pasaron `dotnet build Hub.sln --no-restore -m:1` y `npm run build` en las carpetas habituales. El responsable confirmó que esta instalación local no tiene otra vía activa de envío de resultados ni confirmaciones previas importadas. Tras comprobar que no existían resultados ni revisiones, se configuró en `ACTIVITY_SYNC_CAPABILITY` el estado `ClosedWithoutConfirmations` (`Id=1`, `State=1`), para permitir el guardado local. Esta confirmación se limita a la instalación local. No se envió información de resultados a HubSpot.
## Prerrequisitos

- Aplicar SEG-P01 y SEG-P02 ya resueltos, incluido el acceso de Super admin y Coordinación de la cartera propia o bajo cobertura vigente al historial; acordar P-07 para los campos y rangos que aún no tengan reglas aprobadas.
- Proveedores de autenticación, permisos, caché, configuración TIP-02 y asignaciones RUT-03 disponibles; preparar negocios activos, históricos y cartera propia, ajena, cobertura y permiso transversal con identidades sintéticas.
- Coordinar la migración EF, diseñador, snapshot y SQL idempotente incremental en `../GMG-FM-HubDatabase_DB/`; usar base SQL descartable autorizada y no aplicar a bases compartidas sin procedimiento institucional.
- No suministrar credenciales ni datos CRM reales. La confirmación SEG-04 en las pruebas es únicamente un proveedor sintético inyectado, inaccesible en producción.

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

Revisar equivalencia de la migración y del script según `../GMG-FM-HubDatabase_DB/README.md`; ejecución idempotente y carreras solo en entorno SQL sintético autorizado. La ejecución de estos comandos no certifica aceptación ni integración real.

## Escenarios

1. En una ficha con asignaciones de ruta y directas, abrir cada actividad por ID y comprobar que aparece en una página independiente. Capturar parcialmente, guardar y verificar la confirmación y la actualización en esa misma página. Cerrar debe regresar a la ficha; reabrir y comprobar identidad y valores.
   Abrir también el historial de una asignación activa y una retirada; comprobar que aparece en una página independiente, pertenece al estudiante indicado y que «Cerrar» vuelve a la ficha.
2. Ensayar notas 0, 100, iguales al mínimo y dos decimales; rechazar fuera de rango o más precisión sin sustituir el valor confirmado. Probar asistencia positiva, negativa y ausente, y módulos con todos aprobados, uno reprobado y datos incompletos.
3. Con criterio aprobado, dejar vacío un campo marcado como requerido para captura, tanto local como vinculado: impide completar y el futuro envío, con motivo visible y guardado local posible. Comprobar que texto vacío o solo con espacios y selección múltiple vacía no satisfacen un campo requerido; `0` y `false` explícitos sí, sin modificar texto almacenado. Rellenarlo y comprobar completitud. Verificar que se usa la marca del snapshot existente sin crear otra marca para envío ni alterar configuraciones históricas.
4. Con datos completos, comprobar el diálogo de tres botones: envío identificado como predeterminado y deshabilitado, guardado local y cancelar. Verificar el aviso, la cancelación y que el guardado local confirma y actualiza el estado en la misma página. No existe llamada a HubSpot ni cola ni marca de sincronizado. Con datos incompletos, guardar solo local.
5. Con confirmación sintética de SEG-04, verificar campos de aprobación y campos efectivamente enviados bloqueados, campos exclusivamente locales editables y advertencia al pulsar «Corregir». Guardar corrección protegida, recalcular completitud y bloquear otra vez; no mostrar estado de corrección pendiente ni reenviar. Mostrar «Último envío confirmado» después de corregir, con fecha solo si la evidencia la contiene; no presentar los valores actuales como verificados.
6. Probar Super admin, cartera propia, ajena, cobertura vigente/vencida, permiso transversal y negocio histórico. Revalidar también en llamadas directas: las denegaciones no cambian datos. Comprobar que Super admin consulta notas anteriores y Coordinación consulta las de sus propios estudiantes o de una cartera bajo cobertura vigente. Denegar el acceso por cobertura vencida o revocada y el acceso a otra cartera por permiso transversal por sí solo; denegar cuando no pueda establecerse la autorización. Revalidar sesión, pertenencia y cobertura también en solicitudes directas; permitir consulta histórica de negocios de la cartera propia conforme a los permisos de lectura.
7. Dos primeras escrituras simultáneas y dos ediciones con la misma versión: solo una confirma; la otra recibe conflicto. Repetir guardado frente a retiro y revocación de cobertura en ambos órdenes, comprobando unicidad y atomicidad de resultado/revisión/auditoría de seguridad. Probar fallo de persistencia y recuperación sin mostrar éxito falso.
8. Revisar diálogo y avisos por teclado y lector de pantalla, incluido el botón de envío deshabilitado, foco inicial y retorno tras cancelar, Escape, foco tras errores y pantallas móvil/tableta/escritorio; no depender solo del color.
9. Verificar con datos sintéticos que habilitar SEG-04, incorporar confirmaciones previas o desconocer el estado de esas condiciones invalida la declaración de ausencia del proveedor cerrado y bloquea de forma segura cambios que puedan eludir la protección.
10. Realizar la prueba de uso de SC-006 con al menos cinco personas representativas y datos sintéticos; registrar cantidad que completa sin ayuda en cinco minutos, porcentaje y problemas observados. No afirmar cumplimiento sin ejecutar la prueba.

Consultar [contrato de resultados](contracts/resultados.md), [interfaz](contracts/interfaz.md) y [modelo](data-model.md) para detalles y límites.

## Historial unificado de la ficha

La implementación local reúne en la ficha asignaciones de ruta, asignaciones y retiros de actividades y cambios de calificación. Aplicar filtros combinados por evento, actividad, fechas de Costa Rica y responsable; comprobar paginación, limpieza, ausencia de resultados y respuesta de indisponibilidad. Verificar una corrección de nota y de módulo, cero explícito, asignación retirada y reasignada, y revisiones con igual fecha: en estas últimas no se inventa el orden anterior.

En la rama de trabajo pasaron 13 pruebas focalizadas .NET de historial y permisos y la suite frontend completa de 669 pruebas; también pasaron TypeScript y lint frontend. Las pruebas focalizadas usan dobles para las fuentes: faltan comprobar la consulta SQL real con datos sintéticos, los permisos efectivos y la presentación accesible en navegador. La proyección carga el historial del estudiante antes de filtrar y paginar; medir tiempo y memoria con volúmenes representativos. No se modificó el esquema de base de datos.
