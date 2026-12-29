# Guía de validación propuesta: RUT-02

**Estado**: implementación del incremento y validaciones parciales ejecutadas; consultar el registro al final para resultados y pendientes. Usar únicamente datos sintéticos y ambientes autorizados. Consultar [plan](plan.md), [contrato](contracts/api.md), [modelo](data-model.md) y [traspaso a RUT-03](pendientes.md) antes de ejecutar.

## Prerrequisitos

- Tres repositorios hermanos en sus ramas de trabajo; .NET 10, Node compatible (`frontend/package.json`) y dependencias restauradas. Leer `frontend/AGENTS.md` y la documentación local de Next.js antes de modificar código.
- Dos cuentas sintéticas: SuperAdmin y Coordinación, sin contraseñas ni datos reales versionados. Catálogos locales sintéticos con tipos, actividades visibles y ocultas, y actividad sin criterios.
- La copia de Coordinación y SuperAdmin no consulta historial de asignaciones; el endpoint de edición de contenido sigue diferido y debe rechazarse de forma segura. Existe un editor interno con verificación de historial y protocolo compartido, probado parcialmente en SQL sintético en ambos órdenes frente a la primera asignación; ver [RUT-03](../RUT-03/quickstart.md). No registrar proveedores ficticios de asignaciones.
- SQL Server de pruebas solo con aprobación y destino verificado. La validación de concurrencia, colaciones e idempotencia requiere SQL real; dobles no acreditan estas garantías. RUT-03 debe acordar fuente autoritativa y protocolo antes de habilitar asignaciones.
- La regla vigente prohíbe duplicar actividades concretas con cualquier valor de `isPlaceholder`; preservar versiones ya guardadas y corregirlas manualmente en una copia. El ajuste local y las pruebas unitarias se completaron en RUT-03 T006–T010; creación y copia pasaron una [validación SQL sintética parcial](../RUT-03/quickstart.md), y el rechazo de asignaciones de versiones legadas también se probó parcialmente en SQL sintético. Los resultados históricos inferiores corresponden a la regla anterior.

## Comandos previstos

Desde `../GMG-FM-BackEndHub_APP/backend/`:

```powershell
dotnet restore Hub.sln
dotnet build Hub.sln --no-restore -m:1
dotnet test Hub.sln --no-restore
```

Desde `frontend/`:

```powershell
npm ci
npm run lint
npm run test
npm run build
```

Desde `../GMG-FM-HubDatabase_DB/`, seguir su README para generar la nueva migración, diseñador y snapshot y el script idempotente incremental desde `Tip02ActivityTemplates` hacia la nueva migración; `009-tip-02-criterios-plantillas.sql` ya existe, por lo que se prevé `010` si sigue libre. Confirmar la migración anterior real al implementar, revisar equivalencia e historial y no ejecutar actualización de base sin comprobar destino y autorización. La API no migra al iniciar.

## Escenarios de aceptación del incremento

1. Como ambos roles, consultar selectores mínimos y crear una ruta activa con una actividad y dos requisitos del mismo tipo; revisar sus unidades separadas y rechazar nombre vacío o cero unidades. Coordinación no accede a la administración de catálogos. La navegación hacia rutas exige una sesión válida y respeta el cambio de contraseña obligatorio.
2. En el listado, comprobar nombre, número y estado de la primera versión, filtro de inactivas y cambio de estado por SuperAdmin; Coordinación recibe `403`. No ofrecer edición de contenido y rechazar llamadas directas de edición con `503`. Ofrecer copia conforme a los permisos y validar siempre en servidor.
3. Al crear rutas distintas, «  FORMACION  » entra en conflicto con «Formación», y «Niño» con «nino». Comprobar formas Unicode canónicamente equivalentes, signos y espacios interiores distintos, ligaduras y límites sin truncado. Verificar las mismas reglas en .NET y SQL autorizado; si se emplea huella, simular colisiones y comparar el valor completo bajo exclusión.
4. Verificar para ambos roles que agregar la misma actividad concreta dos veces se rechaza con ambos valores de `isPlaceholder`. Para una versión ya guardada con duplicados, conservar la fuente y exigir retiro manual de repeticiones antes de guardar la copia; los requisitos por tipo siguen siendo unidades repetibles. El comportamiento se verificó mediante pruebas unitarias; la comprobación SQL de la copia sigue pendiente.
5. Como Coordinación y como SuperAdmin, copiar una versión con asignaciones vigentes, con asignaciones históricas, sin asignaciones y con historial no disponible, usando datos sintéticos; en todos los casos la autorización de copia es igual y no consulta la fuente de asignaciones. Comprobar origen intacto, estado heredado, numeración, identificadores nuevos, token obsoleto, referencias ajenas, copias simultáneas, omisiones y copia vacía sin efectos parciales. La integración real con asignaciones se valida en RUT-03.
6. Revisar tarjetas, filtros, estados vacíos/error, foco, teclado, lectores de pantalla, contraste y tamaños móvil/tableta/escritorio. Medir CE-001, CE-004 y CE-005 conforme a la especificación y registrar resultados reales sin anticipar cumplimiento.

Comprobar llamadas directas de edición diferida con datos sintéticos: `401` sin sesión, `403` para un rol no autorizado y `503` para Coordinación y SuperAdmin autorizados, sin modificaciones. Verificar que la copia de ambos roles continúa disponible aunque el historial sea desconocido o su fuente falle, siempre que se cumplan las demás validaciones.

En SQL autorizado, verificar las carreras aplicables a la disponibilidad y a los requisitos por tipo, con rollback y conservación de fuentes. La prohibición de concretas duplicadas aplica con ambos valores de la marca. Las pruebas históricas de desmarcar frente a duplicados no acreditan la regla posterior.

## Escenarios diferidos: dobles y futura integración con RUT-03

Estos casos se ejecutan con dobles para el diseño o con la integración real cuando exista y esté autorizada. Los casos de CE-002 y CE-003 que requieren asignaciones reales se verifican en esa integración.

1. Con fuente fiable sintética, editar una versión sin asignaciones propias y rechazar edición con asignación vigente o histórica. Fuente fallida: rechazar sin modificar datos; un `409` conserva el formulario.
2. Con historial sintético asignado, copiar como Coordinación y como SuperAdmin; informar en la vista previa las actividades ocultas y conservar el origen. Si otra actividad se oculta antes de guardar, informar su omisión incluso cuando resulte `empty_after_omissions`; no guardar parcialmente. Comprobar identidad nueva de elementos y rechazo de referencias ajenas. Los dobles no verifican transacciones reales.
3. Con versiones y asignaciones sintéticas de pruebas, verificar que las versiones activas elegibles pueden ofrecerse en RUT-03 y que una inactiva no se ofrece. No registrar un proveedor permisivo en la aplicación.
4. Varias versiones de una ruta comparten nombre; renombrar una editable y conservar la reserva mientras otra lo use, incluso histórica; al renombrar la última, otra ruta puede adquirirlo. Una edición equivalente conserva la reserva. En SQL autorizado, intercalar liberación y adquisición concurrentes y comprobar rollback, titularidad única e igualdad .NET/SQL.
5. En SQL autorizado y con protocolo RUT-03 completo, intercalar guardar contenido y crear primera asignación en ambos órdenes. Si confirma primero la asignación, comprobar `409 version_assigned` y ausencia de cambios. Si confirma primero la edición, RUT-03 rechaza el token obsoleto y exige recargar y revisar. Repetir con asignación histórica, fallos, varias instancias y expiración de permisos; ninguna vía de asignación debe omitir el bloqueo. Verificar rollback y coherencia con el historial para todos los escritores antes de habilitar la integración de edición con RUT-03; la autorización de copia no depende de esta carrera. Probar también la carrera entre ocultación y guardado/copia con un protocolo compatible con el bloqueo por tipo existente.

No seleccionar una herramienta nueva de pruebas de integración/E2E antes de definición institucional; las validaciones funcionales y de SQL descritas no sustituyen la aprobación institucional para datos o ambientes reales.

## Resultados registrados — 28 de diciembre de 2026

**Evidencia histórica**: los casos de repeticiones concretas corresponden a la regla anterior sustituida; no demuestran la implementación ni validación de la decisión posterior.

- Con autorización expresa, se aplicaron en una transacción las migraciones `20261228160604_Tip02ActivityTemplates` y `20261228181924_Rut02Routes` en `HubFM` de `.\SQLEXPRESS`. TIP-02 incluyó la eliminación de las columnas anteriores de Compañía y dejó vacíos los criterios de una actividad, según lo autorizado. Se verificaron el historial y las tablas de rutas.
- Backend: `dotnet test Hub.sln -c Release --no-restore`, 665 pruebas aprobadas. Existe la advertencia previa `xUnit2031` en `CrossPortfolioEditControllerTests.cs`. Se utilizó Release porque la API activa mantiene archivos Debug en uso.
- Frontend: `npm run test -- --runInBand`, 43 suites y 235 pruebas aprobadas; `npm run lint` y `npx tsc --noEmit --incremental false` aprobados.
- SQL real, con datos sintéticos eliminados al finalizar: creación con repeticiones y requisitos, identidades independientes, equivalencia y reserva de nombres, copia sin historial, conservación de fuente y repeticiones, rechazo tras desmarcar, estado y token obsoleto; dos reservas simultáneas, colisión simulada de huellas con comparación completa, dos copias simultáneas, nombres de más de 1.900 caracteres sin truncado y ambos órdenes de desmarcar frente a crear y copiar. La sincronización real del catálogo esperó a una creación en curso y conservó las referencias históricas; si la sincronización oculta primero, se rechaza la selección y la copia vacía informa las omisiones.
- También se verificaron en SQL equivalencias de ñ, formas canónicas, signos, espacios interiores y ligaduras, y la sincronización real frente a copia. Pendientes: comprobaciones manuales de teclado, lector de pantalla, contraste y tamaños, mediciones CE-001/004/005, y validación funcional con las cuentas de ambos roles. La liberación de nombres y las asignaciones reales requieren la futura edición/integración RUT-03.
- La compilación de producción `npm run build` pasó en una copia temporal aislada, sin interrumpir el servidor existente.
- Durante una repetición de la validación, HubFM quedó en `RECOVERY_PENDING`: SQL Server informó que otro proceso había bloqueado el archivo MDF. Se puso en línea con `ALTER DATABASE ... SET ONLINE`, sin reparación ni cambio de datos; se verificaron ambas migraciones, cero cuentas sintéticas restantes y estado `ONLINE`. La base conserva `AUTO_CLOSE` activado; si vuelve a ocurrir, investigar el proceso externo que bloquea el archivo.
- La API activa puede tener cargada una compilación anterior al cambio de esquema: debe reiniciarse con la nueva versión antes de probar el flujo completo. No se detuvieron procesos existentes.

## Ajuste posterior de duplicados — resultados locales

- Backend: `dotnet test Hub.sln --no-restore -m:1`, 674 pruebas aprobadas. Se cubrieron rechazo para ambos valores de `IsPlaceholder`, vista previa de copias con duplicados y preservación de la fuente en pruebas con datos sintéticos.
- Frontend: `npm test`, 44 suites y 256 pruebas aprobadas; `npm run lint` y `npx tsc --noEmit --incremental false` aprobados. La compilación `npm run build` pasó en una copia aislada.
- No se ejecutó validación transaccional en SQL ni se verificaron asignaciones reales. La edición directa y las dependencias de RUT-03 continúan pendientes. Los resultados previos de esta guía se mantienen como evidencia histórica de la regla anterior.

## Flujo de interfaz actualizado

Por indicación del responsable, Rutas aparece en Administración después de Actividades. Coordinación conserva acceso a Rutas desde ese menú; las demás opciones administrativas siguen restringidas a Super admin. El listado ofrece crear una ruta o iniciar una nueva versión, cada una en su propia página. Guardar o cancelar devuelve al listado; los errores conservan el formulario y las omisiones comunicadas al guardar se presentan al regresar. La edición directa del contenido existente permanece diferida.

En los formularios de creación y nueva versión se selecciona primero un tipo, con «Todos los tipos» como opción inicial. El desplegable de actividades se actualiza según ese tipo e incluye un campo para buscar por nombre sin distinguir mayúsculas ni tildes. Los resultados indican si una actividad ya se agregó y no permite repetición; cambiar los filtros no elimina actividades seleccionadas.

La selección de requisitos nuevos solo muestra tipos con espacios reservados habilitados. Si un tipo se desmarca, los requisitos heredados siguen visibles y se conservan al copiar; los nuevos se rechazan en la interfaz y mediante `409 requirement_not_allowed` en la API. La verificación SQL con datos sintéticos cubrió ambos órdenes de desmarcar frente a crear y copiar, referencias ajenas y ausencia de guardado parcial.
