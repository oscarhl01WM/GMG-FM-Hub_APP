# Guía de validación — REP-02

## Prerrequisitos

- Implementación futura sobre ramas de trabajo separadas y alineadas entre `GMG-FM-Hub_APP`, `GMG-FM-BackEndHub_APP` y `GMG-FM-HubDatabase_DB`; verificar qué cambios de SEG-04 están integrados antes de usar la base. Este plan no modifica repositorios ni aplica migraciones.
- Contar con evaluador de resultados, asignaciones y caché común integrados; aplicar la regla resuelta REP-02-P01. SDK .NET 10, Node >=24 <27, dependencias del proyecto y SQL Server de prueba explícitamente autorizado para comprobar persistencia.
- Usar exclusivamente datos sintéticos y una fuente de CRM simulada. Confirmar configuración por ambiente sin guardar secretos. El período se obtiene de la caché, no de llamadas CRM directas por consulta.
- En `frontend/` revisar `AGENTS.md` y la documentación local de Next.js antes de implementar. No crear nuevas suites de integración/E2E ni aprobar despliegues en este paso.

## Base y preparación verificadas

- Las tres ramas OH_REP-02_Consulta_seguimiento_agregado parten de main: frontend 2f088a9, backend 9ef2335 y base de datos 9afc121. El backend expone StudentCacheService, BusinessBatchAuthorizationService, ActivityResultEvaluator y asignaciones de ruta; SEG-03 existe y su estado por criterio no sustituye la completitud de REP-02.
- El frontend instala Next.js con App Router: la guía local layouts-and-pages.md define la ruta mediante page.tsx y server-and-client-components.md reserva la interactividad para componentes cliente. frontend/AGENTS.md exige revisar estas guías antes de editar.
- Las migraciones EF, su diseñador, snapshot y SQL incremental se generan en el repositorio de base de datos y no se aplican automáticamente. El comando dotnet ef --version no encontró la herramienta en PATH; localizarla o instalar una versión compatible antes de T014. No se ha conectado ni modificado ninguna base.

## Verificaciones automatizadas tras implementar

Desde `GMG-FM-BackEndHub_APP/backend/`:

```powershell
dotnet restore Hub.sln
dotnet build Hub.sln --no-restore -m:1
dotnet test Hub.sln
```

Desde `GMG-FM-Hub_APP/frontend/`:

```powershell
npm ci
npm run lint
npm run test
npm run build
```

Verificar especialmente tests de autorización por negocio, evaluador de snapshots y faltantes, agregación sin duplicados, retiros, cambios de ruta, filtros AND/página, periodos vacíos frente a no cargados, publicación y refresco de caché, error/parcial/antigüedad, acceso y navegación de ambos perfiles. `npm ci` modifica dependencias locales; ejecutarlo solo cuando corresponda a implementación, no durante esta planificación.

## Migración de caché

Seguir `GMG-FM-HubDatabase_DB/README.md`: nueva migración EF, diseñador y snapshot en `Migraciones/` y SQL incremental idempotente en raíz. Comparar ambos, ejecutar dos veces exclusivamente en SQL descartable autorizado y comprobar que registros existentes sin período leído no pasan a representar valores vacíos confirmados. Identificar servidor y base antes de ejecutar; no asumir autorización para ambientes compartidos.

## Escenarios funcionales sintéticos

1. Crear negocios activos de distintas coordinaciones y períodos, uno histórico, y asignaciones de dos actividades en una misma ruta con conteos distintos; añadir actividad directa, reprobada, sin datos, completada y retirada. Comprobar que cada fila cuenta solo sus asignaciones vigentes de negocios activos y `asignados = en curso + completados`.
2. Reemplazar una ruta o desvincular una actividad y verificar que la asignación vigente sin vínculo se cuenta en «Sin ruta · directa», junto con directas. Volver a vincularla y verificar que pasa a la fila de ruta sin duplicarse. Mantener resultados históricos; cambiar resultado y repetir la consulta sin alterar revisiones.
3. Consultar como Super admin y Coordinación ambas carteras, probar cuenta desactivada y sesión ausente, y verificar que la API impide acceso incluso mediante solicitud directa; comprobar datos de respuesta y registros sin nombres ni calificaciones.
4. Combinar período, ruta, tipo y coordinación: verificar la intersección para conteos, y que las actividades concretas de versiones incluidas se muestran con tres ceros cuando no hay asignaciones que coincidan. Probar una ruta/tipo sin filas, 10/25/50 filas, mantenimiento de filtros y orden estable; comprobar que opciones y conteos no dependen de la página. Probar que una página posterior que pasa a cero filas termina en página 1, sin solicitar página 0 ni provocar un bucle.
5. Simular primera carga pendiente, fallo parcial, período realmente vacío, perfil anterior sin marca y fallo de HubSpot con datos anteriores de más de 24 horas; verificar carga, avisos, conservación del último dato y ausencia de ceros falsos. Distinguir valor, vacío confirmado y lectura no acreditada según el contrato validado de HubSpot; comprobar que lista, ficha y autorización siguen disponibles sin cobertura de período cuando no la necesitan. Probar respuestas desfasadas.
6. Preparar una ruta con varias versiones activas de nombres distintos, una inactiva asignada a un negocio activo y otra inactiva asignada solo a históricos. Verificar que la última se excluye, que cada actividad se muestra una vez por identidad de ruta, que suma las asignaciones de versiones incluidas sin duplicarlas y que tabla y filtro muestran el nombre de mayor número incluido. Comprobar actividad concreta no asignada, actividad vinculada mediante espacio reservado y ausencia de filas inventadas para espacios vacíos.
7. Abrir «Consultas» > «Seguimiento agregado» con ambos perfiles; comprobar teclado, foco, tabla, mensajes y tamaños móvil/escritorio. Realizar prueba de usabilidad SC-004 con al menos 10 participantes representativos para validar la meta 9/10, sin ayuda y con medición de dos minutos.

Registrar resultados reales y limitaciones al implementar; no declarar aprobada la funcionalidad durante esta planificación. Contratos: [HTTP](contracts/reporte.md), [interfaz](contracts/interfaz.md), [modelo](data-model.md).


### Avance de implementación: base sintética (2026-12-30)

- Pruebas focalizadas de caché, cliente HubSpot simulado y autorización: 122 aprobadas, incluida la comprobación de dependencias de caché. Los datos fueron sintéticos y no se consultó CRM real.
- El período tiene cobertura y fecha de éxito independientes. Una propiedad omitida o inválida no se confirma como vacía y no bloquea por sí sola las lecturas existentes; se conserva el último valor válido y su fecha.
- Se generaron Rep02CachePeriod con diseñador/snapshot y 022-rep-02-cache-periodo.sql mediante EF Core 10.0.16. A solicitud del usuario, el script se aplicó el 2026-12-30 a HubFM en .\SQLEXPRESS; se verificaron las cinco columnas, el historial EF y la cobertura inicial desconocida de 12 registros. La ejecución doble en una base descartable autorizada sigue pendiente.
- Implementados el endpoint, autorización por actor y negocio, consulta transaccional, agrupación, filtros y navegación. ActivityTrackingReport:Enabled se habilitó en User Secrets para este usuario de Development a solicitud del usuario; el valor predeterminado sigue deshabilitado. A solicitud del usuario, la API se recompiló y reinició con el perfil Hub.Api y la aplicación se reinició con HTTPS local. El uso de datos reales sigue sujeto a HUB-01-D02 y las validaciones correspondientes.
- Backend: dotnet test Hub.sln --no-restore registró 1.336 aprobadas y 21 omitidas. El aviso xUnit2031 de CrossPortfolioEditControllerTests ya existía.
- Frontend: 505 pruebas aprobadas en 80 suites; lint y build de producción correctos. La ruta de la consulta se incluyó en el build.
- EF Core 10.0.16 informó que el modelo no tiene cambios pendientes desde la migración generada. El SQL incremental se revisó frente a las cinco columnas de la migración y se aplicó una vez a HubFM local; todavía no se ha probado dos veces en una base descartable autorizada.
- La prueba sintética que combina proyección de repositorio, autorización, caché y agregación pasó para ambos roles: cubre actividades aprobadas y reprobadas, directas, retiradas, negocio histórico, nombres por versión y filtros; se verificaron también los cuatro filtros combinados, 10/25/50 y el retorno de una página posterior a cero páginas. La proyección del repositorio se probó en memoria; la transacción SQL serializable y los cambios concurrentes no se han ejercitado contra SQL Server.
- La revisión visual móvil/escritorio y de teclado no pudo ejecutarse porque el acceso al navegador no estaba disponible. La validación SC-004 con al menos 10 participantes y la prueba del script dos veces en una base SQL descartable autorizada también siguen pendientes. El uso de datos reales sigue sujeto a HUB-01-D02.

- Seguridad sintética: SuperAdmin y Coordination activos pueden consultar ambas carteras; una cuenta sin sesión, desactivada o con cambio de contraseña pendiente se rechaza. Las denegaciones se auditan, las decisiones individuales denegadas se excluyen antes de la caché y una desactivación durante el lote impide consultar caché o asignaciones. Las pruebas revisan que el contrato público no contenga identificadores de estudiantes o asignaciones ni calificaciones.

- Activación local: la solución backend compiló correctamente sin advertencias ni errores y las 40 pruebas focalizadas del reporte pasaron. Una instancia temporal en Development, con SQL ficticio y credencial HubSpot sintética, registró el endpoint en OpenAPI con sus siete parámetros y respondió 401 sin sesión; después se detuvo. La API local reiniciada expone el endpoint en OpenAPI y responde 401 sin sesión; la página HTTPS del reporte responde 200. No se solicitó el reporte con datos reales.

- Reinicio local: API activa en los puertos 5200/7200 y frontend HTTPS activo en el puerto 3000. El lanzador del frontend requirió agregar OpenSSL de Git al PATH del proceso; se reutilizó el certificado existente. La página se verificó por HTTPS con el certificado local; no se abrió el navegador porque el acceso a navegadores de esta sesión no estaba disponible.
