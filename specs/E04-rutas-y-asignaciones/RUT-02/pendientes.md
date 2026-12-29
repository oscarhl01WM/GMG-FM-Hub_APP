# Traspaso de RUT-02 a RUT-03

**Estado**: el responsable confirmó RUT-02 concluido. El ajuste posterior de duplicados está implementado localmente y pasó unitarias; la fuente SQL y el protocolo interno de edición/primera asignación están implementados y cuentan con validaciones sintéticas parciales; faltan la coordinación institucional y habilitar las interfaces.

## Duplicados y espacios reservados: traspaso a RUT-03 y RUT-06

La decisión posterior de RUT-03 sustituye P-RUT02-04/05/06: ninguna actividad concreta se repite en una versión, independientemente de `IsPlaceholder`, y como máximo hay una asignación activa de la misma actividad por negocio. Reutilizar la existente y conservar sus resultados. Los requisitos del mismo tipo siguen siendo unidades distintas.

Las versiones ya guardadas con duplicados se conservan sin cambios y no se asignan; para corregirlas se crea una copia y se eliminan manualmente las repeticiones. RUT-03 T006–T010 registra el ajuste local y las unitarias, sin alterar migraciones ni datos aplicados; la creación y copia pasaron una [validación SQL sintética parcial](../RUT-03/quickstart.md), y el rechazo de asignaciones de versiones legadas también se probó parcialmente en SQL sintético. La evidencia histórica de [quickstart.md](quickstart.md) corresponde a la regla anterior.

## Historial y coordinación de asignaciones

RUT-03 debe proporcionar la fuente autoritativa persistente de asignaciones, incluida su historia, e implementar el protocolo conjunto del [contrato de RUT-02](contracts/api.md) antes de habilitar edición de contenido: edición y primera asignación bloquean la misma versión; si asignar gana se rechaza la edición y si editar gana la asignación exige revisar la versión actualizada. También debe coordinar con el bloqueo de edición de actividades de RUT-01. Antes de habilitar la integración deben comprobarse ambos órdenes de la carrera y los fallos en SQL autorizado. Las pruebas con dobles no demuestran esas garantías.

La copia de Coordinación y SuperAdmin no depende del historial y no requiere estado auxiliar ni control externo de integridad; ambas conservan la versión de origen y sus asignaciones.

Los requisitos por tipo ya guardados también se conservan en las copias cuando su tipo deja de permitir espacios reservados. RUT-03 debe respetar esas referencias históricas al integrar asignaciones; no debe inferir que se pueden agregar nuevos requisitos mientras el tipo esté desmarcado.
