# Contrato de interfaz: REP-01

## Entrada

Agregar «Avance de ruta» al submenú Consultas para Super admin y Coordinación bajo las reglas de sesión vigentes. Mantener sus elementos existentes, estado activo, `aria-current` y comportamiento de teclado. La página es de solo lectura, sin enlace de fila a ficha operativa, casillas de selección, operaciones masivas, edición, asignación, retiro, envío ni exportación.

## Tabla

Presentar columnas Estudiante, Identificación, Especialidad, Coordinación, Período de permanencia, Estado del negocio, Ruta, Avance y Estado de seguimiento. Cada fila corresponde a un negocio, aunque comparta contacto con otra. Usar apariencia de la lista de estudiantes: ancho disponible, filas alternas, encabezados identificables, desplazamiento accesible y diseño adaptable. La referencia visual no incorpora sus controles operativos.

Ruta indica nombre y versión, «Sin ruta» o «No disponible». Avance muestra conteos y porcentaje de RUT-06; sin ruta muestra 0 % sin inventar 0/0; una aproximación lleva indicador y explicación accesible. El estado de seguimiento usa etiquetas Adecuado, Atención, Prioridad alta, Crítico, Sin resultados, Sin resultados suficientes, Sin ruta o No disponible; color es apoyo, no única señal. No mostrar notas, asistencia ni aprobación individual.

## Filtros y navegación

- Estado del negocio: Activo al abrir y limpiar; Egresado, Excluido, Retiro voluntario o todos disponibles. Seguimiento: selector separado, inicialmente todos; ofrece los siete códigos seleccionables del [contrato](reporte.md).
- Período: permanencia del negocio, inicialmente todos, sin opción «Sin período»; ruta: todas, versión concreta o «Sin ruta»; coordinación: todas o una identidad, incluidas opciones homónimas separadas.
- Se combinan por AND. Cambio de filtro o tamaño vuelve a página 1; cambio de página conserva filtros. Limpiar restablece valores iniciales; tamaños 10/25/50 con 25 inicial. Indicar ajuste si la página solicitada ya no existe.
- No añadir por inferencia filtros de texto, intervalo de avance, ni acciones de la lista de Estudiantes. Cancelar o ignorar respuestas anteriores al cambiar filtros.

## Estados y accesibilidad

Distinguir carga inicial, vacío completo, vacío parcial, fallo con reintento, selección caducada, información parcial y datos antiguos. Advertir por separado cuando solo puedan faltar opciones de filtro; el mensaje de resultados, el vacío y el total dependen de `resultsPartial` (con `partial` como respaldo ante versiones anteriores de la API). Con cero coincidencias confirmadas y candidatos indeterminados decir que la búsqueda es parcial, no que no hay negocios. No ampliar automáticamente una selección caducada; conservar otros filtros y solicitar selección nueva. Foco visible, etiquetas y tabla semántica; anunciar carga, errores y avisos. En pantallas estrechas los controles y datos siguen accesibles mediante desplazamiento con teclado.
