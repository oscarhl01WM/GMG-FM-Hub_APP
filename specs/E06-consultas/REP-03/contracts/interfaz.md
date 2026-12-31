# Contrato de interfaz: REP-03

## Entrada y alcance

La opción «Resultados por estudiante y actividad» se incorpora al submenú «Consultas» existente para Super admin y Coordinación. La navegación conserva «Seguimiento agregado», su ruta activa y el comportamiento accesible del menú. La vista es de lectura; no contiene casillas de selección, acciones masivas, edición, corrección, retiro, enlaces a la pantalla operativa, guardado ni envío. La exportación se aborda en REP-04.

## Tabla

Tomar como referencia visual la tabla existente de seguimiento, con columnas Estudiante, Cédula, Período de permanencia, Estado del negocio, Coordinación, Actividad y tipo, Estado de actividad/criterio, Ruta vigente, Resultado, Captura y Campos especiales. Distinguir la completitud de captura de la evaluación del criterio y mostrar también si la actividad está completada. Los módulos y sus valores aplicables deben poder leerse en la fila, sin reproducir controles editables. Los campos aplicables se presentan con nombre y valor; indicar los datos requeridos faltantes. Un valor cero o no explícito es diferente de vacío.

Cada fila usa datos de su propio negocio y asignación; dos negocios pueden compartir período y estado sin quedar visualmente diferenciados por esos dos datos. «Sin ruta» solo si se confirma que no tiene ruta vigente; usar «No disponible» ante fallo. Los datos sin valor confirmado se distinguen de una fuente indisponible. No mostrar claves técnicas o identificadores CRM como texto de fila.

## Filtros y recorrido

- Estado del negocio inicia en «Activo»; se puede elegir Egresado, Excluido, Retiro voluntario o todos. Limpiar vuelve a Activo. Período, ruta, actividad y coordinación se combinan con AND; coordinación inicia en «Todas». La ruta se filtra por la vigente del negocio, y el período corresponde al propio negocio.
- Mostrar y permitir seleccionar todas las coordinaciones autorizadas, incluso cuando dos tengan la misma etiqueta; cada opción conserva su referencia y filtra solo su coordinación. No deshabilitar ni agrupar opciones por tener nombres iguales, ni exponer identificadores CRM. La decisión transversal SEG03-PROJ-01 sobre desambiguación visual en otras pantallas sigue pendiente.
- Tamaño inicial 25 con 10/25/50. Al cambiar filtros o tamaño volver a página 1; conservar selecciones al cambiar página. Si una página ya no existe, mostrar la devuelta válida y comunicar el ajuste. No perder filtros por una referencia caducada; solicitar una nueva selección.
- Solicitudes anteriores se cancelan o ignoran al cambiar parámetros para impedir presentar resultados obsoletos. Mostrar carga mientras se esperan resultados y no presentar la tabla antigua como si correspondiera a los nuevos filtros.

## Estados y accesibilidad

Tabla semántica con encabezados asociados, filtros etiquetados, lectura y operación con teclado, foco visible, texto además de color y región desplazable en pantalla estrecha. Dar nombres accesibles a valores ausentes y estados; anuncios accesibles para carga, error, vacío y avisos. En móvil, conservar lectura y navegación sin recortar información.

Distinguir carga inicial (202), sin coincidencias, error/reintento (503), referencia caducada (409), registros parciales y datos antiguos. Un estado parcial advierte que filas, opciones y totales pueden ser incompletos; no mostrar fallo como cero confirmado. Validar [contrato HTTP](reporte.md) y las pruebas de [quickstart](../quickstart.md).
