# Lista de calidad: SEG-03, vista de seguimiento

**Propósito:** revisar la especificación antes de planificación.
**Creada:** 2026-12-29
**Feature:** [Especificación](../spec.md)

## Calidad del contenido

- [x] Enfocada en valor y necesidades de negocio.
- [x] Redactada para responsables funcionales y sin detalles de implementación impuestos.
- [x] Incluye secciones obligatorias y comprobación constitucional.

## Integridad de requisitos

- [x] Lista y orden de las ocho columnas confirmados: SEG03-D01.
- [x] Filtro de Resultado definido: SEG03-D04.
- [x] Granularidad de estudiante por actividad confirmada por el responsable.
- [x] Universo de actividades incluidas confirmado: SEG03-D03.
- [x] Estado inicial de coordinación confirmado: cartera propia para Coordinación y sin filtro para Super admin.
- [x] Alcance de métricas confirmado: excluidas de esta fase conforme a PRO-11.
- [x] Estado individual definido según TIP-02; los cálculos agregados PRO-16 y PRO-20 quedan fuera de esta fase.
- [ ] Validación funcional completa de la fuente de resultados y de la integración de valores especiales: dependencia de SEG-01 / SEG-02. Resultado y estado ya fueron integrados; valores especiales corresponden a la tercera etapa.
- [ ] Presentación transversal para distinguir coordinaciones homónimas definida: pendiente SEG03-PROJ-01.
- [x] Escenarios principales, casos límite, alcance, dependencias y responsables propuestos identificados.
- [x] Criterios de éxito medibles y verificables desde la perspectiva de uso.

## Preparación

- [x] La primera fase está lista para planificarse con las dependencias de fuentes explícitas y el comportamiento «No disponible» aprobado.
- [x] Las etapas anteriores están diferenciadas de la tercera etapa.

## Calidad de la especificación de la tercera etapa

- [x] El alcance actualizado conserva edición exclusiva del criterio y lectura de campos especiales; sustituye la simulación por solicitudes de envío real según SEG-04 sin habilitar edición grupal de módulos o campos especiales.
- [x] Se documentan la excepción de nota común comunicada por el responsable, la fuente del conflicto y la gestión contractual pendiente: SEG-08 y PRO-18.
- [x] Selección entre páginas y filtros, limpieza, retorno, elegibilidad y criterios incompatibles tienen escenarios verificables.
- [x] Se definen los cuatro pasos, las listas, las casillas, el progreso y el resultado por fila.
- [x] Se identifican reglas de autorización, historial, guardia, corrección protegida, concurrencia, reintentos y preservación de valores no editados.
- [x] La lectura y el filtrado de campos especiales se basan en la identidad de asignación y campo capturado, incluidas retiradas y reasignaciones.
- [x] Los requisitos y criterios de éxito son verificables; se conserva la comprobación constitucional y no se imponen contratos de implementación.
- [x] Las decisiones de producto acordadas se distinguen de la implementación actual, las dependencias aún no verificadas y las aprobaciones para activar efectos reales.
- [x] El plan y las tareas para el envío real se redactaron como borradores; las tareas anteriores describen la implementación con simulación.
- [ ] Acordar y revisar el contrato grupal definitivo y la coordinación con SEG-04 antes de la implementación correspondiente.
- [x] La aceptación, los estados individuales, advertencia de recarga, pérdida de progreso grupal y tratamiento de respuestas inciertas están especificados sin afirmar una garantía del navegador.
- [ ] Se ejecutaron las validaciones funcionales completas, SQL aislado y accesibilidad manual de la tercera etapa; no se acreditan con esta especificación.

## Preparación de la tercera etapa

SEG-03 se registra como completa por decisión del responsable. La integración grupal con SEG-04 está implementada y el responsable informó pruebas satisfactorias de varios escenarios reales y aceptación de los estilos. Los puntos sin marcar siguen abiertos: no se declara realizada una comprobación no documentada ni se infiere aprobación de producción. SEG03-PROJ-01, la validación institucional y la gestión del efecto contractual de PRO-18 permanecen pendientes según corresponda.

## Notas

Las decisiones pendientes se conservan explícitas. La prueba real comunicada por el responsable no detalla los escenarios ni sustituye la revisión integral de accesibilidad, carga o las validaciones institucionales pendientes.
