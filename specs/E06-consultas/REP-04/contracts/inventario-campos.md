# Inventario de campos de estudiante y negocio — REP-04

**Estado:** el responsable confirmó el uso de campos que ya existen en el Hub o ya se reciben de HubSpot, conservando los accesos actuales. Las notas de decisiones pendientes de la tabla son antecedentes del inventario inicial. No se agregan fuentes o propiedades nuevas. Este documento no contiene datos reales.

**Fuentes revisadas:** `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Students/HubSpotProfileClient.cs`, `Hub.Models/Students/StudentRecord.cs`, `StudentCrmCacheRecord.cs` y `Hub.Business/Students/StudentContracts.cs`. La lectura ordinaria debe usar la caché común y conservar sus estados y frescura.

| Campo o grupo | Origen y correspondencia | Uso existente | SuperAdmin | Coordinación |
|---|---|---|---|---|
| Nombre | Contacto HubSpot `firstname` → `FirstName` | Identidad mostrada en consultas | Visible actualmente en consulta autorizada; selección adicional pendiente | Igual, sujeta a autorización por registro |
| Apellidos | Contacto `lastname` → `LastName` | Identidad mostrada en consultas | Visible actualmente en consulta autorizada; columna individual pendiente | Igual, sujeta a autorización por registro |
| Identificación | Contacto `cedula` → `Identification` | Columna de consultas individuales | Visible actualmente en consulta autorizada | Igual, sujeta a autorización por registro |
| Correo | Contacto `email` → `Email` | Usado por el Hub en el perfil | Exposición adicional pendiente | Exposición adicional pendiente |
| Teléfono celular | Contacto `telefono_celular` → `Phone` | Usado por el Hub en el perfil | Exposición adicional pendiente | Exposición adicional pendiente |
| Estado del negocio | Negocio `estado` → `State` | Columna de consultas individuales | Visible actualmente en consulta autorizada | Igual, sujeta a autorización por registro |
| Pipeline | Negocio `pipeline` → `Pipeline` | Ámbito interno SoyCambio | Exposición adicional pendiente | Exposición adicional pendiente |
| Especialidad técnica | Negocio `especialidad_tecnico` → `TechnicalSpecialty` | Dato CRM en caché; confirmar representación | Exposición adicional pendiente | Exposición adicional pendiente |
| Especialidad | Negocio `especialidad` → `Specialty` | Columna de avance | Visible actualmente en REP-01 autorizada | Igual, sujeta a autorización por registro |
| Coordinación | Negocio `coordinador_a_cargo` → `CoordinatorId`, nombre mediante caché de propietario | Nombre visible; ID interno no expuesto | Nombre disponible en consultas autorizadas; ID pendiente | Igual, sujeta a autorización por registro; ID pendiente |
| Período de permanencia | Negocio `periodo_de_ingreso` → `Period`, con cobertura `PeriodRead` | Columna de consultas individuales | Visible actualmente en consulta autorizada | Igual, sujeta a autorización por registro |
| Identidad local y asociación | `StudentRecord.Id`, `HubspotDealId`, `HubspotContactId`, `AssociationGeneration` | Identidad técnica y enlace entre contacto y negocio | No exponer automáticamente; decisión pendiente | No exponer automáticamente; decisión pendiente |
| Cobertura y diagnóstico de caché | `ContactIdAtFetch`, `PeriodRead`, `Archived`, estados de componente, fechas de lectura/fallo y categorías | Control técnico, frescura y elegibilidad | No exponer automáticamente; decisión pendiente | No exponer automáticamente; decisión pendiente |

Los datos de actividades, resultados, rutas e historial pertenecen a sus entidades y reglas; no se incorporan automáticamente como campos locales adicionales. Las columnas propias de REP-01 y REP-03 conservan sus reglas, y REP-02 no muestra datos individuales.

**Pendiente REP04-D01:** responsables funcionales, administración CRM y seguridad (propuestos) deben validar inventario por atributo, su presentación, alcance y permiso por perfil; no se presupone aprobación por aparecer en una fuente o caché. La implementación independiente puede usar datos sintéticos. No se ha accedido a HubSpot ni a datos reales para este inventario.

## Evidencia adicional sobre el perfil existente

El controlador `StudentsController` permite consultar la ficha a SuperAdmin y Coordinación; `CachedStudentDirectoryService.GetAsync` comprueba la acción de lectura para el estudiante antes de devolver `StudentProfileItem`, que ya incluye correo y teléfono. Las consultas REP-01 y REP-03 admiten los mismos roles y también autorizan los negocios antes de leer sus perfiles. Esta evidencia acredita que esos campos se muestran en la ficha individual existente; no demuestra por sí sola la aprobación de su exposición en listados o exportaciones masivas, ni modifica REP04-D01. La revisión automática rechazó agregar esos campos a las respuestas de reportes mientras esa validación siga pendiente.

## Confirmación del responsable

El responsable confirmó expresamente: «utiliza los campos existentes en hub y los que ya se traen de hubspot. No agregues más que eso». La solicitud original exige que estén disponibles en las consultas y su exportación, manteniendo los accesos actuales. Correo y teléfono ya se reciben en `StudentCrmCacheRecord` y se devuelven en la ficha de estudiante existente a los mismos roles de las consultas, con autorización de lectura por negocio. Esta confirmación no autoriza agregar propiedades de HubSpot nuevas, acceder a otras fuentes ni cambiar los permisos existentes.

Los selectores individuales incluyen nombre, apellidos, correo, teléfono, identificador local de estudiante, identificadores de negocio y contacto de HubSpot, generación de asociación, pipeline, especialidad técnica, especialidad, y archivado, además de las columnas originales. El identificador interno del propietario de coordinación no se muestra: las consultas existentes protegen esa referencia y la instrucción conserva sus accesos. Los datos técnicos de funcionamiento de la caché no se trataron como atributos del estudiante.
