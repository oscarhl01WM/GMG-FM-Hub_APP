# Implementation Plan: REP-04 — Exportación y columnas de consultas

**Rama Git observada**: `main` | **Identificador de Spec Kit**: `REP-04` | **Fecha**: 2026-12-30 | **Especificación**: [spec.md](spec.md)

**Base revisada:** frontend `f4da4e5`, backend `158246c`, base de datos `bd5907c`, todos en `main`; el directorio REP-04 tiene artefactos sin seguimiento. El valor `BRANCH` de setup-plan identifica la feature, no una rama Git nueva. No se creó ni cambió rama.

**Base de implementación (T001):** frontend y backend en `OH_REP-04_Exportacion-columnas-consultas`, sobre `f4da4e5` y `158246c`; DB en `main` sobre `bd5907c`, sin cambios. Antes de iniciar, solo los artefactos de REP-04 estaban sin seguimiento en frontend; backend y DB estaban limpios. El integrador de REP-04 coordina secuencialmente contratos, `Program.cs`, componentes compartidos y clientes; no se prevé modificación de esquema.

> **Cambio de alcance posterior:** la indicación más reciente del responsable sustituye el diseño serializable y la puerta de instantánea global REP04-CONS-01: no se exige coherencia entre lecturas concurrentes y las consultas y exportaciones admiten bloqueos breves de lectura sobre datos confirmados, sin bloqueos globales ni cambios en la configuración de la base. El diseño anterior se conserva como historial, pero no debe implementarse ni activarse. La implementación reutiliza las consultas y efectúa lecturas de avance y resultados en lotes pequeños. Los permisos habituales siguen aplicándose.

## Summary

Agregar en REP-01, REP-02 y REP-03 un selector accesible y consistente, columnas con ancho adaptable y exportación XLSX de todas las filas disponibles autorizadas. La API reutilizará filtros, autorización, orden y reglas de cada reporte antes de paginar, con proyecciones autorizadas adicionales para las consultas individuales. La preparación completa detectará parcialidad, incluso fuera de la página visible; se advierte antes de descargar y se vuelve a preparar con los mismos parámetros tras la confirmación. Si falla una fuente necesaria o la autorización, no se descarga un archivo truncado. Ver [investigación](research.md), [modelo](data-model.md), [contrato HTTP](contracts/exportacion.md) y [contrato de interfaz](contracts/interfaz.md).

## Technical Context

- **Lenguaje y plataforma:** TypeScript 6, Node >=24 <27, Next.js 16.5.3 y React 19.3.1; API C# con .NET 10, SQL Server y EF Core. Aplicaciones en repositorios hermanos.
- **Dependencias:** ASP.NET Core, Gmg.Common.Core 1.1.6, clientes y autorización existentes. Propuesta: ClosedXML 0.105.1 con versión central y auditoría de dependencias; confirmar restore, compatibilidad y licencia en implementación ([research.md](research.md)). Sin servicio externo ni Excel instalado.
- **Almacenamiento:** consultas a fuentes locales y caché CRM vigentes. Sin persistencia de preferencias ni archivos de exportación por defecto; procesar en memoria acotada. No se anticipa migración; si el inventario demuestra necesidad de esquema adicional, detener esa parte y coordinar nueva migración y script idempotente.
- **Pruebas:** xUnit para reportes, permisos, concurrencia y XLSX; Jest/React Testing Library para selector, carga, advertencias, descarga y accesibilidad. La estrategia de integración/E2E automatizada sigue pendiente según constitución; los recorridos de quickstart son validaciones manuales.
- **Rendimiento y escala:** caso obligatorio de 27 filas con página de 25; pruebas sintéticas representativas de hasta 1.000 filas y de límites XLSX. Medir tiempo y memoria de generación, concurrencia y tamaño; sin promesa de tiempo o volumen no aprobada. Dividir entre hojas si se excede el límite de filas de una hoja, sin truncar. Si falla capacidad, informar error sin descarga parcial.
- **Restricciones:** lectura CRM por caché; sesión y autorización por acción, registro y campo; REP-02 sin identidades ni resultados individuales; información ausente distinta de no disponible, 0 y falso; datos sintéticos; control de inyección de fórmulas. No usar múltiples páginas HTTP para componer el resultado ni mantener una transacción abierta durante la descarga.
- **Coherencia:** una captura lógica de datos y autorización debe evitar mezclar generaciones; la captura usará una unidad de trabajo con transacción SQL serializable para las lecturas locales de autorización, identidad, caché, asignaciones y resultados, tras resolver la disponibilidad inicial de caché. Se refactorizarán las fuentes para compartir la transacción y respetar el orden de bloqueo existente; no se iniciarán transacciones anidadas ni refrescos de caché dentro de ella. Las transacciones existentes solo cubren partes de cada reporte y no prueban una instantánea global. Después de generar el libro y antes de iniciar la respuesta, revalidar nuevamente sesión, cuenta y permisos; si no se puede verificar coherencia o autorización, fallar cerrado. El inicio lógico de la captura corresponde a la solicitud de exportación que produce el archivo, no a la lectura previa de la pantalla.

## Constitution Check

**Versión revisada**: 4.3.0. Resultados posteriores se refieren al diseño, no a pruebas ejecutadas.

| Tema y principio | Solución o evidencia y referencias | Antes de investigación | Después del diseño |
|------------------|------------------------------------|------------------------|--------------------|
| Alcance y trazabilidad (I) | REP-04, CON-04/08, REP-01–03 y aclaraciones en [spec.md](spec.md); buzones excluidos. | Cumple | Cumple en diseño. |
| Datos y reglas de negocio (II) | Granularidad y cálculos de cada consulta, identidad negocio/contacto y estados de caché; [data-model.md](data-model.md). | Cumple sujeto a inventario | Bloqueado para campos no validados por REP04-D01; diseño independiente puede avanzar. |
| Seguridad, permisos y privacidad (III) | [exportacion.md](contracts/exportacion.md): autorización de columnas y filas, revalidación, no-store, datos sintéticos y archivo privado. | Cumple sujeto a validación | Bloqueado para exposición de campos sin aprobación REP04-D01; controles diseñados para trabajo independiente. |
| Arquitectura y límites (IV) | Controladores HTTP, servicios Business, fuentes Repositories; contratos existentes compatibles; no se crea Infrastructure ni se supone migración. | Cumple | Cumple en diseño; mecanismo de coherencia debe probarse. |
| HubSpot, IA y efectos externos (IV–V) | Lectura de CRM por caché; no se escriben datos en HubSpot ni se utiliza IA. | Cumple | Cumple en diseño; mapeos CRM bajo REP04-D01. |
| Interfaz y accesibilidad (VI) | Referencia de Estudiantes, tabla con desplazamiento local, teclado y estados; [interfaz.md](contracts/interfaz.md). | Cumple | Cumple en diseño; validación visual pendiente. |
| Pruebas unitarias y documentación (VII) | Casos y comandos en [quickstart.md](quickstart.md), documentación y pruebas con datos sintéticos. | Cumple | Cumple en diseño; pruebas aún no ejecutadas. |

No se propone ninguna excepción constitucional. Las puertas enumeradas a continuación bloquean solo el comportamiento afectado.

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o conflicto | Responsable | Impacto técnico y trabajo bloqueado | Trabajo independiente | Condición de desbloqueo | Estado / resolución |
|-------------|----------------------|-------------|--------------------------------------|-----------------------|-------------------------|---------------------|
| REP04-D01 | Campos existentes del Hub y de HubSpot ya utilizados. | Responsable del producto. | Columnas opcionales y exportación. | Se conservan los accesos actuales. | No incorporar nuevas fuentes ni propiedades. | Confirmado e implementado. |
| RUT06-D03 / PRO-16 | Reglas preexistentes de indicadores de avance. | Equipos de seguimiento y reportes. | Se reutilizan los cálculos y guardias existentes. | REP-04 no modifica sus reglas. | La conciliación original continúa fuera del alcance de REP-04. | Seguimiento previo. |
| REP04-CONS-01 | Instantánea global propuesta inicialmente. | Responsable del producto. | Esa garantía no se requiere; se permiten cambios concurrentes y lecturas confirmadas breves. | La exportación reutiliza los accesos actuales y lee en lotes. | No usar la captura serializable global. | Sustituida por indicación del responsable. |
| REP04-CAP-01, [research.md](research.md) | Memoria, duración, concurrencia y límites de biblioteca y ambiente. | Equipo técnico y TI (propuestos). | No prometer capacidad sin ensayo ni truncar información. | Pruebas unitarias de límites y escenarios sintéticos. | Medición en condiciones acordadas y manejo de error explícito. | Pendiente de validación operativa. |

## Project Structure

### Documentation (this feature)

`specs/E06-consultas/REP-04/`: `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/exportacion.md`, `contracts/interfaz.md` y `quickstart.md`. `tasks.md` pertenece a la fase posterior.

### Source Code (repository root)

- **Frontend existente:** `frontend/src/app/shared/queries/student-route-progress/{page.tsx,student-route-progress-screen.tsx,student-route-progress-client.ts,student-route-progress.module.css}`; equivalentes en `activity-tracking/` y `student-activity-results/`, con sus pruebas actuales.
- **Frontend compartido propuesto:** `frontend/src/shared/components/report-columns/`, `frontend/src/shared/components/report-export/` y `frontend/src/shared/utils/report-export/` con pruebas junto al código. Un catálogo de presentación por reporte conserva sus columnas actuales; promover únicamente piezas utilizadas por los tres. Ajustar `frontend/src/shared/utils/api-client/api-client.ts` solo si es necesario para descarga binaria autenticada, coordinando consumidores.
- **Backend existente a coordinar:** `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/{StudentRouteProgressReportController,ActivityTrackingReportController,StudentActivityResultsReportController}.cs`; `Hub.Business/Reports/{StudentRouteProgressReportService,ActivityTrackingReportService,StudentActivityResultsReportService,ReportAuthorization}.cs` y contratos de cada reporte; `Hub.Repositories/Reports/{ActivityTrackingReportQuery,StudentActivityResultsReportQuery,StudentActivityResultsValuesSource}.cs`; `Hub.Api/Program.cs`. Preservar comportamiento y guardias de consumidores existentes.
- **Backend nuevo propuesto:** `Hub.Business/Reports/ReportColumnCatalog.cs`, `ReportExportContracts.cs`, `ReportExportService.cs`; `Hub.Api/Reports/ReportWorkbookWriter.cs` como adaptador ClosedXML registrado en `Program.cs`; pruebas nuevas en `backend/tests/Hub.UnitTests/Reports/`. Los nombres nuevos son propuesta; la lógica de autorización y consulta permanece en Business/Repositories, no en controladores.
- **Dependencias:** `backend/Directory.Packages.props` y proyecto que posea el adaptador XLSX; coordinar versión con los demás equipos. SQL/migraciones solo si REP04-D01 demuestra necesidad, en `../GMG-FM-HubDatabase_DB/` conforme a sus reglas.

**Structure Decision:** Acordar los contratos de esta carpeta antes de implementar. La persona integradora coordina primero DTO y fuente coherente, luego los tres clientes; archivos compartidos y registro tienen propietario único y cambios secuenciales. No se modifican componentes ajenos ni contratos de sincronización sin revisar dependencias.

## Fases de implementación previstas

1. Validar inventario REP04-D01 y exposición por perfil; documentar cada campo y comprobar que se dispone de fuentes bajo caché. Revisar el mecanismo de captura y permisos REP04-CONS-01.
2. Refactorizar cada reporte para compartir universo autorizado, filtros y orden entre lista y exportación, antes de paginar. Proyectar los campos adicionales seleccionados y preservar los DTO existentes y las reglas parciales de cada reporte.
3. Implementar catálogo y solicitud de exportación con estado parcial en servidor, revalidación y escritura XLSX segura; probar límites, tipos y errores antes de abrir la respuesta binaria.
4. Implementar selector, ajuste de ancho y flujo de advertencia/descarga en las tres pantallas. Mantener selección por montaje, filtros y página.
5. Ejecutar pruebas de [quickstart.md](quickstart.md), revisar consumo y permisos, actualizar OpenAPI y documentación. Crear tareas solo con `$speckit-tasks`.

## Complexity Tracking

| Complejidad | Por qué se requiere | Alternativa descartada | Referencia |
|-------------|---------------------|-------------------------|------------|
| Captura coherente y revalidación | Fuentes separadas y permisos pueden cambiar durante la preparación. | Unir páginas HTTP permite omisiones, duplicados, estados mezclados o datos revocados. | REP04-CONS-01, FR-006/007. |
| Reintento de parcialidad sin guardar archivo | La página actual no revela siempre parcialidad de otras filas. | Confiar en `dataStatus` de la página puede descargar sin advertencia. | REP-03, FR-008; [exportacion.md](contracts/exportacion.md). |
| Varias hojas del mismo libro | Excel limita filas por hoja y se exige el total. | Truncar o exportar solo la primera hoja viola FR-006. | [research.md](research.md). |

No se ejecutaron pruebas ni implementación durante esta fase.
