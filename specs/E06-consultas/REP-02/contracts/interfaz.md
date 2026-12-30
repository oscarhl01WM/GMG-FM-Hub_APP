# Contrato de interfaz — REP-02

## Navegación

- En la navegación principal de la sesión, incorporar el botón de sección «Consultas» con una opción «Seguimiento agregado» que abre `/shared/queries/activity-tracking`. Se admite añadir otras opciones en features posteriores; no presentar reportes aún no implementados.
- Super admin y Coordinación con sesión válida y sin cambio obligatorio de contraseña ven el submenú; la API sigue autorizando cada solicitud. Sin sesión o con cambio pendiente no se ofrece el acceso protegido.
- Reutilizar el patrón de `session-navigation.tsx`: botón real con `aria-expanded`, `aria-controls`, id estable, submenú oculto al cerrar, navegación con teclado y `aria-current=page`. Mantener `AppShell`, enlace para saltar al contenido y foco utilizable.

## Consulta

- Título «Seguimiento agregado»; filtros etiquetados de período de permanencia, ruta (con opción sin ruta), tipo de actividad y coordinación. Valores por defecto sin filtro de cartera. Cambiar filtros reinicia página a 1; todos los filtros activos se combinan con AND para los conteos. Las actividades definidas en versiones incluidas permanecen visibles con ceros aunque período o coordinación no encuentren asignaciones.
- Tabla con encabezados Ruta, Actividad, Tipo de actividad, Asignados, En curso y Completados. Cada fila representa actividad/ruta combinando versiones incluidas, o el grupo «Sin ruta · directa», que incluye directas, desvinculadas y complementarias sin vínculo a la ruta vigente (REP-02-P01). En tabla y filtro, mostrar el nombre de la versión incluida de número más alto. No presentar nombres ni calificaciones individuales ni total general de asignaciones. Conteo de filas para paginación es distinto de total general de asignaciones.
- Paginación de 10, 25 o 50 filas desde US1, inicialmente 25; conservar filtros al cambiar página/tamaño cuando US2 los incorpore. Si una página queda fuera de rango por cambios externos y hay páginas, solicitar la última página válida. Si `totalPages` es 0, restablecer el estado a página 1 y mostrar el vacío sin solicitar página 0 ni repetir solicitudes en bucle.
- Mostrar carga inicial, vacío sin coincidencias, denegación e indisponibilidad de forma diferenciada. Si datos son parciales o de más de 24 horas debido a una falla, avisar de manera accesible y distinguir que cantidades/opciones pueden ser parciales. No mostrar cero cuando existe fallo sin dato disponible.
- Evitar que una respuesta antigua de una petición sobrescriba filtros más recientes; cancelar o ignorar las anteriores. Seguir tokens, estilos, responsividad y accesibilidad del sistema visual del proyecto.

## Validación

Pruebas de navegación en ambos roles, sesión ausente, contraseña pendiente, expansión, teclado y página activa. Pruebas de pantalla para filtros combinados, cambio rápido, filas y valores, paginación, vacío, carga, datos parciales, aviso por antigüedad, error y acceso denegado. Validar visualmente en móvil y escritorio con datos sintéticos.
