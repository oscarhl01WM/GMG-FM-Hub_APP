# Contrato propuesto: tercera etapa de SEG-03

**Estado:** implementación inicial para revisión; la validación funcional integral y la política de recuperación durable siguen pendientes. [Especificación](../spec.md), [plan](../plan.md) y [contrato individual de SEG-01](../../SEG-01/contracts/resultados.md). Las secciones históricas de propuesta se conservan después del contrato implementado.

## Contrato implementado

Las operaciones usan autenticación del Hub y JSON; no aceptan entidades internas ni consultan HubSpot. La autorización y guardia de SEG-01 se comprueban por cada asignación.

| Operación | Entrada | Respuesta |
|-----------|---------|-----------|
| `POST /api/v1/activity-tracking/bulk/inspect` | `assignmentIds` y `binding` protegido opcional al recuperar selección. | `binding` protegido para la sesión e `items` con `assignmentId`, `status`, criterio, versión y actividad solo cuando la fila es editable. Una fila no verificable devuelve `unavailable` sin datos de terceros. |
| `POST /api/v1/activity-tracking/bulk/preview` | `binding`, `criterionKind`, `value`, y `rows` con `assignmentId` y versión opcional. | Evaluación por fila, versión, categoría, nombres de campos requeridos faltantes y necesidad de confirmar corrección; no guarda. |
| `POST /api/v1/activity-tracking/bulk/save` | Igual que preevaluación, con versión por fila, `simulate` por fila y `correctionConfirmed`. | Estados independientes `saved`, `unchanged`, omisión conocida o `indeterminate`; `simulated` solo indica la simulación local de una fila completa y seleccionada. |

El `binding` está ligado mediante Data Protection al actor y a la sesión, se valida en cada preevaluación o guardado y no concede autorización. Sesión cambiada o vínculo inválido produce `409 selection_session_changed`. Solicitud duplicada, criterio mixto o valor inválido produce `400` antes del guardado; sesión inválida produce `401`. La indisponibilidad de una fila no expone sus datos. La pérdida de respuesta o un `503` durante el guardado puede dejar resultados inciertos: el cliente no los reintenta automáticamente ni afirma éxito. No se ha implementado una identidad durable de operación; la restricción de reintento se conserva solo durante el estado de la pestaña y requiere verificar individualmente los resultados antes de una operación posterior.

La operación de guardado vuelve a leer cada resultado autorizado, compara la versión observada, construye el documento completo en el servidor y usa una transacción autorizada por fila. El mismo valor se identifica bajo bloqueo tras validar versión y guardia, sin crear otra revisión. La simulación no escribe en CRM, no crea cola y no registra evidencia de envío. Los errores y revisiones se siguen evaluando según SEG-01; los campos no editados se preservan.

---

## Propuesta histórica y decisiones pendientes

## Principios compartidos

- La unidad es la identidad local de asignación y su negocio; el nombre visible no es identidad ni prueba de acceso. El servidor autentica y reautoriza por acción y registro, incluidas filas ocultas, la recuperación del estado y cada reintento. No incluir identificadores CRM ni revelar información de registros denegados.
- El cliente conserva identidades de selección temporales; no envía estados calculados, permisos ni configuraciones como autoridad. La lectura y la preevaluación se basan en el snapshot y valores de cada asignación y la guardia de SEG-01.
- Distinguir ausencia confirmada de resultado o campo de configuración inválida, datos no disponibles y permiso no verificable. Una ausencia confirmada de un campo requerido puede ser avance parcial; una dependencia inaccesible impide afirmar que la fila está lista o modificarla.

## Capacidades a acordar

| Capacidad | Entrada conceptual | Salida conceptual y límites |
|-----------|--------------------|-----------------------------|
| Revalidar selección | Identidades de asignaciones elegidas, incluidas las que no están en la página actual. | Por identidad autorizada: resumen mínimo, elegibilidad, tipo de criterio y datos suficientes para operación; omisiones con motivo seguro. La lectura y edición pueden tener permisos distintos. |
| Preevaluar | Identidades, tipo de criterio y valor explícito; no se aceptan campos especiales ni valores de módulos como mutaciones. | Por fila: versión opaca del resultado o ausencia, criterio evaluado, requeridos faltantes, completitud, protección y motivo seguro. Rechazar mezcla de tipos y completitud de módulos; no persistir cambios. |
| Confirmar | Referencia de la operación o selección, tipo y valor, versión por fila, intención de simulación por fila y confirmación explícita de corrección protegida cuando corresponda. | Resultados independientes por fila: guardado, mismo valor sin cambio, omitida con motivo o indeterminada; no exponer información de terceros. Cada fila confirma con su propia autorización y transacción. El servidor revalida tipo, permisos, snapshot, guardia, versión y completitud. |
| Consultar estado / reintentar | Identidad de operación y fila, o datos autorizados para revisar una omisión conocida. | Resultado inequívoco si existe evidencia suficiente; en conflicto mostrar el valor actual y propuesto solo tras autorizar. No reprocesar éxitos confirmados; no tratar un valor actual coincidente como prueba de que la operación anterior se aplicó. |

El servidor construye el documento completo requerido por SEG-01 a partir de valores vigentes protegidos y cambia solo el criterio; no confía en documentos parciales enviados por el navegador. Debe existir una vía sin nueva revisión para un valor idéntico que preserve las mismas verificaciones. La intención de simulación se procesa solo tras confirmar guardado o no-op autorizado; no crea confirmación, dato de envío, cola ni solicitud a HubSpot.

**Ejemplo conceptual, no formato definitivo:** la propuesta incluye una nota `80` y dos identidades autorizadas, cada una con su versión. La primera tiene mínimo 70 y campos requeridos presentes: la evaluación la clasifica en Completados y permite marcar simulación. La segunda tiene mínimo 85: la clasifica en Reprobados sin casilla. Al confirmar, ambas se guardan si siguen siendo elegibles; solo la primera se simula si permanece marcada. Si la segunda cambió de versión, se omite con motivo de conflicto y la primera puede guardarse. No se devuelve el detalle de una identidad cuya lectura no esté autorizada.

## Concurrencia, errores y recuperación

- Las versiones obsoletas, retiros, denegaciones, dependencia indisponible, validación y confirmación protegida ausente se reflejan por fila cuando sea seguro; cada una puede omitirse sin revertir éxitos independientes. La forma HTTP y códigos concretos se acordarán con SEG-01 y OpenAPI.
- Solicitudes duplicadas de la misma asignación o una mezcla de tipos no deben provocar escrituras ambiguas. La regla exacta de validación de la solicitud se acuerda en el contrato definitivo.
- Se propone identidad de operación por actor y fila con resultado atómico y recuperable para atribuir una respuesta perdida y evitar duplicados, incluida la operación sin cambio. La persistencia, igualdad de solicitudes, confidencialidad, retención, expiración y esquema se deben diseñar y aprobar antes de su implementación; RUT-05 aporta un patrón, no una garantía aplicable automáticamente.
- Hasta contar con atribución inequívoca, un resultado incierto permanece como tal: consultar el estado autorizado, no afirmar éxito ni repetir a ciegas. Una omisión conocida puede reintentarse tras volver a verificar y, en caso de conflicto, mostrar ambos valores para nueva confirmación.
- El progreso puede ser indeterminado; ninguna etapa se presenta como terminada hasta obtener evidencia correspondiente. La simulación se identifica expresamente como simulación.
