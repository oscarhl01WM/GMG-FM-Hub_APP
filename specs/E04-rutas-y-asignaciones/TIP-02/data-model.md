# Modelo de datos propuesto: TIP-02

## Tipos y actividades

| Entidad | Campos relevantes | Reglas |
|---------|--------------------|--------|
| Tipo | Identidad y metadatos actuales, `TypeTemplate` (JSON), `defaultCriterion` opcional, `IsPlaceholder` booleano, versión y generación de sincronización | `TypeTemplate` contiene `schemaVersion` y `specialProperties`. El criterio es `null` o un criterio válido; no contiene módulos. `IsPlaceholder` inicia en `false` para tipos nuevos y existentes; su uso para crear espacios reservados en rutas pertenece a una funcionalidad futura y no cambia sincronización, asignación ni vinculación a HubSpot. |
| Actividad | Identidad y origen actuales, `ActivityTemplate` (JSON), `criterion` opcional para registros pendientes, versión y auditoría | Plantilla contiene `schemaVersion`, `specialProperties`, `modules` y `localFields`. Se copia por valor al crear; cambios posteriores al tipo no la alteran. |
| Propiedad especial | ID estable, nombre, tipo, origen local o remoto, nombre interno y opciones para propiedades remotas, indicador de captura requerida | Conservar las propiedades y opciones existentes. Metadatos de HubSpot son verificados por servidor y no se sustituyen por valores arbitrarios de cliente. |
| Campo local de actividad | ID estable, nombre, tipo `text` y configuración de captura | Se define en la actividad, solo texto y nunca se prepara para envío a HubSpot. Mantener en `specialProperties` las propiedades heredadas del tipo; los `localFields` son adicionales a ellas. |
| Módulo | ID estable, nombre y criterio | Nombre no vacío; criterio requerido y distinto de `modules`. Ningún módulo se asigna por separado. |

**Criterio**: objeto `{kind, minimum}`. `kind` admite `minimumGrade`, `attendance`, `passFail` o `modules`; `minimum` es obligatorio solo para nota, decimal entre 0 y 100 con máximo dos decimales. Al seleccionar nota se propone 70; el usuario puede cambiarlo. Para los demás criterios `minimum` es `null`. En módulos solo se admiten los tres primeros.

Las columnas persistentes del criterio pueden ser JSON singular con validación de aplicación o columnas equivalentes, siempre que el contrato del criterio sea inequívoco. Los nombres definitivos de columna se fijan en la migración y el mapeo; no usar listas como semántica de múltiples criterios activos.

## Estado de configuración y asignabilidad

Un tipo sin criterio no se sincroniza. Una actividad válida para configuración tiene un criterio válido y, si es `modules`, uno o más módulos, todos válidos. La sincronización puede insertar una actividad `modules` sin módulos: es una excepción de creación, con estado calculado `pending_configuration`. Los registros existentes sin criterio o con datos inválidos después de la migración también quedan pendientes. `ready` indica configuración válida; una actividad oculta no es asignable aunque esté configurada. Mantener `availableForSelection` de origen distinto del estado de configuración. La asignación futura debe verificar ambos y permisos en servidor.

Al guardar configuración se exige validez completa; una actividad pendiente de módulos permanece visible para corregirse. La migración no elimina actividades existentes. Cuando existan asignaciones vigentes, el guardado de criterio/módulos se coordinará atómicamente con la creación o retiro de asignaciones; sin esa integración no se habilitan asignaciones. Las asignaciones retiradas y referencias históricas no bloquean por sí mismas.

## Migración

0. Incorporar `IsPlaceholder` como booleano no nulo con valor inicial `false`, incluyendo todos los tipos existentes; permitir editarlo con control de versión. Su uso para crear espacios reservados corresponde a una funcionalidad futura.
1. En `ACTIVITY_TYPE.SpecialProperties` y `CATALOG_ACTIVITY.SpecialProperties`, envolver cada array existente en el objeto de plantilla correspondiente con versión 1. La plantilla de actividad comienza con `modules` y `localFields` vacíos. Conservar ID, opciones, indicadores y demás datos de cada elemento; rechazar o reportar registros que no se puedan convertir en vez de descartarlos silenciosamente.
2. Convertir lista de criterios vacía a ausencia, una entrada válida a criterio único y más de una o una entrada inválida a ausencia y condición pendiente; no inferir ni escoger una. El responsable confirmó que no necesita conservar listas múltiples. Los tipos sin criterio se omiten de futuras sincronizaciones.
3. Retirar `ACTIVITY_TYPE.DefaultCompanyInternalName` y `CATALOG_ACTIVITY.CompanyInternalName`; no convertir automáticamente sus valores en propiedades. No retirar propiedades especiales de Compañía ya existentes en los arrays.
4. Crear migración EF con diseñador y snapshot y script SQL idempotente de intervalo en raíz del repositorio de BD después de `008-rut-01-catalogo-actividades.sql`. Ajustar restricciones JSON a las nuevas columnas. No reescribir migraciones anteriores. Verificar SQL y migración equivalentes, especialmente nombres, índices, predeterminados y transformaciones con arrays vacíos y poblados.
5. Antes de operar en ambientes compartidos, TI revisa destino, cambios y aplicación ordenada; respaldos y coordinación de versiones se acuerdan conforme al procedimiento vigente. La API no aplica migraciones al arrancar.

## Reservas y concurrencia

Las reservas de nombres internos remotos representan las propiedades actualmente vinculadas de los tipos. En una única transacción con versión de tipo, calcular altas y bajas, rechazar nombres ya reservados y persistir plantilla y reservas; aplicar control de versión aun si solo cambia el criterio. Las copias existentes de actividades conservan los metadatos de propiedades retiradas del tipo. Sincronizar metadatos solo en la plantilla actual del tipo; no sobrescribir las copias. Eliminar reserva de la propiedad retirada permite reutilizarla en un tipo vigente, sin modificar copias anteriores.

La sincronización conserva generación y bloqueo por tipo. Tras consulta remota, verificar bajo el bloqueo que el tipo aún tiene el criterio esperado y la generación vigente; si no, no aplicar la respuesta y presentar motivo/reintento. Las actualizaciones de origen no cambian criterios ni plantillas ya personalizados.

## Funcionalidades futuras

La relación actividad-estudiante copiará la plantilla al asignarse y preservará su versión y resultados históricos; las asignaciones retiradas seguirán consultables. Reasignar crea una nueva copia y resultados vacíos. La evaluación de nota, asistencia, aprobado/reprobado y módulos y la captura pendiente de propiedades se definen en [spec.md](spec.md), y su diseño de persistencia pertenece a las respectivas features.
