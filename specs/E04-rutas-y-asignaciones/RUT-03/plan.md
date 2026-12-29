# Plan de implementación: RUT-03 — Asignar rutas a negocios

**Rama Git actual**: `MG_RUT-03_asignar_rutas`. **Fecha**: 2026-12-28. **Especificación**: [spec.md](spec.md). El resolvedor de Spec Kit identifica `RUT-03` como funcionalidad; la rama se verificó con Git.

## Resumen

**Estado de implementación:** selección y filtros, revisión, confirmación individual/masiva, recuperación y ajustes manuales están conectados en código. Las migraciones 011–014, pruebas SQL sintéticas parciales y dos confirmaciones autorizadas en el entorno local de desarrollo con HubSpot real están documentadas en [quickstart.md](quickstart.md). Por decisión posterior del responsable, el contexto de negocio se registra siempre y usa la caché común; no existe proveedor transaccional de aprobación. La validación institucional, visual integral y T066 siguen pendientes.

Entregar selección individual y masiva, revisión y confirmación de la malla, asignación de actividades concretas, reutilización y vínculo automático a espacios, reemplazo histórico y vinculación/desvinculación manual. La confirmación permite quitar cursos; la exclusión y los resultados existentes se conservan conforme a RF-004–RF-005 y RF-016. Las operaciones posteriores de asignar o retirar actividades pertenecen a sus historias propietarias y deben adoptar el [contrato de integración](contracts/integraciones.md).

El responsable confirmó RUT-02 concluido y dio por completada la conciliación con RUT-03; su incremento está disponible en el checkout: modelos de versiones y unidades, servicios, API y migración `20261228181924_Rut02Routes` con script `010-rut-02-rutas.sql`. Su [quickstart](../RUT-02/quickstart.md) registra aplicación autorizada y validaciones parciales. La edición HTTP sigue diferida; existen implementaciones internas coordinadas de edición y asignación, con pruebas sintéticas parciales. La implementación local de RUT-02 se ajustó para prohibir duplicados en creación y copia, sin alterar versiones guardadas ni migraciones aplicadas; las unitarias y la validación SQL sintética parcial de creación y copia pasaron, y el rechazo de asignaciones de versiones legadas también se probó parcialmente en SQL sintético. La habilitación general requiere además fuente autoritativa de asignaciones y autorización por negocio. La decisión posterior deja los espacios reservados pendientes y elimina la evaluación de aprobación de la asignación inicial. La prueba local concreta autorizada por Marco está documentada en el quickstart; no modifica las condiciones para producción. Las referencias históricas a conciliación pendiente y prioridad automática por aprobación en este plan quedan sustituidas por estas decisiones; no se alteran los registros de pruebas ni se habilita la edición HTTP.

## Contexto técnico

- **Lenguajes y plataforma**: C#/.NET 10, ASP.NET Core; TypeScript, Node.js 24, Next.js 16.5.3 y React 19.3.1; navegador web.
- **Persistencia**: EF Core y SQL Server. La migración y el script `010` de RUT-02 ya existen y su aplicación autorizada está reportada. Generar la migración RUT-03, metadatos, snapshot y script SQL idempotente en `../GMG-FM-HubDatabase_DB/` después de verificar la última migración y cualquier ajuste de RUT-02; no reservar número ni editar migraciones aplicadas.
- **Pruebas**: xUnit; Jest y React Testing Library. La estrategia de integración/E2E no está definida; no introducir herramientas ni suites. Las verificaciones de concurrencia SQL en un ambiente sintético autorizado son criterio de habilitación cuya estrategia debe acordarse.
- **Escala y rendimiento**: lotes filtrados y respuesta por negocio, sin límite, latencia ni capacidad aprobados. Paginación y trabajo acotado; confirmar límites operativos antes de producción, sin presentar ejemplos de cohorte como capacidad.
- **Restricciones**: autorización en servidor, CRM de solo lectura, auditoría transaccional, P-12 sin purga automática, historia por versión; sin IA, escrituras CRM, telemetría ni despliegue nuevos. `frontend/AGENTS.md` exige leer la documentación Next instalada antes de codificar.

## Comprobación de constitución

**Versión**: 4.0.0. El diseño independiente avanza; los bloqueos afectan únicamente lo indicado.

| Tema y principio | Evidencia | Antes de investigación | Después del diseño |
|---|---|---|---|
| Alcance y trazabilidad (I) | RF-001–RF-030; confirmación, exclusiones y reparto entre historias. | RUT-02 no estaba disponible en el checkout. | Su incremento está disponible; integración bloqueada por P-RUT02-05 y coordinación. Contratos y pruebas aisladas pueden avanzar. |
| Datos e historial (II) | [Modelo](data-model.md), una ruta vigente y una actividad activa por identidad, sin doble vínculo. | Bloqueado: modelo RUT-02 y fuente de resultados. | Modelo RUT-02 identificado; bloqueado para habilitación por P-RUT02-05, historial/asignaciones y RESULTADOS. |
| Seguridad y privacidad (III) | AUTH-02/AUTH-03, permiso por negocio y auditoría. | Bloqueado: P-06 y concurrencia. | Bloqueado para cartera propia/cobertura hasta P-06; otras bases se evalúan independientemente. Sin garantía ficticia de atomicidad CRM/SQL. |
| Arquitectura y límites (IV) | Capas existentes, DTO separados, EF/SQL, migraciones coordinadas. | Cumple como propuesta. | Cumple en diseño con modelos y API existentes; bloqueo de primera asignación y coordinación de contratos pendientes, sin proyecto Infrastructure. |
| CRM, IA y efectos externos (IV–V) | Estado CRM solo lectura; sin escritura CRM ni IA. | Bloqueado: ACCESO-CRM para datos reales. | Bloqueado para datos reales hasta validación; fallar cerrado ante fuente necesaria indisponible. |
| Interfaz y accesibilidad (VI) | Confirmación revisable, exclusiones, resultados por negocio, teclado y móvil. | Cumple como requisito. | Interfaz implementada y probada con unitarias; validación visual y accesible integral pendiente. |
| Pruebas y documentación (VII) | [Quickstart](quickstart.md); unitarias por comportamiento; sin suite E2E nueva. | Bloqueado: validación de concurrencia y fuentes. | Bloqueado para habilitación hasta validaciones acordadas; unitarias sintéticas pueden avanzar. |

## Decisiones pendientes y dependencias

| ID | Responsable propuesto | Impacto y trabajo bloqueado | Trabajo independiente | Condición de cierre |
|---|---|---|---|---|
| RUT-02 | Equipo RUT-02 (propietario propuesto de edición), equipo RUT-03 (asignación) y producto | RUT-02 concluido según el responsable, con incremento y migración disponibles; la edición interna y primera asignación están coordinadas y pasaron pruebas SQL sintéticas parciales; la habilitación HTTP y la aceptación institucional siguen pendientes. Varias versiones activas pueden ofrecerse. | Tras conciliar fuentes, desarrollar motor puro con dobles; coordinar propietario, implementación y unitarias de edición sin esperar la definición de la estrategia SQL. | T071–T073 registran responsables propuestos, pruebas y trabajo de edición; T033 implementa asignación y T066 valida en SQL ambos órdenes y fallos autorizados. Resolver P-RUT02-05 y aceptar el contrato antes de habilitar; la edición directa sigue diferida. |
| P-RUT02-05 / RF-030 | Equipo RUT-02 y producto | El código local rechaza duplicados en creación y copia con ambos valores de `IsPlaceholder`; se verificó en SQL sintético la preservación de la fuente y la copia corregida. Versiones guardadas con duplicados no se asignan ni se alteran; corregir manualmente en una nueva versión. | RUT-03 puede validar rechazo y diseñar su motor sobre casos sintéticos. | Completar asignaciones de RUT-03 sin restricciones incompatibles con datos existentes y validar el rechazo real de versiones legadas. |
| P-06 / AUTH-02 / AUTH-03 | Autorización, CRM y TI | `StudentRecord` no guarda propietario local. Propia/cobertura no autorizan si no se resuelve; revalidar permisos y cobertura con mutación/auditoría. | Política y pruebas sintéticas; Super admin/transversal por sus reglas si negocio activo y fuentes están disponibles. | Fuente local de propietario y vigencia aprobada e integrada; pruebas de revocación. |
| ASIGNACIONES / RUT-01 / TIP-02 | Catálogo y asignaciones | Las vías actuales comprueban asignaciones bajo bloqueo compartido y pasaron pruebas SQL parciales; validar el conjunto final antes de habilitar. | Diseño de protocolo y pruebas unitarias. | Fuente autoritativa, protocolo transaccional compartido por edición, sincronización y asignación, y validación SQL. |
| RESULTADOS / RUT-04–06 | Seguimiento y asignaciones | No existe proveedor productivo de estado aprobado. No asumir que una fuente ausente significa pendiente o no aprobado. | Motor con estados sintéticos y caso sin candidatos; contrato consumidor. | Fuente/versionado de evaluación disponible para candidatos existentes; integración posterior de RF-014/RF-018 y reasignación sin resultados de RF-017. |
| P-07 / TIP-02 | Fundación y Coordinación | Validaciones de resultados no acordadas; no bloquean validación de configuración ya definida. | Casos confirmados y pruebas sintéticas. | Resolver únicamente validaciones que se pretendan habilitar. |
| ACCESO-CRM | TI y CRM | Estado y propietario real; una transacción SQL no bloquea cambios remotos. | Dobles y validaciones locales. | Validación por ambiente y estrategia aprobada de frescura/ventana de carrera. |
| P-12 | Fundación y TI | Falta plazo de retención de eventos y revisiones persistidas. | Auditoría sin purga automática, con datos mínimos. | Política de retención aprobada. |
| DOCUMENTOS / PRO-15 / PRO-17 / RUTA-OCULTA | Producto y equipos RUT-01/02/03 | Fuentes antiguas expresan reglas sustituidas. RUT-03 debe bloquear la ruta con concreta oculta, incluso si se excluye o está asignada; la copia RUT-02 tiene su propia regla de omisión. | Diseño trazado al spec actual, sin sobrescribir trabajo ajeno. | Conciliar RUT-02/RUT-01 y validar sincronización/ocultación concurrente antes de habilitar. |

## Estructura del proyecto y propiedad de archivos

Documentación: `specs/E04-rutas-y-asignaciones/RUT-03/{spec.md,plan.md,research.md,data-model.md,quickstart.md,contracts/}`. `tasks.md` corresponde a la fase posterior.

| Área | Archivos propuestos y coordinación |
|---|---|
| Dominio | `../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/RouteAssignments/` y `src/Hub.Models/RouteAssignments/`: motor, DTO, revisión, exclusiones e interfaces; reutilizar modelos RUT-02 en `src/Hub.Models/Routes/`, sin crear otra plantilla. |
| HTTP | `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/RouteAssignmentPreviewsController.cs` y `RouteAssignmentsController.cs`: revisión, confirmación y consulta autorizada de candidatas por unidad para vinculación manual; OpenAPI según [api.md](contracts/api.md). |
| Persistencia | `../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/`; coordinar `src/Hub.Repositories/Persistence/HubDbContext.cs`, migraciones y script con RUT-02. |
| Catálogo y autorización | `src/Hub.Repositories/Activities/ActivityCatalogRepository.cs` (ambas vías de edición y sincronización), `src/Hub.Business/Authorization/BusinessAuthorizationService.cs` y auditoría: contratos y propiedad compartidos antes de implementación paralela. |
| RUT-02 existente | `src/Hub.Business/Routes/CreateRouteService.cs`, `src/Hub.Business/Routes/CopyRouteVersionService.cs`, `src/Hub.Repositories/Routes/RouteCreationRepository.cs`, `src/Hub.Api/Controllers/RoutesController.cs` y `frontend/src/app/shared/routes/`: coordinar P-RUT02-05, sin reescribir migraciones ni versiones existentes. |
| Composición | `../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs`: registrar proveedores reales solo cuando existan; fallar cerrado para dependencias ausentes. |
| Frontend | `frontend/src/app/shared/assign-students/` para la página independiente «Asignar estudiantes»; `frontend/src/app/shared/route-assignments/` conserva cliente, componentes, pruebas y redirección de la dirección anterior. Integrar ficha `frontend/src/app/shared/students/` y navegación principal `frontend/src/shared/components/session-navigation/`; la tabla de estudiantes no inicia la asignación masiva. |
| Pruebas | `../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/RouteAssignments/` y pruebas Jest junto a componentes; coordinar las pruebas compartidas de autorización/catálogo. |

El directorio actual de estudiantes es paginado y de solo lectura: no cubre selección global, búsqueda por correo ni permisos de edición por fila. El catálogo `/activities` es solo SuperAdmin: no ampliarlo para Coordinación; exponer una proyección mínima autorizada por el flujo de asignación. Acordar filtros, identidad y selección total en el contrato antes de dividir frontend/backend.

## Secuencia y puntos de integración

1. Antes de modificar código o pruebas de los cambios afectados, conciliar las decisiones posteriores en las fuentes RUT-02 y documentos afectados, distinguiendo comportamiento objetivo pendiente del incremento existente; la lectura y el diseño sin modificar código pueden avanzar. Fijar contratos de unidades, aprobación, propietario y exclusión. Después ajustar P-RUT02-05 preservando datos y registrar por separado la implementación y evidencias reales. No crear un modelo de ruta paralelo.
2. Desarrollar motor puro de revisión/vinculación con datos sintéticos; probar prioridad de unidades concretas, espacios, aprobación, desempates, exclusión y no duplicados.
3. Sobre el esquema RUT-02 disponible y tras resolver P-RUT02-05, coordinar esquema y fuente de asignaciones. Implementar en la confirmación individual la operación durable, idempotencia y resultado por negocio, junto con el bloqueo transaccional de la fila real de versión, relectura y auditoría. La edición interna usa el mismo protocolo; su endpoint sigue diferido.
4. Integrar AUTH-02/03, CRM, P-06 y proveedor de resultados; revalidar al confirmar y persistir cambio y auditoría como una unidad. Si una fuente necesaria falla, no asumir autorización, ausencia de cambio ni estado de aprobación.
5. Entregar primero revisión y confirmación individual completas, incluida su API, persistencia, idempotencia, vinculación automática inicial de concretas y espacios, unicidad y revalidación de aprobación antes de confirmar; distinguir nombres repetidos con tipo y etiquetas temporales estables según el contrato, sin mostrar fecha de registro en la revisión. Ampliar esos componentes para selección y recuperación masivas. Integrar exclusiones, resultados y vínculo manual accesibles, con consulta autorizada y paginada de asignaciones activas compatibles del mismo negocio, incluidas exclusiones manualmente elegibles; revalidar al guardar. La asignación nueva captura configuración válida dentro de la transacción; la reutilizada conserva su copia y resultados. Coordinar navegación y ficha; autorizar en servidor.
6. Ejecutar unitarias relevantes, incluidas las que comprueban que no se consultan negocios anteriores ni se escribe en CRM, validación funcional sintética y verificaciones de concurrencia/seguridad autorizadas; alinear documentación, migración y script. Conforme al requisito actual de RUT-02, no habilitar asignaciones hasta implementar ambos lados del protocolo edición/primera asignación y validar ambos órdenes en SQL autorizado. Mientras no se completen las validaciones y condiciones acordadas, esa habilitación permanece bloqueada; cualquier cambio de esta condición requiere acuerdo y conciliación previa con sus responsables.

## Complejidad

| Decisión propuesta | Motivo | Alternativa descartada |
|---|---|---|
| Revisión identificada y confirmación idempotente, con resultados durables por negocio | Evitar reejecutar el lote ante timeout y conservar lo revisado. | Confiar en una lista del cliente sin comprobar estado ni guardar resultados. |
| Exclusión persistente por actividad y asignación de ruta | Evitar que una actividad quitada reaparezca automáticamente. | Inferir exclusión de ausencia de vínculo, indistinguible de pendiente. |
| Bloqueos coordinados y transacción por negocio | Evitar carreras y cumplir resultado parcial del lote sin cambios parciales por negocio. | `rowversion` aislado o una única transacción para todo el lote. |

No se propone ninguna excepción a la constitución. El plan y los contratos son propuestas sujetas a dependencias, no evidencia de implementación o validación real.
