# Especificación: Crear y versionar rutas como plantillas

**Rama**: `OH_RUT-02_Crear_versionar_rutas`  
**Creada**: 2026-12-28  
**Estado**: RUT-02 concluido según confirmación del responsable; el código local de creación y copia ya aplica la decisión posterior de no duplicar actividades concretas y pasó pruebas unitarias; la creación, copia y rechazo de una versión legada pasaron pruebas SQL sintéticas parciales. Existe edición interna coordinada con asignaciones; su endpoint y la integración habilitada permanecen diferidos.
**Entrada**: RUT-02 del backlog ajustado.

## Alcance del incremento aprobado

El responsable aprobó el 2026-12-28 un primer incremento de RUT-02 que incluye crear y consultar rutas y versiones, seleccionar actividades disponibles y requisitos por tipo, gestionar el estado por Super admin y aplicar las reglas de nombres y permisos confirmadas. Posteriormente aclaró que también se puede crear una versión desde otra que aún no haya sido asignada: pueden hacerlo Coordinación y Super admin. Los requisitos por tipo pueden repetirse cuando el tipo tiene activa la opción «Permitir espacios reservados en rutas». Si se desactiva después de guardar, los requisitos existentes se conservan al copiar la versión, pero no se pueden agregar requisitos nuevos de ese tipo mientras permanezca desactivado.

La decisión posterior del responsable en RUT-03 sustituye P-RUT02-04/05/06: una versión no puede contener la misma actividad concreta dos veces, con independencia de `IsPlaceholder`, y un negocio no puede tener dos asignaciones activas de la misma actividad. Se preservan las versiones ya guardadas con duplicados, pero no se asignan; para corregirlas se copia la versión y se retiran manualmente las repeticiones antes de guardar, sin alterar la fuente. El código local de creación y copia se ajustó mediante RUT-03 T006–T009 y pasó pruebas unitarias; la validación transaccional en SQL sigue pendiente. Los requisitos por tipo siguen siendo unidades distintas y repetibles según `IsPlaceholder`.

La edición directa de contenido descrita en RF-005 y en la historia 2 pertenece a la funcionalidad completa, pero está diferida del incremento aprobado, incluso para versiones sin asignaciones. En este incremento se consulta, cambia el estado autorizado y se permite la copia conforme a RF-006; las llamadas directas de edición se rechazan de forma segura.

Coordinación y Super admin pueden copiar cualquier versión, independientemente de si tiene asignaciones vigentes, históricas o ninguna, y sin consultar el historial para autorizar la copia. La edición directa de contenido permanece diferida en este incremento; para la funcionalidad futura, una versión con cualquier asignación propia sigue siendo inmutable y la edición debe coordinarse con la primera asignación.

## Clarifications

### Session 2026-12-28

- Q: ¿Quién puede crear una nueva versión de una ruta que ya tuvo asignaciones? → A: Inicialmente solo Super admin; la aclaración posterior autoriza también a Coordinación, independientemente de las asignaciones.
- Q: ¿Quién puede activar o desactivar una ruta? → A: Solo Super admin.
- Q: ¿Quién puede editar el contenido de una ruta que nunca ha tenido asignaciones? → A: Cualquier coordinación y Super admin.
- Q: Si una ruta activa contiene una actividad que después se ocultó del catálogo, ¿se puede asignar esa ruta a nuevos negocios? → A: No se puede asignar mientras contenga una actividad oculta.
- Q: Al crear una nueva versión de una ruta que contiene una actividad oculta, ¿se puede guardar la copia conservando esa actividad? → A: El sistema quita automáticamente la actividad oculta de la copia.
- Q: ¿Quién puede editar una nueva versión ya guardada que todavía no tiene asignaciones propias, aunque la versión anterior sí tenga historial? → A: Cualquier coordinación y Super admin pueden editarla hasta que tenga su primera asignación.
- Q: Cuando se guarda una nueva versión de una ruta, ¿qué debe pasar con la versión anterior? → A: Ambas versiones pueden ofrecerse para nuevas asignaciones si están activas.
- Q: ¿Cómo deben distinguirse las versiones de una misma ruta cuando aparecen en una lista o al seleccionar una para asignar? → A: Mostrar el nombre de la ruta y un número de versión.
- Q: ¿Se puede agregar más de una vez la misma actividad concreta a una versión de ruta? → A: Sí; posteriormente se confirmó que solo si su tipo tiene activado «Permitir espacios reservados en rutas». **[Histórica: sustituida por RF-003 y la decisión posterior de RUT-03.]**
- Q: Cuando una actividad concreta aparece varias veces en una ruta, ¿cómo debe completarse para contar en el avance? → A: Cada aparición requiere una asignación y un resultado propios; cada uno cuenta una sola vez. **[Histórica: sustituida por RF-003 y la decisión posterior de RUT-03.]**
- Q: Si una ruta contiene varias apariciones de la misma actividad, ¿puede un negocio tenerlas asignadas al mismo tiempo? → A: Sí; las asignaciones de las distintas apariciones pueden estar vigentes al mismo tiempo. **[Histórica: sustituida por RF-003 y la decisión posterior de RUT-03.]**
- Q: Si se cambia el nombre de una nueva versión de ruta, ¿qué debe pasar con el nombre de las versiones anteriores? → A: Cada versión tiene su propio nombre; cambiar uno no modifica los demás.
- Q: ¿Pueden dos rutas distintas tener versiones con el mismo nombre? → A: No; un nombre usado por una versión queda reservado para las versiones de esa misma ruta.
- Q: ¿Cómo debe comparar el sistema los nombres para impedir que otra ruta use el mismo? → A: Ignorar mayúsculas, tildes y espacios al inicio y al final.
- Q: ¿Super admin también puede crear rutas nuevas desde cero? → A: Sí; tanto Coordinación como Super admin pueden crear rutas nuevas.
- Q: Cuando ninguna versión de una ruta usa ya un nombre, ¿puede otra ruta utilizarlo? → A: Sí; el nombre queda libre cuando la última versión deja de usarlo.
- Q: Además de ignorar mayúsculas, tildes y espacios al inicio y al final, ¿cómo deben compararse los nombres? → A: Tratar ñ y n como iguales; conservar espacios interiores y signos; considerar iguales las formas Unicode equivalentes.
- Q: ¿Cómo se coordinan el guardado de una edición y la primera asignación de una versión? → A: Si la asignación se confirma primero, se rechaza la edición; si la edición se confirma primero, la asignación revisa la versión actualizada antes de confirmarse.
- Q: ¿Se aprueba un incremento de RUT-02 que excluya la repetición de actividades y las operaciones cuyo historial no pueda comprobarse? → A: Sí; inicialmente P-RUT02-05 quedó pendiente para RUT-03; la aclaración posterior lo reincorpora a RUT-02. **[Histórica: sustituida por RF-003 y la decisión posterior de RUT-03.]**
- Q: ¿Se puede crear otra versión aunque la original aún no haya sido asignada y quién puede hacerlo? → A: Sí; posteriormente se confirmó que Coordinación y Super admin pueden copiarla tanto si tuvo asignaciones como si no.
- Q: ¿Puede copiarse una versión con o sin asignaciones? → A: Sí; tanto Coordinación como Super admin pueden copiarla sin consultar su historial de asignaciones.
- Q: ¿Qué actividades concretas pueden repetirse en una versión? → A: Solo las cuyo tipo tenga activado «Permitir espacios reservados en rutas». **[Histórica: sustituida por RF-003 y la decisión posterior de RUT-03.]**
- Q: ¿Qué ocurre al desmarcar un tipo que ya tiene actividades repetidas en rutas guardadas? → A: Se conservan las repeticiones existentes y no se permiten nuevas mientras esté desmarcado. **[Histórica: sustituida por RF-003 y la decisión posterior de RUT-03.]**
- Q: ¿Qué tipos pueden agregarse como requisitos para seleccionar actividades después? → A: Solo los que tengan activa la opción «Permitir espacios reservados en rutas»; la interfaz y la API lo validan.
- Q: Si se desmarca un tipo que ya figura como requisito, ¿qué ocurre al copiar la versión? → A: Se conservan los requisitos heredados en la copia y no se permite agregar otros de ese tipo mientras esté desmarcado.

### Decisión posterior — conciliación con RUT-03

- Q: ¿Puede una versión contener la misma actividad concreta dos veces? → A: No, independientemente de `IsPlaceholder`. El tipo habilita espacios reservados, no duplicados de actividades concretas.
- Q: ¿Qué ocurre con una versión ya guardada con duplicados? → A: Se conserva intacta y no se asigna; se crea una copia y se quitan manualmente las repeticiones antes de guardarla. Las unidades de requisito pueden repetirse.
- Q: ¿Se permiten dos asignaciones activas de la misma actividad a un negocio? → A: No; se reutiliza la activa y conserva sus resultados. El ajuste de código y validación sigue pendiente.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1: Crear una ruta (Prioridad: P1)

Como persona coordinadora o Super admin, quiero crear una plantilla de ruta con actividades concretas y requisitos por tipo para organizar las actividades que se asignarán posteriormente a los negocios.

**Por qué es prioritaria**: sin una plantilla no existe una ruta que consultar ni versionar.

**Prueba independiente**: crear una ruta con una actividad concreta y dos unidades del mismo tipo, guardarla y consultar su composición y estado.

**Escenarios de aceptación**:

1. **Dado** que una coordinadora autenticada crea una ruta con nombre y al menos una actividad concreta o un requisito por tipo, **cuando** la guarda, **entonces** la ruta aparece activa y conserva su composición, sin período.
2. **Dado** un requisito por tipo, **cuando** se agrega más de una vez, **entonces** cada unidad se muestra separadamente de las actividades concretas y no se crea por ello una asignación de actividad.
3. **Dado** el catálogo de actividades, **cuando** se seleccionan actividades nuevas para la ruta, **entonces** se ofrecen únicamente las disponibles para selección conforme al catálogo RUT-01; sus datos de origen no se editan en la ruta.
4. **Dado** un formulario sin nombre o sin actividades y sin requisitos, **cuando** se intenta guardar, **entonces** no se crea la ruta y se indica qué falta.
5. **Dado** que una actividad concreta ya está incluida, **cuando** se intenta agregarla otra vez, **entonces** la interfaz lo impide y el servidor rechaza el intento sin guardar, con ambos valores de `IsPlaceholder`. Los requisitos por tipo pueden repetirse.
6. **Dado** un negocio con una asignación activa de la actividad, **cuando** se asigna una ruta que la contiene, **entonces** RUT-03 reutiliza la asignación y conserva sus resultados, sin crear otra activa.
7. **Dado** que una versión ya guardada contiene una actividad concreta duplicada, **cuando** se intenta asignar, **entonces** se bloquea la asignación y se conserva la versión original.
8. **Dado** que Super admin está autenticado, **cuando** crea una ruta nueva con los datos requeridos, **entonces** la ruta se guarda activa con su primera versión.
9. **Dado** que una versión histórica contiene repeticiones, **cuando** se consulta o cambia la marca de su tipo, **entonces** se conservan todas sus apariciones, sin permitir nuevas duplicaciones.
10. **Dado** que se copia una versión con una actividad concreta duplicada, **cuando** se intenta guardar la copia, **entonces** se exige retirar manualmente las repeticiones con ambos valores de `IsPlaceholder`; se conserva la fuente y no se elimina ninguna aparición silenciosamente.
11. **Dado** un tipo de actividad, **cuando** se agrega un requisito nuevo por tipo, **entonces** solo se permite si su indicador de espacios reservados está activo; en caso contrario la interfaz no lo ofrece y el servidor devuelve conflicto sin guardar.
12. **Dado** que un tipo se desactiva después de guardar requisitos, **cuando** se crea una copia de la versión, **entonces** los requisitos heredados se conservan y no se admiten requisitos nuevos de ese tipo mientras esté desactivado.

### Historia 2: Consultar y mantener versiones sin asignaciones (Prioridad: P1)

Como persona coordinadora o Super admin, quiero consultar y mantener versiones que nunca han sido asignadas, incluso las creadas por otra persona o cuyas versiones anteriores tienen historial, para conservar su contenido actualizado.

**Prueba independiente del incremento**: ambos roles consultan versiones y filtran las inactivas; Super admin cambia el estado y Coordinación recibe rechazo. La edición directa se rechaza sin modificar el contenido.

**Prueba diferida de la funcionalidad completa**: editar una ruta creada por otra persona que nunca ha tenido asignaciones y consultar el resultado; intentar editar el contenido de una versión asignada.

**Escenarios de aceptación**: los escenarios 1, 2, 3 y 5 relativos a edición son de la funcionalidad completa y se implementarán posteriormente; los escenarios 4, 6, 7 y el rechazo seguro del 8 aplican al incremento.

1. **Dado** que una ruta nunca ha sido asignada, **cuando** una coordinación o Super admin cambia su nombre o composición y guarda, **entonces** se muestran los cambios.
2. **Dado** que una ruta creada por otra persona nunca ha sido asignada, **cuando** una coordinación o Super admin edita su contenido, **entonces** se permite y se conserva la identidad de la persona que la creó.
3. **Dado** que una ruta tiene una asignación vigente, **cuando** se intenta editar su versión asignada, **entonces** se rechaza la edición; Coordinación y Super admin pueden crear una nueva versión.
4. **Dado** el listado de rutas, **cuando** la persona elige ocultar las inactivas, **entonces** deja de verlas en esa consulta sin eliminarlas ni alterar sus asignaciones.
5. **Dado** que una versión tuvo asignaciones que ya son históricas y no tiene ninguna vigente, **cuando** se intenta editarla directamente, **entonces** se rechaza la edición; Coordinación y Super admin pueden crear una copia.
6. **Dado** que Super admin cambia el estado de una ruta, **cuando** guarda la activación o desactivación, **entonces** se refleja el estado elegido sin cambiar su contenido ni sus asignaciones y solo se ofrece para nuevas asignaciones mientras esté activa.
7. **Dado** que una coordinación intenta activar o desactivar una ruta, **cuando** solicita el cambio, **entonces** se rechaza y el estado permanece igual.
8. **Dado** que no es posible comprobar el historial de una versión, **cuando** se intenta editar directamente, **entonces** no se modifica el contenido. Coordinación y Super admin pueden copiarla sin depender de esa comprobación.

### Historia 3: Crear una nueva versión (Prioridad: P1)

Como persona coordinadora o Super admin, quiero crear una nueva versión sin importar si la fuente tuvo asignaciones, para adaptar la plantilla sin alterar la fuente ni sus asignaciones.

**Prueba independiente**: con una versión asignada, crear una copia, cambiar su composición y comprobar que la asignación original conserva su versión y contenido.

**Escenarios de aceptación**:

1. **Dado** que una versión está asignada, **cuando** Super admin crea una nueva versión, **entonces** la copia inicia precargada con el nombre y la composición de la versión de origen, salvo las actividades concretas ocultas, y permite modificarlos antes de guardar.
2. **Dado** que se guarda una nueva versión, **cuando** se consultan las asignaciones existentes, **entonces** permanecen vinculadas a la versión anterior con su contenido histórico intacto.
3. **Dado** que la versión anterior y una nueva versión están activas, **cuando** se preparan nuevas asignaciones, **entonces** ambas pueden ofrecerse si cumplen las demás reglas de elegibilidad; el flujo de asignación corresponde a RUT-03.
4. **Dado** que la creación de la copia se cancela o falla, **cuando** la persona vuelve a consultar, **entonces** la versión anterior y sus asignaciones permanecen sin cambios y no aparece una copia parcial.
5. **Dado** que la versión de origen está activa, **cuando** se crea su copia, **entonces** la copia comienza activa.
6. **Dado** que la versión de origen está inactiva, **cuando** se crea su copia, **entonces** la copia comienza inactiva y no se ofrece para nuevas asignaciones mientras permanezca inactiva.
7. **Dado** que una coordinación intenta crear una nueva versión desde una fuente que tuvo asignaciones propias, **cuando** solicita la copia, **entonces** puede crearla con la misma capacidad que Super admin sin alterar la versión de origen ni sus asignaciones.
8. **Dado** que una versión activa contiene una actividad concreta que fue ocultada, **cuando** se intenta asignar la ruta a un nuevo negocio, **entonces** se rechaza la asignación y se conservan las asignaciones existentes y la versión original. El flujo de asignación corresponde a RUT-03.
9. **Dado** que la versión de origen contiene actividades concretas ocultas, **cuando** Super admin inicia una copia, **entonces** se omiten automáticamente de la copia, se informa cuáles se omitieron y la versión de origen y sus asignaciones permanecen intactas.
10. **Dado** que al omitir las actividades ocultas la copia no tiene actividades concretas ni requisitos, **cuando** se intenta guardar, **entonces** se indica que debe agregar al menos una unidad y no se guarda una versión vacía.
11. **Escenario diferido de edición:** **Dado** que la nueva versión está guardada y aún no tiene asignaciones propias, aunque la versión anterior tenga historial, **cuando** cualquier coordinación o Super admin edita su contenido, **entonces** se permite el cambio sin modificar la versión anterior ni sus asignaciones.
12. **Escenario diferido de edición:** **Dado** que la nueva versión ya tuvo una primera asignación, **cuando** se intenta editar directamente su contenido, **entonces** se rechaza el cambio y se aplican las reglas de creación de copia de RF-006.
13. **Dado** que una versión anterior está activa, **cuando** se guarda una copia, **entonces** la versión anterior conserva su estado y contenido, y ambas versiones activas pueden ofrecerse para nuevas asignaciones siempre que cumplan las demás reglas de elegibilidad.
14. **Dado** que una versión está inactiva, **cuando** se preparan nuevas asignaciones, **entonces** esa versión no se ofrece aunque otra versión de la misma ruta esté activa.
15. **Dado** que existen varias versiones de una ruta, **cuando** se consultan en una lista o se selecciona una para asignación, **entonces** cada una se distingue mediante el nombre de la ruta y su número de versión.
16. **Escenario diferido de edición:** **Dado** que una nueva versión aún no tiene asignaciones propias, **cuando** se cambia su nombre, **entonces** las versiones anteriores y sus asignaciones conservan sus nombres y referencias.
17. **Dado** que una versión de otra ruta ya usa un nombre, **cuando** se intenta guardar ese nombre en una nueva ruta o una versión de una ruta distinta, **entonces** se rechaza el guardado y se informa el conflicto. Las versiones de una misma ruta pueden compartirlo.
18. **Dado** que una versión de otra ruta se llama «Formación», **cuando** se intenta guardar el nombre «  FORMACION  », **entonces** se rechaza por conflicto; las versiones de la misma ruta sí pueden compartirlo.
19. **Escenario diferido de edición:** **Dado** que dos versiones de una ruta usan el mismo nombre, **cuando** una versión editable cambia de nombre, **entonces** el nombre anterior sigue reservado mientras la otra versión lo use. **Cuando** la última versión deja de usarlo, **entonces** otra ruta puede utilizarlo.
20. **Dado** que una versión de otra ruta se llama «Niño», **cuando** se intenta guardar «nino», **entonces** se rechaza por conflicto; se consideran equivalentes las representaciones Unicode canónicamente equivalentes. Los signos y espacios interiores se distinguen.
21. **Escenario diferido de edición:** **Dado** que se prepara una edición y la primera asignación de la misma versión, **cuando** la asignación se confirma primero, **entonces** se rechaza el guardado de la edición y se informa que la versión ya tiene asignaciones.
22. **Escenario diferido de edición:** **Dado** que se prepara una edición y la primera asignación de la misma versión, **cuando** la edición se confirma primero, **entonces** la asignación debe revisar la versión actualizada antes de confirmarse. El flujo de asignación pertenece a RUT-03.
23. **Dado** que una versión nunca ha tenido asignaciones propias, **cuando** una coordinación o Super admin crea una nueva versión desde ella, **entonces** puede guardar la copia sin modificar la versión de origen.
24. **Dado** que no es posible comprobar el historial de una versión, **cuando** una coordinación o Super admin solicita copiarla, **entonces** puede hacerlo sin consultar ni inferir si existen asignaciones, siempre que se cumplan las demás validaciones de la copia.

### Casos límite

- Una actividad previamente incluida puede quedar oculta en el catálogo: se conserva la referencia histórica, pero no se permite asignar esa ruta a nuevos negocios mientras contenga la actividad oculta.
- La misma actividad concreta no puede repetirse dentro de una versión, independientemente de `IsPlaceholder`. Versiones históricas con duplicados se conservan y no se asignan; se corrigen manualmente al crear una copia. Se permite como máximo una asignación activa de la misma actividad por negocio.
- Al copiar una ruta con actividades ocultas, estas se excluyen automáticamente de la copia. Si no queda ninguna unidad, quien crea la copia debe añadir al menos una antes de guardarla; la versión de origen se conserva.
- El contenido de una versión con asignaciones históricas pero ninguna vigente permanece inmutable; para cambiarlo se crea una copia.
- Si una asignación se crea mientras se guarda una edición, no puede modificarse una versión que ya quedó protegida por la regla de inmutabilidad; la operación debe comprobar el estado actualizado y comunicar el conflicto.
- Si se pierde el permiso durante la operación, se rechaza el guardado sin cambios parciales.
- Una ruta con cero unidades no se guarda en esta historia; su cálculo de avance queda fuera de alcance y sujeto a PRO-13.

## Requisitos *(obligatorio)*

### Requisitos funcionales

- **RF-001**: El sistema DEBE permitir a personas coordinadoras y Super admin autenticados crear rutas con nombre y al menos una actividad concreta o una unidad de requisito por tipo. Una ruta no tiene período ni vence al cerrar un período.
- **RF-002**: Una ruta nueva DEBE comenzar activa; únicamente Super admin puede activar o desactivar cada versión. El listado DEBE permitir ocultar las inactivas sin eliminarlas. Solo las versiones activas pueden ofrecerse para nuevas asignaciones y cada una debe cumplir las demás reglas de elegibilidad.
- **RF-003**: La ruta DEBE conservar actividades concretas y requisitos por tipo como elementos diferenciados. Una misma actividad concreta NO DEBE agregarse más de una vez a una versión, independientemente de `IsPlaceholder`; servidor e interfaz DEBEN rechazar duplicados por identidad. Las versiones guardadas con duplicados se conservan sin cambios y no se asignan; para corregirlas se crea una copia y se eliminan manualmente las repeticiones antes de guardarla. No se deduplica ni altera la fuente automáticamente. Los requisitos por tipo PUEDEN repetirse cuando su tipo permite espacios reservados; si el indicador se desactiva, se conservan los requisitos heredados al copiar y no se agregan nuevos de ese tipo. RUT-03 permite una sola asignación activa de la misma actividad por negocio y reutiliza la existente conservando resultados.
- **RF-004**: La selección de nuevas actividades DEBE respetar la disponibilidad del catálogo RUT-01 y utilizar tipos de actividad existentes de TIP-01. Los datos de origen de una actividad no se modifican desde la ruta.
- **RF-005** *(funcionalidad completa; edición directa diferida del incremento)*: Cualquier coordinación y Super admin DEBEN poder editar el contenido de una versión que nunca haya tenido asignaciones propias, aunque no la hayan creado o una versión anterior tenga historial. El contenido de una versión con cualquier asignación propia, vigente o histórica, NO DEBE poder editarse directamente; para cambiar su contenido se crea una copia. Cambiar el estado de disponibilidad conforme a RF-002 no cambia el contenido ni las asignaciones.
- **RF-006**: El sistema DEBE permitir a Coordinación y Super admin crear una nueva versión precargada desde cualquier versión de una ruta, independientemente de si tuvo asignaciones vigentes o históricas, no tuvo asignaciones o no se puede consultar su historial. La copia NO DEBE depender de una fuente de historial para autorizarse. El sistema DEBE conservar la relación con la versión de origen y permitir cambios en la copia antes de guardarla. Al precargar la copia DEBE omitir automáticamente las actividades concretas ocultas e informar cuáles se omitieron. La copia DEBE comenzar con el mismo estado activo o inactivo de la versión de origen y cumplir el mínimo de unidades de RF-001.
- **RF-007**: Guardar una nueva versión NO DEBE alterar el estado ni el contenido de la versión anterior, las asignaciones asociadas ni sus resultados. Varias versiones de una ruta pueden ofrecerse para nuevas asignaciones cuando estén activas y cumplan las demás reglas de elegibilidad; RUT-03 implementará la selección y asignación de una versión.
- **RF-008**: El sistema DEBE conservar quién creó la ruta y cada versión, y permitir distinguir las versiones y su relación con la ruta de origen. Cada versión DEBE tener su propio nombre y un número estable y diferente dentro de su ruta; cambiar el nombre de una versión NO DEBE modificar el de las demás. Las listas y la selección para asignación DEBEN mostrar el nombre de la versión y su número. RUT-03 implementará la presentación en su selección.
- **RF-009**: El sistema DEBE validar los permisos por acción y registro definidos en RF-002, RF-005 y RF-006 al modificar rutas, incluidas edición y copia, y rechazar intentos no autorizados.
- **RF-010**: El guardado de una edición y la creación de la primera asignación de una versión DEBEN coordinarse para que solo se confirme la edición si la versión no ha sido asignada al momento del guardado. Si la asignación se confirma primero, se rechaza la edición y se informa el motivo; si la edición se confirma primero, la asignación debe revisar la versión actualizada antes de confirmarse. El sistema DEBE volver a comprobar autorización y rechazar cambios concurrentes inválidos sin guardar parcialmente. RUT-03 implementará su parte del protocolo.
- **RF-011**: El sistema DEBE mostrar errores de validación comprensibles, conservar la versión guardada cuando una operación falle y no crear copias parciales ante cancelación o fallo.
- **RF-012**: La interfaz DEBE ser utilizable mediante teclado y en móviles, tabletas y escritorio; el estado de la ruta no se comunicará únicamente mediante color.
- **RF-013**: El reemplazo de la ruta vigente de un negocio requiere confirmación, conserva la ruta previa en el historial y deja una sola ruta vigente. Su interacción y ejecución pertenecen a RUT-03, no al mantenimiento de plantillas de esta historia.
- **RF-014**: Si una versión contiene una actividad concreta oculta en el catálogo, NO DEBE permitirse su asignación a nuevos negocios mientras la contenga, aunque la ruta esté activa. Tampoco se pueden asignar actividades concretas sin criterios efectivos, conforme a TIP-03 y PRO-02. Las referencias y asignaciones existentes se conservan; RUT-03 implementará las comprobaciones al asignar.
- **RF-015**: Un nombre usado por una versión DEBE quedar reservado para las versiones de esa misma ruta; NO DEBE poder usarse en una versión de otra ruta mientras alguna versión lo utilice. Cuando la última versión de la ruta deja de usar el nombre, este queda libre para otras rutas. Para detectar conflictos se ignoran mayúsculas, tildes y espacios al inicio y al final, se consideran `ñ` y `n` iguales y se tratan como iguales las formas Unicode canónicamente equivalentes; se distinguen los espacios interiores y los signos. El sistema DEBE rechazar el conflicto al crear o editar e informar a la persona usuaria.

### Entidades principales

- **Ruta**: plantilla sin período con creadora y versiones relacionadas.
- **Versión de ruta**: configuración identificable de una ruta, con nombre propio, un número estable y diferente dentro de esa ruta, su propio estado activo o inactivo, su creadora, actividades concretas, requisitos y, cuando existe, versión de origen. Las asignaciones existentes conservan la versión con la que se crearon.
- **Actividad concreta**: actividad existente del catálogo incluida en una versión.
- **Unidad de requisito**: necesidad de una actividad de un tipo; puede repetirse y no constituye una asignación por sí sola.
- **Asignación de ruta**: vínculo de un negocio con una versión; su creación y reemplazo pertenecen a RUT-03.

## Chequeo de constitución *(obligatorio)*

**Versión de la constitución revisada**: 4.0.0.

| Tema | Aplicación a esta feature y referencias |
|------|------------------------------------------|
| Alcance y trazabilidad | Historia RUT-02 y criterios RUT-02-AC01–AC04 del backlog; reglas de negocio RUT-01–RUT-05. RUT-02 del backlog es distinto de la regla RUT-02. Se excluyen buzones, asignación y cálculo de avance. |
| Datos y reglas de negocio | Plantillas sin período, actividades y requisitos separados, preservación de versiones y asignaciones; RF-001–RF-008 y RF-014. PRO-10 y RUTA-OCULTA están resueltos para rutas. |
| Seguridad, permisos y privacidad | Autenticación y control por acción y registro; RF-001, RF-002, RF-005, RF-006, RF-009 y RF-010. Evitar datos personales reales en pruebas. |
| Arquitectura y límites | La funcionalidad mantiene datos propios del Hub; el modelo de rutas entregado es conceptual y requiere diseño en la etapa de planificación. No se modifica el CRM desde esta historia. |
| HubSpot, IA y efectos externos | Solo se consumen los catálogos existentes del Hub; no se incorporan escrituras a HubSpot ni uso de IA. |
| Interfaz y accesibilidad | Aplicar el sistema visual institucional, marca, teclado, contraste y diseño responsivo; RF-012. |
| Pruebas unitarias y documentación | Validar creación, permisos, bloqueo, copia, conservación histórica y errores con datos sintéticos; documentar reglas y decisiones antes de implementar sus comportamientos afectados. |

## Decisiones pendientes *(obligatorio)*

| ID y fuente | Decisión o conflicto | Responsable | Impacto | Trabajo bloqueado y trabajo que puede avanzar | Estado / resolución |
|-------------|----------------------|-------------|---------|-----------------------------------------------|---------------------|
| PRO-10, reglas de negocio §18.2 | Tratamiento de versiones con asignaciones históricas y estado inicial de las copias. | Responsable de producto | RF-005, RF-006 e historial. | Cualquier asignación mantiene inmutable el contenido de la versión; Coordinación y Super admin pueden copiarla independientemente del historial y la copia hereda el estado. | Resuelto por el responsable; la aclaración posterior reemplaza la restricción anterior. |
| P-RUT02-01, RUT-03 y ACC-01–ACC-05 | Permisos de edición, estado y creación de versiones. | Responsable de producto | RF-002, RF-005, RF-006 y RF-009. | Coordinación y Super admin pueden copiar cualquier versión sin consultar asignaciones; solo Super admin cambia estado. La edición directa futura solo procede si la versión nunca tuvo asignaciones propias. | Resuelto; la aclaración posterior reemplaza el permiso de copia condicionado al historial. |
| RUTA-OCULTA, RUT-01/pendientes.md | Elegibilidad y copia de una ruta que contiene una actividad oculta. | Responsable de producto | RF-004, RF-006 y RF-014; consumo por RUT-03. | No se permiten nuevas asignaciones mientras contenga la actividad oculta; al copiar se omiten las actividades ocultas, sin alterar el origen. RUT-03 implementará la comprobación de asignación. | Resuelto por el responsable el 2026-12-28. |
| P-RUT02-02, RF-005 y RF-006 | Edición de una copia ya guardada y aún sin asignaciones propias cuando la versión de origen tiene historial. | Responsable de producto | Edición posterior al guardado de una versión nueva. | Cualquier coordinación y Super admin pueden editar esa versión hasta su primera asignación, sin modificar el historial anterior. | Resuelto por el responsable el 2026-12-28. |
| P-RUT02-03, RF-002 y RF-007 | Estado y disponibilidad de la versión anterior cuando se guarda una nueva versión. | Responsable de producto | Disponibilidad de versiones y consumo por RUT-03. | La versión anterior conserva su estado; ambas versiones pueden ofrecerse para nuevas asignaciones si están activas y cumplen las demás reglas. RUT-03 implementará la selección de versión. | Resuelto por el responsable el 2026-12-28; sustituye la regla anterior de ofrecer únicamente la nueva versión. |
| P-RUT02-04, RF-003 y RUT-06 | Cómputo de duplicados concretos. | Responsable de producto | Las versiones con concretas duplicadas no se asignan; requisitos repetidos sí son unidades separadas. | La regla anterior de asignaciones por aparición fue sustituida por RUT-03. | Decisión posterior confirmada; integración pendiente. |
| P-RUT02-05, aclaración posterior sobre RF-003 | Restricción de duplicados concretos. | Responsable de producto | Creación, copia y asignación deben impedirlos con ambos valores de `IsPlaceholder`; conservar versiones guardadas. | Corregir manualmente en una copia, sin alterar fuente. | Decisión posterior implementada localmente en creación y copia y probada con unitarias; validación SQL pendiente. |
| P-RUT02-06, RUT-03 | Simultaneidad de asignaciones de una actividad. | Responsable de producto | Máximo una asignación activa por negocio y actividad. | Reutilizar la activa y conservar sus resultados. | La regla anterior por aparición fue sustituida; implementación pendiente en RUT-03. |
| P-RUT02-07, RF-015 | Criterios para comparar nombres de versiones y detectar conflictos entre rutas. | Responsable de producto | Validación de nombres en creación y edición. | Se ignoran mayúsculas, tildes y espacios al inicio y al final; las versiones de la misma ruta pueden compartir nombre. | Resuelto por el responsable el 2026-12-28. |
| P-RUT02-08, RF-015 | Reserva de un nombre cuando ninguna versión existente de la ruta lo usa. | Responsable de producto | Reserva y reutilización de nombres. | El nombre se libera cuando la última versión deja de usarlo; se conserva mientras alguna versión lo use. | Decisión de negocio resuelta el 2026-12-28; implementación y concurrencia por validar. |
| P-RUT02-09, RF-015 | Equivalencias para comparar nombres. | Responsable de producto; TI para validación técnica, propuesto | Comparación y unicidad entre rutas. | `ñ` y `n` se consideran iguales; se conservan signos y espacios interiores y se consideran iguales las formas Unicode canónicamente equivalentes. Se mantienen las reglas de mayúsculas, tildes y espacios extremos. | Decisión de negocio resuelta el 2026-12-28; verificar equivalencia en .NET/SQL y límites de persistencia antes de habilitar. |
| PRO-15 y PRO-13, reglas de negocio §18 | Resolver el denominador de avance y la interpretación de rutas sin unidades antes de calcular avance productivo. | Responsable de producto, propuesto | Funcionalidad posterior RUT-06. | Bloquea el cálculo afectado; no bloquea crear rutas con al menos una unidad. | Pendiente. |
| RUT-03 y RUT-01/pendientes.md | Coordinar la fuente autoritativa de asignaciones con la edición de rutas y actividades. | Responsable de producto; responsables de RUT-03 y RUT-01, propuestos | RF-005, RF-007 y RF-010. | El responsable confirmó los resultados de ambas carreras; el plan define una transacción coordinada por versión. Antes de habilitar asignaciones deben implementarse la fuente y ambos lados del protocolo, y validarse en SQL. | Comportamiento decidido el 2026-12-28; implementación e integración pendientes. |

## Criterios de éxito *(obligatorio)*

### Resultados medibles

- **CE-001**: En una prueba con al menos cinco personas coordinadoras, al menos el 80 % crea y encuentra una ruta de tres unidades en un máximo de cinco minutos, sin ayuda.
- **CE-002**: En todos los escenarios de aceptación de versionado, las asignaciones anteriores muestran la misma versión y contenido antes y después de guardar la copia.
- **CE-003**: En el 100 % de los intentos de edición no autorizados o sobre una versión con asignaciones vigentes o históricas, se rechaza el cambio y se conserva el contenido previo.
- **CE-004**: En todos los escenarios de aceptación de requisitos repetidos, el número de unidades visibles coincide con el agregado por la persona y no se crea una asignación de actividad.
- **CE-005**: En una revisión con al menos cinco personas coordinadoras, al menos el 80 % identifica correctamente la diferencia entre actividad concreta y requisito por tipo sin ayuda.

## Supuestos

- La autenticación y los catálogos de actividades y tipos existen o estarán disponibles antes de habilitar esta funcionalidad; las reglas locales del catálogo siguen vigentes.
- El nombre y al menos una unidad son necesarios para guardar conforme a RUT-02-AC01. La reserva de nombres entre rutas se rige por RF-015; las demás restricciones no confirmadas no se infieren.
- RUT-03 implementará asignaciones y reemplazo con confirmación e historial; RUT-06 abordará el avance una vez resueltos sus conflictos.
- Los criterios de éxito son metas de aceptación propuestas para verificar la experiencia, no mediciones ya obtenidas.
