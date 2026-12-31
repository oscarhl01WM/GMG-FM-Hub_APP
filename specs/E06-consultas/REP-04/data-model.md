# Modelo de datos y estados: REP-04

> **Indicación posterior del responsable:** la consulta y exportación no requieren una instantánea coherente ante cambios concurrentes y permiten bloqueos breves de lectura, sin bloqueos globales. El diseño serializable y las comprobaciones de instantánea global que aparecen abajo son antecedentes, no requisitos actuales; la estrategia de lectura sigue en definición. Se mantienen las verificaciones de acceso habituales.

El diseño es lógico y no crea tablas ni cambia la fuente de verdad. Referencias: [spec.md](spec.md), [research.md](research.md) y [contrato HTTP](contracts/exportacion.md).

## Entidades y relaciones

| Entidad | Campos y relaciones | Reglas |
|---------|---------------------|--------|
| Consulta | `report` = avance, agregado o resultados; filtros propios, orden existente y estado de datos. | Reutilizar universo autorizado y semántica REP-01/02/03; filtros antes de paginación. |
| Columna | `id` estable por reporte, etiqueta, tipo lógico, ancho mínimo, predeterminada, disponibilidad y autorización. | Catálogo cerrado; al menos una seleccionada. REP-02 solo agrega datos agregados. El orden de la lista seleccionada es el de tabla y archivo. |
| Selección de vista | Secuencia ordenada de IDs, filtros, orden, página y tamaño. | Efímera por montaje; cambiar columnas conserva filtros y página; al reabrir se reinicia. El estado del filtro se captura por valor al iniciar solicitud. |
| Fila individual REP-01 | Negocio local opaco, contacto asociado, identidad y avance de ruta. | Una por negocio; no incluir resultados individuales ni historial. |
| Fila individual REP-03 | Asignación vigente por negocio, datos individuales y resultados de esa asignación. | Una por negocio/actividad elegible; no fusionar negocios del mismo contacto; conservar snapshots y distinción de completitud. |
| Fila agregada REP-02 | Ruta/grupo, actividad, tipo y cantidades asignadas, en curso, completadas. | Preservar ceros, agregación y versiones; sin estudiante, identificación, notas ni total general. |
| Campo individual adicional | Identificador de columna, valor tipado o estado `available`, `missing`, `unavailable`; origen CRM ya utilizado o campo local de estudiante/negocio. | Solo se habilitan campos autorizados y validados (REP04-D01); no inferir autorización de que el dato esté en caché. No abrir historiales ni snapshots técnicos. |
| Intento de exportación | Reporte, filtros, columnas ordenadas, `acceptPartial`; resultado, metadatos internos y comprobación de autorización. | No tiene persistencia entre solicitudes. El servidor captura coherentemente y revalida; no incluye paginación. |
| Libro | Hojas consecutivas, encabezados repetidos, celdas tipadas y filas en el orden del resultado. | Exactamente columnas visibles; máximo 1.048.575 filas de datos por hoja. Si una celda no puede representarse sin pérdida, fallar sin archivo. |

## Inventario y autorización

`StudentCrmCacheRecord` evidencia datos de contacto: nombre, apellidos, identificación, correo y teléfono; y datos de negocio como estado, especialidades, coordinación y período. La lista final de columnas identificatorias CRM se limita a las que el Hub ya utiliza. Los campos locales comprenden estudiante y negocio asociado, sin incorporar actividades, resultados o historial adicionales a las reglas de cada consulta. El inventario REP04-D01 debe identificar y autorizar cada campo, perfil, fuente y presentación antes de habilitarlo. IDs CRM, `AssociationGeneration`, timestamps internos, errores de caché y otras propiedades técnicas no se publican automáticamente. Ninguna columna del agregado puede identificar estudiantes.

## Estado y transiciones

1. **Vista:** predeterminada → selección modificada (mínimo una columna) → cambio de filtros/página sin perder selección → cierre → reinicio al abrir.
2. **Exportación:** solicitud sin aceptación → captura autorizada coherente → resultado completo: generar libro; resultado parcial: responder aviso sin libro → usuario continúa → nueva captura con aceptación → libro completo o parcial autorizado; usuario cancela → termina sin descarga.
3. **Error:** una excepción al recuperar filas o valores disponibles durante la exportación no se convierte en parcialidad aceptable: se falla sin archivo; el comportamiento de pantalla existente se mantiene. Carga inicial 202, filtros inválidos 400, sesión/permiso 401/403, referencias obsoletas o incoherencia 409, fuente/capacidad 503 o límite de contenido 422: informar y conservar estado de la vista. Nunca tratar falla como resultado parcial aceptable.
4. **Vacío:** cero confirmado deshabilita exportación; cero confirmado solo puede establecerse tras descartar parcialidad. Si el universo es parcial y no hay filas confirmadas, el usuario puede exportar, tras aviso, un libro con encabezados y cero filas.

## Reglas de representación

- La semántica de `missing` y `unavailable` se conserva con las mismas etiquetas de la tabla; valores 0, falso y cadenas vacías confirmadas no se confunden con fallos.
- REP-01 conserva el contenido textual de avance y ruta; REP-03 incluye en Resultado los módulos y en Campos especiales sus etiquetas y valores, exactamente como representaciones de esas columnas.
- Cadenas externas se escriben como texto literal, no fórmula ni hipervínculo. Los identificadores y números de más de 15 dígitos se conservan como texto. Fechas, números y booleanos podrán ser tipados siempre que retengan el significado mostrado.
- Las columnas y tipos autorizados pueden variar por usuario; IDs o referencias opacas nunca conceden acceso por sí solos.
