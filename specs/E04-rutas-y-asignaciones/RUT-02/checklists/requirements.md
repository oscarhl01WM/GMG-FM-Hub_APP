# Lista de calidad de la especificación: Crear y versionar rutas

**Propósito**: Validar la integridad y calidad antes de planificar.  
**Creada**: 2026-12-28  
**Feature**: [Especificación](../spec.md)

## Calidad del contenido

- [x] Sin detalles de implementación como lenguajes, frameworks o contratos técnicos.
- [x] Centrada en el valor para las personas usuarias y las necesidades del negocio.
- [x] Comprensible para participantes no técnicos.
- [x] Se completaron las secciones obligatorias.

## Integridad de los requisitos

- [x] No quedan marcadores de aclaración.
- [x] Los requisitos del incremento aprobado son verificables y no ambiguos.
- [x] Los criterios de éxito son medibles y no dependen de tecnología.
- [x] Los escenarios de aceptación cubren los permisos confirmados para crear copias y mantener versiones sin asignaciones.
- [x] Se identificaron casos límite.
- [x] El alcance está delimitado, incluyendo la dependencia de RUT-03 para reemplazos.
- [x] Se identificaron dependencias y supuestos.

## Preparación de la feature

- [x] Los requisitos funcionales del incremento aprobado tienen criterios de aceptación; los diferidos están identificados.
- [x] Las historias cubren creación, consulta, edición y copia.
- [ ] Los resultados medibles se han verificado: requieren una implementación y evaluación con personas usuarias.
- [x] La especificación no prescribe implementación.

## Notas

- PRO-10 quedó resuelto para rutas: cualquier asignación histórica bloquea la edición directa y la copia hereda el estado de la versión anterior. Los escenarios de las historias 2 y 3 reflejan ambas decisiones.
- P-RUT02-01 y RUTA-OCULTA están resueltos en la especificación; su implementación y validación siguen pendientes.
- El responsable confirmó los resultados de la carrera entre edición y primera asignación. El protocolo está diseñado; su fuente, implementación y validación SQL siguen pendientes.
- La decisión posterior del responsable sustituye P-RUT02-05: no se permite repetir una actividad concreta independientemente de `IsPlaceholder`; las versiones guardadas con duplicados se conservan y se corrigen manualmente en una copia. El ajuste local y las unitarias se registran en [quickstart.md](../quickstart.md); la validación SQL y la integración permanecen pendientes. Los marcadores de revisión no se modificaron.
- La revisión de calidad verifica el documento; los criterios de éxito requieren comprobación posterior. Los puntos pendientes deben revisarse antes de implementar el comportamiento afectado.

- Se confirmó que Coordinación y SuperAdmin pueden copiar cualquier versión con o sin asignaciones y sin consultar historial. El diseño y las pruebas siguen pendientes de implementación.
