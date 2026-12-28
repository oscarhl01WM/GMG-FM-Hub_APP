# Modelo de datos propuesto: RUT-01

**Estado**: implementación parcial con migración local validada. P-07 y la coordinación futura con asignaciones siguen pendientes. Ver [plan.md](plan.md) para P-07, ASIGNACIONES, PREDETERMINADOS e IDENTIDAD.

## Entidades y relaciones

### Tipo de actividad existente

TIP-01 conserva identificador local, nombre, nombre interno, tipo de dato y propiedades especiales. Su propiedad principal es la fuente de las opciones de RUT-01; esas opciones no están almacenadas por TIP-01. La ampliación de RUT-01 incorpora criterios predeterminados y Compañía al tipo; se copian a cada actividad al crearla.

### Actividad de catálogo

- **Identificador local estable** y referencia al tipo.
- **Valor de opción de origen**, nombre visible de origen y disponibilidad para nuevas selecciones; ambos son de solo lectura para el usuario.
- **Identidad confirmada**: tipo + valor interno de opción estable. Se conserva el valor original y se usa una huella indexada, contrastando el valor completo antes de aplicar cambios.
- **Configuración local actual** y versión de concurrencia. Una sincronización de origen no debe sobrescribir configuración local.
- **CreadoPor** y **CreadoEn**: usuario del Hub que creó la actividad y fecha/hora de creación.
- **ÚltimaEdiciónPor** y **ÚltimaEdiciónEn**: usuario del Hub que realizó la última edición local confirmada o inició la sincronización que cambió la actividad, y fecha/hora del cambio. Antes de la primera edición, ambos valores están vacíos; una operación rechazada, una consulta fallida o una repetición sin cambios no los cambia.
- Una actividad pertenece a un tipo; un tipo puede tener cero o más actividades.

El índice físico usa tipo y huella binaria; la aplicación verifica cualquier coincidencia de huella contra el valor completo. La comparación ordinal y los espacios finales se probaron con datos sintéticos en SQL; quedan casos Unicode y revisión por ambiente.

### Configuración local

- Criterios efectivos admitidos: nota mínima, asistencia, aprobado/reprobado y completitud de módulos. La nota mínima se limita a 0–100 inclusive según TIP-01; valores y validaciones restantes requieren P-07.
- Al crearse por sincronización, copiar predeterminados vigentes del tipo si existen; admitir sobrescritura local. Cambios posteriores al tipo no cambian la copia.
- Compañía usa el nombre interno predeterminado del tipo o una sobrescritura de la actividad; sobrescribir no modifica el tipo.
- Campos propios: texto, texto de varias líneas, selección única y selección múltiple. Un campo de selección contiene las opciones que configura SuperAdmin. Sus valores futuros son exclusivamente locales. P-07 debe concretar reglas de nombres, opciones, límites y validaciones no confirmadas; no inferir obligatoriedad de TIP-08 para campos propios.
- La representación física de criterios, módulos, campos y sus opciones se acuerda después de P-07; no se diseñan entidades, escalas ni estados adicionales como hechos aprobados.

### Asignación y revisión histórica: contrato futuro

La asignación es la fuente autoritativa de vigencia y conserva la configuración que recibió al asignarse; su modelo y creación pertenecen a otra feature. Las nuevas asignaciones de una ruta toman configuración actual de la actividad. Una edición posterior no cambia asignaciones históricas ni resultados. Definir la estructura de la instantánea con el dueño de asignaciones; no asegurar que exista hoy.

## Estados y transiciones de origen

| Entrada de una respuesta válida | Resultado |
|--------------------------------|-----------|
| Opción nueva visible | Crear una actividad disponible. |
| Opción existente visible | Actualizar etiqueta y mantener identificador y configuración. |
| Opción marcada oculta | No ofrecer para nuevas selecciones; conservar configuración e historial. |
| Opción existente ausente | No ofrecer para nuevas selecciones; conservar configuración e historial. |
| Opción previamente oculta que reaparece activa | Volver a ofrecer; conservar configuración e historial. |
| Consulta fallida, cambio de tipo o respuesta de selección inválida | No modificar estado de las actividades de ese tipo; informar error. |

Una lista explícita vacía válida oculta las opciones antes conocidas de ese tipo; una respuesta válida incompleta puede producir ocultación temporal. Una propiedad de texto que legítimamente no ofrece opciones no produce actividades.

## Invariantes y concurrencia

1. Única actividad por identidad de origen validada; renombrar no crea duplicados.
2. Campos provenientes de HubSpot se modifican solo desde reconciliación autorizada.
3. La edición se habilita mientras asignaciones no está implementada, por decisión del responsable. Antes de habilitar asignaciones debe incorporarse la comprobación de vigencia y coordinación atómica con la edición.
4. Concurrencia entre dos ediciones o sincronización y edición debe evitar pérdida de configuración; la versión local detecta escrituras obsoletas, pero no sustituye el protocolo compartido con asignaciones. Dos sincronizaciones del mismo tipo deben coordinar lectura y aplicación entre instancias o descartar mediante una generación las respuestas antiguas que lleguen tarde; una transacción de datos no se mantiene abierta durante la consulta remota.
5. Guardar o sincronizar no escribe en HubSpot. El historial y los resultados de asignaciones no se eliminan ni alteran.
6. Registrar creación y última edición local o por sincronización junto con la modificación correspondiente, sin requerir historial detallado de eventos del catálogo. La creación y la última edición conservan cada una su usuario y fecha; los eventos generales de seguridad aplicables se mantienen.
7. Sin criterios efectivos no se asigna; la asignación implementa esta verificación más adelante.

## Evolución de esquema

El plan contempla EF Core con migración nueva, designer, snapshot y SQL idempotente equivalente en `../GMG-FM-HubDatabase_DB/`, sin modificar migraciones ya aplicadas. La definición final se bloquea para los campos no aprobados y la identidad no validada. La validación de índice, concurrencia e idempotencia necesita SQL Server autorizado con datos sintéticos; los dobles no prueban esas garantías.
