# Pendientes para revisión posterior: RUT-01

> **Decisión posterior TIP-02:** Las reglas de criterio exclusivo, plantillas, Compañía y captura requerida están actualizadas en [TIP-02](../TIP-02/spec.md). Este documento conserva la trazabilidad de su entrega original.

**Estado**: registro de trabajo. El 2026-12-25 el responsable confirmó identidad por valor interno, copia inicial de criterios, Compañía y definiciones de propiedades especiales y edición antes de asignaciones. La futura feature de asignaciones debe implementar el bloqueo y coordinación transaccional antes de habilitarse. Las filas siguientes conservan los trabajos técnicos pendientes. Las recomendaciones no son decisiones de negocio ni aprobaciones institucionales. El catálogo completo conserva todos los requisitos de [spec.md](spec.md); separar etapas no reduce su alcance.

| Punto | Estado y recomendación | Responsable para resolver | Qué puede avanzar ahora | Qué queda bloqueado | Condición de cierre |
|-------|------------------------|---------------------------|-------------------------|---------------------|---------------------|
| 1. Alcance por etapas y consistencia | **Incremento implementado**: catálogo, sincronización y edición de configuración heredada. | Equipo de implementación | Consultar, sincronizar y sobrescribir configuración con SuperAdmin. | Crear nuevos campos propios desde la UI y completar todas las validaciones de P-07. | Implementar y validar los requisitos restantes de US2/US3 y accesibilidad. |
| 2. P-07: valores y validaciones | **Pendiente confirmado**. Recomendación: mantener los cuatro criterios y tipos de campos ya aprobados, usar la nota mínima de 0–100 solo donde corresponde y no inventar valores de asistencia, módulos u opciones. | Fundación Monge y Coordinación | Contratos parciales, reglas ya confirmadas y pruebas con datos sintéticos. | Las validaciones y el esquema de configuración que dependan de reglas no decididas. | Documentar y aprobar reglas, límites y escenarios pendientes; actualizar spec, modelo y contrato. T027 y T039. |
| 3. Asignaciones y edición | **Pendiente para la futura feature de asignaciones**. El responsable autorizó editar mientras esa funcionalidad no existe. | Responsables de asignaciones y RUT-01 | Editar configuraciones locales con control de versión. | Habilitar asignaciones sin comprobación de vigencia y coordinación atómica con edición. | Implementar fuente autoritativa y protocolo compartido antes de activar asignaciones; validar carreras en SQL. T029–T030 y T047. |
| 4. Predeterminados de tipo y Compañía | **Implementado parcialmente**. El tipo guarda categorías de criterios y Compañía; las nuevas actividades reciben una copia independiente, que se puede sobrescribir. | Responsable de tipos y producto | Configurar y copiar los datos acordados; nota mínima 0–100. | Reglas de evaluación y valores de asistencia y módulos aún no definidos. | Resolver P-07 y validar evaluación en las historias de seguimiento. T027, T031 y T039. |
| 5. Identidad y acceso CRM/SQL | **Identidad confirmada por el responsable**: tipo + valor interno estable. Se conserva el valor exacto y se indexa su huella; se comprueba cualquier colisión antes de aplicar cambios. | Administración HubSpot y TI | Sincronización y persistencia implementadas; SQL local probado con datos sintéticos. | La validación de permisos y condiciones de cada ambiente y la prueba con HubSpot real siguen pendientes. | Verificar por ambiente; validar más casos Unicode y concurrencia real en SQL. T014, T047–T048. |

## Otros pendientes que no bloquean el trabajo independiente

- **ACT-03**: decidir si corresponde incorporar la actividad de ejemplo a datos reales; usar solo datos sintéticos mientras tanto.
- **RUTA-OCULTA**: decidir en RUT-02/RUT-03 si una ruta que ya contiene una actividad oculta permite nuevas asignaciones.
- **Trazabilidad y seguridad**: la actividad conserva usuario y fecha de creación y de última edición; un cambio de sincronización cuenta como edición. No se requiere un historial detallado del catálogo. Mantener los eventos generales de seguridad aplicables y conciliar la delimitación con AUTH-02 sin eliminar sus controles.
- **Accesibilidad y usabilidad**: validar centrado, teclado, contraste, estados que no dependan solo del color y dispositivos; medir SC-006 cuando la edición esté habilitada.
- **Lista de calidad**: conserva cuatro elementos sin marcar. La decisión de continuar con una lista incompleta corresponde al flujo de `$speckit-implement`; no se considera aceptación de los puntos bloqueados.

## Punto de control para iniciar

El catálogo y la edición parcial están integrados. No se registran proveedores ficticios. La sincronización real debe realizarse en el ambiente configurado y autorizado; no se ejecutó durante la validación sintética.
