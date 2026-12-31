# Integración de main y verificación — RUT-04

**Fecha**: 2026-12-31. **Rama**: `JS_RUT-04_Actividades-complementarias` en los tres repositorios. Integración solicitada después del respaldo de la implementación, conservando abiertas T058 y T059. Este registro documenta la verificación previa al push y complementa [verificacion.md](verificacion.md).

## Historial y cambios integrados

| Repositorio | Respaldo previo preservado | origin/main integrado | Resultado |
|-------------|---------------------------|-----------------------|-----------|
| Frontend/documentación | `fcdb20ae0a5107ff8c1b2a8c0cbbcc7af7628491` | `f4906b571f220d17871f292b49ed9128f6a1cce4` | Cinco commits incorporados mediante merge, sin conflictos. |
| Backend | `7696a5cff79564395c7415776190543334006bd3` | `1beed3c2b5fae43606dfcfea09f252fad170ce51` | Cinco commits incorporados mediante merge; Program.cs combinado automáticamente y revisado. |
| Base de datos | `bd5907c86e05f678e6a411e8ebd1a6d9c9d56a3f` | `bd5907c86e05f678e6a411e8ebd1a6d9c9d56a3f` | Ya actualizada; sin cambios ni migraciones nuevas. |

Los commits nuevos corresponden a REP-01 (consulta de avance de ruta) y REP-04 (exportación de consultas y columnas). Se conserva el título histórico «Implementación RUT-04 y edición de columnas» de los commits importados; su contenido de exportación pertenece a REP-04. Backend incorpora ClosedXML 0.105.1 desde main; restore con NuGet Audit activo aprobado, sin cambios adicionales de versiones.

La comparación contra los commits de respaldo mostró que los archivos propios de RUT-04 permanecen idénticos durante la combinación, salvo Program.cs, que conserva los registros de servicios de adicionales y agrega los de consultas/exportación. La documentación nueva de esta integración se añade después de esa comprobación. Se preservan el staging/snapshots compartidos de RUT-03, la confirmación por negocio, las actividades extra/sin ruta y el historial; no se reincorpora control durable del lote.

## Verificaciones ejecutadas sobre la combinación

| Comprobación | Resultado actual |
|--------------|------------------|
| Backend restore / build de Hub.sln | Aprobados. Un aviso preexistente xUnit2031 en CrossPortfolioEditControllerTests.cs:82; cero errores. |
| Backend completo con SQL sintético | **1685 pruebas aprobadas, 0 fallidas y 0 omitidas**. Incluye las regresiones de RUT-04/RUT-03, retiro, resultados, autorización, envíos y reportes nuevos. |
| Worker restore / build / test de Hub.SyncWorker.sln, desde worker/ | **19 aprobadas**, cero fallidas/omitidas; build sin avisos. |
| Frontend Jest | **685 pruebas y 110 suites aprobadas**, cero fallidas/omitidas. |
| Frontend lint / build de producción | Aprobados, incluidas ambas entradas RUT-04 y la página de avance de ruta. |
| Lanzador HTTPS | **3 aprobadas**, cero fallidas/omitidas. |
| Modelo EF | `has-pending-model-changes --no-build --project Hub.Migrations.csproj --startup-project Hub.Migrations.csproj`: sin cambios respecto al snapshot. Aviso previo de herramienta 10.0.11 frente a runtime 10.0.16; versiones conservadas. |
| Base local HubFM, solo lectura | 22 migraciones publicadas/aplicadas, última `20261230180759_Rep02CachePeriod`; ninguna pendiente o ajena al repositorio. Sin aplicar scripts ni modificar HubFM. |

El backend se verificó con cuatro bases nuevas y exclusivamente sintéticas, separadas por suite mediante HUB_RUT04_TEST_CONNECTION, HUB_RUT05_TEST_CONNECTION, HUB_CACHE_TEST_CONNECTION y HUB_RUT06_TEST_CONNECTION. Se cargó el esquema publicado y se repitieron los scripts 020–022 para comprobar su idempotencia. Todas las bases creadas por esta ejecución fueron eliminadas al aprobar. Sin conexión a HubSpot ni efectos externos reales.

Comandos desde sus directorios: `dotnet restore`, `dotnet build --no-restore -m:1` y `dotnet test --no-build --no-restore` con la solución correspondiente; frontend `npm run lint`, `npm run test`, `npm run test:dev-https` y `npm run build`. El manifiesto npm no cambió y se conservaron las dependencias instaladas y fijadas. Se restauraron únicamente los imports generados de next-env.d.ts a sus rutas previas de desarrollo.

Informes locales de esta ejecución: `/private/tmp/rut04-integrar-main-bln3imt8` (restore/build, worker.trx, Jest JSON, HTTPS, EF y manifiestos); `/private/tmp/rut04-verification-xzbnf1ps` (backend.trx, backend.log y report.json); `/private/tmp/rut04-migrations-eaz7bzil/report.json` (historial local de migraciones). Son artefactos temporales, sin conexiones ni secretos versionados; los resultados esenciales quedan registrados aquí.

## Estado del alcance

T001–T057 conservan su estado completado. T058 sigue pendiente exclusivamente por zoom nativo al 200 %; T059 mantiene ese cierre dependiente. La integración y estas suites no completan ese criterio manual ni sustituyen las validaciones institucionales P-06/P-12. No se añade funcionalidad propia adicional, migración, despliegue o purga.
