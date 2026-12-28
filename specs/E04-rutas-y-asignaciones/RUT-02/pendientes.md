# Traspaso de RUT-02 a RUT-03

**Estado**: pendiente de atender al especificar y planificar RUT-03. Este archivo no sustituye su futura especificación ni crea asignaciones. El responsable aprobó el incremento parcial de RUT-02 el 2026-12-28; las decisiones posteriores siguen sin inferirse.

## Apariciones repetidas: traspaso a RUT-03 y RUT-06

P-RUT02-05 fue resuelto por el responsable e incorporado a RUT-02: solo se agregan repeticiones si el tipo tiene activo `IsPlaceholder`; desmarcarlo conserva las apariciones guardadas y prohíbe nuevas mientras esté desmarcado. Su implementación y validación parcial constan en [quickstart.md](quickstart.md).

RUT-03 y RUT-06 deben conservar la identidad de cada aparición y permitir asignaciones y resultados propios, incluidos simultáneos para el mismo negocio; cada aparición cuenta una sola vez conforme a la decisión confirmada. No imponer unicidad global por negocio y actividad que impida apariciones distintas. La fórmula general de avance sigue pendiente en PRO-15/PRO-13.

## Historial y coordinación de asignaciones

RUT-03 debe proporcionar la fuente autoritativa persistente de asignaciones, incluida su historia, e implementar el protocolo conjunto del [contrato de RUT-02](contracts/api.md) antes de habilitar edición de contenido: edición y primera asignación bloquean la misma versión; si asignar gana se rechaza la edición y si editar gana la asignación exige revisar la versión actualizada. También debe coordinar con el bloqueo de edición de actividades de RUT-01. Antes de habilitar la integración deben comprobarse ambos órdenes de la carrera y los fallos en SQL autorizado. Las pruebas con dobles no demuestran esas garantías.

La copia de Coordinación y SuperAdmin no depende del historial y no requiere estado auxiliar ni control externo de integridad; ambas conservan la versión de origen y sus asignaciones.

Los requisitos por tipo ya guardados también se conservan en las copias cuando su tipo deja de permitir espacios reservados. RUT-03 debe respetar esas referencias históricas al integrar asignaciones; no debe inferir que se pueden agregar nuevos requisitos mientras el tipo esté desmarcado.
