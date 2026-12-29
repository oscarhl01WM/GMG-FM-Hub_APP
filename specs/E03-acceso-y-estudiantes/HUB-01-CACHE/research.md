# Investigación: caché de estudiantes de HubSpot

**Estado**: decisiones de diseño propuestas para la implementación; las validaciones externas y la operación real siguen sujetas a la tabla de [plan.md](plan.md).

## R1. Almacenamiento y alcance

**Decisión**: Guardar en SQL Server compartido los valores autorizados de contacto y negocio y el identificador, nombre, correo y estado del propietario necesarios para coordinación. Mantener independencia de metadata y de las sincronizaciones de actividades. Usar la misma política temporal para todos esos datos y autenticar/autorizar por solicitud.

**Motivo**: SQL y EF ya están autorizados, las entradas sobreviven reinicios y comparten estado entre instancias. Evitar replicar todo el catálogo de propietarios y no registrar datos personales en eventos operativos.

**Alternativas**: memoria local (se pierde al reiniciar y se multiplica por instancia); Redis (infraestructura adicional sin medición que la justifique); consultar CRM por cada solicitud (fan-out actual).

## R2. Frecuencia y comportamiento ante fallas

**Decisión**: Periodicidad inicial de ocho horas, configurable con mínimo de tres oportunidades diarias. Las consultas vencidas devuelven el último éxito y activan trabajo acotado sin aviso normal. Si HubSpot falla y el dato mostrado supera 24 horas, conservarlo con aviso hasta recuperar el origen. El umbral se calcula por última actualización exitosa y por dato afectado; no se marca éxito ante fallo. La cuenta y el permiso local se revalidan por solicitud, incluso si el propietario CRM está desactualizado.

**Motivo**: decisiones posteriores del responsable en [spec.md](spec.md). La condición de 24 horas requiere evidencia de indisponibilidad para el dato, no solo una tarea programada ausente o un fallo de otro objeto. La situación sin registros previos requiere carga inicial o indisponibilidad real, no fabricar valores.

**Alternativas**: advertir en cada refresco (rechazado por el responsable); dejar de mostrar al superar 24 horas (sustituido por la decisión posterior); fijar 24 horas como vencimiento de caché (no corresponde al comportamiento aprobado).

## R3. Identidad y consistencia

**Decisión**: Mantener un `STUDENT` por negocio y una generación de asociación incrementada transaccionalmente en cada cambio real de contacto. Registrar esa generación junto con los datos de contacto y comprobarla en cada lectura y publicación, además de comprobar el token de ejecución. Un resultado con generación antigua se descarta incluso si el contacto volvió a ser el mismo (A→B→A). Validar IDs externos ordinalmente; un ID de HubSpot devuelto distinto al solicitado, incluso por una fusión, se trata como inconsistencia y no se publica silenciosamente.

**Motivo**: `StudentRepository` actualiza el contacto y SQL Server puede considerar equivalentes cadenas con espacios finales. Comparar solo contacto actual no detecta A→B→A. Los objetos pueden devolver un ID superviviente al consultar registros fusionados según [HubSpot](https://developers.hubspot.com/docs/api-reference/legacy/crm/using-object-apis).

**Alternativas**: invalidar únicamente por ID (pierde la carrera A→B→A); usar solo tiempo de escritura (no prueba identidad ni propietario vigente); fusionar por contacto (viola HUB-01).

## R4. Refrescos, coordinación y carga

**Decisión**: La API programa las oportunidades cada ocho horas mediante un servicio alojado y una próxima ejecución persistida; el mismo servicio usa una cola acotada. Un lease SQL con generación monotónica protege todos los trabajos de caché de la instancia activa y la generación se verifica transaccionalmente al publicar. El worker de sincronización no participa. Recuperar solicitudes abandonadas y oportunidades vencidas, renovar el lease y controlar cancelación sin vincular el trabajo a una petición HTTP.

**Motivo**: la API actual tiene un coordinador solo de Development que usa `sp_getapplock` de sesión; sirve como referencia, no como cola durable lista para producción. La documentación de [SQL Server](https://learn.microsoft.com/sql/relational-databases/system-stored-procedures/sp-getapplock-transact-sql) distingue locks de sesión y transacción: perder la sesión libera el lock y exige impedir que un proceso antiguo publique después. Un `BackgroundService` necesita crear un ámbito para servicios scoped como EF ([Microsoft](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/host/hosted-services?view=aspnetcore-10.0)).

**Alternativas**: `Task.Run` por petición (duplica trabajo y se pierde al reiniciar); usar solo lock sin token (no protege escrituras tardías); disparar mediante el worker existente (fuera del alcance por decisión del responsable). No mantener transacciones de SQL abiertas mientras se consulta HubSpot. La API debe estar activa para refrescar; TI debe validar la disponibilidad continua del host y la recuperación tras reinicios.

## R5. Lecturas de HubSpot y presupuesto

**Decisión**: Leer negocios y contactos por lotes de hasta 100 IDs, deduplicar contactos y propietarios y consultar solo campos autorizados. El primer perfil se publica solo cuando sus componentes requeridos se han validado; conservar `null` real sin confundirlo con error. El estado/pipeline y la condición de archivado se comprueban antes de exponer perfiles. Configurar inicialmente una lectura en curso y ritmo/reintentos acotados para el proceso de caché, verificando su presupuesto con TI por ambiente y dejando margen a otras integraciones. Nunca presentar ese límite local como una cuota global de toda la cuenta.

**Motivo**: [HubSpot](https://developers.hubspot.com/docs/api-reference/legacy/crm/using-object-apis) documenta hasta 100 IDs por lote y que la lectura de objetos en lote no incluye asociaciones. La sincronización existente consulta asociaciones por separado y puede rechazar 10.000 resultados; su costo y límites son independientes de esta feature. Usar `Retry-After` si se recibe, reintentos con espera acotada y sin reintentar indefinidamente errores permanentes.

**Estimación**, sin afirmar cuota real: para D negocios y C contactos distintos, una pasada completa requiere aproximadamente `ceil(D/100) + ceil(C/100) + P` solicitudes, donde P representa lecturas de propietarios, además de reintentos y verificaciones de ausentes. Las asociaciones, sincronización de identidades y otras integraciones consumen solicitudes adicionales. Medir D, C, P, duración y presupuesto real antes de fijar el ritmo definitivo.

**Alternativas**: solicitudes individuales por usuario (el tráfico escala con visitas); sincronizar identidad completa cada vez que se consulta un perfil (coste adicional y semántica distinta); tratar todas las respuestas faltantes como eliminadas (no distingue errores o archivados).

## R6. Contrato de carga inicial y advertencias

**Decisión**: Para lista sin datos iniciales completos, devolver `202` y `Retry-After`; el cliente conserva el estado de carga y vuelve a consultar sin duplicar trabajo. Cuando termina, devolver `200`; si hay fallo definitivo, devolver resultados parciales señalados o `503` si no existe resultado. Si hay última información, devolver `200` inmediatamente sin aviso de refresco. Señalar en la respuesta solo cuando el dato aplicable supera 24 horas y la consulta correspondiente ha fallado por indisponibilidad; sin detalles internos. La ficha sin dato devuelve `503`; `404` queda reservado a una identidad inexistente o exclusión confirmada conforme a las reglas.

**Motivo**: el cliente actual considera cualquier `response.ok` resultado final: debe distinguir `202`. El contrato debe evitar una petición bloqueada durante un barrido y no confundir faltante con estudiante inexistente. Un error temporal de un registro no representa una caída completa del origen.

**Alternativas**: bloquear un `GET` hasta que termine el proceso (timeouts y carga por petición); mostrar aviso mientras actualiza (rechazado); ocultar resultados parciales como si fuesen completos (rechazado).

## R7. Autorización, auditoría y riesgos

**Decisión**: Reutilizar las reglas de lectura y acciones por registro; resolver la cuenta, roles y coberturas locales en cada solicitud. Un componente de Business construye el contexto de una edición a partir del estado y propietario de la caché: asigna la cuenta local por correo solo con propietario activo y una coincidencia única; conserva propietario no resuelto y estado desconocido cuando corresponda y delega las demás reglas al servicio de autorización existente. La selección no compara por nombre. La lectura de coordinación cacheada puede estar atrasada durante una caída prolongada por decisión del responsable; se informa su antigüedad cuando corresponda. No exponer credenciales ni identificadores CRM en respuestas o logs.

**Motivo**: `BusinessAuthorizationService` ya consulta las cuentas locales; la lectura actual de estudiantes es por rol y la autorización de mutación consume contexto aportado por el llamador. Actualmente no hay un consumidor de mutación de estudiantes conectado a datos CRM; el componente común permite que un caso de uso futuro construya ese contexto, sin habilitar endpoints de edición nuevos en esta feature.

**Alternativas**: cachear decisiones o sesiones (arriesga revocaciones); comprobar propietario directo en cada lectura (contradice la política de frescura uniforme).

## R8. Resoluciones negativas y trazabilidad de ejecución

**Decisión**: Mantener por cuenta local la última búsqueda completa de propietario, incluso cuando no hay coincidencias o hay varias, durante el intervalo de ocho horas. La cola deduplica por cuenta; la proyección del resultado de búsqueda no duplica el correo y las claves y eventos no lo incluyen. Una generación por cuenta se incrementa en la misma transacción que cualquier futuro cambio de correo y se comprueba al publicar el resultado. Las fallas y respuestas incompletas no crean resultados negativos ni renuevan la última búsqueda exitosa y se reintentan con límites y espera configurables.

Cada ejecución persiste inicio, cierre, estado y conteos sin PII. Los conteos solo incluyen objetivos realmente procesados y no se duplican durante la recuperación. Se auditan todos los consumidores de HubSpot bajo `backend/src/` y se clasifican las excepciones de metadata, sincronización, refresco y lectura explícita.

**Motivo**: la clave de propietario requiere un ID y no representa búsquedas sin resultado; sin un resultado por cuenta, solicitudes repetidas podrían volver a consultar HubSpot. El estado operacional permite diferenciar fallas de la ausencia confirmada y medir los resultados de cada ejecución.

**Alternativas**: consultar por cada solicitud fallida (carga repetida); tratar errores como ausencia (oculta indisponibilidad y puede descartar datos correctos); guardar el catálogo completo de propietarios (excede el alcance autorizado).

## Aspectos operativos no inferidos

La cuota de HubSpot, volumen, horario exacto, retención, protección institucional, disponibilidad continua de la API y uso de datos reales permanecen pendientes de TI y responsables. No se elige una nueva herramienta E2E ni se autoriza despliegue o acceso a producción. La solución admite desarrollo y pruebas sintéticas mientras se resuelven.

## Inventario de accesos revisado durante la implementación

| Acceso | Clasificación y tratamiento |
|--------|-----------------------------|
| `StudentsController` → `CachedStudentDirectoryService` → `StudentCacheService` y `StudentCacheRepository` | Lista y ficha ordinarias: solo proyecciones de negocio, contacto y propietarios necesarios; autorización por registro antes de consultar la caché. |
| `StudentCacheRefreshEngine` → `HubSpotProfileClient` y `HubSpotOwnerLookupClient` | Refresco permitido: lotes de hasta 100, propietarios requeridos, consultas individuales de faltantes, límites de ritmo y publicación condicionada. No guarda el catálogo general de propietarios. |
| `StudentDirectProfileReadService` | Excepción explícita para SuperAdmin: identidad local, lectura de origen, mismo lease y ritmo, sin respaldo silencioso ante error. |
| `HubSpotSyncSource`, `HubSpotHttpSource`, `HubSpotReader` y `LocalHubSpotPreview` | Sincronización de identidades y vista previa de desarrollo: mantienen su flujo de consulta de candidatos y asociaciones; no usan la caché descriptiva. |
| `HubSpotPropertyClient`, `ActivitySourceReader` y servicios de actividades/tipos | Metadata, opciones y sincronización de actividades/tipos: mantienen sus contratos y no usan esta caché. |
| Implementación previa `StudentDirectoryService` e interfaces de lectores directos | Código conservado para las pruebas históricas; no está registrado como directorio ni como lector ordinario en el host. La composición actual usa exclusivamente `CachedStudentDirectoryService`. La regla para consumidores nuevos sigue siendo usar la caché. |

La pausa por `429` se persiste como recurso separado de `STUDENT_CACHE_SCHEDULE` para que otra instancia no adelante el `Retry-After`; no cambia la hora del barrido periódico. Los tiempos y límites se refieren solo a esta integración, no a todas las aplicaciones de la cuenta CRM.
