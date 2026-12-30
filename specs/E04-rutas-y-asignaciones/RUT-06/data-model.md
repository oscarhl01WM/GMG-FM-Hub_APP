# Modelo funcional: RUT-06

**Estado del artefacto**: completado. Documenta el modelo funcional implementado; los pendientes de pruebas y coordinación se registran en [tasks.md](tasks.md). No crea tablas ni migraciones.

## Identidad y entradas

| Concepto | Fuente existente | Condición para el cálculo |
|---|---|---|
| Negocio | Identidad local de Estudiantes y autorización por negocio. | Usar únicamente el negocio que corresponde a la fila y para el que el actor tenga acceso. |
| Ruta asignada | `RouteAssignment`, activa o histórica, con `StudentId` y `RouteVersionId`. | Seleccionar la ruta vigente del negocio; ausencia confirmada es distinta de fuente inaccesible o inconsistente. |
| Unidad | Concreta o requisito/espacio de la versión asignada. | Cada concreta y cada espacio cuenta una vez; un espacio no es una actividad. |
| Vínculo | `RouteUnitLink`: ruta asignada, unidad, clase y asignación. | Verificar ruta vigente, pertenencia, clase, mismo negocio, asignación activa y unicidad; no contar vínculos históricos. |
| Resultado | Resultado por identidad de asignación y su criterio/plantilla capturados. | Distinguir ausencia confirmada, datos parciales, criterio `passed`/`failed` y fuente no disponible. No usar campos de captura como criterio de aprobación. |

La proyección no debe inferir inexistencia de resultados a partir de una consulta fallida, no autorizada o con guardia no verificada. Tratar datos mal formados, duplicidad o relaciones inconsistentes como indisponibilidad o inconsistencia, con diagnóstico seguro; consultar los códigos y el tratamiento de disponibilidad en el [contrato](contracts/estudiantes.md). Una ruta asignada vacía se muestra «No disponible» y no se interpreta como ausencia de ruta.

La columna «RUTA» muestra el nombre y la versión asignada. Su filtro usa la identidad de la versión o «Sin ruta» antes de paginar; las opciones y los resultados parciales se describen en el [contrato](contracts/estudiantes.md).

## Avance

Para ruta válida de `U > 0` unidades, `C` = unidades con vínculo válido a asignación activa cuyo criterio está aprobado. Avance = `C/U`; presentación = `C/U` y porcentaje con hasta dos decimales. Unidades sin vínculo, no evaluadas o reprobadas permanecen en `U` y no cuentan en `C`. Un mismo vínculo no debe contar para más de una unidad. Los campos de captura faltantes no reducen `C` si el criterio está aprobado; se mantiene separada la elegibilidad para sincronización.

Ejemplo: una concreta aprobada, un espacio pendiente y un espacio vinculado a actividad reprobada equivalen a `1/3`; se presenta `33,33 %`. Si se retira la concreta, su unidad permanece y Avance pasa a `0/3` sin reemplazo automático.

Sin ruta confirmada: Avance `0 %`, Estado «Sin ruta». El contrato usa conteos `null` para la ausencia confirmada; una ruta vacía no se representa con `0/0`. Las comparaciones con el filtro inclusivo usan `C/U` exacto, sin comparar el texto de presentación. Sin ruta representa 0 % para el filtro, según EST-03.

## Estado de seguimiento

Para las asignaciones activas vinculadas a la ruta vigente, formar el conjunto de resultados cuyo criterio sea evaluable como aprobado o reprobado. `F` = actividades de ese conjunto reprobadas; `E` = total de actividades del conjunto. Si `E > 0`, porcentaje de fallos = `F/E` y se compara sin redondeo con los rangos:

| Proporción de fallos | Estado |
|---|---|
| 0 % a 10 % inclusive | Adecuado (verde) |
| Más de 10 % a 30 % inclusive | Atención (amarillo) |
| Más de 30 % a 60 % inclusive | Prioridad alta (naranja) |
| Más de 60 % a 100 % inclusive | Crítico (rojo) |

Con criterio de completitud de módulos, un módulo reprobado produce `failed` y entra de inmediato en `F` y `E`, aunque otros módulos estén pendientes. La falta de campos obligatorios de captura para sincronización no cambia el criterio ni excluye un resultado evaluable. Datos parciales que aún no permiten criterio aprobado o reprobado no entran en `E`.

Con ruta válida y sin ningún valor capturado para las asignaciones consideradas: «Sin resultados», incluso si hay un registro vacío. Si existe algún valor capturado pero ningún resultado evaluable: «Sin resultados suficientes». Los valores explícitos `0` y `false` cuentan como capturados; texto vacío o solo espacios y selección múltiple vacía no cuentan como presencia, según SEG-01. Un módulo reprobado ya es evaluable y cuenta como fallo aunque falten otros valores. Cuando una fuente es indisponible: «No disponible». El conjunto vacío por ausencia de ruta se presenta como «Sin ruta».

## Precisión y coherencia

Los porcentajes son fracciones racionales derivadas de enteros y los umbrales se comparan sin redondeo; puede usarse comparación entera equivalente evitando desbordamiento, o precisión decimal demostrablemente suficiente. Para presentar, redondear a dos decimales al más cercano y, en empate, hacia arriba; retirar ceros innecesarios. El formato no alimenta filtros ni umbrales. Avance presenta además la fracción `C/U`, por lo que un 100 % redondeado con `C < U` no oculta que queda una unidad pendiente. Si se presenta la tasa de fallos redondeada y coincide con un umbral inferior al valor exacto, indicar que es aproximada y que lo supera; el color se calcula con el valor exacto. Comparar y filtrar antes de paginar. La lectura de unidad, vínculo y resultado debe proporcionar una proyección consistente o informar que no puede hacerlo; la estrategia candidata y su validación se detallan en research.md.

`ActivityResultEvaluator` actualmente calcula `IsComplete` con campos requeridos, mientras RUT06-D03 usa aprobación para Avance. Evaluar una adaptación compatible del proveedor y sus consumidores antes de integrar; no modificar snapshots ni reinterpretar resultados históricos usando la plantilla actual.
