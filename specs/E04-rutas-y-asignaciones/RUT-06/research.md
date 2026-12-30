# Investigación y alternativas: RUT-06

**Estado**: decisiones funcionales aprobadas e implementación realizada; la evidencia y los límites de validación se registran en [quickstart.md](quickstart.md). Siguen pendientes la coordinación institucional y las carreras no cubiertas.

## Evidencia relevante

1. `CachedStudentDirectoryService.ListAsync` ya autoriza, filtra y pagina en ese orden; por ello la evaluación de avance necesaria para filtrar debe ocurrir para el conjunto elegible antes de paginar. El cálculo solo de la página mostrada no satisface RF-010.
2. `ActivityResultEvaluator.EvaluateCriterion` prioriza un módulo fallido, pero `Evaluate` e `IsComplete` exigen además todos los campos requeridos. El primer comportamiento se alinea con el estado modular confirmado; el segundo no representa la nueva regla de Avance RUT06-D03. El plan debe coordinar todos los consumidores en lugar de cambiar ese indicador sin analizar su efecto en SEG-01 y SEG-04.
3. `RouteAssignment` tiene estados activa e histórica y `RouteUnitLink` contiene identidad de asignación de ruta y unidad. `StudentActivityAssignmentQuery` comprueba la existencia de algún vínculo; esa comprobación por sí misma no prueba que la relación sea con la ruta vigente. El cálculo debe verificar la relación concreta.
4. La interfaz implementa Avance y Estado de seguimiento; por una instrucción posterior de la persona usuaria, el filtro de Estado es desplegable y sus etiquetas nombran los rangos y el detalle porcentual está disponible como descripción. La API conserva compatibilidad con el filtro textual previo.
5. `SqlActivityTrackingResultsSource` adquiere una lectura bloqueada de la guardia antes de proyectar resultados y `ActivityResultRepository` bloquea negocio y asignación antes de consultar la evidencia. Hay órdenes distintos entre rutas de lectura y escritura; no se ha acreditado que una proyección nueva pueda ignorar la guardia ni que la estrategia candidata evite interbloqueos. Verificar ambos protocolos y las carreras con SEG-01/SEG-03 antes de integrar.
6. SEG-03 usa «Completados» y «Avance parcial» para su revisión y simulación. Esas categorías consideran campos requeridos para preparar el envío, mientras la aprobación basta para la unidad de ruta en RUT-06. No intercambiar ambas semánticas ni activar sincronización; las notas de conciliación no cambian código o contratos existentes.

## Alternativas pendientes

| Decisión | Opción A | Opción B | Evaluación y condición |
|---|---|---|---|
| Fuente de agregados | Consulta de servidor que une autorizaciones, rutas, vínculos y resultados. | Lectura agregada por lotes después de determinar negocios autorizados y antes de paginar. | Se implementó `SERIALIZABLE`, con bloqueo por negocio y guardia bloqueada, ya que el ambiente local tiene `SNAPSHOT` deshabilitado. Las pruebas SQL sintéticas cubren ambos órdenes de guardado, retiro, desvinculación, reemplazo y revocación; la medición puntual y las limitaciones constan en quickstart. |
| Aprobación y sincronización | Adaptar el evaluador y sus consumidores para separar aprobación de elegibilidad de sincronización. | Mantener contrato anterior y añadir proyección explícita de aprobación para RUT-06. | Ambas requieren conciliación con SEG-01, SEG-04 y reportes para no mostrar estados contradictorios ni alterar snapshots. La segunda no resuelve por sí sola la semántica del resto del producto. |
| Filtro con indicador indisponible | Rechazar temporalmente la consulta filtrada con mensaje reintentable. | Entregar lista y total expresamente parciales, con aviso. | La persona usuaria aprobó la segunda opción para filtros de Avance y Estado; no convertir desconocido en cero ni presentar un total parcial como exacto. |
| Fórmula y formato | Comparar fracciones como enteros con protección ante desbordamiento. | Decimal con precisión y límites verificados. | Ambas deben conservar la comparación sin redondeo. La presentación usa redondeo al más cercano con empate hacia arriba y advierte si un porcentaje de fallos mostrado oculta que se superó un umbral. |

No se recomienda inferir un nuevo esquema persistente ni un caché propio sin evidencia de necesidad, garantía de invalidación y aprobación del diseño. Una lectura por fila puede multiplicar consultas y bloqueos; medir con datos sintéticos. `SNAPSHOT` requiere verificar la configuración de SQL Server y el comportamiento de lecturas bloqueadas de guardia; no habilitar una opción de base de datos ni declarar el protocolo seguro antes de comprobarlo con los componentes propietarios. Si no se acredita coherencia o autorización, tratar el indicador como indisponible o adoptar otra estrategia equivalente debidamente validada.

## Fuera del plan

La implementación modifica código y pruebas autorizados; no requiere cambios de esquema, configuración, despliegue ni servicios externos. No se identifica una nueva dependencia de librería. Las decisiones de negocio confirmadas se registran en [spec.md](spec.md); los detalles técnicos no elegidos continúan abiertos en [plan.md](plan.md).
