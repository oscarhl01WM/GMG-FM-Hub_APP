# Guía de verificación — RUT-04

**Estado**: implementación local verificada el 2026-12-31; [evidencia completa](verificacion.md). Backend 1.583, frontend 637, worker 19 y lanzador HTTPS tres pruebas aprobadas, sin omisiones. Lint/build aprobados y modelo igual al snapshot. Zoom nativo al 200 % pendiente; reflujo a 640 px comprobado. Los resultados de [main](actualizacion-main-2026-12-30.md) se conservan como evidencia histórica separada.

**Verificación posterior a integrar main**: 1685 backend con SQL, 685 frontend, 19 worker y tres HTTPS aprobadas; lint/build y modelo EF sin diferencias. Ver [registro del 2026-12-31](integracion-main-2026-12-31.md). T058/T059 conservan su pendiente de zoom nativo.

## Prerrequisitos

- Frontend y backend en ramas coordinadas `JS_RUT-04_Actividades-complementarias`; preservar cambios. DB como dependencia de lectura del esquema integrado `Rep02CachePeriod`, scripts hasta 022.
- Leer constitución, convenciones, [spec](spec.md), [plan](plan.md), [modelo](data-model.md), [API](contracts/api.md), [protocolo](contracts/integraciones.md) y [frontend AGENTS](../../../frontend/AGENTS.md) antes de escribir código.
- SDK .NET 10, Node `>=24 <27`, paquetes fijados y feed sin credenciales versionadas; conservar NuGet Audit. Consultar guías instaladas de Next. No elegir herramientas nuevas de integración/E2E.
- Datos/cuentas exclusivamente sintéticos y SQL aislado autorizado para carreras. No usar HubSpot ni bases compartidas como fixtures.

## Comandos de comprobación

Desde `../GMG-FM-BackEndHub_APP/backend/`:

```sh
dotnet restore Hub.sln
dotnet build Hub.sln --no-restore -m:1
dotnet test Hub.sln --no-restore
```

Desde `frontend/`:

```sh
npm ci
npm run lint
npm run test
npm run test:dev-https
npm run build
```

Desde `../GMG-FM-BackEndHub_APP/worker/`, ejecutar también restore/build/test de `Hub.SyncWorker.sln`. No repetir pruebas sin cambios o nuevas dudas que lo justifiquen.

Unidades nuevas para motor, revisión transitoria, comparación de propuesta, autorizar/no cambio, escritor, grupo, HTTP y componentes. Regresión de ambos consumidores del staging/selector y de rutas, retiro, snapshots con `principalSource`, resultados, seguimiento, envío y lectura agregada. Aislar dependencias y comprobar comportamientos, errores/límites; no reproducir simplemente el orden de llamadas.

Para revisión funcional usar API/frontend con configuración y HTTPS locales existentes, sin iniciar efectos externos. No pegar secretos en comandos o artefactos. Las rutas/endpoints están implementados; no iniciar procesos de envío o integración real para esta comprobación.

## Esquema existente, sin migración propia

El plan elimina las cinco tablas de control del lote y el candidato 023; nunca se generaron ni aplicaron. No crear migraciones vacías, designer, snapshot ni SQL por esta feature. Los scripts 020–022 incorporados desde main pertenecen a otras funciones y permanecen aplicados al entorno local.

Desde `../GMG-FM-HubDatabase_DB/`, con el modelo de backend integrado:

```sh
dotnet ef migrations has-pending-model-changes --project Hub.Migrations.csproj --startup-project Hub.Migrations.csproj
```

Resultado esperado: sin diferencias de modelo respecto al snapshot. Si aparece una necesidad real de esquema, documentar el motivo antes de ampliar alcance y seguir el [README DB](../../../../GMG-FM-HubDatabase_DB/README.md). Preparar las bases sintéticas con el esquema publicado vigente conforme a ese README; no ejecutar SQL nuevo de RUT-04 ni modificar migraciones aplicadas.

## Escenarios funcionales y de error

1. **Individual sin ruta**: revisar y añadir dos actividades válidas. Ambas quedan «Sin ruta · directa», sin ruta nueva ni resultados. El permiso de añadir existe aunque no hubiera asignaciones previas.
2. **Concretas antes de espacios**: seleccionar A/B del mismo tipo con concreta para B y un espacio. B cubre su concreta y A el espacio; sin concretas, A/B compiten por orden visible y la restante queda extra. Plantilla intacta.
3. **Orden y exclusiones**: subir/bajar/quitar exige otra revisión. Respetar exclusión y espacios guardados aunque ya no se permitan nuevos. No registrar el orden como historial ni levantar exclusión.
4. **Activas y retiradas**: conservar identidad, configuración, vínculo o ausencia y resultados de activas. Reasignar retirada crea otra identidad sin resultados y preserva historial.
5. **Grupo como rutas**: probar por separado omisión de datos limitada al segundo negocio antes de mutar (`business_source_unavailable`) y fallo de guardado aislado con rollback (`assignment_failed`), manteniendo operativos los proveedores comunes. El primero permanece y el tercero se procesa; el segundo es skipped/failed según corresponda, con motivo correcto. Probar también denegación sin afectar a otros.
6. **Corte compartido**: después del primer commit, probar por separado cambio de catálogo y proveedor compartido indisponible (`source_unavailable`). El detector no se guarda y el resto se detiene, aunque el detector haya hecho rollback. Con desenlaces conocidos, resumen 200 con stopped/cause y commits previos; ante commit incierto, 503/unknown si se puede responder y ningún item failed inventado. Antes de procesar cualquier negocio, 503/not_applied solo si ninguno guardó. Nueva selección manual, sin recuperación de lote.
7. **Selección y filtros**: AND, búsqueda parcial sin mayúsculas/acentos, Unicode equivalente, `ñ` distinta de `n`; inclusiones/exclusiones entre páginas. Casilla «Seleccionar todo» usa todas las coincidencias. El store de selecciones de rutas no recibe escrituras desde adicionales.
8. **Interrupción/respuesta perdida**: perder respuesta después de un commit mientras la pantalla conserve el intento. Mostrar aviso específico de resultado desconocido sin reenvío ni consulta de operación. Recargar pierde selección/revisión/mensajes; comprobar que la entrada tras recarga y una primera visita muestran la misma orientación general condicional, sin afirmar un intento anterior, guardar un marcador ni iniciar asignaciones. Consultar fichas y seleccionar/revisar de nuevo; una activa guardada se informa existente.
9. **Nuevo intento y retiro posterior**: seleccionar de nuevo un negocio cuya actividad sigue activa no crea otra. Si la actividad se retiró después, una revisión nueva puede crear otra identidad: no se promete replay histórico del intento previo.
10. **Permisos y ficha**: propia/cobertura/transversal/Super admin y solo lectura histórica; revocación después de revisar impide guardar. Capacidad del servidor incluso sin ruta; error de lectura no se interpreta como extra/sin ruta. Conservar historial, campos existentes y lectura agregada.
11. **Interfaz**: homónimos sin IDs/valores de origen visibles, teclado/foco y estados textuales; móvil/tableta/escritorio/zoom sin desbordamiento. Distinguir guardado correcto con refresco fallido de un resultado desconocido. Regresión del selector de rutas tras extracción.

## Matriz SQL sintética por negocio y compatibilidad

Registrar motor/esquema/commits, fixtures sintéticos, barreras/modos efectivos, respuestas y estado final; probar ambos órdenes y rollback según corresponda. Estas verificaciones no son una aprobación institucional ni una selección de herramienta E2E.

| Caso | Escenario | Evidencia esperada |
|------|-----------|--------------------|
| R04-S01 | Dos confirmaciones de la misma actividad/negocio. | Una sola activa; segunda detecta cambio o una revisión nueva la conserva. Sin doble creación/auditoría. |
| R04-S02 | Edición/ocultación/cambio de configuración frente a guardado. | Captura protegida válida o rollback y conflicto; sin snapshot parcial ni mezcla de catálogo. |
| R04-S03 | Vínculo manual, exclusión u ocupación frente a adicional. | Propuesta obsoleta detectada; no ocupar dos veces ni levantar exclusión. |
| R04-S04 | Retiro/reasignación simultáneos. | Unicidad activa, nueva identidad tras retiro y resultados históricos intactos. |
| R04-S05 | Revocación de cuenta/cobertura/sesión durante guardado. | Ningún commit sin autorización/sesión válidas según protocolo; auditoría sin asignaciones en denegación. |
| R04-S06 | Fallo al guardar segunda actividad/vínculo/auditoría. | Rollback de todo el negocio y de auditoría de éxito; previas intactas. Solo continuar otros si rollback está confirmado. |
| R04-S07 | Catálogo cambia o falla un proveedor compartido entre negocios del grupo; verificar por separado aislamiento y resultado seguro del detector. | Detener en ambos casos incluso con rollback del detector; conservar commits previos. Resumen con corte solo si desenlaces conocidos, nunca failed para commit incierto ni not_applied global por un solo rollback. Sin estados persistentes de lote. |
| R04-S08 | Respuesta perdida y selección/revisión manual nueva. | Aviso específico solo con intento en memoria; tras recarga, guía general igual a primera visita sin marcador ni reconstrucción. Sin recuperar/reintentar lote; activas conservadas. Precondición antigua puede dar conflicto, nunca replay. |
| R04-S09 | Intento nuevo después de retiro posterior. | Puede crear otra identidad desde estado actual; no hay cadena/sucesor ni protección histórica del lote anterior. |
| R04-S10 | Ausencia de ruta frente a asignación concurrente; versión vigente inactiva. | Cambio de presencia provoca conflicto; inactividad de versión asignada no impide por sí sola una adicional elegible. |
| R04-S11 | Cambio de nota de activa y creación compartida con rutas. | La nota no cambia propuesta; staging común conserva snapshots/FK y no modifica resultados en ninguno de los consumidores. |
| R04-S12 | Integridad de asignaciones/vínculos y ausencia de esquema nuevo. | Índices/FK actuales rechazan duplicados/pertenencia incorrecta; modelo igual al snapshot. Ninguna tabla nueva de control ni uso de stores de operación/selección de rutas por RUT-04. |
| R04-S13 | Solicitud/despacho SEG-04 frente a adicional, ambos órdenes. | Verificar modos/compatibilidad; sin interbloqueo no tratado, doble asignación, pérdida de snapshots o cambios ajenos en barreras/envíos. Sin HTTP real. |

## Trazabilidad mínima

| Requisitos | Verificación |
|------------|--------------|
| RF-001–RF-007 | Individual/grupo, selección en memoria, filtros/homónimos, orden, revisión y cancelación sin efectos. |
| RF-008–RF-013 / RF-019–RF-020 | Creación compartida, activas/retiradas, prioridad, espacios, exclusiones, extras, snapshots e historial. |
| RF-014–RF-018 / RF-022 | Política de errores equivalente a rutas, atomicidad por negocio, respuesta desconocida y nueva selección manual sin recuperación del lote. |
| RF-021/RF-023/RF-024 | Fuentes/permisos vigentes, accesibilidad y ninguna escritura CRM/resultado/envío. |
| SC-001–SC-007 | Comportamiento observable, concurrencia y conservación; no sustituir por porcentajes de cobertura. |

## Registro posterior

Los resultados actuales, fallos corregidos, matriz SQL y límites están en [verificacion.md](verificacion.md). Las pruebas `[DirectSqlFact]` requieren `HUB_RUT04_TEST_CONNECTION` dirigida a una base loopback descartable `HubRut04Test_<GUID>`, exclusiva de esta suite. Las suites existentes conservan sus variables de conexión propias; preparar todas con el esquema publicado y retirarlas según README DB. Sin variables SQL, esas pruebas se omiten: esa ejecución no cierra G-RUT04-SQL. No versionar conexiones ni contraseñas.
