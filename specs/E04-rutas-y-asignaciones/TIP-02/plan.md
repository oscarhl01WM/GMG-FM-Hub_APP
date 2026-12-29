# Plan de implementación: TIP-02 — criterios y plantillas de actividades

**Rama actual**: `MG_TIP-02_Editar-tipos-y-configurar-actividades`  
**Fecha**: 2026-12-28  
**Especificación**: [spec.md](spec.md)  
**Estado**: implementación, pruebas automáticas, validación SQL sintética y revisión estática de HTML y estilos completadas; no se comprobó el renderizado en navegador.

## Resumen

Completar la creación y edición de tipos con un criterio opcional, plantilla editable y casilla «Permitir espacios reservados en rutas» desmarcada por defecto; permitir configurar un único criterio, módulos y campos locales de texto en actividades; trasladar la sincronización del catálogo a su pestaña; y reemplazar las columnas JSON específicas por plantillas extensibles. Las actividades sincronizadas de tipos sin criterio se omiten. Una actividad con criterio de módulos se sincroniza pendiente, y no es asignable hasta configurar al menos un módulo válido. La captura, evaluación, asignaciones e historial corresponden a funcionalidades posteriores.

## Contexto técnico

- **Frontend**: Next.js, React y TypeScript, Node.js 24; ubicación `frontend/src/app` y componentes compartidos existentes.
- **Backend**: ASP.NET Core/.NET 10, capas Api, Business, Repositories y Models; SQL Server mediante EF Core. Sin cambios de responsabilidad entre capas.
- **Persistencia**: migración, diseñador, snapshot y SQL idempotente en `../GMG-FM-HubDatabase_DB/`; coordinación de versiones y despliegue de contrato entre los tres repositorios.
- **Pruebas**: Jest y React Testing Library; xUnit para casos de lógica y controladores. Las estrategias de integración y extremo a extremo permanecen pendientes; la validación funcional de SQL requiere una base sintética autorizada.
- **Límites**: solo Super admin configura y sincroniza; HubSpot se consulta desde backend y no se habilitan escrituras. No se implementan asignaciones ni resultados de estudiantes.

## Comprobación de la constitución

**Versión revisada**: 4.0.0. La situación es la misma antes de investigación y después del diseño salvo las condiciones expresadas en la tabla.

| Tema y principio | Solución y evidencia | Antes | Después |
|------------------|----------------------|-------|---------|
| Alcance y trazabilidad (I) | [spec.md](spec.md), decisiones entregadas y actualización de reglas y RUT-01 en fase documental. | Cumple | Cumple condicionado a actualizar documentos al implementar. |
| Datos y reglas (II) | [data-model.md](data-model.md), criterio exclusivo, copia independiente, migración que marca configuraciones inválidas. | Cumple | Cumple; historial se coordina con asignaciones futuras. |
| Seguridad y privacidad (III) | Autorización SuperAdmin en API, versiones de concurrencia, datos sintéticos; verificaciones transaccionales de asignaciones como prerrequisito futuro. | Cumple | Cumple. |
| Arquitectura (IV) | Capas actuales, contratos DTO y migraciones en repo de BD. | Cumple | Cumple. |
| HubSpot y efectos externos (IV–V) | Lecturas existentes con metadatos validados; no escribir ni enviar campos locales. | Cumple | Cumple. |
| Interfaz y accesibilidad (VI) | Sistema visual, un criterio por selección, pestañas con teclado, estados y mensajes accesibles, diseño responsivo. | Cumple | Cumple. |
| Pruebas y documentación (VII) | Casos en quickstart; actualizar reglas y contratos afectados. | Cumple | Cumple condicionado a completar pruebas y documentación al implementar. |

## Decisiones y dependencias

| ID | Decisión e impacto | Estado y responsable |
|----|--------------------|---------------------|
| Q1 | Tipos sin criterio se omiten; `modules` crea una actividad pendiente que no se asigna hasta completar configuración. | Resuelto por responsable. |
| Q2 | Se eliminan columnas de Compañía y no se exige conservar su contenido; criterios múltiples no necesitan conservarse, pero no se selecciona arbitrariamente uno. | Resuelto por responsable; migración en [data-model.md](data-model.md). |
| Q3 | Asignación, captura, evaluación e historial quedan en features posteriores. | Resuelto por responsable. |
| Q4 / TIP-08 | El criterio determina la aprobación; la actividad solo se completa cuando el criterio está aprobado y todas las propiedades requeridas tienen valor. La ausencia se informa como captura pendiente y no cambia el estado del criterio. | Resuelto por la decisión posterior de SEG-01/SEG-02; se actualiza la documentación y se coordina la feature futura. |
| Q5 | El indicador se usará en el futuro para crear espacios reservados del tipo en rutas; las reglas de sincronización, asignación y vinculación a HubSpot se mantienen. | Resuelto por responsable; coordinar su uso con la funcionalidad futura de rutas. |
| P-03 / P-07 | Otros estados de reportes y validaciones no acordadas. | Pendiente Fundación Monge/Coordinación; no bloquea configuración acordada. |
| Asignaciones vigentes | Antes de habilitar asignaciones se debe integrar un control atómico con la edición y rechazar configuración incompleta. No afirmar que existe hoy. | Dependencia futura; bloquea habilitación de asignaciones, no este incremento. |
| Datos reales y despliegue | Aplicación de migraciones y acceso a HubSpot en ambientes compartidos siguen el procedimiento de TI. | Validación institucional pendiente. |

## Diseño y secuencia de implementación

1. **Alinear reglas y estado actual**. Actualizar `docs/insumos/reglas-negocio-y-decisiones-tecnicas.md`, `modelo-datos-borrador.md` y referencias afectadas de RUT-01/TIP-01. Señalar que exclusividad reemplaza AND (SEG-02), que Compañía ya no es un campo dedicado (ACT-05/TIP-07), que la propiedad requerida indica captura pendiente (TIP-08) y las excepciones de sincronización con módulos. Diferenciar los registros históricos de sus reglas vigentes.
2. **Modelo y migración**. Extender `Hub.Models/ActivityTypes/ActivityType.cs`, `Hub.Models/Activities/CatalogActivity.cs` y `Hub.Repositories/Persistence/HubDbContext.cs`; incorporar en el tipo un booleano `IsPlaceholder` persistido con valor inicial `false` y aplicarlo también a registros existentes; reemplazar `SpecialProperties` por `TypeTemplate` y `ActivityTemplate`, conservar las propiedades especiales existentes al transformarlas y eliminar las dos columnas de Compañía. Adoptar un criterio singular opcional por tipo/actividad y marcar las listas múltiples anteriores para corrección sin elegir un criterio. Especificar elegibilidad calculada y coherente. Generar nueva migración EF, `.Designer.cs`, snapshot y SQL idempotente consecutivo tras 008; no alterar migraciones previas. Detalles y restricciones en [data-model.md](data-model.md).
3. **Reglas y servicios**. Ajustar `Hub.Business/Activities/ActivityCriteria.cs`, `ActivityConfigurationRules.cs` y contratos para validar exclusividad, precisión y ámbitos. Tipo permite ausencia; actividad configurada exige criterio y, para `modules`, módulos válidos; módulo admite solo los tres criterios permitidos. Campos agregados a actividad solo texto local. Mantener identidad de propiedades y metadatos remotos protegidos.
4. **Tipos y reservas**. Adaptar `Hub.Business/ActivityTypes/CreateActivityTypeService.cs`, `ActivityTypeContracts.cs`, `ActivityTypeQueryService.cs`, `SynchronizeActivityTypesService.cs`, `UpdateActivityTypeDefaultsService.cs`, `Hub.Repositories/ActivityTypes/ActivityTypeRepository.cs` y `Hub.Api/Controllers/ActivityTypesController.cs`. Crear edición atómica con versión de fila y reservas remotas: altas/bajas de reserva y plantilla se guardan juntas; revalidar metadatos con HubSpot sin mantener abierta la transacción de SQL durante E/S externa. Preservar IDs estables y rechazar colisiones. No modificar las copias de actividades existentes.
5. **Catálogo y sincronización**. Ajustar `Hub.Business/Activities/SynchronizeActivitiesService.cs`, `ActivityContracts.cs`, `Hub.Repositories/Activities/ActivityCatalogRepository.cs` y `Hub.Api/Controllers/ActivitiesController.cs`. Comprobar elegibilidad antes de consulta y nuevamente bajo el bloqueo de aplicación del tipo: si el criterio cambió o se quitó, no crear actividades desde una respuesta obsoleta; no interpretar una omisión como catálogo vacío ni ocultar actividades existentes. Conservar generación monotónica, control de concurrencia, configuración personalizada y auditoría existentes. Devolver omisiones y razones; criterio de módulos crea configuración pendiente sin módulos. Detalles en [contracts/api.md](contracts/api.md).
6. **Frontend de tipos**. Adaptar `frontend/src/shared/components/criteria-fields/criteria-fields.tsx`, `frontend/src/app/admin/activity-types/activity-type-form.tsx`, `activity-type-defaults.tsx`, `special-properties-form.tsx`, `activity-types-page.tsx` y `activity-types-client.ts`. Una selección de criterio; 70 inicial para nota mínima; máximo dos decimales; creación y edición de plantilla, criterio y casilla «Permitir espacios reservados en rutas»; eliminar Compañía dedicado. Tratar errores de validación, versión y reserva.
7. **Frontend de actividades y sincronización**. Adaptar `frontend/src/app/shared/activities/activity-editor.tsx`, `activities-client.ts`, `activities-catalog.tsx`, `activities-page.tsx` y `frontend/src/app/admin/synchronization/synchronization-tabs.tsx`; crear piezas por ruta si hacen falta. Editar módulos y agregar/quitar campos de texto locales; mostrar configuración pendiente y motivo de no asignabilidad. Incorporar pestaña Actividades con el enfoque de tipos, progreso, resumen y omisiones. Ajustar flechas, Home/End, foco y ARIA para tres pestañas. Mantener autorizaciones en servidor.
8. **Validar y documentar**. Actualizar pruebas unitarias relevantes, correr comprobaciones de frontend y backend y validar migración y SQL con datos sintéticos cuando exista base autorizada. Aplicar [quickstart.md](quickstart.md) y registrar cualquier prueba bloqueada. Sin pruebas o conexiones con datos reales sin autorización.

## Contratos y propiedad de cambios

[contracts/api.md](contracts/api.md) fija las formas propuestas y errores antes de implementar. Los cambios de tipo y de actividad se coordinan como un solo contrato entre API y frontend; la migración y el código que la usa se entregan coordinados entre repositorios. Un responsable modifica cada contrato y componente compartido para evitar cambios simultáneos incompatibles. La compatibilidad de despliegue es una decisión operativa: la migración y los consumidores del nuevo contrato deben desplegarse coordinados; no se promete compatibilidad con el contrato antiguo.

Responsabilidad de integración: el trabajo de contratos HTTP y servicios compartidos se coordina desde la rama TIP-02; los cambios de frontend, API y migración se entregan juntos. El orden operativo es revisar y aplicar la migración autorizada, y desplegar coordinadamente API y frontend con el contrato nuevo.

## Riesgos y decisiones técnicas

- El indicador se conserva para una funcionalidad futura de rutas; TIP-02 no implementa la creación de espacios reservados ni altera las reglas de sincronización, asignación o vinculación a HubSpot.
- La transición de JSON debe conservar las propiedades y opciones existentes; las columnas de Compañía sí se eliminan por decisión explícita. Criterios múltiples no se seleccionan arbitrariamente.
- La actividad pendiente de módulos existe por excepción de sincronización; no puede guardarse como configuración válida ni asignarse hasta completarse. Sin feature de asignación, la garantía se comunica y verifica antes de habilitarla.
- Al retirar una propiedad remota del tipo se libera su reserva vigente de forma atómica; las copias de actividades conservan sus metadatos y no se modifican. La nueva vinculación en otro tipo sigue sujeta a la unicidad de reservas vigentes.
- Q4 cambia el significado de «requerida para completar» en documentación y textos. Conservar compatibilidad semántica de datos hasta acordar el nombre final, sin afirmar que el campo faltante reprueba.
