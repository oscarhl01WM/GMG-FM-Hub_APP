# Pendientes heredados para RUT-03

Este documento es un **traspaso**, no la especificación de RUT-03. Al iniciar la feature, incorporar y resolver los puntos de [RUT-02/pendientes.md](../RUT-02/pendientes.md) en su especificación, plan y tareas.

- **Apariciones repetidas**: P-RUT02-05 está resuelto e incorporado a RUT-02. Cada aparición admitida requiere asignación y resultado propios; pueden coexistir asignaciones de apariciones distintas para un mismo negocio. Coordinar el avance con RUT-06 y no imponer unicidad global incompatible.
- **Historial y concurrencia**: implementar la fuente autoritativa y el protocolo común con RUT-02/RUT-01 antes de habilitar asignaciones, preservando las reglas confirmadas y sus pruebas de carrera.

- **Copia de versiones**: Coordinación y SuperAdmin pueden copiar cualquier versión sin consultar asignaciones; RUT-03 debe preservar el vínculo y contenido de las asignaciones de la versión original.

- **Requisitos heredados**: conservar las referencias a requisitos ya guardados o copiados aunque su tipo haya dejado de permitir espacios reservados; la creación de requisitos nuevos requiere el indicador activo.
