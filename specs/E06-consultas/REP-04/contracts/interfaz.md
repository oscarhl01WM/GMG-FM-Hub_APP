# Contrato de interfaz: REP-04

## Ubicación y selección

En REP-01, REP-02 y REP-03 ubicar controles «Columnas» y «Exportar a Excel» en el área de acciones del reporte, con igual estilo, orden, etiquetas y estados. El selector presenta las columnas autorizadas del catálogo con casillas y nombres comprensibles. Inicialmente están marcadas las columnas predeterminadas del reporte; al cambiar la selección se actualiza la tabla sin cambiar filtros ni página. Se impide desmarcar la última columna y se explica por qué. Mantener orden del catálogo para columnas visibles; esta feature no añade reordenamiento.

La selección pertenece a la instancia de la consulta; navegar de página o cambiar filtros la conserva. Salir de la consulta y abrirla de nuevo restablece las columnas predeterminadas, incluso dentro de la misma sesión. No guardar preferencias en cuenta ni almacenamiento local.

## Descarga y estados

- Exportar captura filtros, orden y columnas visibles. Deshabilitar durante preparación y ante vacío confirmado; estado parcial con cero coincidencias confirmadas no es vacío confirmado.
- Mostrar preparación y permitir cancelación. Gestionar `202`/`Retry-After` con política del cliente existente; una respuesta JSON de error nunca se descarga como XLSX.
- Si el servidor señala `export_partial_confirmation_required`, presentar advertencia clara antes de descargar: pueden faltar filas o datos; ofrecer «Continuar exportación» y «Cancelar». Continuar envía los mismos filtros, orden y columnas fijados al pulsar Exportar con aceptación de parcialidad; el servidor vuelve a consultar y autorizar, por lo que el archivo refleja la nueva captura. La advertencia no se añade al archivo por defecto.
- Informar errores de red, referencias caducadas, límite de Excel o falla de generación; mantener filtros, selección y página para corregir o reintentar. No mostrar un éxito si la descarga falla.
- Al recibir 200 verificar tipo esperado, iniciar descarga autenticada y liberar recursos de navegador. Nunca usar acceso de la UI como prueba de autorización.

## Ancho y accesibilidad

Aplicar a cada consulta un contenedor de ancho completo equivalente al de `students/students.module.css`, sin extender la regla a otras pantallas. La tabla ocupa el ancho disponible y redistribuye el espacio entre columnas visibles; respeta anchos mínimos legibles calculados para la selección. Si no caben, habilitar desplazamiento horizontal del contenedor de tabla, no de la página. Probar escritorio, tableta, móvil y zoom.

Utilizar controles nativos o equivalentes accesibles, nombre y estado de cada casilla, foco visible, acceso y cierre por teclado, etiquetas y advertencias textuales, y manejo de foco en el aviso. Mantener semántica de encabezados y `colSpan` acorde al número visible. La presentación no confunde 0, falso, dato ausente y no disponible.

## Paridad de celdas

La proyección y el archivo conservan encabezados, orden y significado de la tabla. En REP-03 la columna Resultado incluye su representación de módulos; Campos especiales incluye etiquetas, requeridos y valores. En REP-01 el avance incluye la información textual visible. La vista agregada no presenta columnas individuales. Probar con ejemplos sintéticos y caracteres especiales.
