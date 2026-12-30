# Guía de validación: SEG-03, primera fase

Esta sección histórica describe las validaciones de la primera fase. La sección «Validación prevista de la tercera etapa» aparece después de la evidencia histórica y sustituye las expectativas anteriores de selección y campos especiales para esa etapa. Utilizar solo datos sintéticos y una base/entorno aislados y autorizados; no usar datos reales ni iniciar despliegues. Las pruebas de integración y extremo a extremo no tienen herramienta institucional seleccionada; las comprobaciones funcionales siguientes no seleccionan una.

## Preparación

1. Revisar [spec.md](spec.md), [contrato](contracts/api.md) y [modelo](data-model.md). Iniciar frontend y API conforme a sus instrucciones existentes cuando la implementación esté disponible.
2. Preparar negocios sintéticos autorizados y no autorizados en el pipeline configurado; dos coordinaciones, dos propietarios con nombre visible igual, estados Activo y uno histórico, varias asignaciones y suficientes filas para más de una página. Incluir estudiante sin actividades, ruta vigente, sin ruta, asignación retirada y la misma actividad reasignada. Comprobar que no se usen servicios ni datos CRM reales.
3. Preparar perfiles/propietarios de caché sintéticos: completa, primera carga pendiente, parcial y falla de origen con copia mayor de 24 horas. Separar escenarios de guardia de resultados disponible e indisponible, con valores sintéticos de SEG-01. La prueba con dobles no sustituye la validación completa en SQL aislado.

## Escenarios funcionales y de seguridad

1. Abrir como Coordinación y como Super admin: cartera propia frente a todas, filtro de negocio Activo, solo asignaciones vigentes, ocho columnas y sin métricas ni edición en la tabla. Abrir una asignación desde la fila y mediante el enlace de actividad, comprobando estudiante y asignación; las casillas no deben navegar. Cambiar coordinación y confirmar que homónimos no se mezclan; invalidar una referencia y comprobar recarga segura.
2. Buscar por cada columna, combinar filtros y verificar que se aplican sobre todas las asignaciones autorizadas antes de paginar. Poner múltiples actividades en un estudiante, recorrer páginas, conservar filtros, limpiar y confirmar restauración. Verificar orden estable, totales, ausencia de duplicados, página eliminada y cero coincidencias.
   Mientras se actualizan los filtros o la página, comprobar que los controles permanecen visibles y que no se muestran ni pueden abrir las filas anteriores; la paginación vuelve a aparecer con la respuesta correspondiente.
3. Activar retiradas y comprobar filas distintas para una actividad retirada y luego reasignada, cada una con su identidad y datos; un estudiante sin actividad no genera fila. Confirmar que cada negocio y su estado aplican a sus actividades sin mezclar otros negocios del contacto.
4. Cambiar ruta vigente sintética y consultar nuevamente: todas las filas del negocio, incluso retiradas o complementarias, muestran la nueva ruta. Probar ausencia confirmada e indisponibilidad como situaciones distintas.
5. Confirmar que la plantilla histórica válida muestra solo sus propios campos. La lectura de sus valores queda fuera de la etapa actual; no sustituirlos por valores del negocio o catálogo.
6. Con guardia indisponible, Resultado y Estado muestran «No disponible» y sus filtros siguen habilitados sin aviso adicional. Con datos sintéticos y guardia cerrada, comprobar estados TIP-02, nota 0, ausencia, asistencia, aprobado/reprobado y resumen de módulos. Guardar un resultado individual y volver a la tabla para verificar que se actualizan ambos valores.
   Antes de abrir el seguimiento individual, aplicar varios filtros y avanzar a otra página. Al volver en la misma pestaña sin recargarla, comprobar que se recuperan los filtros y la página y que se consultan de nuevo los resultados. Si una referencia caduca o la página ya no existe, comprobar el comportamiento de recuperación correspondiente.
7. Verificar roles, sesión inválida y revocación por solicitud. Ninguna fila, opción, resultado, conteo o error revela datos de negocios no autorizados. Confirmar que la consulta de seguimiento no llama directamente a HubSpot; el refresco independiente se ejerce solamente según su contrato existente.
8. Primera carga en curso: esperar sin advertencia; ante caché parcial o antigua con falla de origen, aplicar los avisos de HUB-01-CACHE; ante falta total de una fuente esencial, mostrar error y reintento en vez de lista vacía.
9. Usar teclado y foco visible en filtros y paginación, lectores de pantalla para estados y guiones sin dato, móvil/tableta/escritorio con desplazamiento localizado y contraste legible. Confirmar que «retirada» y los estados no dependen exclusivamente del color.
10. Con Coordinación autenticada y propietario resuelto en caché pero sin negocios propios, comprobar que su coordinación permanece seleccionada y la tabla está vacía; elegir otra coordinación autorizada y limpiar para volver a la propia. Repetir con resolución del propietario pendiente e indisponible y comprobar que se aplican los estados de caché, sin declarar cartera vacía.
11. Seleccionar otra coordinación y paginar o cambiar otro filtro mientras se renuevan las referencias: la misma coordinación permanece seleccionada y su token coincide con una opción de la respuesta. Repetir con `all`; comprobar que la renovación no inicia consultas redundantes y que respuestas anteriores no sobrescriben la selección más reciente. Con referencia vencida o inválida, actualizar opciones y solicitar nueva selección si no se puede recuperar, conservando los demás filtros y revalidando permisos.
12. Con datos sintéticos, usar dos asignaciones del mismo estudiante y actividad —una retirada y otra vigente— con resultados distintos; comprobar que cada fila muestra y filtra solo su propio resultado. La lectura de valores históricos de campos especiales queda pendiente para una etapa posterior.
13. Tras resolver SEG03-PROJ-01, validar que una persona puede distinguir y seleccionar correctamente coordinaciones homónimas con la presentación aprobada, sin mezclar sus negocios ni exponer datos no autorizados. Hasta entonces, la separación técnica por identidad no acredita esta validación visual.

## Comandos de verificación

- Comprobar que Estado sigue a Actividad, que los valores vacíos y las actividades sin campos especiales muestran «-», y que la selección individual o del encabezado afecta únicamente la página visible y se limpia al cambiar filtros o página. Una fuente indisponible conserva «No disponible».
- Comprobar la selección mediante las casillas, el nombre y tipo de actividad en líneas separadas, la legibilidad de los filtros generales y que los encabezados permanezcan visibles al desplazar la tabla verticalmente; verificar el desplazamiento horizontal en pantallas estrechas.

- Backend, desde `../GMG-FM-BackEndHub_APP/backend/`: `dotnet test Hub.sln` y `dotnet build Hub.sln --no-restore -m:1`.
- Frontend, desde `frontend/`: `npm run lint`, `npm run test` y `npm run build`.

Las pruebas unitarias cubren comportamientos de filtros, paginación, seguridad, historial, visualización y fallos. Pruebas con dobles no acreditan las garantías de una fuente real; si se amplía el esquema, coordinar migración y SQL equivalente y registrar la validación que se apruebe. La verificación con fuentes y datos reales sigue sujeta a validación institucional.

## Evidencia de implementación inicial — 2026-12-29

- Backend: `dotnet test Hub.sln --no-restore -m:1` pasó con 1.046 pruebas aprobadas y 18 omitidas que requieren SQL Server aislado. La lectura nueva de asignaciones se verificó con EF Core InMemory; no se ejecutó contra SQL Server. Las pruebas también cubren la conservación de filtros que no pueden verificarse con una caché parcial. Existe una advertencia previa del analizador xUnit en `Users/CrossPortfolioEditControllerTests.cs`.
- Frontend: `npm run test` pasó con 391 pruebas; `npm run lint` y `npm run build` terminaron correctamente. La compilación reconoce `/shared/activity-tracking`.
- La fuente real de resultados y valores especiales históricos no está implementada: las pruebas de esos valores utilizan dobles y no acreditan la integración de SEG-01. La consulta usa la caché para los datos CRM y no incorpora campos ni migraciones nuevas.
- La inspección visual y de teclado en navegador permanece pendiente. La política administrada bloqueó el acceso del navegador al origen local de la prueba sintética; no se usaron superficies alternativas ni datos reales. Además, el proyecto ya tenía otro servidor de desarrollo activo, que se conservó sin detenerlo.
- SEG03-PROJ-01 sigue pendiente: la implementación conserva identidades de coordinaciones homónimas por separado, pero no resuelve su distinción visual.

## Evidencia de resultado y estado individual

- Backend: la suite completa pasó con 1.146 pruebas aprobadas y 20 omitidas. Las pruebas sintéticas cubren nota cero, aprobación, asistencia, módulos, ausencias, resultados de asignaciones retiradas, filtros y relectura tras actualizar el resultado; también verifican que una guardia no disponible no exponga resultados como ausentes.
- Frontend: 432 pruebas aprobadas, lint y compilación correctos. Se comprobó con datos sintéticos que al volver a montar la tabla se consulta de nuevo el resultado y estado.
- La consulta de resultados en lote se ejecutó en SQL Server local con un ID sintético sin coincidencia y guardia disponible; no se consultaron valores personales ni se escribieron datos. La validación de un resultado guardado y la revisión completa de permisos en SQL aislado siguen pendientes.
- Esta etapa no integra los valores de campos especiales ni la actualización masiva. La tabla sigue usando la caché CRM y las fuentes locales de asignaciones y resultados.
# Validación prevista de la tercera etapa

**Estado:** guía de planificación; estos escenarios todavía no se han ejecutado para la tercera etapa. La evidencia de etapas anteriores permanece más abajo. Usar únicamente datos sintéticos y entorno SQL aislado autorizado; no usar datos reales ni enviar a HubSpot. No se selecciona una herramienta nueva de integración o extremo a extremo.

## Preparación propuesta

Revisar [spec.md](spec.md), [plan.md](plan.md), [modelo](data-model.md) y [contrato propuesto](contracts/edicion-masiva.md). Tras implementar y acordar contratos, preparar negocios y permisos sintéticos, criterios de nota con mínimos distintos, asistencia, aprobado/reprobado y módulos; campos locales y especiales requeridos con valores, ausencias, cero, falso y opciones históricas; asignación retirada y reasignación con identidades distintas. Incluir suficientes filas para varias páginas y perfiles con acceso autorizado, denegado y revocado. Verificar por separado la guardia disponible e indisponible.

## Escenarios de aceptación y seguridad

1. Seleccionar en varias páginas, cambiar y limpiar filtros y conservar filas ocultas; la casilla superior afecta solo seleccionables visibles. Limpiar selección elimina también las ocultas. Volver de edición individual en la misma pestaña, revalidar y quitar con aviso las filas que dejaron de ser elegibles; cambiar sesión/actor no conserva selección ajena.
2. Intentar marcar retiradas, negocios históricos y filas con datos o permisos no verificables. Mezclar criterios distintos o incluir módulos: mostrar el motivo sobre la tabla y deshabilitar edición. La falta confirmada de un campo requerido permite avance parcial.
3. Evaluar una nota común, por ejemplo 80, en actividades con mínimos 70 y 85. Verificar aprobados, parciales por campos faltantes y reprobados; probar 0, 100, dos decimales, fuera de rango y precisión inválida, además de asistencia y aprobado/reprobado. No permitir borrar criterios ni cambiar otros valores.
4. Revisar los cuatro pasos, quitar una fila oculta desde el resumen y verificar que la confirmación final es el primer momento con guardado. Solo completados tienen casilla de simulación predeterminada; desmarcarla conserva el guardado local. El resultado reprobado se guarda, pero no se simula.
5. Durante el guardado, cambiar una versión, retirar una asignación o revocar permiso para una fila; comprobar revalidación y omisión por fila sin revertir éxitos. Verificar que al reintentar una omisión conocida no se repiten éxitos; ante conflicto mostrar ambos valores autorizados y pedir nueva confirmación. Una respuesta perdida debe permanecer indeterminada hasta contar con evidencia; repetir un valor no prueba autoría.
6. Con evidencia sintética confiable de un envío previo y proveedor de prueba, verificar advertencia, confirmación explícita y omisión si falta; preservar la evidencia. Con guardia inaccesible fallar de forma segura. Un valor ya igual no crea revisión innecesaria y puede simularse si está completo y marcado. No crear confirmaciones reales ni solicitudes de envío a HubSpot.
7. Confirmar animación y mensajes de progreso, sin porcentajes inventados; al terminar, mostrar guardados, simulados y omitidos con motivos seguros, actualizar tabla y retirar éxitos de la selección. Comprobar teclado, foco, cierre durante operación, lectores de pantalla, contraste y móvil/tableta/escritorio.
8. Comprobar campos especiales por identidad `(asignación, campo)`, incluidas dos asignaciones de la misma actividad con valores distintos; filtrar por nombre y etiqueta/valor visible antes de paginar. Verificar cero, falso, opciones históricas, ausencia confirmada, fuente indisponible, IDs ajenos y ausencia de exposición de información no autorizada.
9. En SQL aislado y autorizado, verificar atómicamente el no-op, la concurrencia entre escritores y el retiro. Si se acuerda persistir identidades de operación, probar confirmación seguida de pérdida de respuesta, repeticiones concurrentes, solicitud modificada, aislamiento entre actores, expiración según política aprobada y equivalencia de migración EF y SQL idempotente. No simular estas garantías solo con un proveedor en memoria.
10. Reproducir la referencia de coordinación vencida simultáneamente con una ruta no disponible y registrar el resultado; coordinar cualquier corrección sin declarar que ya se resolvió. Mantener como pendiente SEG03-PROJ-01 hasta definición transversal.

## Comandos existentes previstos

- Backend, desde `../GMG-FM-BackEndHub_APP/backend/`: `dotnet test Hub.sln` y `dotnet build Hub.sln --no-restore -m:1`.
- Frontend, desde `frontend/`: `npm run lint`, `npm run test` y `npm run build`.

Estos comandos y las comprobaciones manuales se ejecutarán cuando corresponda durante la implementación; este plan no afirma que hayan pasado. Cualquier validación de migración seguirá el procedimiento de `../GMG-FM-HubDatabase_DB/README.md` y un destino autorizado.

---

## Evidencia de la tercera etapa

- Backend: `dotnet test Hub.sln --no-restore -m:1` con conexión a un SQL Server desechable y datos sintéticos: 1.194 pruebas aprobadas y 2 omitidas de caché que requieren otra configuración SQL. Ejecuciones posteriores focalizadas aprobaron 21 pruebas de autorización y límites, 5 de proyección de seguimiento y 22 pruebas SQL de retiro y resultados. Entre estas, una carrera confirmó que un guardado grupal y un retiro concurrente conservan el resultado y su revisión; otra prueba grupal comprobó guardado de una asignación activa, omisión de una retirada y simulación; otra verificó lectura SQL de un campo capturado autorizado; y otra confirmó que el no-op no crea revisión y rechaza una versión obsoleta. No equivale a una validación funcional completa del navegador ni a validación institucional.
- Frontend: `npm run test` pasó con 472 pruebas; tras el ajuste final de privacidad se repitieron 35 pruebas focalizadas. `npm run lint` y `npm run build` terminaron correctamente. Las pruebas cubren selección entre páginas, cambio de sesión, criterios incompatibles, cuatro pasos, reintento de conflicto y respuesta incierta. El caso simultáneo de coordinación y ruta obsoletas tiene prueba de recuperación.
- Las migraciones existentes se aplicaron únicamente a una base desechable para pruebas; esta implementación no generó cambios de esquema ni scripts nuevos. No se ejecutó una escritura real a HubSpot ni se registraron confirmaciones de envío.
- Pendiente: revisión manual en navegador, teclado, lector de pantalla y tamaños representativos; recuperación durable y retención; SEG03-PROJ-01, gestión del efecto contractual PRO-18 y validación institucional para datos y operación reales. Sin identidad durable, un resultado incierto no se reintenta automáticamente y la restricción se mantiene en el estado de la pestaña; una recarga completa pierde ese estado y requiere revisión individual antes de otra operación.

## Evidencia del ajuste visual del diálogo

- Frontend: `npm run test -- --runInBand` pasó con 476 pruebas; `npm run lint` y `tsc --noEmit --incremental false` terminaron correctamente. Las pruebas incluyen indicador de pasos, acciones, confirmación de cierre, secciones y textos de asistencia.
- La revisión visual manual, de teclado y de tamaños de pantalla sigue pendiente: la política administrada del navegador bloqueó el acceso a `localhost:3000`. No se usó otra superficie para eludir el bloqueo ni se ejecutaron guardados.
- Ajuste posterior: el resultado usa un diálogo compacto y «Editar» indica visualmente cuando está deshabilitado. Se ejecutaron 39 pruebas focalizadas de la tabla y el diálogo, además de lint y la comprobación de tipos; la revisión visual permanece pendiente.
