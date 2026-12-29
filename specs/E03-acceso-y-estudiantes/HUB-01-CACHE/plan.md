# Plan de implementación: caché de datos de estudiantes

**Rama**: `OH_HUB-01_Cache` | **Fecha**: 2026-12-28 | **Especificación**: [spec.md](spec.md)

## Summary

La API utilizará SQL Server como caché compartida para valores autorizados de negocios y contactos, más los datos mínimos del propietario necesarios para coordinación. Una lectura normal devuelve el último valor disponible sin esperar el refresco y sin aviso por actualizar. La propia API programa y ejecuta una carga inicial y refrescos cada ocho horas o cuando detecta datos vencidos. El worker de sincronización queda fuera de esta feature. Ante indisponibilidad real de HubSpot, los datos con más de 24 horas se mantienen y muestran un aviso. Si la carga inicial falla, la lista puede presentar resultados parciales indicados como tales.

La identidad y sus relaciones siguen perteneciendo a `STUDENT`. Una generación de asociación evita que una lectura anterior a un cambio de contacto se publique después, incluso en la secuencia A→B→A. Un lease con generación de ejecución y cola persistente limita el trabajo global y permite recuperar procesos interrumpidos. El diseño, sus alternativas y límites están en [research.md](research.md), [data-model.md](data-model.md) y [contracts/api.md](contracts/api.md).

## Technical Context

**Lenguajes/versiones**: C#/.NET 10; TypeScript, React y Next.js existentes; Node.js 24 según plantilla del proyecto.

**Dependencias**: ASP.NET Core, EF Core/SQL Server, `Gmg.Common.Core` 1.1.6; cliente HTTP de HubSpot existente. Sin nuevo servicio externo ni paquete de cola.

**Persistencia**: SQL Server compartido y separado por ambiente; migración EF con metadatos/snapshot y script SQL idempotente incremental en `../GMG-FM-HubDatabase_DB/`. Proteger datos en tránsito y reposo según TI. No aplicar cambios a un ambiente compartido durante la planificación.

**Validación prevista**: xUnit para lógica y adaptadores; Jest/React Testing Library para estados de UI y contratos. La herramienta de integración y E2E sigue sin definirse; no seleccionar ni introducir una suite nueva. Comprobaciones funcionales con datos sintéticos y ambientes autorizados según [quickstart.md](quickstart.md).

**Plataforma**: navegador y API ASP.NET Core. La programación vive en un servicio alojado dentro de la API; TI debe validar la disponibilidad del proceso. El worker de sincronización queda fuera de esta feature.

**Metas medibles**: tres oportunidades de refresco al día, separadas inicialmente por ocho horas; 100 consultas repetidas con caché vigente sin lecturas de los registros CRM implicados; sin concurrencia de refrescos equivalentes y con límites configurables por ambiente. Antes de habilitar datos reales, TI y el responsable deben definir volumen de estudiantes, usuarios concurrentes, presupuesto de solicitudes a HubSpot y umbrales aceptables de latencia, carga SQL, CPU y memoria. Medir línea base y resultado con ese perfil, incluyendo percentiles y consultas SQL por solicitud; el número y los umbrales no se infieren. Si se exceden, optimizar y repetir la medición antes de habilitar la operación, preservando la autorización por registro y el control de cuenta por solicitud.

**Alcance**: lista, ficha y otros lectores actuales/futuros de valores de contacto y negocio; resolución del propietario para coordinación por ID y correo. No cachear metadata, actividades, tipos de actividad ni el catálogo general de propietarios. `estado`, `pipeline`, archivado y asociaciones siguen las reglas de HUB-01; el refresco de perfiles no descubre nuevos negocios por sí solo.

Las búsquedas completas de propietario por correo sin coincidencias o con varias coincidencias se conservan durante el intervalo configurado, inicialmente ocho horas, para no repetirlas por cada solicitud. Una falla de HubSpot no se interpreta como ausencia: conserva el último éxito y aplica reintentos acotados. El resultado se asocia a una cuenta y una generación, sin duplicar su correo en la proyección; cualquier futuro cambio de correo debe invalidar la resolución en la misma transacción y evitar publicaciones tardías.

## Constitution Check

**Versión revisada**: 4.3.0. La revisión previa y posterior aplica los mismos controles; las validaciones institucionales pendientes no se presentan como aprobadas.

| Tema y principio | Solución o evidencia y referencias | Antes de investigación | Después del diseño |
|------------------|-----------------------------------|------------------------|--------------------|
| Alcance y trazabilidad (I) | HUB-01/HUB-02, INT-01A y FR-001–018; sincronización e identidad se mantienen diferenciadas. | Cumple | Cumple |
| Datos y reglas de negocio (II) | `STUDENT` identifica el negocio; generación de asociación protege A→B→A; refrescos y exclusiones verificables en [data-model.md](data-model.md). | Cumple | Cumple |
| Seguridad, permisos y privacidad (III) | Autorización y sesión por solicitud; datos mínimos, sin PII en logs y no-store; la activación con datos reales está bloqueada por HUB-01-D02. | Cumple para diseño; activación bloqueada | Cumple para diseño; activación bloqueada por HUB-01-D02 |
| Arquitectura y límites (IV) | API → Business/Repositories; EF/SQL; programación y ejecución en la API; worker fuera de alcance; contratos en [api.md](contracts/api.md). | Cumple | Cumple |
| HubSpot, IA y efectos externos (IV–V) | Lecturas por lote autorizadas, sin escritura CRM; metadata excluida; IA no aplica. Lecturas directas limitadas a operaciones expresamente definidas. | Cumple | Cumple |
| Interfaz y accesibilidad (VI) | Mantener UX y sistema visual existentes; mensajes accesibles para indisponibilidad y resultados parciales, no para refresco normal. | Cumple | Cumple |
| Pruebas unitarias y documentación (VII) | Casos y comandos en [quickstart.md](quickstart.md); pruebas unitarias para caminos, errores y límites; documentación de operación. | Cumple | Cumple |

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o conflicto | Responsable | Impacto técnico y trabajo bloqueado | Trabajo independiente | Condición de desbloqueo | Estado / resolución |
|-------------|----------------------|-------------|--------------------------------------|-----------------------|-------------------------|---------------------|
| HUB-01-D06 / especificación | Horario operativo y capacidad para tres oportunidades diarias; ocho horas como base. | TI y responsable, propuestos | Disponibilidad de la API y cuota compartida requieren configuración y medición. | Diseño, pruebas sintéticas y parámetros sin secretos. | Definir ventana, cuota y disponibilidad del host. | Frecuencia resuelta; operación pendiente. |
| CACHE-D01 / sesión | Refresco sin aviso; durante falla, mostrar datos >24 h con aviso, incluso coordinación. | Responsable | Un cambio o desactivación de propietario en CRM puede tardar mientras dure la falla; cuentas locales y permisos se revalidan. | Implementar y probar reglas aprobadas. | Validar controles institucionales para datos reales. | Resuelta por responsable. |
| HUB-01-D02 / constitución | Acceso real, propiedades, mapeo de propietarios, seguridad y retención de PII. | TI, Seguridad y administración CRM, propuestos | Uso de datos reales y activación productiva. | Implementar con dobles y datos sintéticos; esquema propuesto. | Validación institucional y política de retención. | Pendiente. |
| CACHE-D02 / alojamiento de API | Disponibilidad del proceso de API y recuperación tras reinicios. | TI, propuesto | La API debe permanecer activa para ejecutar tres oportunidades durante el día; si está detenida no puede refrescar. | Temporizador interno, persistencia de próxima ejecución y pruebas sintéticas. | Validar alojamiento, disponibilidad continua y recuperación. | Programación interna resuelta; disponibilidad pendiente. |
| CACHE-D03 / análisis de rendimiento | Definir volumen representativo, concurrencia y umbrales para latencia, carga SQL, CPU, memoria y tráfico compartido de HubSpot. | TI y responsable, propuestos | No se puede declarar aceptable la carga ni habilitar datos reales con un umbral supuesto. | Implementación y pruebas con datos sintéticos pueden avanzar. | Acordar el perfil y límites, medir línea base y resultado, corregir excedentes y repetir la medición. | Pendiente. |
| HUB-01-D05 / sincronización | El endpoint existente de identidad está restringido a Development. | Responsable y TI | Nuevas identidades/cambios de asociación dependen del flujo de HUB-01; no conectar programación productiva a un endpoint inexistente. | Caché de identidades locales existentes y sus pruebas. | Habilitación y validación del flujo de identidad por su propia tarea. | Pendiente para ambientes fuera de Development. |

## Project Structure

### Documentación de esta funcionalidad

```text
specs/E03-acceso-y-estudiantes/HUB-01-CACHE/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/api.md
└── quickstart.md
```

### Código y archivos a modificar o crear durante la implementación

```text
../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/
├── Program.cs                                   # DI, HTTP y servicio alojado
├── Controllers/StudentsController.cs            # lista, ficha y lectura directa autorizada
├── Students/HubSpotProfileClient.cs               # adaptador origen por lote
├── Students/HubSpotOwnerLookupClient.cs           # adaptador origen de propietarios
└── Students/StudentCacheProcessor.cs              # nuevo proceso alojado en API
../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Students/
├── StudentContracts.cs, StudentDirectoryService.cs # puertos y casos de uso
├── StudentCacheService.cs                        # nuevo servicio común y resolución por cuenta
└── StudentBusinessAuthorizationContextResolver.cs # contexto de autorización por cartera
../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Students/ # entradas, ejecuciones, generación
../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/
├── Persistence/HubDbContext.cs                   # configuración de entidades
└── Students/StudentRepository.cs y StudentCacheRepository.cs
../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Students/ # pruebas de unidad
frontend/src/shared/utils/students-api/students-api.ts
frontend/src/app/shared/students/students-list.tsx
frontend/src/app/shared/students/[id]/student-profile.tsx
frontend/src/app/shared/students/ y frontend/src/shared/utils/students-api/ # pruebas unitarias
../GMG-FM-HubDatabase_DB/Migraciones/              # migración, designer y snapshot
../GMG-FM-HubDatabase_DB/                          # nuevo script incremental
```

La implementación deberá revisar el árbol real antes de crear archivos, coordinar `Program.cs`, contratos, contexto y snapshot, y crear la rama `OH_HUB-01_Cache` en el repositorio de BD desde `main` únicamente al comenzar los cambios de BD. El snapshot y los scripts se generan sin modificar migraciones ya aplicadas. La escritura explícita en HubSpot sigue fuera de alcance.

### Diseño de ejecución

1. Registrar una capa de lectura común en Business para estado/perfil/propietario; la caché se carga de SQL por conjuntos. Mantener interfaces de origen separadas y permitir acceso directo solo en refrescos/sincronizaciones definidos o una operación explícita autorizada. No usar un `DbContext` scoped desde `Parallel.ForEachAsync`.
2. Las identidades autorizadas y la generación de asociación se consultan en conjunto. Un único trabajo persistente por necesidad se incorpora a una cola acotada; el procesador alojado en la API crea su propio ámbito por unidad de trabajo. El SQL compartido coordina instancias; cancelar una petición no cancela un trabajo compartido.
3. Al vencer la entrada se devuelve el último éxito sin aviso y se solicita refresco. Para ausencias iniciales, `GET` retorna `202` y `Retry-After`; el frontend conserva «Cargando estudiantes…» y vuelve a solicitar sin crear trabajos duplicados. Al concluir, `200`; si falla, `200` parcial con indicador o `503` cuando no existe ningún resultado disponible. La ficha sin valor disponible retorna `503`, sin convertir ausencia de caché en `404`.
4. La API registra fallo de origen por objeto/entrada y último éxito por dato; el aviso se activa solo cuando un dato autorizado que interviene en el resultado, sus filtros o totales supera 24 horas y hay evidencia de indisponibilidad de HubSpot para ese dato. No inferir caída global de un fallo individual. Las respuestas normales omiten avisos de refresco; no exponer identificadores CRM ni datos de otros usuarios.
5. El trabajo toma un lease SQL con token de generación, procesa lotes de hasta 100 IDs de negocio/contacto y deduplica propietarios. Inicialmente ejecutar un lote a la vez y un ritmo configurable por ambiente; el límite efectivo debe validarse frente a la cuota compartida de la cuenta y otras integraciones. En `429` y fallas transitorias, respetar `Retry-After` cuando exista, usar esperas y reintentos acotados; errores permanentes no se repiten indefinidamente.
6. La sincronización de identidades incrementa atómicamente la generación cuando cambia el contacto. Cada publicación compara esa generación, el ID local y el token vigente de ejecución en una transacción breve; nunca mantener una transacción abierta durante HTTP. El refresco vencido o de un lease perdido no puede escribir.
7. Un servicio alojado en la API comprueba periódicamente la próxima ejecución global persistida en SQL y, al llegar su momento, encola una pasada de caché. La fecha programada avanza cada ocho horas independientemente de lecturas bajo demanda; el lease y la clave única evitan duplicados entre instancias. Al reiniciar, si existe una oportunidad vencida, se encola como máximo una recuperación y se restablece la siguiente oportunidad sin lanzar pasadas atrasadas en paralelo. El worker y el endpoint de identidad exclusivo de Development no intervienen. Si todas las instancias de API están detenidas no hay refresco: la disponibilidad continua del host requiere validación de TI.
8. La API persiste el inicio y cierre de cada ejecución, sus resultados completo/parcial/fallido y conteos procesados/exitosos/fallidos, además de medir antigüedad, llamadas y duración sin registrar PII. Una ejecución interrumpida o recuperada no se marca completa ni duplica conteos. Identificar ejecuciones interrumpidas y recuperarlas sin tormenta de reintentos. Una advertencia de >24 h debe desaparecer tras actualizar los datos implicados.
9. `StudentBusinessAuthorizationContextResolver` construye, para un caso de uso que deba evaluar una edición, el `BusinessAuthorizationContext` a partir del estado del negocio y el propietario de la caché. Traduce el estado reconocido al ciclo de vida existente y resuelve una cuenta local por correo sin distinguir mayúsculas solo si el propietario está activo y la coincidencia es única. Si no puede resolverla, no asigna propietario y deja que `BusinessAuthorizationService` evalúe las demás autorizaciones; si el estado de negocio no se conoce, usa `Unknown` y conserva el rechazo vigente de mutaciones. La cuenta, sesión, rol y coberturas locales se revalidan por solicitud. Se usa la última información CRM disponible también durante una caída conforme a CACHE-D01. No se crean endpoints de edición en esta feature; los casos de uso que se incorporen deberán invocar este punto común antes de autorizar la mutación.
10. Medir y registrar el número de consultas SQL para autorizar una lista. El flujo actual puede volver a leer la cuenta por cada estudiante; si supera el presupuesto acordado con TI, agrupar esas lecturas dentro de la solicitud, preservando decisión por registro, auditoría de denegaciones y revocación entre solicitudes. No cachear sesiones ni decisiones de autorización.
11. Auditar todos los consumidores de CRM bajo `backend/src/` y clasificar los lectores de valores de registros, metadata, refrescos, sincronizaciones y solicitudes directas explícitas. Las lecturas ordinarias de contacto/negocio usan la capa común; las excepciones permitidas conservan sus flujos. La auditoría incluye controladores, servicios y adaptadores fuera de las carpetas de estudiantes y registra los resultados sin PII.

## Complexity Tracking

| Complejidad o excepción | Necesidad | Alternativa descartada | Aprobación / referencia |
|-------------------------|-----------|------------------------|------------------------|
| Caché SQL y lease con token | Compartir entre instancias, recuperación y rechazo de escrituras tardías. | Caché en memoria se pierde y multiplica refrescos entre instancias. | [research.md](research.md); constitución IV. |
| Datos mínimos del propietario | Resolver coordinación y cartera con la misma política. | Consultar al propietario por solicitud mantiene dependencia de HubSpot. | Excepción autorizada en spec FR-006A y constitución 4.3.0. |
| Uso de coordinación con antigüedad >24 h | Mantener servicio durante caída según decisión del responsable. | Bloquear al vencer no cumple la decisión posterior. | Spec FR-009; acceso institucional y controles siguen sujetos a HUB-01-D02. |
