# Lista de calidad de especificación: RUT-04 — Actividades complementarias u optativas

**Propósito**: validar integridad y calidad de los requisitos antes de pasar al plan.
**Fecha inicial**: 2026-12-29. **Revisión de alcance**: 2026-12-30.
**Feature**: [spec.md](../spec.md).

## Calidad del contenido

- [x] No contiene decisiones de implementación, tecnologías ni contratos técnicos.
- [x] Se centra en el valor para la persona usuaria y la necesidad del negocio.
- [x] Está redactada para responsables funcionales con términos explicados.
- [x] Todas las secciones obligatorias de la plantilla están completadas.

## Integridad de requisitos

- [x] No quedan marcadores de aclaración pendientes.
- [x] Los requisitos son verificables y no contienen ambigüedades funcionales abiertas.
- [x] Los criterios de éxito son medibles.
- [x] Los criterios de éxito son independientes de tecnologías y de la implementación.
- [x] Están definidos los resultados esperados de todos los escenarios de aceptación.
- [x] Los casos límite y errores relevantes están identificados.
- [x] El alcance está delimitado de forma explícita.
- [x] Las dependencias y los supuestos están identificados.

## Preparación de la feature

- [x] Todos los requisitos funcionales cuentan con criterios de aceptación cerrados.
- [x] Los escenarios cubren los flujos principales individual, grupal y de consulta.
- [x] Los resultados funcionales exigidos están expresados en los criterios de éxito.
- [x] No se han filtrado decisiones técnicas al comportamiento funcional especificado.

## Notas de validación

- Revalidación tras el [ajuste de alcance](../ajuste-alcance.md): **16/16 → 16/16**. Sin criterios nuevos aprobados, regresiones ni criterios sin marcar. Se revisaron contenido, escenarios, 24 RF, siete SC, dependencias y contratos; no se declara implementación ni habilitación institucional.
- P-RUT04-01: se mantiene atomicidad por negocio, sin guardar un subconjunto de las nuevas actividades cuando falla una del conjunto.
- P-RUT04-02: se mantiene la opción A: concretas primero y espacios compatibles después por orden visible entre actividades nuevas. Ese orden se usa durante el intento; no se exige historial del lote. RUT-03 mantiene su asignación inicial de rutas.
- P-RUT04-03: una activa conserva identidad, configuración, resultados y vínculo o ausencia; vincularla después requiere acción manual autorizada.
- P-RUT04-04/06: el comportamiento grupal emula rutas: fallo individual con rollback confirmado permite continuar; un cambio compartido de catálogo detiene el resto del intento y conserva asignaciones guardadas. La solicitud de emular rutas responde la pregunta abierta sobre errores; no se formularon otras preguntas funcionales.
- P-RUT04-05: la persona responsable excluyó el control durable de revisión, orden de ejecución, operación completa y estados de confirmados/pendientes, así como recuperación/continuación. Ante error o respuesta perdida se consulta la ficha y se selecciona/revisa manualmente un intento nuevo. Una activa no se duplica; una retirada puede reasignarse con identidad nueva.
- Se mantiene revisión previa transitoria por constitución II y el historial funcional de asignaciones/vínculos/resultados. Se retiran del diseño las cinco tablas y la migración/script 023; nunca se generaron ni aplicaron. Frontend/backend siguen afectados, DB solo como dependencia de esquema actual.
- El [contraste de patrones](../validacion-patrones-existentes.md) conserva código y 68 unidades históricas. La [verificación de main](../actualizacion-main-2026-12-30.md) conserva 1.884 pruebas y las migraciones 020–022 de otras features. Esos resultados no prueban la implementación del alcance revisado; en este ajuste solo se validan documentación y contratos.
- El [plan](../plan.md), [modelo](../data-model.md), [research](../research.md), [API/OpenAPI](../contracts/api.md), [interfaz](../contracts/interfaz.md), [protocolo](../contracts/integraciones.md) y [quickstart](../quickstart.md) reflejan el alcance reducido y reutilización acotada de la asignación de actividades de rutas. El [desglose Tasks](../tasks.md) añade 59 tareas pendientes sin implementar código; la generación mantiene esta revisión 16/16.
- Correcciones A1/A2 autorizadas tras Analyze: matriz explícita de error aislado, proveedor compartido y commit incierto, con prioridad de incertidumbre y alcance de `Error.outcome` por solicitud; guía general de entrada nueva distinta del aviso específico del intento aún en memoria. Se precisaron contrato, spec/plan/modelo, tareas de implementación/prueba y guía sin cambiar sus cantidades ni marcar implementación. Checklist de requisitos revalidado 16/16.
- P-06/acceso CRM, retención de auditoría/historial P-12 y evidencia SQL/coordinación siguen pendientes de implementación o habilitación según su alcance. Eliminar el control del lote no acredita seguridad transaccional ni validaciones institucionales.

Cobertura de la revisión:

| Categoría | Estado | Evidencia y alcance |
|-----------|--------|---------------------|
| Alcance y comportamiento | Resuelta | P-RUT04-05/06, tres historias y exclusión explícita del control durable. |
| Dominio y datos | Clara | Asignaciones, snapshots, vínculos, exclusiones e historial actuales; revisión/resultado de intento transitorios. |
| Interacción y experiencia | Resuelta | Selección/revisión en pantalla, resultados disponibles, error y selección manual nueva; sin recuperación. |
| Atributos de calidad | Clara; validación posterior | Permisos, atomicidad, unicidad activa y accesibilidad; sin inventar SLA o límites productivos. |
| Integraciones y dependencias | Clara | Fuentes/caché actuales, reutilización compatible, ninguna escritura CRM nueva y coordinación SEG-04/REP-02. |
| Casos límite y errores | Resuelta | Conducta grupal de rutas, rollback por negocio, respuesta desconocida y ausencia de reenvío automático. |
| Restricciones y alternativas | Clara | Constitución 4.3.0 satisfecha; sin historial de lote ni generalización amplia de rutas. |
| Terminología y consistencia | Clara | Adicional identifica el flujo; extra la relación vigente; historial funcional distinto de operación durable excluida. |
| Criterios de cierre | Clara | RUT-04-AC01–03, 24 RF y siete SC ajustados; pruebas de implementación por ejecutar. |
| Marcadores y otros vacíos | Resuelta | P-RUT04-01–06 cerradas; ninguna aclaración funcional pendiente. Gates técnicos/institucionales documentados. |
