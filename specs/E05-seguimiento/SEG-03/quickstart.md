# Guía de validación: SEG-03, primera fase

Esta guía describe las validaciones de la primera fase. La evidencia ejecutada y sus límites se registran al final; los demás escenarios siguen pendientes. Utilizar solo datos sintéticos y una base/entorno aislados y autorizados; no usar datos reales ni iniciar despliegues. Las pruebas de integración y extremo a extremo no tienen herramienta institucional seleccionada; las comprobaciones funcionales siguientes no seleccionan una.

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
