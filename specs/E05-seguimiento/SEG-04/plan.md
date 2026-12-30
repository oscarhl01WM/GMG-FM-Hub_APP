# Plan de implementación: SEG-04 — envío controlado a HubSpot

**Rama**: `OH_SEG-04_Envio-hubspot` | **Fecha**: 2026-12-29 | **Especificación**: [spec.md](spec.md)

**Estado**: implementación en curso, sin envíos reales. Las decisiones institucionales D-03, D-04, P-07 y SEG04-D01/D02 y los controles de identidad y concurrencia descritos abajo bloquean los efectos reales o el comportamiento afectado. SEG-03 y SEG-05 son dependencias; no se presupone que estén implementadas.

## Summary

Permitir solicitar el envío de un resultado completo por asignación, desde el diálogo de guardado o desde el resultado guardado, y por grupo mediante SEG-03. El servidor autentica y autoriza al aceptar cada fila; transaccionalmente conserva la revisión, intención, versión congelada y bloqueo de campos. Un procesador independiente de la navegación despacha la solicitud durable; confirmación y protección histórica se registran juntas. Una respuesta incierta no provoca reenvío automático ni éxito ficticio. Por decisión posterior del responsable, no se requiere aprobación manual por tipo: se validan los vínculos existentes y los metadatos actuales de HubSpot al enviar. La interfaz consulta el estado real sin borrar la captura local.

**Correspondencia existente**: TIP-01 configura el tipo a partir del nombre interno de una propiedad principal de negocio y permite propiedades especiales locales o vinculadas por nombre interno; RUT-01 vincula cada actividad al valor interno de una opción de esa propiedad. TIP-02 y RUT-03 copian la configuración a la actividad y a la asignación. SEG-04 debe aprovechar esas referencias y el snapshot de la asignación, sin exigir que se capturen otra vez ni presumir una segunda pantalla o tabla de mapeo. El responsable definió añadir opciones faltantes sin eliminar existentes para selección múltiple y reemplazar valores en selección única y otros tipos aplicables; el uso productivo de las correspondencias sigue sujeto a D-03/P-08.

**Controles para implementación**: la aceptación y el despacho validan en servidor la correspondencia existente; antes de escribir se comprueban la existencia, el tipo y las opciones aplicables en HubSpot. No se requiere autorización adicional por tipo en configuración. La inicialización del singleton y el cambio de lector se coordinan para que ninguna instancia antigua pueda interpretar `State = 1` como ausencia si hay evidencia previa. Los envíos individuales y grupales solo pueden habilitarse con protección y evidencia de US3. Los logs de despacho no contienen credenciales ni valores sensibles y se prueban explícitamente.

**Destino confirmado por el responsable**: el ID del negocio almacenado en el Hub (`StudentRecord.HubspotDealId`) identifica directamente el negocio de HubSpot a actualizar. El servidor obtiene ese ID a partir de la asignación y no permite que el cliente lo sustituya. Si HubSpot devuelve una identidad distinta, se conserva el tratamiento de resultado incierto acordado.

**Coordinación de implementación**: un único responsable integra los cambios compartidos en `Program.cs`, `HubDbContext`, contratos de resultado, protección, retiro y snapshot EF; las pruebas y cambios independientes se integran respetando ese orden. El retiro cancela solo antes del despacho y espera la resolución después; la protección de US3 precede cualquier activación externa. La integración de interfaz grupal espera SEG-03 y la resolución operativa de resultados inciertos espera SEG-05; los componentes independientes pueden desarrollarse con dobles sin presentar esas dependencias como terminadas.

## Technical Context

- **Lenguajes y plataforma**: TypeScript/Next.js/React para web; C#/.NET 10 y ASP.NET Core para API; código separado por repositorio y capas. Node según `frontend/package.json`.
- **Dependencias**: servicios y autorizadores de resultados y asignaciones existentes; `Gmg.Common.Core` 1.1.6, EF Core/SQL Server y clientes HTTP de HubSpot existentes. Reutilizar por ambiente la cuenta y configuración de la API, incluida `HubSpot:ServiceKey` y el pipeline configurado; no crear una segunda credencial. El cliente de escritura puede ser propio y no debe heredar reintentos de lectura. La cuenta se asume administradora; un rechazo por permisos se presenta como fallo sin omitir autorización del Hub.
- **Persistencia**: nueva migración EF, diseñador y snapshot en `../GMG-FM-HubDatabase_DB/Migraciones/`, con nuevo script SQL incremental idempotente en la raíz; no alterar migraciones ni scripts aplicados. Como corrección preexistente adicional incluida por el responsable, una migración independiente y su script `020-seg01-inicializacion-capacidad.sql` crean el singleton de capacidad con `Id = 1, State = 1` cuando falte, sin alterar una fila ya existente. Esto es independiente de activar SEG-04 y debe coordinarse con su proveedor de evidencia para conservar el historial real.
- **Pruebas**: xUnit y Jest/React Testing Library; datos sintéticos y dobles aislados. La estrategia de nuevas suites de integración/E2E está pendiente: no crearla por este plan. Validaciones SQL y funcionales autorizadas se registran por separado.
- **Rendimiento y escala**: no hay tiempos ni concurrencia aprobados para esta feature. La generación 2026–2027 de hasta 160 estudiantes es límite de alcance del proyecto, no una prueba de capacidad; no inventar SLO ni tamaños de lote.
- **Restricciones**: una cuenta y propiedades vinculadas existentes, validadas al enviar; no crear propiedades, no usar secretos o datos sensibles en logs, no IA, sin despliegue ni telemetría nuevos. Lectura CRM ordinaria por caché; la verificación directa forma parte de la sincronización autorizada. No prometer atomicidad entre SQL y HubSpot.
- **Alcance**: API, UI individual y coordinación para grupo; ejecución y evidencia duraderas. Políticas de mapeo, respuesta ambigua, conciliación, disponibilidad y retención requieren decisiones identificadas.

## Constitution Check

**Constitución revisada**: 4.3.0. «Bloqueado» limita la parte indicada y no autoriza una excepción.

| Tema y principio | Solución o evidencia y referencias | Antes de investigación | Después del diseño |
|------------------|------------------------------------|------------------------|--------------------|
| Alcance y trazabilidad (I) | SEG-04 backlog, AC01–AC04, [spec.md](spec.md), dependencias SEG-03/05. Excluir buzones e imágenes. | Cumple | Cumple en diseño; grupo depende de SEG-03. |
| Datos y reglas (II) | Identidad por negocio/asignación, snapshots y revisiones; [data-model.md](data-model.md). | Bloqueado P-07 | P-07 limita validaciones no definidas; D-04/SEG04-P01 bloquean destino no verificable. |
| Seguridad y privacidad (III) | Sesión, actor y permisos por fila al aceptar; revocación posterior según RF-005; controles de mapeos, datos y secretos. | Bloqueado D-03 | Diseño condicionado: revalidar otros controles antes del despacho sin inferir permisos CRM; aprobación y retención pendientes. |
| Arquitectura y límites (IV) | Capas existentes, EF/SQL y frontend separado; [contracts/](contracts/). | Cumple | Cumple en diseño sujeto a protocolo compartido y revisión con RUT-05. |
| HubSpot, IA y efectos externos (IV–V) | Registro durable y evidencia; sin escritura por defecto, reenvío incierto ni creación de propiedades. No se usa IA. | Bloqueado SEG04-D01/D02 | Bloqueado hasta aprobación de identidad, mapeo, autorización, respuesta y conciliación; [research.md](research.md). |
| Interfaz y accesibilidad (VI) | [contracts/interfaz.md](contracts/interfaz.md), teclado, estados, tooltip y diseño responsivo. | Cumple | Cumple en diseño; cambios sin guardar resueltos por SEG04-P02 y validación práctica pendiente. |
| Pruebas unitarias y documentación (VII) | [quickstart.md](quickstart.md): casos aislados, errores, permisos y concurrencia; sin afirmar ejecución. | Cumple | Cumple como plan; pruebas institucionales y de carreras requieren ejecución autorizada. |

No se concede excepción constitucional. Ninguna habilitación depende solo de una bandera de interfaz o configuración local.

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o conflicto | Responsable | Impacto técnico y trabajo bloqueado | Trabajo independiente | Condición de desbloqueo | Estado / resolución |
|-------------|----------------------|-------------|--------------------------------------|-----------------------|-------------------------|---------------------|
| D-03 / P-08 / INT-02 / SEG04-D01 | Validar el uso para escritura de las correspondencias existentes por tipo y ambiente, valores, evento y evidencia. | Belkis, Fundación Monge, administración HubSpot y TI | La configuración de TIP-01 identifica propiedades; no duplicarla ni solicitar otra cuenta/credencial por defecto. La habilitación real conserva las validaciones de uso. | Implementar reglas generales de añadir/reemplazar con la conexión existente y probar con configuración sintética. | Validar uso real por tipo/ambiente y procedencia de confirmación. | Resueltos añadir/reemplazar y reutilización de la conexión existente con cuenta administradora asumida; validación real pendiente. |
| D-04 / constitución II | Identidad de contacto/negocio, pipeline y frescura del destino al despachar. | Fundación Monge, CRM y TI | El destino es el ID de negocio almacenado para el estudiante; no seleccionar otro por inferencia. La capacidad de la cuenta se asume y los rechazos se informan. | Reutilizar conexión por ambiente y probar identidad con datos sintéticos. | Comprobar el ID devuelto, estado y pipeline; tratar fusiones y rechazos reales. | El responsable confirmó `StudentRecord.HubspotDealId` como ID del negocio a actualizar. El adaptador comprueba ID, estado activo, archivo y pipeline con dobles; falta validación en el ambiente real. |
| P-07 / SEG-01 | Campos, rangos y validaciones por tipo no aprobados. | Fundación Monge y Coordinación | Bloquea comportamiento no definido. | Pruebas con snapshots y reglas confirmadas o sintéticas. | Decisión por campo/tipo. | Parcialmente resuelta. |
| SEG04-D02 / INT-03 / SEG-05 | Conciliación de estado desconocido, reintentos y política operativa. | Fundación Monge, administración HubSpot y TI (propuestos) | No reenviar ni liberar bloqueo incierto; operación real bloqueada sin conciliación. | Transiciones seguras y pruebas sin red. | Política con evidencia, permisos, control de procesos vivos y cierre de ambigüedad. | Pendiente. |
| SEG04-D03 / SEG-03 | Incorporación del envío grupal y resultados por fila. | Responsable de producto y Coordinación (propuestos) | No integrar UI o captura grupal ausente. | Contrato y casos sintéticos por fila. | Acordar e implementar integración con SEG-03. | Selección grupal resuelta; integración pendiente. |
| SEG04-P01 / RF-004–005 / RUT-05 | Orden entre retiro y despacho; destino válido frente a cambios y fusión CRM. | Responsable de producto; CRM y TI para validación de identidad (propuestos) | La carrera retiro/despacho debe respetar RF-022; una fusión puede causar efecto antes de detectar una respuesta distinta. | Implementar cancelación antes de despacho, espera después de su inicio y pruebas de carrera; fallar cerrado con destino ambiguo. | Validar técnicamente el protocolo y la política de fusión e identidad con CRM/TI. | Resuelta la regla de retiro: cancelar antes del despacho y esperar si ya inició o pudo iniciar; validación de identidad/fusión pendiente. |
| SEG04-P02 / RF-001 | Botón independiente cuando hay cambios sin guardar. | Responsable de producto | Solicitar guardar los cambios antes de ofrecer el botón independiente y volver a comprobar elegibilidad; conservar «Guardar y enviar» del diálogo. | Implementar y probar ambos caminos. | Decisión del responsable. | Resuelto: pedir guardar antes de enviar. |
| SEG04-P03 / constitución III | Retención y protección de valores mínimos persistidos para despacho y evidencia. | Fundación Monge y TI (propuestos) | Bloquea configuración productiva y purga de datos de envío. | Definir mínimo necesario y pruebas sintéticas. | Aprobación de retención, protección y acceso. | Pendiente. |
| SEG04-P04 / RF-008 y RF-017 | Estado visible si todas las opciones ya existen y no se modifica ninguna propiedad. | Responsable de producto | Distinguir evidencia de lectura y confirmación de envío; no fabricar un efecto remoto. | Implementar y probar check «Ya estaba en HubSpot» con verificación confiable. | Decisión del responsable. | Resuelto: check con mensaje específico, sin afirmar que se hizo un envío. |
| SEG04-P05 / RF-018 / TIP-01 | Las propiedades numéricas no están admitidas hoy en configuración y captura, aunque el responsable definió reemplazo para números. | Responsable de producto; implementación coordinada con TIP-01/SEG-01 | No se puede capturar un campo numérico vinculado sin ampliar las capas y validaciones existentes. | Planificar soporte numérico de extremo a extremo; no inferir rangos de negocio no definidos. | Acordar validaciones no definidas de P-07 antes de aplicarlas. | Regla de reemplazo resuelta; soporte numérico por implementar. |
| SEG04-P06 / RF-020 | Tratamiento de campos opcionales vinculados sin valor. | Responsable de producto | No enviar ni borrar el valor remoto; `0` y `false` explícitos cuentan como presentes. | Implementar y probar la omisión con las reglas de presencia de SEG-01. | Decisión del responsable. | Resuelto: omitir y conservar lo existente. |

## Project Structure

### Documentation (this feature)

```text
specs/E05-seguimiento/SEG-04/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   ├── resultados-y-envios.md
│   └── interfaz.md
├── quickstart.md
└── tasks.md  # fase posterior; no lo crea este plan
```

### Source Code (repository root)

```text
../GMG-FM-BackEndHub_APP/backend/
├── src/Hub.Api/Controllers/ActivityResultsController.cs
├── src/Hub.Api/Program.cs                                  # composición compartida
├── src/Hub.Business/ActivityResults/                        # contratos y reglas existentes
├── src/Hub.Repositories/ActivityResults/                    # autorización, evidencia y transacción
├── src/Hub.Repositories/RouteAssignments/SqlActivityRetirementExecutor.cs # coordinación de retiro
├── src/Hub.Repositories/Persistence/HubDbContext.cs          # esquema compartido
├── src/Hub.Models/                                          # entidades necesarias
└── tests/Hub.UnitTests/ActivityResults/                     # pruebas aisladas

frontend/src/app/shared/students/[id]/activity-results/
├── activity-result-form.tsx
├── activity-result-screen.tsx
├── activity-results-client.ts
├── result-evaluation.tsx
├── result-correction.tsx
└── pruebas existentes de componentes y cliente

../GMG-FM-HubDatabase_DB/
├── Migraciones/                                             # migración, diseñador y snapshot nuevos
└── <siguiente>-seg-04-envios.sql                             # numerar al implementar
```

**Decisión de estructura**: ampliar capas existentes; reservar carpeta de dominio de envíos bajo Business/Repositories/Models y un procesador alojado en la API con acceso por servicios de dominio, sujeto a revisión operativa. El worker `worker/src/Hub.SyncWorker/WorkerRunner.cs` inicia sincronización de estudiantes y no procesa envíos; no reutilizarlo como si ya fuera una cola. Esto no altera que la caché sea programada y ejecutada por la API. El diseño grupal se integra cuando exista SEG-03. Los nombres nuevos se confirman en tareas. `Program.cs`, `HubDbContext`, snapshot EF, `ActivityResult*`, contrato HTTP, protección y retiro son compartidos: una persona responsable por archivo y contrato acordado antes de paralelizar.

### Secuencia de diseño para implementación

1. Acordar [contratos](contracts/resultados-y-envios.md), autorización y estados; mantener guardia cerrada y escrituras deshabilitadas. Coordinar SEG-01, RUT-05, SEG-03 y SEG-05. Incorporar soporte numérico de extremo a extremo sin inventar rangos de negocio.
2. Implementar persistencia de intención, evidencia y barreras mediante migración/script nuevos; comprobar bloqueos y versiones sin transacción SQL abierta durante HTTP. No registrar confirmaciones sintéticas en producción.
3. Diseñar procesador con aceptación durable, despacho marcado antes de HTTP y resultado desconocido conservador tras caídas. Ninguna expiración de lease reencola una llamada posiblemente iniciada; no prometer exactamente una vez.
4. Conectar consulta y acciones individuales, respetando permisos y estados del servidor; aplicar SEG04-P02 a cambios locales sin guardar. Reservar contrato grupal hasta integración SEG-03.
5. Ejecutar [quickstart.md](quickstart.md) y revisar aprobaciones, scripts, accesibilidad y errores antes de habilitación autorizada. Desactivar impide nuevos despachos y coordina los ya iniciados; no promete cancelar un efecto externo en curso.

## Complexity Tracking

| Complejidad o excepción | Motivo | Alternativa descartada | Aprobación / referencia |
|-------------------------|--------|------------------------|-------------------------|
| Intención durable y protección en transacción; HTTP separado | Recuperación y bloqueo al navegar o reiniciar. | Dos llamadas de cliente pueden dejar guardado sin intención; mantener transacción SQL durante red retiene bloqueos. | RF-007–RF-010, RF-016; diseño propuesto. |
| Estado incierto y barrera durable | La respuesta puede perderse después de un efecto remoto. | Tratar timeout como fallo y repetir puede duplicar efectos. | RF-011, SEG04-D02; activación pendiente. |
| Barrera compartida retiro/despacho y destino | La verificación previa no es atómica con cambios externos ni una fusión CRM. | Confiar solo en caché o en una verificación anterior deja carreras. | SEG04-P01; regla de retiro resuelta, validación CRM pendiente. |
