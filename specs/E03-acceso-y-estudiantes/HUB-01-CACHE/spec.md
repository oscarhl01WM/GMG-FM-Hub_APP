# Especificación: caché de datos de estudiantes de HubSpot

**Rama**: `OH_HUB-01_Cache`  
**Creada**: 2026-12-28  
**Estado**: Borrador para planificación.  
**Entrada**: Instrucciones del responsable y [recomendación de caché](../../../docs/planning/hub-student-profile-cache-spike-2026-12-28.md): evitar lecturas repetidas, conservar la identidad por negocio y contacto, actualizar al menos tres veces al día y aplicar la misma política al coordinador. La API programa y ejecuta toda la lógica de caché; el worker de sincronización no participa en esta funcionalidad.

## Clarifications

### Session 2026-12-28

- Q: ¿Qué debe mostrar el Hub si los datos de la caché ya vencieron y HubSpot no está disponible? → A inicial: Mostrar el último dato hasta 24 horas después de su última actualización exitosa, indicando que está desactualizado; después informar indisponibilidad. **Sustituida por la decisión posterior de esta sesión.**
- Q: ¿Con qué frecuencia debe actualizarse normalmente la caché de estudiantes? → A: Cada ocho horas, para tres actualizaciones distribuidas al día.
- Q: Si la caché vence y la API está actualizando los datos desde HubSpot, ¿qué debe mostrar el Hub mientras termina esa actualización? → A inicial: Mostrar el último dato, indicando que está desactualizado, mientras se actualiza, hasta 24 horas desde la última actualización exitosa. **Sustituida por la decisión posterior de esta sesión.**
- Q: ¿Qué debe mostrar la lista si uno o varios estudiantes no tienen datos disponibles en la caché? → A: Mostrar los estudiantes disponibles y advertir que la lista, los filtros y los totales son parciales.
- Q: ¿Cómo debe obtener el Hub el nombre, correo y estado de la coordinación, que HubSpot proporciona como datos del propietario? → A: Incluir en la caché el nombre, correo y estado del propietario asociado, con la misma política que los demás campos, como excepción expresa al alcance original.

**Decisión posterior del responsable:** el refresco normal de la caché debe ser transparente, sin advertencias de actualización o antigüedad. Si HubSpot está indisponible y los últimos datos tienen más de 24 horas desde la actualización exitosa, el Hub continúa mostrando esos datos con un aviso de su antigüedad. Esta decisión sustituye el límite anterior de visualización de 24 horas; aplica también a la coordinación. La autorización del usuario se sigue comprobando en cada solicitud.

**Primera carga:** si todavía faltan datos de estudiantes, mantener la lista cargando hasta obtenerlos. Si la carga falla y hay estudiantes disponibles, mostrar la lista parcial y advertir que sus resultados, filtros y totales son parciales.

**Programación:** por aclaración posterior del responsable, la API programa y ejecuta el refresco cada ocho horas. El worker existente no interviene y esta feature no requiere modificarlo. Si la API no está ejecutándose no se pueden realizar refrescos; al reiniciar se recupera una oportunidad vencida sin duplicar trabajos.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consultar estudiantes de forma consistente (Priority: P1)

Como persona autorizada de Super admin o Coordinación, quiero consultar la lista y ficha con datos vigentes para encontrar estudiantes sin repetir lecturas de HubSpot en cada consulta.

**Why this priority**: Lista y ficha son las consultas principales y deben conservar permisos, filtros y significado.

**Independent Test**: Preparar identidades y perfiles sintéticos vigentes; consultar lista, filtros y fichas repetidamente y comprobar resultados, permisos y lecturas externas.

**Acceptance Scenarios**:

1. **Given** un estudiante con datos vigentes, **When** una persona autorizada consulta lista o ficha, **Then** ve los campos correspondientes sin una nueva lectura de esos registros en HubSpot.
2. **Given** dos negocios de un mismo contacto, **When** se consultan, **Then** mantienen filas e identidades independientes y los valores correspondientes a cada negocio.
3. **Given** datos vigentes de coordinación, **When** Coordinación consulta estudiantes, **Then** conserva el filtro inicial de su cartera y puede cambiarlo conforme a HUB-02.
4. **Given** un campo realmente vacío en una lectura completa, **When** se presenta, **Then** aparece «No disponible» y no se confunde con un error de consulta.
5. **Given** una persona sin acceso a un registro, **When** lo solicita, **Then** se rechaza el acceso independientemente de los datos en caché.

### User Story 2 - Actualizar datos de forma controlada (Priority: P1)

Como responsable del Hub, quiero actualizaciones periódicas y controladas para reducir las lecturas repetidas y mantener información reciente.

**Why this priority**: El valor de la caché depende de su frescura y de evitar trabajo duplicado.

**Independent Test**: Cambiar datos sintéticos en HubSpot, ejecutar un ciclo autorizado y comprobar consultas posteriores y ejecuciones simultáneas.

**Acceptance Scenarios**:

1. **Given** la frecuencia inicial y los servicios disponibles, **When** transcurre un día completo de operación, **Then** se programan tres oportunidades de refresco separadas por ocho horas.
2. **Given** datos vigentes, **When** se consultan desde distintas funciones del Hub, **Then** se reutilizan los mismos datos.
3. **Given** varias solicitudes simultáneas con datos ausentes o vencidos, **When** se requiere actualizarlos, **Then** se coordina y limita el trabajo para evitar refrescos duplicados.
4. **Given** un cambio de la propiedad de coordinador del negocio o de los datos del propietario asociado, **When** el siguiente refresco termina con éxito, **Then** los consumidores usan los nuevos valores bajo la misma política de los demás campos no llave.
5. **Given** la API activa y un refresco programado, **When** llega el momento de ejecutarlo, **Then** la propia API determina y ejecuta el refresco sin intervención del worker.
6. **Given** datos guardados y una actualización normal en curso, **When** la persona consulta el Hub, **Then** se muestran los últimos datos disponibles sin esperar el refresco y sin advertencias por la actualización o antigüedad.

### User Story 3 - Conservar identidad ante cambios y fallas (Priority: P1)

Como persona usuaria, quiero que cada ficha corresponda al contacto correcto y saber cuándo no hay información vigente.

**Why this priority**: La mezcla de contactos o los resultados incompletos pueden inducir decisiones incorrectas.

**Independent Test**: Simular un cambio de contacto durante un refresco y una falla de HubSpot; comprobar lista, ficha y estado de ejecución.

**Acceptance Scenarios**:

1. **Given** un cambio de contacto asociado, **When** se actualiza la identidad, **Then** los datos del contacto anterior no se presentan como datos del nuevo, aunque un refresco anterior termine después.
2. **Given** HubSpot indisponible y datos guardados con más de 24 horas desde su última actualización exitosa, **When** se consultan, **Then** se muestran con un aviso de que superan 24 horas por la indisponibilidad de HubSpot. Si no existe una actualización previa válida, se informa la indisponibilidad de esos datos.
3. **Given** que faltan datos necesarios para incluir estudiantes y la primera carga está en curso, **When** se consulta la lista, **Then** permanece cargando sin mostrar una advertencia. Si la carga falla, se muestran los estudiantes autorizados disponibles y se advierte que la lista, sus filtros y totales son parciales.
4. **Given** una actualización parcial o fallida, **When** termina, **Then** su estado se distingue de una completa y no se renueva la vigencia de lecturas fallidas.
5. **Given** datos de coordinación guardados que superan 24 horas y HubSpot indisponible, **When** se evalúa un permiso de edición, **Then** se usan los últimos datos disponibles bajo la misma política que los demás campos no llave y se evalúan por solicitud las demás condiciones de autorización. Si los datos necesarios nunca estuvieron disponibles, no se concede el permiso basado en ellos.

6. **Given** un caso de uso que debe evaluar una edición, **When** construye el contexto de autorización, **Then** obtiene el estado del negocio y el propietario desde la caché, resuelve la cuenta local por correo solo si el propietario está activo y existe una coincidencia única, y evalúa las demás reglas locales sin conceder cartera propia cuando la correspondencia no se pueda establecer. Esta feature no habilita nuevos endpoints de edición.
7. **Given** una búsqueda completa de propietario sin coincidencias o con varias coincidencias, **When** la cuenta vuelve a consultar dentro del intervalo de ocho horas, **Then** se reutiliza el resultado sin consultar HubSpot otra vez y no se concede cartera propia con esa correspondencia. Una falla de HubSpot no se interpreta como ausencia.

### User Story 4 - Respetar límites de la integración (Priority: P2)

Como responsable de la integración, quiero aplicar la caché común a valores de negocios y contactos y mantener las reglas de metadata y actividades.

**Why this priority**: Las funciones futuras deben compartir la política sin alterar otras integraciones.

**Independent Test**: Consultar un valor de negocio desde dos funciones y ejecutar por separado una consulta de definición de propiedad y una sincronización de actividades.

**Acceptance Scenarios**:

1. **Given** una función que necesita valores de un contacto o negocio, **When** los consulta ordinariamente, **Then** usa la misma política de caché que lista y ficha.
2. **Given** un refresco o sincronización expresamente definidos o una solicitud directa explícita autorizada, **When** se ejecuta, **Then** la API puede leer directamente HubSpot para ese propósito.
3. **Given** metadata o datos usados para sincronizar actividades o tipos de actividad, **When** se consultan, **Then** conservan sus propias reglas y no se aplica esta caché.
4. **Given** un valor de un registro de negocio usado por otra función, **When** se consulta, **Then** se aplica la caché aunque la definición de la propiedad tenga otro tratamiento.
5. **Given** los datos del propietario asociado a la coordinación vigentes en caché, **When** se requieren su nombre, correo o estado, **Then** se usan esos datos con la misma política que los valores de contacto y negocio.

### Edge Cases

- Caché vacía o nueva identidad: solicitar una actualización controlada; la lista espera la primera carga sin advertencia y aplica FR-017 si esta falla. Si la ficha no dispone de un dato válido, informa indisponibilidad.
- Cambio de contacto durante el refresco: descartar resultados que ya no correspondan a la asociación local.
- Contacto compartido: conservar identidades separadas por negocio.
- Archivado, cambio de pipeline o estado desconocido: respetar reglas vigentes sin inferir exclusión a partir de fallas o respuestas parciales.
- Limitaciones de tráfico, interrupción o ejecuciones simultáneas: limitar reintentos y trabajo duplicado y permitir la recuperación.
- Campo vacío y fallo de lectura: distinguir ambos casos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El Hub DEBE mantener cada estudiante identificado por su negocio y contacto asociado, conservando la identidad local y las relaciones existentes.
- **FR-002**: La API DEBE aplicar una caché común a las consultas ordinarias de valores de registros de negocio y contacto de HubSpot en lista, ficha y cualquier otra función del Hub, e incluir los datos mínimos del propietario necesarios para identificar y evaluar la coordinación conforme a FR-006A.
- **FR-003**: La API DEBE determinar la vigencia y gestionar la actualización sin exigir que el Hub decida el origen.
- **FR-004**: El sistema DEBE programar inicialmente una oportunidad de actualización cada ocho horas, para tres al día, y permitir configurar por ambiente una frecuencia que mantenga al menos tres oportunidades diarias distribuidas durante el día.
- **FR-005**: La API DEBE programar y ejecutar la lógica de vigencia, coordinación, lectura de HubSpot y actualización. El worker de sincronización no interviene en esta funcionalidad ni requiere cambios para ella.
- **FR-006**: Los campos no llave incluidos en la caché, incluidos la propiedad de coordinación del negocio y los datos del propietario cubiertos por FR-006A, DEBEN compartir frecuencia y política de vigencia y fallas.
- **FR-006A**: Como excepción expresa al alcance original de contacto y negocio, la caché DEBE incluir el identificador, nombre, correo y estado del propietario necesarios para identificar y evaluar la coordinación asociada y resolver la coordinación de la cuenta autenticada. La excepción no incorpora el catálogo general de propietarios ni metadata u otros datos de integraciones.
- **FR-006B**: El sistema DEBE conservar por cuenta el resultado completo de búsqueda de propietario, incluidos los resultados sin coincidencias o ambiguos, durante el intervalo configurado; la frecuencia inicial es de ocho horas. Al cambiar el correo local DEBE invalidar el resultado y rechazar publicaciones anteriores. Los errores de origen NO DEBEN tratarse como resultados negativos ni renovar su vigencia.
- **FR-007**: Los permisos DEBEN evaluarse por acción y registro en cada solicitud sin reutilizar decisiones anteriores.
- **FR-008**: La caché DEBE impedir que datos de un contacto anterior se devuelvan con una asociación nueva, incluso ante concurrencia.
- **FR-009**: El Hub DEBE mostrar los últimos datos exitosos durante el refresco sin advertir sobre la actualización ni su antigüedad. Si HubSpot está indisponible y esos datos tienen más de 24 horas desde la última actualización exitosa, DEBE seguir mostrándolos e indicar su antigüedad y la indisponibilidad de HubSpot. Mientras persista esa falla no se impone un límite máximo de visualización. La misma política aplica a la coordinación y los demás campos no llave; las demás condiciones de autorización se evalúan por solicitud. Si no existen los datos necesarios, DEBE informar la indisponibilidad y no conceder permisos que dependan de ellos.
- **FR-010**: Una actualización parcial o fallida NO DEBE marcar como exitosa la lectura fallida, renovar su antigüedad ni reemplazar datos válidos por errores.
- **FR-011**: La API DEBE impedir refrescos equivalentes simultáneos y limitar el número de lecturas concurrentes y reintentos mediante parámetros configurables por ambiente.
- **FR-012**: La lectura directa de valores de contacto o negocio se limita a refrescos y sincronizaciones expresamente definidos y solicitudes directas explícitas autorizadas; una consulta ordinaria NO DEBE omitir la caché.
- **FR-013**: La metadata, definiciones de propiedades y demás datos usados para sincronizar tipos de actividad, actividades u otras integraciones quedan fuera de esta caché y mantienen sus reglas. Los valores de registros de negocio o contacto usados por cualquier función sí quedan incluidos.
- **FR-014**: La actualización DEBE respetar el pipeline, estados, archivados, identidad y validaciones vigentes de HUB-01; no inferir eliminación de respuestas incompletas.
- **FR-015**: La sincronización de identidades DEBE seguir identificando negocios nuevos y cambios de asociación; el refresco de perfiles NO equivale por sí solo a esa sincronización.
- **FR-016**: El sistema DEBE persistir por actualización su inicio, cierre, resultado completo, parcial o fallido y conteos de procesados, exitosos y fallidos sin exponer credenciales ni datos personales innecesarios; una recuperación NO DEBE duplicar conteos ni declarar completa una ejecución interrumpida.
- **FR-017**: La lista DEBE conservar filtros, opciones, aplicación y paginación de HUB-02 para los estudiantes autorizados con datos disponibles. Si faltan datos durante la primera carga, DEBE permanecer cargando sin advertencia hasta obtenerlos. Si la carga falla, DEBE mostrar los estudiantes disponibles y advertir que la lista, los filtros y los totales son parciales; NO DEBE presentar los resultados parciales como completos.
- **FR-018**: La función DEBE guardar únicamente campos autorizados, proteger datos personales y mantener CRM en solo lectura.

### Key Entities *(include if feature involves data)*

- **Estudiante**: identidad local de un negocio con su contacto asociado; varios negocios de un contacto siguen separados.
- **Datos cacheados**: valores autorizados de negocio y contacto y datos mínimos del propietario para coordinación, asociados a la identidad y a su última actualización exitosa.
- **Actualización**: ejecución que obtiene datos de origen y conserva resultado y antigüedad.

## Chequeo de constitución *(obligatorio)*

**Versión de la constitución revisada**: 4.3.0.

| Tema | Aplicación a esta feature y referencias |
|------|----------------------------------------|
| Alcance y trazabilidad | HUB-01, HUB-02, EST-01, EST-07, EST-09 e INT-01A. Esta feature sustituye las lecturas directas ordinarias al implementarse. |
| Datos y reglas de negocio | FR-001, FR-006, FR-008 y FR-014–015 conservan identidad, coordinación, pipeline y sincronización. |
| Seguridad, permisos y privacidad | FR-007, FR-009 y FR-018 requieren autorización por registro, manejo de fallas y minimización de datos. |
| Arquitectura y límites | FR-003–005 y FR-011–013 asignan programación y lógica a la API; el worker queda fuera de esta feature. |
| HubSpot, IA y efectos externos | FR-012–014 y FR-018 distinguen valores, metadata y excepciones; no se habilitan escrituras CRM ni se usa IA. |
| Interfaz y accesibilidad | US1 y US3 conservan lista y ficha; los mensajes deben respetar sistema visual, accesibilidad y dispositivos existentes. |
| Pruebas unitarias y documentación | Cubrir identidad, concurrencia, vencimiento, fallas, permisos y alcance; documentar operación y configuración. |

## Decisiones pendientes *(obligatorio)*

| ID y fuente | Decisión o conflicto | Responsable | Impacto | Trabajo bloqueado y trabajo que puede avanzar | Estado / resolución |
|-------------|----------------------|-------------|---------|-----------------------------------------------|---------------------|
| HUB-01-D06, HUB-01/plan y esta sesión | Frecuencia de actualización: cada ocho horas inicialmente, con configuración por ambiente que mantenga al menos tres oportunidades diarias; falta concretar el horario operativo. Sustituye la previsión anterior de dos horas. | Responsable del Hub; TI para horario operativo, propuesto | Frecuencia y capacidad. | La planificación puede usar ocho horas; el horario operativo requiere validación. | Frecuencia resuelta por el responsable el 2026-12-28; horario pendiente. |
| CACHE-D01, recomendación y HUB-01/FR-008 | Política ante refresco y falla de HubSpot. | Responsable del Hub | Disponibilidad ante fallas, antigüedad y datos utilizados para permisos. | Mantener visible el último dato sin advertencia durante el refresco normal; si HubSpot está indisponible y el dato tiene más de 24 horas, continuar mostrándolo con aviso. La coordinación sigue la misma política. Sustituye la indisponibilidad inmediata de HUB-01 y la decisión anterior de esta sesión. | Resuelta por el responsable en la sesión del 2026-12-28. |
| HUB-01-D02, HUB-02 y constitución | Validar acceso real, campos, asociaciones, resolución del propietario, protección y retención de datos. La caché incluye la propiedad de coordinación y los datos mínimos del propietario indicados en FR-006A. | TI, Seguridad y administración CRM, propuestos | Uso de datos reales y operación. | Diseño y validación sintética pueden avanzar; uso de datos reales y despliegue dependen de validaciones institucionales. | Pendiente. |
| CACHE-D02, alojamiento de la API | Confirmar disponibilidad continua del proceso de API y su comportamiento tras reinicios. | TI, propuesto | La API debe estar activa para ejecutar los refrescos programados. | Diseño y pruebas sintéticas pueden avanzar; la garantía operativa depende del alojamiento. | Programación interna resuelta; disponibilidad del host pendiente. |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En un día completo con servicios disponibles y la frecuencia inicial se programan tres oportunidades de actualización separadas por ocho horas.
- **SC-002**: En 100 consultas repetidas de lista y ficha con datos preparados y vigentes, el 100 % conserva valores y permisos esperados sin releer los registros correspondientes en HubSpot.
- **SC-003**: En todos los casos sintéticos de cambio de contacto, incluidos cambios durante la actualización, ninguna ficha presenta datos del contacto anterior asociados al nuevo.
- **SC-004**: En el 100 % de los refrescos normales simulados se presentan los últimos datos sin advertencias por actualización o antigüedad. Si HubSpot está indisponible y la última actualización exitosa supera 24 horas, se muestra el dato con aviso en el 100 % de los casos; si nunca hubo un dato válido, la ficha informa indisponibilidad y la lista aplica FR-017.
- **SC-005**: Con datos disponibles y las mismas autorizaciones, el 100 % de los casos de filtros, opciones, totales y paginación reproducen los resultados funcionales de HUB-02. Si faltan datos, los resultados parciales se identifican conforme a FR-017.

## Assumptions

- La frecuencia inicial de trabajo es de ocho horas y es configurable por ambiente, respetando el mínimo de tres oportunidades diarias.
- Una entrada está vigente hasta ocho horas después de su última lectura completa y exitosa; una consulta de datos vencidos solicita actualización. Durante la actualización y ante indisponibilidad de HubSpot se aplica la política de respaldo de FR-009.
- El umbral de aviso de más de 24 horas se mide desde la última actualización exitosa, no desde el vencimiento de las ocho horas ni desde el inicio de la falla. No es un límite de visualización mientras HubSpot esté indisponible.
- Una ejecución programada es una oportunidad de refresco, no una garantía de éxito cuando fallan HubSpot o la API está detenida; al reanudarse la API se recupera una oportunidad vencida sin ejecutar varias pasadas atrasadas simultáneamente.
- Se reutilizan los permisos y campos aprobados; esta feature no autoriza recopilar propiedades adicionales ni escribir en HubSpot.
