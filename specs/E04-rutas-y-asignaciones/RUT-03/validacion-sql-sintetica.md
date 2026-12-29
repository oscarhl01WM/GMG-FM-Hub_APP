# Protocolo propuesto: validación SQL sintética de RUT-03

**Estado:** se ejecutó una validación sintética parcial de las migraciones de asignación y de revisión/operación, serialización de claves, bloqueo de versión y cobertura, repositorios, consulta reautorizada y denegación durable; consultar resultados y límites en [quickstart.md](quickstart.md). No constituye aprobación institucional ni habilita asignaciones o edición. T066 sigue pendiente: necesita implementaciones reales de confirmación y edición, estrategia revisada, ambiente aislado y resultados satisfactorios. Las pruebas unitarias y los dobles no demuestran los bloqueos SQL.

## Preparación del ambiente

1. Identificar una instancia SQL Server aislada y una base descartable dedicada, aprobadas para pruebas sintéticas. No usar bases de desarrollo compartidas ni datos, copias, conexiones o credenciales reales. Separar los permisos de quien administra el ambiente de los de la aplicación de prueba; los secretos no se registran en código, comandos compartidos ni evidencia.
2. Registrar versión del motor, nivel de aislamiento y configuración `READ_COMMITTED_SNAPSHOT`/`SNAPSHOT`, esquema, migraciones conocidas y commit de cada repositorio. Contrastar `__EFMigrationsHistory`, migración EF, metadatos, snapshot y scripts correspondientes; no modificar migraciones ni scripts aplicados. Una conexión o historial inesperado detiene la ejecución.
3. Preparar el esquema desde migraciones revisadas en el orden que corresponda al ambiente. `20261228224436_Rut03AssignmentPersistence` y `011-rut-03-asignaciones.sql` cubren asignaciones, vínculos y exclusiones; `20261228225825_Rut03DurableWorkflow` y `012-rut-03-revisiones-operaciones.sql` cubren revisiones y operaciones. No ejecutar scripts futuros antes de conciliarlos. Verificar que la aplicación de scripts idempotentes revisados por segunda vez no altere el esquema ni los datos sintéticos.
4. Acordar un mecanismo de ejecución y observación controlado para abrir dos sesiones independientes, mantener/reanudar una transacción por barreras explícitas y provocar fallos. No añadir una suite de integración ni E2E sin definición institucional. Establecer límites de espera y capturar bloqueos, interbloqueos y resultado sin registrar secretos ni cargas CRM.
5. Sembrar exclusivamente identificadores sintéticos y registrar los valores esperados. Usar relojes y estados controlados, sin conexión de escritura a CRM. Conservar dos actividades de distinto ID y mismo nombre, un tipo con espacios, criterios y plantillas válidos, una actividad oculta, una inválida, una ruta activa e inactiva, negocios autorizados y no autorizados y asignaciones con snapshots y resultados sintéticos. Preparar versiones legadas con duplicados solo mediante una preparación específica revisada, sin cambiar restricciones existentes ni datos ajenos al ambiente aislado.

Antes de cualquier escritura, la persona ejecutora debe verificar explícitamente el destino. Estas consultas son de solo lectura; no autorizan cambios ni prueban aislamiento:

```sql
SELECT DB_NAME() AS BaseActual, @@SERVERNAME AS ServidorActual;
SELECT name, is_read_committed_snapshot_on, snapshot_isolation_state_desc
FROM sys.databases WHERE database_id = DB_ID();
```

Comparar el resultado con la instancia y base descartables acordadas. Si no coincide o no se puede confirmar la identidad del destino, detenerse sin ejecutar escrituras.

## Secuencia de validación

Para cada escenario registrar identificador del caso, precondiciones sintéticas, versión de código y esquema, orden efectivo de las barreras, respuestas de cada sesión, resultado persistido y evidencia del estado final. Comprobar las invariantes directamente en la base aislada después de que ambas sesiones terminan. Repetir con ambos órdenes y con rollback cuando se indique; una espera o reintento por sí solo no es éxito. No fijar como aprobado un orden de bloqueos hasta que los responsables de catálogo, rutas y asignaciones lo acuerden.

| Caso | Preparación y competencia | Resultado que debe comprobarse |
|---|---|---|
| R02-01: duplicados | Crear y copiar con la misma actividad concreta dos veces, con `IsPlaceholder` verdadero y falso. Probar dos actividades distintas homónimas y espacios repetidos. | Se rechazan duplicados por ID; homónimas distintas y espacios repetidos siguen permitidos. No queda versión parcial ni cambia la fuente. |
| R02-02: legado | Con una versión sintética preexistente que contiene duplicados, revisar y copiar; corregir manualmente la copia antes de guardar. | La fuente conserva unidades y versión; la asignación de esa versión se rechaza; la nueva versión solo se guarda cuando se retiraron las repeticiones. No hay deduplicación silenciosa. |
| R03-01: primera asignación gana | A inicia confirmación, adquiere la protección acordada de la versión y se detiene; B intenta editar la misma versión. A confirma y B continúa. | B espera mientras A mantiene la protección; al continuar observa historial y rechaza edición. Una asignación y su auditoría quedan confirmadas, sin edición parcial. |
| R03-02: edición gana | B inicia la edición y mantiene la protección; A intenta confirmar una revisión creada antes de la edición. B confirma y A continúa. | A espera y detecta revisión/token obsoleto; solicita nueva revisión y no crea asignaciones ni auditoría de éxito. Los cambios de unidades actualizan el token raíz. |
| R03-03: rollback y fallo | Repetir ambos órdenes con fallo antes del commit y rollback del ganador; inyectar fallo después de una escritura intermedia. | La sesión que continúa vuelve a leer el estado real. Sin asignación, vínculo, operación ni auditoría de éxito parcial del negocio fallido. |
| R03-04: edición de actividad | Competir confirmación con ambas vías de edición de criterio/plantilla, en ambos órdenes. | Se aplica el protocolo común acordado: ninguna asignación captura configuración parcialmente editada ni se edita una actividad con asignación activa cuando esté prohibido. La configuración capturada coincide con la versión validada. |
| R03-05: sincronización | Competir confirmación con la sincronización que oculta una actividad concreta y con cambio que invalida configuración; repetir ambos órdenes y una concreta excluida. | La confirmación revalida bajo protección: o captura una configuración válida y disponible, o rechaza toda la ruta; nunca acepta oculta/inválida basándose en una lectura anterior. Las actividades ocultas ya asignadas siguen siendo elegibles para un espacio cuando corresponda. |
| R03-06: duplicación concurrente | Confirmar la misma actividad/negocio y la misma ruta/negocio desde dos revisiones distintas. | Como máximo una asignación activa por actividad y una ruta vigente por negocio; la perdedora informa conflicto o reutiliza conforme al caso. No se duplican vínculos ni resultados. |
| R03-07: aprobación y exclusión | Cambiar la revisión de aprobación o el conjunto de asignaciones entre revisión y confirmación; excluir una actividad previamente asignada. | Cambios que alteran la propuesta exigen nueva revisión o se informan por negocio según contrato. La exclusión impide vínculos automáticos a toda la ruta y conserva resultados. |
| R03-08: autorización | Revocar cobertura, permiso o cuenta entre revisión y confirmación; repetir con dueño desconocido y negocio inactivo. | Confirmación denegada sin cambios del dominio ni auditoría de éxito; denegación durable cuando corresponda. El estado CRM y su ventana residual se validan aparte: SQL no bloquea cambios remotos. |
| R03-09: idempotencia | Repetir simultáneamente la misma clave y contenido; repetir después de caída y con contenido distinto. | Una sola mutación y auditoría de éxito; se recupera el resultado durable o se indica procesamiento. El contenido distinto devuelve conflicto. |
| R03-10: lote y reemplazo | Mezclar negocios elegibles, con misma ruta, sin permiso y con otra ruta; provocar fallo intermedio y cambio de versión entre negocios. | Atomicidad por negocio, no global; omisiones con motivo; resultados ya confirmados se conservan y los restantes se detienen cuando cambia la ruta. No hay reemplazo sin confirmación. |
| R03-11: manual e historial | Vincular una actividad existente excluida, desvincularla, retirar una asignación y reasignarla. | Solo se vincula una unidad compatible del mismo negocio; desvincular deja exclusión global y conserva resultados; una nueva asignación empieza sin resultados y el historial anterior permanece. |

## Salida y condiciones de habilitación

- Registrar por caso: pasó/falló/bloqueado, versión de los artefactos, evidencia resumida, limitaciones y responsables de revisión. Un caso bloqueado o no ejecutado no se considera aprobado.
- Verificar consistencia de índices y claves con las reglas de unicidad, pertenencia e historial, y revisar que versiones legadas no queden inválidas por una restricción global nueva.
- Investigar cualquier interbloqueo o timeout; verificar que cualquier reintento sea idempotente. No habilitar si hay escrituras parciales, auditoría de éxito sin mutación confirmada, vínculos duplicados o carreras no resueltas.
- Repetir pruebas sobre el protocolo y las implementaciones definitivos después de cambios relevantes. T066 requiere ambos lados reales de edición y primera asignación, no solo simulaciones.
- Registrar en [quickstart.md](quickstart.md) únicamente evidencia efectivamente obtenida. La autorización de datos reales, estrategia CRM y publicación son decisiones separadas.
