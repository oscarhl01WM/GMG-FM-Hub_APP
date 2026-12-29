# Recomendación: caché de perfiles de estudiantes

## Status

Recomendación revisada el 28 de diciembre de 2026. No se modificó código ni esquema de base de datos. La [especificación posterior](../../specs/E03-acceso-y-estudiantes/HUB-01-CACHE/spec.md) registra las decisiones del responsable: refresco transparente cada ocho horas; si HubSpot está indisponible, continuar mostrando el último dato y avisar cuando supere 24 horas desde la última actualización exitosa; e incluir por excepción datos mínimos del propietario necesarios para coordinación. El horario operativo queda por definir.

## Source Materials

- Solicitud de esta sesión: refrescar desde HubSpot al menos tres veces al día, reducir lecturas repetidas y conservar negocio/contacto como identidad. La API programa y ejecuta la caché; el worker existente no interviene.
- `specs/E03-acceso-y-estudiantes/HUB-01/spec.md` y `plan.md`: lectura CRM directa en HUB-01 y caché futura pendiente de decidir.
- `backend/src/Hub.Api/Students/HubSpotProfileClient.cs` y `backend/src/Hub.Business/Students/StudentDirectoryService.cs`: acceso actual a perfil, estado y coordinador.
- `backend/src/Hub.Repositories/Students/StudentRepository.cs` y `backend/src/Hub.Repositories/Persistence/HubDbContext.cs`: identidad persistida por negocio y contacto.
- [HubSpot: lectura en lote de objetos CRM](https://developers.hubspot.com/docs/api-reference/legacy/crm/using-object-apis): la API admite lecturas por lote de hasta 100 IDs.

## Goal / Intent Alignment

Reducir la cantidad de solicitudes repetidas a HubSpot y hacer que lista, ficha y demás consumidores lean el mismo dato normalizado. La identidad de cada estudiante debe seguir correspondiendo al negocio de HubSpot y a su contacto asociado; la caché debe contener solo propiedades aprobadas y no reemplazar las reglas de autorización.

## Current State

- `StudentRecord` persiste `HubspotDealId` y `HubspotContactId`; el ID de negocio es único. Los otros campos de perfil no se persisten.
- `HubSpotProfileClient` obtiene el perfil directamente de HubSpot. Para cada negocio lee contacto y negocio y, cuando hay coordinador asignado, también resuelve el propietario.
- `StudentDirectoryService.ListAsync` obtiene los estados del directorio, luego lee los perfiles de los negocios con estado reconocido antes de aplicar filtros y paginar en bloques de 20. Limita esa lectura a cuatro en paralelo por solicitud, pero varias solicitudes pueden producir muchas llamadas simultáneas a CRM. El estado ya usa lectura por lote de deals en grupos de 100, con lecturas individuales de respaldo para IDs que no aparecen en el lote.
- La ficha llama a HubSpot de nuevo para estado y perfil. `StudentsController` desactiva el almacenamiento de respuestas HTTP; esa política no es una caché de datos y debe continuar aislando respuestas por usuario.
- La lista de coordinación también resuelve en HubSpot el propietario por el correo de la cuenta; cachear solo el perfil dejaría activa esa llamada. El filtro de cartera usa el ID del propietario. La lectura actual autoriza por rol; el servicio de autorización contempla mutaciones por cartera y estado, pero recibe el contexto de cada caso de uso. No debe suponerse que todos los flujos ya utilizan el perfil CRM para sus decisiones.
- El worker existente dispara la sincronización de identidades, pero su programación y alojamiento están pendientes; las rutas actuales de sincronización solo se registran en Development. No existe aún un refresco de caché programado listo para producción.
- HUB-01 registró una futura caché cada dos horas y prohibió servir datos antiguos ante una falla. Las aclaraciones posteriores del responsable sustituyen esos comportamientos en la nueva feature: frecuencia inicial de ocho horas y conservación de los últimos datos durante la indisponibilidad de HubSpot.

## Constraints / Open Questions

- **Permisos por cartera:** la propiedad de asignación del coordinador y los datos mínimos del propietario necesarios para coordinación usan la misma política que los demás valores no llave. La autorización se evalúa por solicitud con los datos disponibles; un cambio de asignación puede tardar hasta el siguiente refresco exitoso en reflejarse y una falla puede prolongar ese intervalo.
- **Datos vencidos y fallas:** mostrar el último valor exitoso sin avisos durante el refresco normal. Si HubSpot está indisponible y el dato tiene más de 24 horas, continuar mostrándolo con un aviso. La política aplica también a coordinación. Cuando falte un dato necesario para decidir un permiso, no conceder el permiso basado en ese dato; las demás condiciones de autorización se evalúan por solicitud.
- **Campos cacheados:** confirmar el inventario de campos y consumidores, incluyendo `estado`, `pipeline`, coordinación, correo y teléfono; reducirlo a las propiedades autorizadas que consume el Hub.
- **Base de datos:** la opción recomendada añade persistencia y una migración. Cuando se avance a implementación, crear la rama equivalente en `GMG-FM-HubDatabase_DB`, según la instrucción de esta sesión.
- **Horario operativo:** se proponen las 06:00, 14:00 y 22:00 en `America/Costa_Rica`, programadas en la propia API. Confirmar horario, disponibilidad continua del host, volumen, límites de HubSpot y protección de datos. Tres oportunidades no garantizan tres refrescos exitosos si HubSpot falla o la API está detenida.

## Options Considered

| Opción | Ventajas | Riesgos y costo |
| --- | --- | --- |
| Refrescar HubSpot dentro de la solicitud que detecte datos vencidos | Implementación inicial sencilla y dato actualizado en esa solicitud | Varias solicitudes concurrentes pueden disparar lecturas repetidas o una carga de directorio completa; la latencia y una caída de HubSpot afectan directamente a la UI. |
| Caché en memoria del proceso API con temporizador | Fácil de integrar y rápida en una sola instancia | Se pierde al reiniciar, se duplica entre instancias y no coordina varias réplicas. No fija una política compartida de frescura. |
| Tabla SQL compartida, refresco programado coordinado por API y lecturas desde caché | Sobrevive reinicios, se comparte entre instancias y reutiliza SQL Server y EF Core existentes. Permite limitar y medir el tráfico a CRM. | Requiere migración, política de privacidad/retención y coordinación del refresco. La latencia debe medirse en la infraestructura real. |
| Caché distribuida nueva, por ejemplo Redis | Buena latencia y coordinación entre instancias | Añade infraestructura y operación que hoy no están aprobadas ni justificadas por mediciones de carga. |

## Recommendation

Adoptar la tercera opción: una caché persistente compartida en SQL Server, administrada íntegramente por la API y accesible mediante una capa única de lectura para todos los consumidores. Los métodos de la API que proporcionan datos de HubSpot deciden si usan la caché, si hace falta refrescarla y cómo actuar ante una falla. La API programa el refresco y el worker existente no participa. Añadir memoria local solo si las mediciones muestran que SQL es un cuello de botella y se define cómo mantener coherentes las instancias.

1. Guardar una fila por identidad de negocio, incluyendo `HubspotDealId`, el `HubspotContactId` con el que se obtuvo el perfil, únicamente las propiedades permitidas y el momento UTC del último éxito. Mantener el estudiante como fuente de identidad y conservar negocios separados aunque compartan contacto. Si cambia el contacto, invalidar o excluir el perfil anterior. Al publicar un refresco, comprobar de forma atómica que el contacto siga siendo el mismo para impedir que una lectura anterior al cambio reponga datos incorrectos.
2. Cubrir estado y perfil mediante la misma capa de datos. La propiedad de coordinador y los datos mínimos del propietario necesarios para identificar y evaluar coordinación comparten frecuencia y política ante fallas con los demás campos no llave. No guardar decisiones de autorización ni respuestas específicas de usuarios: evaluar permisos por solicitud usando la información disponible.
3. Preservar el alcance por pipeline y archivados al refrescar. Distinguir una ausencia confirmada, un campo vacío y un fallo o respuesta parcial; no interpretar una respuesta incompleta como eliminación. El refresco de perfiles existentes no descubre por sí solo negocios nuevos ni cambios de asociación: la sincronización de identidades sigue siendo necesaria.
4. Programar tres oportunidades separadas ocho horas: 06:00, 14:00 y 22:00 de Costa Rica como propuesta. Un servicio alojado en la API programa y ejecuta el refresco; el worker existente no participa. La API recupera una oportunidad vencida tras reiniciarse sin lanzar múltiples ejecuciones atrasadas a la vez. Si la API no está activa, no puede refrescar; validar disponibilidad del host con TI.
5. Leer deals y contactos en lotes de hasta 100 IDs y deduplicar contactos y propietarios. Las lecturas por lote de objetos no incluyen asociaciones: mantener su obtención en la sincronización de identidad. Limitar globalmente la concurrencia y el ritmo entre instancias, considerando otras integraciones que consuman la misma cuota de HubSpot. Ampliar el manejo existente de `429` y fallas transitorias con pausas y reintentos acotados, respetando `Retry-After` cuando esté presente; confirmar los límites aplicables a la cuenta.
6. Coordinar con un lease persistente en SQL que se renueve durante la ejecución. Usar una versión de ejecución o mecanismo equivalente para impedir que un proceso cuyo lease venció sobrescriba al sucesor. Escribir en lotes pequeños sin mantener una transacción SQL abierta durante las llamadas HTTP y evitar que un resultado viejo sustituya uno más reciente.
7. En cada lectura, la capa de datos de la API comprueba la frescura en SQL; no iniciar un barrido completo desde una solicitud. Cuando falte una entrada o esté vencida, la API registra una señal de trabajo compartida, deduplicada y acotada, atendida por la propia API en segundo plano con los mismos límites globales. La ejecución programada también invoca esa lógica de la API. Calentar la caché de forma controlada antes de habilitar el tráfico normal.
8. Mostrar los últimos datos sin advertencias durante el refresco normal. Si HubSpot está indisponible y los últimos datos superan 24 horas desde la actualización exitosa, continuar mostrándolos con un aviso; aplicar la misma política a coordinación y los demás campos no llave. Ante fallas conservar el último éxito sin actualizar su fecha y distinguir ejecuciones parciales. Cuando falte un dato necesario para conceder un permiso, no concederlo a partir de ese dato.
9. Si una entrada nunca se ha obtenido, la ficha debe informar indisponibilidad. Cuando falten datos durante la primera carga, la lista permanece cargando sin advertencia; si la carga falla, muestra los estudiantes autorizados disponibles y advierte que los resultados, filtros y totales son parciales.
10. Registrar por ejecución duración, progreso, éxitos, fallos, llamadas y fecha del último éxito, sin datos personales ni credenciales. Alertar ante antigüedad excesiva, ejecuciones perdidas o parciales y saturación. Tres inicios no garantizan tres refrescos exitosos.

La lista actual evalúa filtros y opciones de coordinación sobre el directorio completo antes de paginar. La caché reduce llamadas a HubSpot, pero persiste el costo de leer y procesar filas en SQL y memoria. Medirlo y, si hace falta, mover filtros y paginación a SQL preservando permisos por negocio, opciones y semántica de búsqueda; evitar consultas SQL individuales por estudiante.

## Planning Handoff

- **Siguiente skill:** `draft-implementation-plan` para concretar contratos, programación y migración.
- **Supuestos que debe preservar el plan:** negocio y contacto siguen identificando la relación; no guardar respuestas CRM genéricas; consumidores comparten la capa de caché; todos los campos no llave, incluida la asignación del coordinador, usan la misma frecuencia y política ante fallas; refrescos con concurrencia y reintentos limitados; autorización se evalúa por solicitud usando esos campos cacheados. La lectura, programación, vigencia, actualización, coordinación y recuperación de la caché son responsabilidad de la API; el worker no participa.
- **Archivos/sistemas iniciales:** contratos `IStudentProfileReader`/`IStudentStateReader`, `HubSpotProfileClient`, `StudentDirectoryService`, `StudentsController`, `HubDbContext`, `StudentRepository`, registro de DI en `Program.cs`, `HUB-01/spec.md`, `HUB-01/plan.md`, contratos de `HUB-02` y el repositorio de base de datos.
- **Decisiones por cerrar:** horario; validación de campos autorizados, límites y operación por ambiente. Actualizar HUB-01 y HUB-02 conforme al comportamiento elegido.
- **Validación a planificar:** medir llamadas CRM y carga SQL antes/después; probar cambios concurrentes de contacto, negocios que comparten contacto, carreras al vencer el lease, respuestas parciales, estado y archivado, filtros, propietarios, vencimiento y fallas, límites de frecuencia y permisos con datos cacheados. Validar programación y recuperación con datos sintéticos. No se define una herramienta nueva de integración o E2E en esta recomendación.
