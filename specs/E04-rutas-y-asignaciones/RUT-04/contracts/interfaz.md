# Diseño de interfaz — RUT-04

**Revisión**: 2026-12-30, según [spec](../spec.md), [ajuste](../ajuste-alcance.md) y [HTTP](api.md). Implementada con tokens y marca vigentes. Revisión de teclado, tamaños y mensajes documentada en [verificacion.md](../verificacion.md); zoom nativo al 200 % pendiente.

## Entradas y selección

- Grupal `/shared/assign-students/activities`, mediante «Añadir actividades» desde «Asignar estudiantes»; sin nueva administración ni navegación global innecesaria.
- Individual `/shared/students/[id]/assign-activities`, desde ficha según `canAssignActivities` del servidor, incluso sin ruta ni actividades. La URL fija el negocio y no consulta el directorio grupal.
- Estado de selección, orden de actividades, revisión y mensajes únicamente en memoria de la pantalla. Cambiar filtros o página mantiene la selección mientras la pantalla siga abierta; recargar/cerrar la pierde. Sin localStorage/sessionStorage, IDs de operación o recuperación al volver.
- Compartir tabla/filtros/resumen presentacional de negocios con rutas. Rutas conservan su store y recuperación; adicionales no los invocan ni los reinician.

## Flujo visible

1. Elegir negocios con filtros AND de especialidad/coordinación y búsqueda por nombre/apellido/correo. Casilla «Seleccionar todo» sobre todas las coincidencias devueltas por la lectura autorizada de IDs; no limitar a la página. Preservar inclusiones manuales y exclusiones individuales entre filtros; sin selección persistida.
2. Buscar actividades en catálogo operativo paginado. Utilidad de texto compartida: parcial, sin mayúsculas/tildes, Unicode equivalente, `ñ` distinta de `n`. Distinguir carga, vacío, indisponibilidad y conjunto cambiado; sin mostrar valores de origen/IDs como criterio visual.
3. Mantener actividades seleccionadas en orden visible con «Subir»/«Bajar» y eliminación accesibles. Quitar no retira asignaciones existentes. El orden decide espacios entre nuevas durante el intento, pero no se guarda como historial del lote.
4. Solicitar revisión transitoria. Mostrar nuevas vinculadas a concreta/espacio, extras, sin ruta, activas existentes y omisiones autorizadas con motivos. Explicar concretas primero y espacios después. No presentar una omisión como propuesta vacía aplicable.
5. Cambiar negocios/actividades/orden invalida la revisión local y exige recalcular; cancelar no guarda asignaciones. Las excepciones específicas pueden resolverse individualmente. No ofrecer reemplazo de ruta.
6. Confirmar usando actividades/versiones y precondiciones por negocio del DTO actual. Bloquear doble clic y cambios mientras se envía; mostrar procesamiento sin éxito anticipado ni promesa de worker vivo. No generar claves de idempotencia ni persistir una referencia para reconexión.
7. Mostrar resultados disponibles del intento. Como en rutas, los errores demostrablemente aislados se informan y los demás negocios pueden continuar; cambio de catálogo o indisponibilidad compartida detiene el resto y conserva lo guardado. Un 200 grupal puede contener errores y un corte por fuente compartida: leer `stopped`/`stopCode`, sin inferir continuidad solo de `skipped`/`failed` ni presentar todo como exitoso.
8. Después de error, orientar a consultar fichas y crear una selección/revisión nueva, excluyendo el negocio problemático cuando corresponda. Sin «Recuperar operación», «Revisar pendientes», selección automática de fallidos ni reenvío al reconectar. Las actividades que siguen activas se informan existentes en una revisión nueva.

## Interrupción y mensajes

Mientras la pantalla conserva en memoria un intento enviado, ante pérdida de respuesta, timeout o commit desconocido mostrar el aviso específico: «No pudimos confirmar el resultado. Consulta las actividades asignadas antes de realizar una nueva selección». No afirmar que todos fallaron ni prometer recuperar un resumen. El servidor pudo haber guardado uno o varios negocios y las asignaciones guardadas siguen en sus fichas.

Después de recargar/cerrar ya no existe información local para identificar el intento anterior. En toda entrada nueva, incluida una recarga y una primera visita, mostrar la misma orientación general: «Si vuelves tras una interrupción, consulta las actividades asignadas antes de realizar una nueva selección». Es texto informativo de entrada, no la afirmación de que ocurrió un fallo. No recuperar ni inferir un intento mediante almacenamiento, cookies adicionales, URL u otros marcadores. La guía no lanza asignaciones ni consultas de operaciones; la consulta normal de ficha sigue sus reglas vigentes.

El resultado visible solo dura en la pantalla actual y no es un historial de operaciones. Al entrar de nuevo, no reconstruir pendientes ni reejecutar desde datos antiguos. Una nueva selección usa estado actual: si una actividad fue retirada después, puede reasignarse como nueva conforme a las reglas existentes.

Si hubo respuesta de éxito y falla solo el refresco de la ficha, distinguir «asignación guardada; no fue posible actualizar la vista». Permitir repetir la consulta, sin reenviar la asignación. No exigir memoria durable del resultado para mostrar este aviso durante la pantalla actual.

## Ficha, extras e historial funcional

Conservar lista vigente y pestaña de historial de RUT-05. Usar `activityId` internamente y `relation` de servidor para etiquetas de vinculada, «Complementaria» y «Sin ruta · directa». Una consulta incoherente o fallida no inventa extra/ausencia de ruta. Mantener guardias de revisiones y reintento de lectura.

Tras éxito consultar de nuevo asignaciones/ruta de forma coherente. Reasignar una retirada produce otra identidad sin resultados; la retirada y sus resultados continúan en historial. La existencia de resultados no cambia relación ni aporta avance por sí sola.

## Reutilización y archivos

Extraer `src/app/shared/assign-students/student-selection.tsx` como tabla/filtros/resumen con estado/eventos por props. El adaptador actual de rutas conserva `route-assignments-client.ts` y selecciones persistidas. El adaptador de adicionales maneja conjuntos en memoria y la lectura de IDs filtrados. La casilla «Seleccionar todo» corrige el botón histórico no conforme a ASI-01 para ambos consumidores, con ownership único y regresiones.

Nuevas páginas envuelven componentes cliente bajo `src/app/shared/activity-assignments/`: `activity-assignment-screen.tsx`, `activity-selector.tsx`, `ordered-activity-selection.tsx`, `activity-assignment-review.tsx`, `activity-assignment-results.tsx`, `activity-assignments-client.ts`, `activity-assignment-notice.ts`, `activity-assignments.module.css`, con pruebas junto a ellos. Mantener parámetros prometidos y separación servidor/cliente de Next instalada. No `src/features` ni promoción innecesaria a shared global.

## Accesibilidad y verificación

Etiquetas, teclado, foco visible y regiones de estado para orden/revisión/resultado; botones de orden anuncian actividad/posición y no dependen de arrastrar. Tras error o revisión llevar foco al resumen; al cancelar devolverlo al origen. Estados con texto además de color.

Comprobar móvil/tableta/escritorio/zoom, tablas con desplazamiento localizado y sin desbordar la página, marca/fuentes autorizadas. Jest cubre lógica, llamadas y delegación de páginas; revisión visual/teclado manual sin introducir otra herramienta de integración/E2E. Incluir aviso específico con intento aún en memoria, orientación general idéntica tras recarga/primera visita, ausencia de reenvío automático y regresión completa del selector de rutas.
