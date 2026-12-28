# Validación propuesta: TIP-02

Esta guía se ejecuta después de implementar la feature. Usar exclusivamente datos sintéticos y una base de pruebas autorizada; la aplicación de scripts en ambientes compartidos corresponde a TI.

La última migración identificada al iniciar es `20261225201800_Rut01ActivityCatalog`; el siguiente script propuesto es `009-tip-02-criterios-plantillas.sql`, sujeto a comprobar el nombre disponible al generarlo. La validación SQL requiere una base sintética autorizada; no se ha confirmado ninguna en esta sesión.

## Preparación

1. Revisar los tres repositorios hermanos y la migración nueva y su SQL idempotente; verificar que apunten a una base de pruebas autorizada. Preparar tipos con cero, uno y varios criterios antiguos y propiedades locales/remotas sintéticas, incluyendo uno con Compañía independiente.
2. Desde `../GMG-FM-BackEndHub_APP/backend/`, restaurar y ejecutar `dotnet test Hub.sln`. Desde `frontend/`, ejecutar `npm ci`, `npm run lint`, `npm run test` y `npm run build` según disponibilidad de dependencias. Registrar fallos o bloqueos.
3. Validar migración y SQL en una base sintética en el estado previo de migraciones, siguiendo `../GMG-FM-HubDatabase_DB/README.md`. Revisar correspondencia entre migración, snapshot y script; repetir el script idempotente para el intervalo previsto.

## Escenarios

- Crear un tipo: verificar que la casilla «Permitir espacios reservados en rutas» inicia desmarcada; marcarla, guardar y comprobar que conserva el valor al editar; desmarcar y comprobar la persistencia. Confirmar que los tipos existentes migrados quedan en `false`. Confirmar que marcar o desmarcar la casilla no altera la sincronización, asignación ni vinculación a HubSpot existentes.

- Crear tipo sin criterio; sincronizar: se informa omitido y no se crean actividades de ese tipo. Crear tipo con asistencia: las actividades nuevas quedan configuradas. Cambiar después el tipo y comprobar que las actividades existentes no cambian.
- Crear tipo con nota mínima: proponer 70; aceptar 0, 100 y dos decimales; rechazar fuera de rango y tres decimales. Cambiar y retirar el criterio desde edición.
- Agregar, modificar y retirar propiedades locales y vinculadas al editar un tipo; comprobar reservas, colisiones, IDs y concurrencia. Una falla remota no deja reservas ni plantilla guardadas a medias.
- Sincronizar tipo con criterio de módulos: actividad visible pendiente y no asignable; intentar guardar sin módulos, o con módulo sin nombre/criterio, y comprobar errores. Agregar módulo válido y comprobar estado listo si el origen está disponible. Otro criterio permite módulos opcionales.
- Agregar y eliminar campo local de texto de actividad; verificar persistencia y que no se envía a HubSpot. Cambiar plantilla del tipo y confirmar que la actividad existente conserva su copia.
- Cambiar o quitar criterio mientras hay una sincronización simulada en curso: la respuesta obsoleta no crea actividades inválidas ni oculta las existentes. Verificar reintento y resultado por tipo.
- En la migración verificar preservación de propiedades y opciones; criterios vacíos o múltiples quedan pendientes sin escoger uno; criterio único válido se conserva; columnas independientes de Compañía se eliminan.
- En la pestaña de sincronización de actividades verificar progreso, resultado, omisiones y fallos; usar teclado en tres pestañas, móvil y zoom. Confirmar que el catálogo no tiene el botón de actualización.
- Verificar que accesos sin sesión o sin Super admin se rechazan en servidor y que una versión obsoleta produce conflicto sin sobrescribir. Antes de habilitar futuras asignaciones validar además la coordinación atómica con edición y el rechazo de configuraciones pendientes.

## Resultados de la implementación

- Backend: `dotnet test Hub.sln --no-restore -m:1`, 627 pruebas aprobadas; aviso preexistente `xUnit2031` en una prueba de usuarios.
- Frontend: 211 pruebas aprobadas; `npm run lint` y `npm run build` completados. Las pruebas cubren teclado de pestañas, avisos de validación y error, creación, consulta y edición de configuración en pantallas independientes.
- Base de datos: migración EF aplicada a una base sintética aislada con tipos y actividad preexistentes; verificados preservación de propiedades, criterio válido, criterios múltiples, indicador falso y retiro de Compañía. El script SQL final se aplicó y repitió en otra base sintética, incluidos criterios válidos y malformados. `dotnet ef migrations has-pending-model-changes --no-build` no detectó diferencias. El contenedor temporal se cerró.
- T045: por solicitud del responsable, revisión estática de HTML y estilos del formulario, editor y pestañas. Se ajustaron controles con anchos intrínsecos, distribución de etiquetas, casillas, campos y texto extenso; las pruebas verifican foco y selección con teclado. No se observó la interfaz renderizada ni se midió el resultado real en tamaños o zoom concretos. La integración atómica de edición con asignaciones vigentes corresponde a la futura funcionalidad de asignaciones, que no debe habilitarse sin ella. Las reservas de propiedades se verificaron con pruebas unitarias; no se ejecutó una prueba de concurrencia de reservas contra SQL Server. No se aplicó la migración en ambientes compartidos.
