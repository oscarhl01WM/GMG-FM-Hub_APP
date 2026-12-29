# Pendientes de integración con RUT-05 — resultados de actividades

**Responsable principal**: SEG-01, guardado de avances y calificaciones por actividad. SEG-02 y SEG-03 también deben aplicar estas garantías en cualquier operación que complete, corrija o guarde resultados por grupo.

La persona responsable confirmó que la funcionalidad de calificar actividades aún no está implementada y solicitó que RUT-05 pueda retirar asignaciones sin esperar su entrega. RUT-05 conserva la identidad de la asignación retirada y su historial; la implementación y las pruebas de resultados reales corresponden a SEG-01 y a los flujos que escriban esos resultados. No se autoriza borrar ni modificar resultados existentes como parte del retiro.

**Integración posterior de SEG-01/SEG-02**: el diálogo de retiro consulta el resultado autorizado y distingue ausencia, carga, denegación e indisponibilidad. El seguimiento y RUT-05 usan rutas de API distintas; tras retirar o actualizar una asignación se vuelve a consultar el listado de seguimiento. Las operaciones de resultado y retiro comparten el bloqueo del estudiante antes de bloquear la asignación. En SQL Server sintético aislado se probaron guardado seguido de retiro concurrente y rechazo del guardado después del retiro; el resultado previo y su revisión permanecieron intactos. Los escenarios adicionales que siguen pendientes no quedan aprobados por esas pruebas.

## Contrato que debe integrar SEG-01

- [ ] Vincular cada resultado a la identidad de su asignación de actividad y al negocio correspondiente; permitir consulta autorizada de resultados activos e históricos, incluidos los asociados a asignaciones retiradas. Definir el contrato y los campos de resultados dentro de SEG-01 sin inferir reglas que aún no estén aprobadas.
- [ ] Conservar los resultados ya confirmados cuando se retire la asignación; no trasladarlos ni copiarlos automáticamente si después se crea una nueva asignación de la misma actividad. La nueva asignación tiene identidad propia y comienza sin resultados copiados.
- [ ] Coordinar los escritores de SEG-01, SEG-02 y SEG-03 con el protocolo transaccional de RUT-05 y RUT-03. Revalidar el estado de la asignación bajo la protección compartida antes de guardar; impedir guardar o modificar resultados sobre una asignación retirada y solicitar actualizar la vista. No habilitar escritores que omitan esta protección.
- [ ] Aplicar el bloqueo transaccional compartido del negocio (`STUDENT`) antes de bloquear y revalidar la asignación, respetando el orden de RUT-03/RUT-05 y las demás protecciones que requiera cada escritor. El bloqueo se conserva hasta commit o rollback; no basta con consultar el estado antes de abrir la transacción.
- [ ] Distinguir en la consulta autorizada ausencia confirmada de resultados, carga, indisponibilidad de la fuente y acceso no autorizado. No presentar una fuente no implementada como evidencia de que no existen resultados.
- [ ] Integrar la consulta con la ficha del estudiante y el historial de RUT-05, asociando cada resultado a la asignación correcta y sin revelar información de otros negocios o fuera de los permisos de lectura.

## Validaciones que deben ejecutarse al integrar resultados

- [ ] Registrar un resultado sintético, retirar su asignación y comprobar que una persona autorizada puede consultar el mismo resultado en el historial; una persona sin permiso no puede consultarlo.
- [ ] Reasignar la misma actividad según el flujo propietario y comprobar que la nueva asignación tiene otro identificador y no recibe el resultado histórico.
- [ ] En SQL aislado con datos sintéticos y dos conexiones, controlar ambos órdenes: si el resultado confirma primero, el retiro lo conserva; si el retiro confirma primero, el guardado posterior se rechaza sin alterar el historial y solicita actualización.
- [ ] Repetir la protección con los escritores y correcciones de SEG-02 y SEG-03 que apliquen, incluidos guardados grupales; verificar autorización por negocio y ausencia de cambios en filas denegadas.
- [ ] Validar que una fuente de resultados indisponible no se muestre como resultado ausente. Registrar evidencia de pruebas integradas reales y distinguirla de pruebas con dobles.

Referencias: [spec de RUT-05](../../E04-rutas-y-asignaciones/RUT-05/spec.md), [tareas de RUT-05](../../E04-rutas-y-asignaciones/RUT-05/tasks.md) y [guía de validación](../../E04-rutas-y-asignaciones/RUT-05/quickstart.md). Este archivo registra pendientes; no declara que SEG-01 esté especificada o implementada.
