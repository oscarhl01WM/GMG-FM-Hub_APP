# Guía de validación de RUT-05

**Estado**: RUT-05 completado por decisión de la persona responsable el 2026-12-29. El retiro local, la API y la ficha están integrados y se ejecutaron pruebas SQL aisladas con datos sintéticos. La evidencia y las validaciones aún no realizadas se conservan al final de esta guía; el cierre no equivale a una aprobación de producción.

## Evidencia histórica de la etapa inicial

Los siguientes resultados describen una etapa anterior y están superados por las secciones de evidencia posteriores.

- Backend: `dotnet test Hub.sln --no-restore -m:1` pasó con 1.015 pruebas y dos omitidas, ambas de caché SQL; las pruebas cubren los contratos de retiro, validación del motivo y uso de la fuente de contexto con caché sintética. Los ejecutores de retiro en esas pruebas son dobles y no prueban persistencia, autorización transaccional ni concurrencia SQL de RUT-05.
- Frontend: `npm run test` pasó con 363 pruebas en 60 suites; `npm run lint` y `npm run build` pasaron. Las pruebas del diálogo y cliente son aisladas; la acción no está conectada a la ficha ni a una API de retiro.
- La solicitud pendiente se conserva durante el ciclo de vida del componente de confirmación; aún debe resolverse su recuperación segura tras navegación o reinicio y completar la integración de T024/T030.
- No se ejecutaron T028 ni T050 y no se creó ni aplicó una migración para RUT-05. La fuente y escritor reales de resultados aún deben identificarse e integrarse antes de acreditar la conservación y concurrencia completas.

## Prerrequisitos

- Entrega de RUT-03 que proporcione persistencia de asignaciones, vínculo de ruta y autorización integrada.
- Para validar resultados reales en SEG-01–SEG-03, se requiere su fuente autorizada y coordinación de concurrencia; su ausencia no bloquea el retiro local y no se debe declarar verificada la consulta real de resultados.
- Base SQL Server aislada, concreta y autorizada para esta validación, con migraciones necesarias y únicamente datos sintéticos.
- Sesión local con Super admin o Coordinación autorizada bajo ACC-02–ACC-05.
- Sin conexión de escritura a HubSpot. No usar datos personales reales.

## Validación automatizada disponible

Desde ../GMG-FM-BackEndHub_APP/backend/:

    dotnet test Hub.sln

Desde frontend/:

    npm run lint
    npm run test
    npm run build

Estos son comandos de validación documentados por el repositorio. RUT05-D11 aprueba la validación SQL específica descrita abajo; la estrategia general y las herramientas de integración/E2E no están definidas y no se agrega una herramienta nueva.

## Escenarios funcionales que deben verificarse

1. Retirar con confirmación una asignación de un negocio activo autorizado: estado Retired y evento de retiro presentes.
2. Cancelar la confirmación: sin cambio de estado ni evento de retiro.
3. Retirar una actividad vinculada a ruta: asignación y resultados conservados, versión de ruta intacta, vínculo de ruta vigente eliminado y unidad pendiente. Consultar con permiso la auditoría y verificar que identifica la asignación de ruta y versión, unidad y clase, actividad y asignación anteriores; comprobar que los vínculos de rutas históricas permanecen. Un rollback conserva el vínculo y no registra éxito.
4. Retirar con negocio histórico, sesión inválida, permiso revocado o fuente de autorización ausente: sin mutación y respuesta segura.
5. Reintentar tras una respuesta perdida con el mismo actor, clave y contenido: recuperar el éxito confirmado sin segundo evento, incluso tras reiniciar el proceso. Reutilizar la clave con otra asignación o motivo: conflicto sin cambio. Intentar una operación nueva sobre la misma asignación retirada: informar que ya fue retirada; comprobar sesión y acceso vigentes al recuperar el resultado. Probar solicitudes simultáneas con la misma clave, incluso sin registro previo, y un fallo antes del commit; no informar éxito mientras la operación esté en curso. Verificar motivo omitido y vacío conforme a la comparación que se acuerde en T030/T031, sin asumir que son equivalentes. (RUT05-AT03.)
6. Si hay dato previamente aplicado en HubSpot: verificar con un doble que el retiro no intenta escribir, modificar ni revertir datos externos, y no afirma que hubo corrección. Registrar o mostrar una posible discrepancia solo conforme al procedimiento de revisión que llegue a definirse; no presumir que el Hub ya dispone de él ni autorizar reversiones.
7. Retirar una asignación complementaria o de un negocio sin ruta: conservar sus resultados sin crear ni modificar unidades; comprobar por separado que una unidad de la ruta vigente retirada permanece en el denominador según el contrato de RUT-06.
8. Confirmar con motivo vacío, con 500 valores escalares Unicode y con 501: los dos primeros se admiten; el último se rechaza sin truncar ni retirar. En cliente y servidor comprobar que cada carácter suplementario cuenta uno y una letra más acento combinado cuenta dos; probar 500 caracteres suplementarios y rechazo de secuencias Unicode inválidas. Confirmar capacidad de almacenamiento, campo propio separado de la razón de autorización, conservación con el evento, lectura solo en historial autorizado y ausencia del texto en logs técnicos. Simular fallo antes del commit y verificar que no se anuncie un retiro exitoso; las denegaciones deben quedar auditadas sin mutación de dominio. (RUT05-AT04.)
9. En la ficha del estudiante, comprobar «Retirar» junto a cada actividad activa para una persona autorizada y un negocio activo; verificar que no esté disponible para negocio histórico, persona sin permiso o asignación retirada. La confirmación identifica negocio y actividad, permite revisar el resultado disponible y advierte de la unidad pendiente si está vinculada a la ruta vigente. Repetir con teclado y revocar el permiso antes de confirmar para comprobar la validación del servidor.
10. Simular un fallo antes del commit al guardar cada uno de los elementos de RUT05-D06: retiro, vínculo, auditoría y resultado de operación. Comprobar rollback completo y ausencia de éxito; si la respuesta se pierde después del commit, reintentar con la misma clave y recuperar el resultado sin un segundo evento. Ante denegación, comprobar registro durable por separado sin cambios de dominio. La estrategia SQL específica está aprobada; la validación requiere el ambiente concreto autorizado y los componentes implementados.
11. En el ambiente SQL sintético autorizado, coordinar un guardado de resultado y el retiro en ambos órdenes: si el resultado confirma primero, permanece en historial tras retirar; si el retiro confirma primero, se rechaza el guardado sobre esa asignación y se solicita actualizar. Repetir las carreras de asignación, vínculo y configuración verificando que cada operación revalide sus condiciones y que las operaciones posteriores elegibles sigan sus propias reglas. Registrar evidencia sin dar por implementado el escritor de resultados por el hecho de planear esta prueba.
12. Crear una asignación sintética mediante la fuente compartida de RUT-03 y retirarla mediante la operación coordinada RUT05-AT01. Después del commit comprobar que la consulta de activas de RUT-03 ya no la devuelve y que la consulta autorizada de historial por negocio incluye el mismo registro con estado retirado y configuración conservada. Verificar que no se expone a quien carece de permiso o a otro negocio, que se falla cerrado si la fuente necesaria no responde y que no se creó una segunda asignación; la lectura de historial debe estar implementada para esta comprobación. Consultar resultados a través de su proveedor propietario.
13. Con el proveedor real autorizado de resultados en ambiente sintético, registrar un resultado en una asignación, comprobar que la ficha lo combina por identidad con la actividad activa y la acción «Retirar», retirarla y consultar el historial por su identidad: el resultado sigue visible solo con permiso. Si la funcionalidad propietaria reasigna la actividad, comprobar que la asignación nueva no recibe el resultado anterior. Comprobar carga, resultado disponible, ausencia confirmada y fuente de resultados indisponible; el error no se muestra como «sin resultado» y la falta de permiso no revela datos protegidos. La reasignación y el proveedor pertenecen a sus funcionalidades propietarias; usar dobles únicamente para pruebas aisladas y no presentar esa evidencia como validación integrada. (RUT05-AT05.)
14. Con contextos sintéticos desde la caché común, probar retiro por cartera propia, cobertura vigente, permiso transversal y Super admin; comprobar denegación para negocio histórico, cuenta inactiva, cobertura revocada o fuente necesaria no disponible. Comprobar que un dato utilizable sigue la política HUB-01-CACHE, incluida la advertencia si una falla de origen lo deja con más de 24 horas, y que el retiro no lee directamente HubSpot. Sin coordinación válida, verificar que no se conceda propia/cobertura y que Super admin y transversal se evalúen por sus bases. Validar con CRM/TI el mapeo real de EST-07 y la ventana hasta el refresco antes de habilitar las modalidades afectadas; no registrar como validado el acceso real a partir de dobles.
15. Con auditoría y TI, identificar los procesos existentes de retención que puedan afectar los eventos sintéticos de retiro exitoso y denegación. Verificar que no se les aplique purga automática mientras P-12 siga pendiente y que solo se consulten con permisos; registrar evidencia y límites. Antes de producción deben estar definidos los plazos y tratamiento institucionales de P-12. (RUT05-D13.)

La comprobación de interfaz se hará en la ficha del estudiante con datos sintéticos y fuentes autorizadas cuando estén disponibles. RUT-05 no ejecuta escrituras ni reversiones en HubSpot; el procedimiento de revisión de discrepancias sigue pendiente. La validación de lecturas de autorización real es separada y se coordina con CRM y TI.

## Validación SQL aislada aprobada (RUT05-D11)

La persona usuaria aprobó esta estrategia para RUT-05. Se seleccionó y utilizó un contenedor SQL Server dedicado exclusivamente a datos sintéticos; el alcance y las pruebas aún pendientes se describen en la evidencia al final. No se autoriza usar datos reales ni escribir en HubSpot; la selección de una herramienta o estrategia general de integración/E2E sigue pendiente.

Antes de ejecutar, confirmar servidor y base aislados y autorizados, migraciones aplicables y datos exclusivamente sintéticos. Preparar un procedimiento reproducible y verificar que no afecte otras bases o entornos. Conforme a RUT05-AT02, la fuente compartida de RUT-03, el retiro, la consulta histórica y los escritores que participan en cada carrera deben estar implementados y coordinados con un protocolo común de protección y revalidación; si falta alguno, registrar ese escenario como bloqueado. Preparar dos conexiones para controlar la superposición y el orden de confirmación de las operaciones, y un mecanismo controlado para provocar fallos antes del commit y pérdida de respuesta después del commit.

**Esquema (RUT05-AT06, T010/T050)**: una vez concluida la evaluación, si se requiere migración, preparar en la base aislada el esquema anterior y datos sintéticos representativos. Comprobar prerrequisitos, aplicar el cambio nuevo y verificar conservación de identidades, vínculos e historial, capacidad del motivo y restricciones e índices acordados. Revisar equivalencia de modelo, migración, metadatos, snapshot y script; aplicar el script idempotente del intervalo nuevamente y comprobar que no duplica efectos. El script de intervalo presupone sus migraciones anteriores; no se considera acumulado ni repara divergencias. Registrar evidencia y límites sin credenciales. Si se concluye que no hace falta migración, documentar esa conclusión y marcar esta comprobación como no aplicable, sin afirmar ejecución.

1. Crear una asignación sintética en la fuente compartida y retirarla. Verificar que ya no aparece activa y que el historial autorizado conserva el mismo ID; comprobar también que se elimina solo el vínculo vigente, queda pendiente la unidad, la auditoría conserva la relación anterior y no se crea un reemplazo ni una segunda asignación.
2. Coordinar con dos conexiones el resultado y el retiro en ambos órdenes: resultado confirmado primero permanece en historial; retiro confirmado primero rechaza el guardado posterior sobre la asignación y solicita actualizar. Repetir carreras con asignación, cambio de vínculo y configuración de actividad, comprobando revalidación y las reglas de las operaciones posteriores elegibles.
3. Provocar fallos antes del commit en las etapas de retiro, eliminación del vínculo, auditoría y resultado de operación. Después de recuperar la conexión si fuera necesario, verificar rollback conjunto y ausencia de éxito. Tras un commit confirmado, simular una respuesta perdida y reintentar con el mismo actor, clave y contenido: se recupera el resultado sin otro retiro exitoso ni auditoría de éxito duplicada.
4. Registrar fecha, versión de motor y migraciones, escenario sintético, orden controlado, resultado observado, errores y límites, sin credenciales ni datos personales. Identificar los escenarios bloqueados y distinguir pruebas con dobles de validación integrada con los escritores reales.

La base SQL no controla cambios posteriores del estado remoto de CRM. La validación del mapeo, frescura y ventana residual de autorización requiere coordinación separada con CRM y TI; un contexto simulado no demuestra esa integración.

## Evidencia de implementación

- Backend: `dotnet test Hub.sln --no-restore -m:1`, 1024 pruebas aprobadas y 2 omitidas de caché que requieren su propia configuración SQL. Incluye seis casos SQL de RUT-05 con datos sintéticos: concurrencia de misma clave, conservación de asignación y antecedente, rollback después de guardar antes del commit, historial y acceso revocado, preservación de vínculo histórico, denegación para negocio histórico y 500 caracteres suplementarios.
- Frontend: `npm run lint`, `npm run test` (365 pruebas) y `npm run build` aprobados. Las pruebas de UI usan dobles; no equivalen a una revisión visual o E2E integrada.
- Migración `20261229164928_Rut05ActivityRetirement` y script `017-rut-05-retiros.sql`: aplicados en SQL Server 2025 en un contenedor dedicado con esquema previo; el script se ejecutó una segunda vez sin duplicaciones. El script requiere las migraciones anteriores y `QUOTED_IDENTIFIER ON`. No se probaron datos sembrados antes de la migración ni todos los límites de esquema.
- El rollback SQL se provocó después de `SaveChanges` y antes del commit; se verificaron asignación activa, vínculo y ausencia de evento/operación. La recuperación de la misma clave se probó con dos contextos concurrentes, no mediante reinicio completo de servidor o navegador.
- En esa etapa quedaban pendientes carreras con otros escritores, combinaciones de vínculos, pruebas visuales, retención P-12 y validación de permisos con datos reales. Las carreras y consulta de calificaciones aún no implementadas se trasladaron a [SEG-01](../../E05-seguimiento/SEG-01/pendientes.md). La continuación siguiente detalla las carreras ya verificadas.

## Continuación: concurrencia, navegación y desarrollo

- SQL Server aislado con datos sintéticos: 14 casos RUT-05 aprobados. Incluyen carreras del retiro contra el repositorio real de vínculo manual y el repositorio real de reasignación en ambos órdenes; edición de configuración durante el retiro y reintento posterior; revocación de cuenta en ambos órdenes; y retiros simultáneos con la misma y distintas claves. Los escritores de calificaciones aún no existen y se validarán en SEG-01.
- Backend completo: 1033 pruebas aprobadas y 2 omitidas de caché que requieren su propia configuración SQL. Frontend: 369 pruebas aprobadas, lint y build correctos. El comportamiento tras navegar y recargar se cubre con pruebas de componentes, no con una ejecución de navegador E2E.
- La recuperación guarda únicamente la clave por actor y asignación en `sessionStorage`; exige reingresar el motivo y funciona mientras se conserve la sesión de la pestaña. Si el almacenamiento está bloqueado, la interfaz no envía una nueva confirmación que no pueda recuperar. No se guarda el motivo en el navegador.
- En el entorno local configurado para desarrollo (`localhost:1433`, `HubFM`, SQL Server 17.0.5075.4), la migración `20261229164928_Rut05ActivityRetirement` **ya figuraba aplicada** al comenzar esta revisión. Se verificaron el historial, las 13 columnas y sus tipos/tamaños, los cinco índices y las cinco restricciones de la tabla de retiro. No se ejecutó de nuevo la migración ni se modificaron datos en esa base.
- Pendientes independientes: revisión visual y accesible integrada, recuperación después de cerrar definitivamente la pestaña, validación de todos los puntos de fallo y del esquema con datos sintéticos anteriores a la migración, retención P-12 y validación institucional de las modalidades con datos reales. No se modificó HubSpot.

## Ficha unificada e historial

- La persona usuaria confirmó que una actividad concreta retirada debe ocultarse en la lista, pero seguir incluida en el cálculo de avance existente. El espacio reservado sin actividad continúa visible como pendiente. La acción separada «Desvincular actividad» ya no se presenta en la ficha; el retiro elimina el vínculo vigente.
- La ficha muestra pestañas con navegación por teclado. La lista combina las actividades por identificador y comprueba la versión de la ruta antes de mostrarla; el historial incluye asignaciones de ruta y actividad y retiros, con fecha, motivo y cuenta actual del actor cuando estén disponibles. Un evento anterior sin datos no recibe una fecha inventada. La cuenta indicada refleja la dirección actual de la cuenta registrada.
- Validación: 380 pruebas frontend, lint y build aprobados; 1034 pruebas backend aprobadas con SQL sintético y dos pruebas de caché omitidas por falta de su configuración. Se verificó en SQL que el retiro conserva la unidad concreta en la ruta y que la lectura histórica conserva la identidad, la fecha y el actor. No se cambió el cálculo de avance ni el esquema de base de datos para esta ficha.
- Sigue pendiente la revisión visual y accesible integrada con datos sintéticos en navegador. El historial de calificaciones depende de SEG-01.

## Pruebas de caché anteriormente omitidas

- Las pruebas `ContactChangesAndLeaseGenerationRejectLatePublicationsOnSqlServer` y `ApiHostedProcessorRefreshesSyntheticStudentWithoutWorker` se ejecutaron por separado y ambas aprobaron. Cada una utilizó su propia base SQL aislada con datos sintéticos y una conexión temporal mediante `HUB_CACHE_TEST_CONNECTION`.
- Se eliminó el contenedor temporal al terminar. Estas ejecuciones individuales complementan la ejecución completa anterior; no representan una nueva ejecución completa del backend. No se escribieron datos en HubSpot.
