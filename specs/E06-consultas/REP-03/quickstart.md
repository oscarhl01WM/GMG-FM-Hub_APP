# Validación rápida: REP-03

Guía de implementación y validación; los resultados y límites de la ejecución se registran al final. Fuente normativa: [spec.md](spec.md), [contrato HTTP](contracts/reporte.md), [interfaz](contracts/interfaz.md) y [modelo](data-model.md).

## Preparación

1. Verificar que frontend, backend y DB usan revisiones compatibles y acordar [contrato HTTP](contracts/reporte.md) antes de implementar en paralelo. Configurar localmente fuentes y sesiones sintéticas; no registrar credenciales ni usar datos reales. HUB-01-D02 fue aprobada por el responsable; la aprobación no acredita la ejecución de las comprobaciones técnicas con HubSpot.
2. La consulta está habilitada sin configuración manual; conserva los controles de sesión, rol y permisos por registro.
3. Preparar una base descartable y un origen CRM simulado con negocios del pipeline SoyCambio, excluidos archivados. Incluir dos negocios de una misma persona, al menos un activo y un histórico, con períodos diferentes y actividades vigentes; incluir otro par con igual estado y período para verificar que no se fusionan. Crear asignaciones retiradas con resultados y una actividad directa; preparar rutas vigentes y ausencia confirmada de ruta.
4. Preparar snapshots para nota, asistencia, aprobado/reprobado y módulos, con campos requeridos y opcionales. Incluir criterio aprobado con un campo faltante, criterio reprobado con captura completa, valores cero/falso, selección múltiple vacía, texto en blanco y resultado inexistente. Incluir snapshot ilegible y guardia/evidencia no disponible. Mantener identidades de asignación y campos separadas y no usar datos de ejemplo como reglas productivas.
5. Simular caché inicial sin datos, período histórico sin lectura, ausencia confirmada, falla parcial y datos viejos; proporcionar referencia de coordinación vencida, coordinaciones homónimas y cuentas activas de ambos roles y cuenta desactivada. Si se requiriera cambio de esquema, generar y revisar migración EF y SQL idempotente coordinados antes de aplicarlos solo en la base descartable autorizada.

## Comprobaciones automatizadas

En PowerShell desde `../GMG-FM-BackEndHub_APP/backend/`:

```powershell
dotnet restore Hub.sln
dotnet build Hub.sln --no-restore -m:1
dotnet test Hub.sln --no-build
```

Las pruebas de la feature deben cubrir autorización de ambos roles por registro; exclusión de retiradas, archivados y pipelines ajenos; negocio histórico; semántica de período/cobertura y caché; integridad de snapshot y guardia; cero/falso; criterio/captura/completitud; filtros AND, paginación estable y fallos. Ejecutar también regresiones de SEG-03, REP-02, caché y evaluador. Para los casos de SQL Server y transacción usar base descartable y herramientas de prueba existentes; no tratar dobles en memoria como evidencia de bloqueo o consistencia SQL.

Desde `frontend/`:

```powershell
npm ci
npm run lint
npm run test
npm run build
```

Las pruebas de interfaz deben cubrir menú de ambos roles, preservación de REP-02, columnas y filtros, diferencias entre estados de datos, navegación por teclado, comportamiento responsivo, 202/409/503, parcialidad, ausencia de controles operativos y respuestas obsoletas. Si el entorno no permite una comprobación, registrar el motivo y no declararla aprobada.

## Validación funcional de extremo a extremo

Con backend iniciado desde `../GMG-FM-BackEndHub_APP/backend/` mediante `dotnet run --project src/Hub.Api` y frontend desde `frontend/` mediante `npm run dev`, en un entorno local autorizado y con fuentes sintéticas:

1. Abrir «Consultas» → «Resultados por estudiante y actividad» con cada rol. Inicialmente ver solo Activo; seleccionar estado histórico y luego todos. Comprobar período y estado del negocio por fila, con una fila por asignación vigente y ninguna retirada. Comprobar que los negocios de un mismo contacto no se fusionan.
2. Filtrar período, ruta, actividad y coordinación por separado y en combinación. Verificar la ruta vigente del negocio aunque la actividad pertenezca a otra ruta o sea directa, cambiar la ruta y consultar de nuevo; comprobar «Sin ruta» solo ante ausencia confirmada. Limpiar filtros vuelve a Activo. Cambiar de tamaño 10/25/50 y página conserva filtros y devuelve filas sin duplicados ni omisiones en datos invariables.
3. Comparar resultados, módulos y campos de cada snapshot. Comprobar criterio aprobado con captura incompleta y actividad no completada; criterio reprobado con captura completa; cero/falso presentes; campos ausentes e indisponibles diferenciados. Ninguna fila calcula nota global ni permite seleccionar, editar, guardar, retirar o enviar.
4. Verificar que una sesión inválida o cuenta desactivada no accede y que los registros y opciones fuera de autorización no se devuelven. Validar referencias caducadas; para dos coordinaciones con el mismo nombre comprobar que ambas opciones aparecen habilitadas con la misma etiqueta y que al seleccionar cada una solo se muestran sus propios registros autorizados. No usar la visibilidad del menú como prueba de autorización del servidor.
5. Simular carga inicial, falla total, parcialidad y caché obsoleta: mostrar avisos, no vacíos falsos y permitir reintento. La guardia o snapshot indisponibles no exponen valores ni se presentan como ausencia. Confirmar que la consulta no cambia datos de negocio ni escribe en CRM aunque el mecanismo de caché pueda encolar y ejecutar sus refrescos técnicos autorizados. Comprobar que REP-02 y la pantalla operativa conservan su comportamiento.
6. Comprobar teclado, lectores de pantalla cuando estén disponibles, mensajes textuales y desplazamiento de tabla en móvil y escritorio. Confirmar que una respuesta anterior no sustituye a una más reciente.

## Medición de SC-005

Con hasta 1.000 filas elegibles sintéticas y datos válidos cargados, registrar hardware, versión, navegador, estado de caché y latencia de red. Tras tres consultas de calentamiento, medir 20 aperturas o aplicaciones de filtro a la primera página hasta que sea visible; al menos 19 de 20 deben terminar en menos de 5 segundos. Conservar los tiempos y las condiciones; no extrapolar esta medición a otro entorno ni omitir filas para lograrla. Ejecutar la medición después de implementar, no como parte de esta fase de planificación.

## Resultados de implementación — 2026-12-30

- Backend: restauración y pruebas de la solución en Release satisfactorias (1.368 pruebas aprobadas; 21 inicialmente omitidas por requerir SQL Server). Las 21 pruebas se ejecutaron después con éxito en bases SQL Express descartables creadas para esta validación: 19 de retiro de actividades y 2 de caché/repositorio. Incluyen regresiones existentes, no sustituyen la validación integral de REP-03.
- Frontend: instalación reproducible en copia aislada con npm ci --offline, lint, 520 pruebas Jest y compilación de producción satisfactorios. La compilación usó una copia aislada y una raíz de Turbopack temporal para no interferir con el servidor de desarrollo; no se cambió la configuración del repositorio.
- SQL REP-03: con datos sintéticos, la consulta real excluyó una asignación retirada y la lectura verificó la guardia de sincronización y la completitud basada en snapshot. Se midió adicionalmente la lectura SQL de 1.000 filas y valores de una página de 25, con tres calentamientos y 20 mediciones: máximo 110 ms y 19.ª medición ordenada 88 ms. Esta prueba parcial no incluye autorización, caché, HTTP ni presentación y **no acredita SC-005**.
- Pendiente: validación funcional manual completa de extremo a extremo (T039), medición SC-005 hasta la presentación visible bajo las condiciones indicadas (T040) y prueba de localización SC-003 con al menos diez participantes disponibles (T041). No se declara el cumplimiento de esos criterios.
- El controlador aporta el contrato OpenAPI v1 generado por la API en desarrollo. El responsable aprobó HUB-01-D02 el 2026-12-30 y ordenó eliminar la habilitación manual de REP-03; las comprobaciones técnicas con HubSpot no se declaran ejecutadas. REP03-D02 conserva ambas coordinaciones homónimas con referencias distintas; SEG03-PROJ-01 sigue pendiente para la desambiguación visual en otras pantallas.
