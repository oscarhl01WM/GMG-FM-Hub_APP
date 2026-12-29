# Investigación: TIP-02

## Decisión: criterio exclusivo por contexto

**Decisión**: cero o uno en tipo; uno en actividad configurada; uno de los tres criterios no modulares por módulo. Mínimo 0–100 con dos decimales y valor inicial 70. **Motivo**: decisiones acordadas; `ActivityCriteriaRules.IsValid` hoy acepta varias categorías y precisión arbitraria. **Alternativa descartada**: conservar AND, contradice SEG-02 actualizado.

## Decisión: plantillas genéricas y copias

**Decisión**: envolver las propiedades actuales en objetos JSON de tipo y actividad; esta última agrega módulos y campos definidos localmente. Copiar al crear y conservar instancias anteriores. **Motivo**: habilita evolución sin compartir referencias. **Alternativa descartada**: mantener `SpecialProperties` como array raíz; impide almacenar estructura adicional sin otro campo.

## Decisión: sincronización y configuración pendiente

**Decisión**: omitir tipos sin criterio; crear actividades con criterio `modules` pendientes, no asignables hasta añadir módulos válidos. Revalidar el tipo al aplicar, bajo el bloqueo ya existente. **Motivo**: respuesta expresa del responsable y prevención de carreras. **Alternativa descartada**: omitir tipos de módulos; impediría configurar la actividad desde el catálogo.

## Decisión: transición y compañía

**Decisión**: descartar columnas independientes de Compañía por instrucción del responsable. Conservar propiedades y opciones existentes al envolver JSON; para listas con más de un criterio no elegir uno sin autorización: dejar sin criterio e identificar pendiente de corrección. Tipos o actividades con un criterio válido lo conservan; los casos inválidos se marcan pendientes. **Alternativa descartada**: elegir el primer criterio arbitrariamente, cambia el significado de aprobación.

## Decisión: edición de propiedades remotas

**Decisión**: consultar y validar metadatos remotos antes de una transacción corta, y coordinar cambios de reservas, plantilla y versión. **Motivo**: el repositorio de tipos reserva nombres remotos pero la actualización actual no administra reservas. **Alternativa descartada**: modificar solo el JSON, pues permitiría reservas obsoletas o duplicadas.

## Decisión: resultados e historial posteriores

**Decisión original, superada para completitud por SEG-01/SEG-02**: registrar reglas de evaluación e historial en el spec y actualizaciones documentales; no implementar captura/asignación en TIP-02. La propiedad requerida sin valor indica captura pendiente y no cambia la aprobación del criterio. La decisión posterior mantiene esa separación, pero exige que todas las propiedades requeridas tengan valor para completar la actividad y para el envío futuro. **Motivo original**: respuesta del responsable. **Alternativa descartada para la evaluación del criterio**: usar la ausencia de propiedad como condición para aprobar o reprobar el criterio.

## Decisión: espacios reservados en rutas

**Decisión**: presentar en la creación y edición del tipo la casilla «Permitir espacios reservados en rutas», con valor inicial falso, y persistirla para su uso posterior al crear espacios reservados de ese tipo en rutas. En TIP-02 la casilla no cambia sincronización, asignación ni vinculación a HubSpot. **Motivo**: aclaración del responsable. **Alcance futuro**: la funcionalidad de rutas definirá la creación y el tratamiento de esos espacios.
