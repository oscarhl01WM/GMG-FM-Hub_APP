# Investigación preliminar: RUT-01

**Estado**: decisiones técnicas propuestas; P-07, ASIGNACIONES, PREDETERMINADOS y ACCESO-CRM permanecen bloqueados según [plan.md](plan.md). La investigación no sustituye decisiones de negocio o aprobaciones institucionales.

## Origen y actualización

**Decisión**: leer las propiedades principales configuradas en TIP-01 mediante el adaptador existente de metadatos de negocio y mantener una reconciliación de actividades propia e independiente de la sincronización de tipos. La propiedad principal no almacena sus opciones en TIP-01. Las opciones de selección generan actividades; propiedades sin opciones, como texto, no generan actividades.

**Motivo**: [TIP-01](../TIP-01/spec.md) RF-006 difiere estas opciones; el adaptador `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityTypes/HubSpotPropertyClient.cs` ya consulta metadatos y aplica controles y reintentos acotados. La sincronización actual procesa opciones de propiedades especiales, no las principales.

**Alternativas**: confiar en opciones ya almacenadas en el tipo (no existen), o ampliar el endpoint de sincronización administrativa de tipos (su alcance corresponde a tipos y no al catálogo de RUT-01).

## Reconciliación y errores

**Decisión**: validar cada respuesta completa por tipo antes de aplicar una transacción corta; reconocer por identidad provisional tipo + valor de origen. Con respuesta válida, incorporar nuevas, actualizar nombres, aplicar ocultación explícita y ocultar las ausentes; reactivar las que reaparezcan activas. Conservar configuración e historial. En caso de fallo, conservar el estado previo de ese tipo y comunicarlo; otros tipos válidos pueden procesarse de forma independiente.

**Motivo**: FR-002 y CAT-03; una respuesta válida pero incompleta puede ocultar actividades temporalmente y debe comunicarse como riesgo, no presentarse como completitud garantizada.

**Alternativas**: borrar ausentes (destruye referencias) o tratar error como lista vacía (oculta datos sin evidencia).

Dos actualizaciones simultáneas pueden obtener respuestas de momentos distintos y aplicar la más antigua al final. La estrategia elegida es reservar atómicamente una generación monotónica por tipo antes de la consulta remota y comparar esa generación al aplicar los cambios en una transacción corta; una generación anterior nunca se aplica después de una reserva posterior. Si la ejecución posterior falla o se cancela, la anterior permanece obsoleta y se conserva el estado previo. La reserva debe sobrevivir a reinicios y funcionar entre instancias; no mantener una transacción abierta durante la lectura remota. Cancelación o desconexión nunca equivalen a una lista vacía. La persistencia y sus garantías se implementarán y validarán con SQL autorizado después de resolver la identidad.

Rechazar un cambio del tipo de la propiedad respecto al tipo configurado y conservar los datos anteriores; nunca interpretarlo como una lista vacía. Para propiedades seleccionables, una lista explícita vacía válida sí oculta las actividades ausentes; una lista ausente, malformada, con valores o `hidden` inválidos, opciones externas o de origen no identificado es fallo y no puede ocultarlas. Una propiedad de un tipo que legítimamente no tiene opciones no equivale a respuesta malformada. La regla `externalOptions: false` está confirmada en TIP-01 para las propiedades previstas, no para cualquier propiedad futura. Mantener validación del adaptador y comunicar errores sanitizados.

## Identidad y SQL

**Decisión confirmada**: el responsable indicó que el valor interno de opción es estable. Se usa tipo + valor exacto, con clave local y un índice por huella; antes de aplicar se compara el valor completo y se rechazan posibles colisiones. La etiqueta es el nombre visible.

**Motivo**: FR-002 y ACCESO-CRM; etiquetas pueden cambiar. El comparador del adaptador y SQL Server deben acordar igualdad sin inventar normalizaciones; una colación binaria por sí sola no resuelve necesariamente diferencias por espacios finales.

**Alternativas**: nombre visible (inestable), o confiar en comprobaciones de aplicación sin restricción/concurrencia (no protege inserciones simultáneas). La representación física y el índice exactos se cierran solo con pruebas en SQL autorizado.

## Edición e historial

**Decisión del responsable del 2026-12-25**: permitir la edición mientras la funcionalidad de asignaciones no existe. Antes de habilitar asignaciones debe incorporarse una fuente autoritativa y un protocolo transaccional compartido; entonces una dependencia indisponible debe cerrar la edición.

**Motivo**: FR-005–FR-006 y principio II. Existe el catálogo de actividades, pero aún no existen entidades de ruta ni asignación en HubDbContext. `rowversion` sobre actividad detecta ediciones concurrentes, pero no garantiza por sí sola exclusión frente a una inserción de asignación.

**Alternativas**: consulta previa sin exclusión mutua o stub que siempre retorne cero; ambas permiten carreras o autorización incorrecta. Selección concreta de aislamiento/bloqueo queda pendiente de diseño conjunto y prueba de intercalación con SQL Server.

Las asignaciones futuras deben conservar una instantánea de configuración al asignar; una nueva asignación de ruta usa la configuración vigente, pero el historial anterior no cambia. RUT-01 define el contrato de integración; la feature de asignaciones implementa la instantánea.

## Predeterminados y validaciones

**Decisión implementada**: RUT-01 amplía el contrato de tipos con criterios y Compañía. Al crearse una actividad se copian estos predeterminados y las propiedades especiales; las sobrescrituras locales y cambios posteriores al tipo permanecen independientes.

**Motivo**: TIP-02–TIP-03 y TIP-07; los valores, criterios y clases confirmadas están en el spec. Nota mínima de 0 a 100 consta en TIP-01; no extrapolar escalas de asistencia, reglas de módulos ni obligatoriedad de campos propios.

**Alternativas**: presumir campos de tipo inexistentes o usar reglas del prototipo; ninguna aporta una fuente aprobada. El responsable confirmó que P-07 sigue pendiente; se requiere definición de Fundación Monge/Coordinación antes de completar validaciones y escenarios.

## Trazabilidad mínima del catálogo

**Decisión**: por indicación del responsable, conservar usuario y fecha de creación y última edición de cada actividad, sin añadir un historial detallado de eventos del catálogo. La trazabilidad de asignaciones y completitudes corresponde a features posteriores.

**Motivo**: esta delimitación satisface la necesidad expresada para el catálogo. Los controles de acceso y los eventos generales de seguridad aplicables se mantienen; debe conciliarse la redacción de AUTH-02 FR-014 con esta decisión específica.

**Sincronización**: el responsable confirmó que todo cambio confirmado de origen cuenta como edición: se registra el usuario que inició la sincronización y la fecha del cambio. Una repetición sin cambios o una consulta fallida no altera esos datos; la creación registra sus propios datos de creación.

## Autorización y UI

**Decisión**: crear operaciones de catálogo propias con comprobación de sesión y rol SuperAdmin en servidor; mantener el alcance independiente de TIP-01. Ubicar la página en el submenú administrativo. Seguir el sistema visual y probar teclado, foco y tamaños representativos.

**Motivo**: FR-003 y arquitectura existente. `ActivityTypesController` y la sincronización administrativa exigen SuperAdmin; la navegación actual también protege Administración.

**Alternativa**: reutilizar endpoints de tipos para el catálogo (mezclaría responsabilidades).

## Ejecución por etapas y decisiones abiertas

El incremento integra lista, sincronización, persistencia y edición parcial. Se validó con datos sintéticos en SQL y HTTP; aún no se ha ejecutado una sincronización real con HubSpot en esta sesión. Las decisiones y sus condiciones de cierre se conservan en [pendientes.md](pendientes.md). Esta separación no elimina requisitos de la feature ni autoriza un proveedor ficticio de asignaciones, predeterminados o persistencia en la aplicación.

## Ubicación de los artefactos

**Decisión**: trasladar la feature completa a `specs/E04-rutas-y-asignaciones/RUT-01/` y actualizar `.specify/feature.json` para cumplir las convenciones del repositorio y preservar la resolución de Spec Kit.

**Motivo**: la configuración secuencial de Specify produjo inicialmente una carpeta que no seguía la convención de épica y tarea.

**Alternativas**: mantener la carpeta previa (no cumple el gate) o mover solo el plan (separa la feature del resolvedor). Ninguna excepción fue necesaria.
