# Contraste de patrones existentes para RUT-04

**Fecha**: 2026-12-29.
**Objeto**: comprobar las tres recomendaciones aceptadas por la persona responsable antes de cerrar los requisitos y la lista de calidad. No es un plan de implementación.
**Base revisada**: backend `c062a3a97d8b99bedd9ffa3870232cde08abfa82`, sin cambios de código versionado durante la comprobación.

## Vigencia tras el ajuste de alcance

Este registro describe el contraste y las pruebas históricas del 2026-12-29; no es el contrato actual de RUT-04. La decisión del [2026-12-30](ajuste-alcance.md) conserva atomicidad, prioridad y asignaciones activas, y adopta el comportamiento de errores de rutas. Sustituye las referencias a recuperación/control durable del diseño anterior por revisión transitoria y nueva selección manual. El código de RUT-03 aquí citado conserva sus operaciones/resultados durables; esa parte no se reutilizará en adicionales.

## Resultado del contraste

| Punto | Recomendación inicial | Comportamiento implementado | Conclusión para la especificación |
|-------|-----------------------|-----------------------------|---------------------------------|
| P-RUT04-01 | Rechazar el conjunto del negocio y permitir continuar los demás. | RUT-03 usa transacción por negocio y continúa ante fallos individuales; un cambio compartido de catálogo, visibilidad o configuración invalida la revisión y detiene los negocios pendientes. Conserva los ya confirmados. | Coincidencia en atomicidad por negocio. La diferencia inicial de propagación quedó resuelta mediante P-RUT04-04: la persona responsable confirmó alinear RUT-04 con RUT-03, detener los pendientes y conservar los ya confirmados. |
| P-RUT04-02 | Usar el orden visible de selección entre actividades que compiten por espacios. | La asignación inicial de RUT-03 recorre las unidades por posición, reutiliza concretas y deja todos los espacios pendientes. El flujo manual elige una actividad para una unidad concreta; no existe asignación directa de varias actividades en lote que adjudique espacios por orden de selección. | No hay un precedente equivalente. Después del contraste, la persona responsable confirmó expresamente la opción A como regla nueva de RUT-04: atender concretas primero y repartir después espacios por orden visible, con propuesta previa. La decisión funcional queda cerrada sin modificar el comportamiento actual de asignación inicial de rutas; su implementación y pruebas pertenecen a RUT-04. |
| P-RUT04-03 | Informar que una actividad ya está activa, conservarla y dejar su vínculo a una acción manual. | RUT-03 conserva las identidades y snapshots de las concretas reutilizadas; deja espacios pendientes y ofrece una acción manual separada y autorizada para vincular. Volver a asignar la misma versión de ruta no provoca cambios. La creación manual rechaza una actividad ya activa. | Compatible con conservación, prevención de duplicados y acción manual separada. Se incorpora la respuesta para selección directa; ese flujo todavía debe implementarse y probarse en RUT-04. No se afirma que asignar una ruta completa nunca cree vínculos con actividades existentes. |

## Evidencia de implementación

- [BatchRouteAssignmentService](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/RouteAssignments/BatchRouteAssignmentService.cs), `ConfirmAsync`: continúa tras `BatchBusinessException`, pero exige detener ante cambios globales de ruta o catálogo.
- [SqlBatchRouteAssignmentProcessor](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/SqlBatchRouteAssignmentProcessor.cs), `IsGlobalConflict`: clasifica `route_activity_hidden`, `activity_configuration_invalid` y `catalog_changed` como conflictos que detienen lo pendiente.
- [SqlRouteAssignmentConfirmationExecutor](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/SqlRouteAssignmentConfirmationExecutor.cs), `ConfirmAuthorizedAsync` y `FinishAsync`: revalida antes de preparar nuevas actividades; invalida la revisión ante conflicto global.
- [SqlRouteAssignmentMutationAuthorizer](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/SqlRouteAssignmentMutationAuthorizer.cs): conserva mutación, resultado y auditoría bajo la transacción autorizada por negocio.
- [RouteMatchingService](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/RouteAssignments/RouteMatchingService.cs), `Match`: ordena unidades por posición; propone reutilizar concretas existentes y deja todos los requisitos por tipo en estado pendiente. Ordenar unidades no equivale a priorizar nuevas actividades seleccionadas.
- [ManualRouteLinkService](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/RouteAssignments/ManualRouteLinkService.cs) y [ManualRouteLinkRepository](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/RouteAssignments/ManualRouteLinkRepository.cs): el cambio de vínculo requiere una acción explícita, unidad elegida y permiso; crear una nueva con otra activa devuelve conflicto.
- [RouteReplacementService](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/RouteAssignments/RouteReplacementService.cs), `Prepare`: la misma versión devuelve `already_assigned` sin crear ni retirar una ruta.

Estas implementaciones se registran en [Program.cs](../../../../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs). Los comentarios históricos y los documentos de investigación que describen algoritmos sustituidos no se utilizaron como prueba del comportamiento actual.

## Verificación ejecutada

Se compiló el proyecto actual y se ejecutaron **68 pruebas unitarias existentes: 68 aprobadas, 0 fallidas**. No se añadieron pruebas ni se modificó código de producto.

Desde el directorio `backend/` del repositorio de backend:

```sh
dotnet test tests/Hub.UnitTests/Hub.UnitTests.csproj --no-restore -m:1 --filter 'FullyQualifiedName~BatchConfirmationTests|FullyQualifiedName~RouteMatchingTests|FullyQualifiedName~RouteLinkingTests|FullyQualifiedName~RouteConfirmationServiceTests|FullyQualifiedName~RouteReplacementTests|FullyQualifiedName~RouteConfirmationValidationTests|FullyQualifiedName~ManualRouteLinkServiceTests' --logger 'console;verbosity=normal'
```

Casos relevantes de las pruebas existentes:

- [BatchConfirmationTests](../../../../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/RouteAssignments/BatchConfirmationTests.cs): `BusinessFailureIsRecordedAndOtherBusinessesContinue`, `ChangedRouteStopsRemainingBusinessesButKeepsPreviouslyAppliedOnes` e `InconsistentGlobalConflictStopsWithoutProcessingMoreBusinesses`.
- [RouteMatchingTests](../../../../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/RouteAssignments/RouteMatchingTests.cs): `ReusesConcreteAndLeavesEveryReservedUnitPending`, `ReservedUnitDoesNotSelectAmongEquallyEligibleCandidates` y `HiddenExistingActivityDoesNotFillRequirementAutomatically`.
- [RouteLinkingTests](../../../../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/RouteAssignments/RouteLinkingTests.cs): `ManualLinkLiftsOnlyTheChosenExclusionAndKeepsTheInputUnchanged` y `ApprovalChangesDoNotReplaceAnExistingManualLink`.
- [RouteConfirmationServiceTests](../../../../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/RouteAssignments/RouteConfirmationServiceTests.cs): `FailureRollsBackAndRetryCanApplyOnce` y `FailureSavingOutcomeRollsBackAssignmentAndAudit`.
- [RouteReplacementTests](../../../../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/RouteAssignments/RouteReplacementTests.cs): `SameVersionDoesNotCreateOrRetireAnything` y `ReplacementPlanRetainsReuseAndDoesNotAlterExistingResultsOrOldExclusions`.
- [ManualRouteLinkServiceTests](../../../../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/RouteAssignments/ManualRouteLinkServiceTests.cs): vínculo autorizado, denegaciones sin cambios y separación entre asignación nueva y existente.

## Actualización posterior de la base

La [verificación de main del 2026-12-30](actualizacion-main-2026-12-30.md) registra los nuevos commits, 1.884 pruebas aprobadas sin omitidos entre soluciones/lanzador, migraciones y ajustes de compatibilidad. La ejecución de 68 unidades anterior conserva su fecha y base histórica; no se presenta como ejecución de RUT-04.

## Límites de la evidencia

La ejecución comprueba las unidades seleccionadas y la compilación del código actual. Las pruebas unitarias usan dobles para las garantías transaccionales; esta ejecución no repite carreras SQL, aceptación institucional, pruebas de interfaz ni pruebas de RUT-04, que todavía no está implementado. La evidencia SQL histórica y sus límites siguen en [RUT-03/quickstart.md](../RUT-03/quickstart.md). No se aplicaron migraciones ni scripts a bases de datos.
