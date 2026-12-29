# Pendientes heredados para RUT-03

Este documento es un **traspaso**, no la especificación de RUT-03. Al iniciar la feature, incorporar y resolver los puntos de [RUT-02/pendientes.md](../RUT-02/pendientes.md) en su especificación, plan y tareas.

- **Duplicados concretos**: la decisión posterior sustituye P-RUT02-04/05/06. No se permite repetir una actividad concreta en una versión ni mantener dos asignaciones activas de esa actividad para el mismo negocio, independientemente de `IsPlaceholder`. Las versiones guardadas con duplicados se conservan y no se asignan; se corrigen manualmente en una copia. T006–T010 registran el ajuste local y sus unitarias; la creación y copia pasaron una [validación SQL sintética parcial](quickstart.md), y el rechazo de asignaciones de versiones legadas también se probó parcialmente en SQL sintético; los espacios reservados del mismo tipo siguen siendo unidades distintas.
- **Historial y concurrencia**: las implementaciones internas de edición y primera asignación usan un protocolo común y pasaron pruebas parciales de carrera en SQL sintético. Faltan aceptación de responsables, completar T066 y habilitar las interfaces; conservar las reglas e historial confirmados.

- **Copia de versiones**: Coordinación y SuperAdmin pueden copiar cualquier versión sin consultar asignaciones; RUT-03 debe preservar el vínculo y contenido de las asignaciones de la versión original.

- **Requisitos heredados**: conservar las referencias a requisitos ya guardados o copiados aunque su tipo haya dejado de permitir espacios reservados; la creación de requisitos nuevos requiere el indicador activo.
