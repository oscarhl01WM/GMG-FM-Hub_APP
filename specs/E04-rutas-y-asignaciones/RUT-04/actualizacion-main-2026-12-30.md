# Revalidación de main y entorno local — 2026-12-30

**Resultado**: ramas RUT-04 y main locales actualizadas por fast-forward en los tres repositorios, con artefactos previos respaldados. El conjunto de verificaciones ejecutadas aprobó **1.884 pruebas, cero fallidas y cero omitidas**. No se implementó RUT-04 ni se crearon sus tareas/migraciones.

## Base integrada

| Repositorio | HEAD anterior | HEAD verificado | Commits incorporados |
|-------------|---------------|-----------------|----------------------|
| GMG-FM-Hub_APP | `ee57df3ae151` | `fb80275a3748` | 7 |
| GMG-FM-BackEndHub_APP | `c062a3a97d8b` | `7fbfc9121173` | 7 |
| GMG-FM-HubDatabase_DB | `9f0f06069a5d` | `bd5907c86e05` | 3 |

Se incorporaron los cambios de main de SEG-03, SEG-04 y REP-02. Se consultaron también las demás referencias remotas, sin integrar trabajo no publicado en main. No había cambios seguidos locales ni colisiones con los 11 archivos de RUT-04 sin seguimiento. El respaldo previo con hashes está en `/var/folders/x7/00d7blcj1yn68pncp4ry5yfw0000gp/T/rut04-sync-oqcblwaj/manifest.json`; sus contenidos se comprobaron idénticos tras integrar y antes de ajustar intencionalmente el diseño a la nueva base.

## Verificaciones ejecutadas

| Comprobación | Resultado observado |
|--------------|---------------------|
| Frontend `npm run lint` | Correcto. |
| Frontend `npm run test -- --silent --json ...` | 80 suites y 505 pruebas aprobadas; cero pendientes. |
| Frontend `npm run test:dev-https` | Tres pruebas aprobadas. |
| Frontend `npm run build` | Compilación Next y TypeScript correctas. |
| Backend restore/build | Correctos; sin errores. Advertencia preexistente xUnit2031 en `CrossPortfolioEditControllerTests.cs`, ajena a estos cambios. |
| Backend suite completa con conexiones SQL aisladas | 1.357 pruebas aprobadas, cero omitidas; incluye las 21 identificadas con atributos SQL de retiro/caché. |
| Worker restore/build/test | Compilación correcta y 19 pruebas aprobadas, cero omitidas. |
| EF `migrations has-pending-model-changes` | Sin cambios de modelo pendientes respecto al snapshot actual. La herramienta global 10.0.11 avisó que el runtime es 10.0.16; no se alteraron herramientas ni paquetes. |

Las pruebas SQL se ejecutaron sobre dos bases nuevas de nombre permitido `HubRut05Test_<guid>` y `HubCacheTest_<guid>`, exclusivamente con fixtures sintéticos. Recibieron el esquema publicado completo y dos ejecuciones de los scripts nuevos 020–022. Ambas bases temporales se eliminaron después del éxito. No se utilizaron datos de HubFM para esas pruebas ni se llamó a HubSpot.

Evidencia de ejecución local: `/private/tmp/rut04-frontend-tests.json`, `/private/tmp/rut04-test-results/rut04-worker.trx`, `/private/tmp/rut04-verification-9moqf1i9/backend.trx` y `report.json` en esa última carpeta. Son archivos temporales de esta máquina; este registro conserva resultados y alcance sin credenciales.

## Migraciones reales de la base local

Se verificó coincidencia entre el destino de la API en user-secrets y el servicio Compose existente: **127.0.0.1:14333 / HubFM**, SQL Server Developer 17.0.5075.4. No se usó la fábrica de diseño fija a HubDesignTime ni un ambiente compartido.

Antes de aplicar se creó un respaldo `COPY_ONLY` con checksum y se ejecutó `RESTORE VERIFYONLY ... WITH CHECKSUM`. Archivo dentro del volumen SQL: `/var/opt/mssql/data/HubFM_pre_main_20261230T212015Z_2366db4e.bak`.

Scripts aplicados y repetidos sin cambios adicionales:

- `020-seg01-inicializacion-capacidad.sql`: `20261230005137_Seg01InitializeSyncCapability`.
- `021-seg-04-envios.sql`: `20261230034523_Seg04ActivitySend` y `20261230034612_Seg04SendEvidenceIntegrity`.
- `022-rep-02-cache-periodo.sql`: `20261230180759_Rep02CachePeriod`.

Historial **18 → 22 migraciones**, **35 → 39 tablas**, cuatro tablas de envío y cinco columnas de período verificadas. Se conservaron las cantidades de registros de usuarios, estudiantes, asignaciones, resultados, revisiones y caché existentes. El singleton de capacidad se inicializó únicamente porque faltaba, según el script publicado; no se cambiaron flags de activación ni se ejecutaron envíos. Se comprobaron permisos de lectura/escritura de `hub_app` sobre los objetos nuevos y ausencia de sysadmin.

Informe sin secretos: `/private/tmp/rut04-verification-9moqf1i9/local-migrations.json`; el estado del entorno quedó registrado en `../desarrollo-local/sqlserver/estado-instalacion.json` desde la raíz del repositorio.

Se actualizó también el README del entorno local y se corrigió `preparar-base.py`: su prevalidación suponía una única migración por script y rechazaba el nuevo `021`, que contiene dos. Ahora admite varios identificadores y conserva el rechazo de scripts sin migración o con redirecciones de destino. Se comprobó sintaxis y prevalidación de los 21 scripts de esquema, que representan 22 migraciones, deteniendo la ejecución antes de la primera llamada SQL y sin modificar secretos. Los originales quedaron en `local-provisioner/` dentro del respaldo previo.

## Impacto sobre el diseño RUT-04, revisado tras el ajuste de alcance

1. El esquema de partida es `Rep02CachePeriod`. El diseño inicial contemplaba un SQL 023 para cinco tablas de workflow; la [decisión posterior de alcance](ajuste-alcance.md) elimina esas tablas y la migración prevista. No se generaron ni aplicaron. El esquema actual basta para la asignación adicional y su historial, sin reservar el consecutivo 023.
2. Reutilizar la factory actual, incluida `principalSource` en el snapshot, sin mostrar ese origen en el selector operativo ni crear resultados/envíos al asignar.
3. Reutilizar las utilidades de búsqueda publicadas: parciales, sin distinción de mayúsculas/tildes, Unicode equivalente y `ñ` distinta de `n`. La regla no modifica comparaciones de identidad, correos ni unicidad de nombres de rutas.
4. SEG-04 añade un escritor con lecturas de catálogo después de bloquear negocio/asignación. La verificación del protocolo de RUT-04 debe incluirlo y acreditar modos de bloqueo/reintentos con el caso R04-S13; las pruebas actuales no acreditan un escritor de RUT-04 aún inexistente.
5. REP-02 ya identifica directas mediante asignaciones/vínculos comunes y añade período únicamente a su scope de lectura de caché. RUT-04 no requiere un campo IsExtra, otro historial ni un filtro nuevo de períodos.

Las reglas de asignación, historial y errores se mantienen según la [especificación revisada](spec.md); la decisión posterior excluye el control durable y la recuperación del lote. La lista de calidad se revalidó 16/16. Los gates SQL por negocio y habilitación siguen pendientes de ejecución futura. Los resultados de pruebas y migraciones de este registro corresponden a la base sincronizada anterior al ajuste documental, no a una implementación nueva de RUT-04.
