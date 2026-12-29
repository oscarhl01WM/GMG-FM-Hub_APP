# Guía de validación propuesta: RUT-01

Esta guía distingue las verificaciones ejecutadas de los pasos aún previstos. La integración real y la entrega completa siguen condicionadas por [plan.md](plan.md) y [pendientes.md](pendientes.md).

## Incremento implementado — 2026-12-25

- La API y la interfaz permiten consultar y sincronizar actividades para SuperAdmin, copiar criterios, Compañía y propiedades del tipo al crear cada actividad y sobrescribir su configuración. Las categorías de asistencia y módulos se guardan sin parámetros de evaluación todavía.
- Se generó la migración Rut01ActivityCatalog y el script idempotente 008; se aplicaron a la base local de desarrollo HubFM. En una base temporal se validaron identidad exacta, creación, herencia, edición, resincronización, respuesta obsoleta y repetición del script con datos sintéticos.
- Una API temporal con cuentas sintéticas confirmó consulta y guardado de SuperAdmin, rechazo de Coordinación y conflicto de versión. La API local devuelve 401 sin sesión. No se ejecutó una sincronización real con HubSpot en esta sesión.
- Backend: 609 pruebas aprobadas; frontend: 187 pruebas aprobadas, lint y build correctos. La revisión manual en navegador no pudo efectuarse porque el servicio de navegador no estaba disponible.
- Por decisión del responsable se permite editar antes de que exista asignaciones. Antes de habilitar asignaciones debe añadirse el control de vigencia y protocolo transaccional con edición. P-07, la creación de campos propios nuevos en la UI y la validación de cada ambiente CRM siguen pendientes.

## Estado histórico — 2026-12-24



- En las ramas locales de frontend y backend se prepararon los contratos de lista y lectura de origen y una reconciliación pura. La ruta /shared/activities y su enlace dentro de Administración para SuperAdmin están disponibles; consultan la sesión y el contrato de lista, y muestran indisponibilidad mientras no exista el servicio. La actualización está deshabilitada. No hay controlador, repositorio operativo ni proveedor ficticio registrado; no se ha habilitado la edición.
- Backend: `dotnet test Hub.sln --no-restore -m:1` aprobó 579 pruebas. La compilación informó el aviso preexistente `xUnit2031` en `CrossPortfolioEditControllerTests.cs`.
- Frontend: `npm run test -- --runInBand` aprobó 173 pruebas; `npm run lint` y `npm run build` terminaron correctamente. Se comprobaron por pruebas la navegación, los permisos de presentación y los estados de carga, error y reintento; la ruta local respondió HTTP 200. No se ha realizado una revisión manual en navegador ni se ha validado autorización HTTP del futuro catálogo.
- Las pruebas de reconciliación y lectura usan datos sintéticos y dobles; no prueban persistencia, control de concurrencia SQL, permisos HTTP, conectividad real con HubSpot ni conservación de configuración en base de datos. Las tareas T009, T010, T015, T016 y T022 siguen parcialmente pendientes.
- P-07, identidad de origen y acceso institucional, proveedor de asignaciones y predeterminados continúan como condiciones de [pendientes.md](pendientes.md).

## Prerrequisitos

- SDK .NET 10, Node y dependencias de los repositorios; consultar sus instrucciones locales.
- Datos sintéticos y dobles para HubSpot, tipos y asignaciones. No usar personas, secretos o credenciales reales en ejemplos.
- Antes de habilitar asignaciones, implementar fuente autoritativa y protocolo de concurrencia compartido con edición; un doble no acredita esa garantía.
- Para validar esquema y concurrencia real, SQL Server de pruebas autorizado y procedimiento de TI. Para lecturas reales de HubSpot, permisos y ambiente aprobados; no imprimir credenciales.
- Resolver P-07 para validar los valores concretos de asistencia, módulos y campos. La herencia básica ya se probó con datos sintéticos.

## Primer incremento con datos sintéticos

Ejecutar las pruebas de unidad de modelos, reconciliación, cliente e interfaz con dobles confinados a pruebas. No registrar en la aplicación un repositorio o proveedor de asignaciones que fabrique resultados permisivos. La integración con SQL y el catálogo operativo requieren identidad y esquema validados; la consulta y edición de configuración se entregan en US2/US3.

## Comandos previstos

Desde `../GMG-FM-BackEndHub_APP/backend/`:

```sh
dotnet restore Hub.sln
dotnet build Hub.sln --no-restore -m:1
dotnet test Hub.sln --no-restore
```

Desde `frontend/`:

```sh
npm ci
npm run lint
npm run test
npm run build
```

Seguir `../GMG-FM-HubDatabase_DB/README.md` para generar y verificar migración EF, designer, snapshot y script SQL idempotente equivalente. No modificar migraciones aplicadas ni ejecutar cambios en una base compartida sin el procedimiento autorizado.

## Escenarios funcionales

1. Con tipos y opciones sintéticas, actualizar el catálogo dos veces; comprobar una actividad por identidad, nombre renovado, configuración conservada y que no se escribe en HubSpot.
2. Probar opción oculta, ausente de lista válida, lista válida vacía y reaparición activa; verificar disponibilidad e historial. Una respuesta válida incompleta puede ocultar temporalmente actividades.
3. Simular error HTTP, respuesta malformada, cambio del tipo remoto o lista de selección ausente; comprobar que el tipo afectado no cambia y que otros tipos válidos se informan correctamente. Una propiedad de texto sin opciones no genera actividad. Intercalar dos sincronizaciones del mismo tipo que devuelvan resultados de distinto momento y confirmar que la respuesta anterior no revierte la más reciente; la cancelación no se trata como lista vacía. Sin tipos configurados se informa explícitamente que no hay elementos por procesar.
4. Con cuentas sintéticas SuperAdmin, Coordinación y otro rol no autorizado, verificar cada operación en servidor; solo SuperAdmin accede al catálogo y a la administración global de TIP-01.
5. Guardar y volver a consultar cada tipo de campo propio admitido, criterios y Compañía; probar herencia, sobrescritura y cambio posterior del tipo cuando sus dependencias y validaciones estén aprobadas.
6. Con el esquema de asignaciones `011` y el protocolo implementado, comprobar que una asignación vigente bloquea el cambio, mientras asignaciones históricas y referencias a rutas no lo bloquean; una fuente de asignaciones indisponible debe rechazar la edición. Verificar usuario y fecha de creación y última edición local, y que un intento rechazado no los cambie. Verificar también que un cambio confirmado por sincronización registra al usuario que la inició y la fecha, mientras que un fallo o repetición sin cambios conserva los metadatos anteriores.
7. Completar en SQL Server autorizado la validación del protocolo compartido e intercalar edición y creación de asignación en ambas secuencias. Verificar que no se confirma edición con asignación vigente, que no se pierden cambios y que una prueba con dobles no sustituye esta comprobación.
8. Verificar que asignaciones anteriores conservan su configuración e historial y una nueva asignación de ruta recibe la configuración actual, una vez implementada la feature correspondiente.
9. Revisar centrado del catálogo, teclado, foco, contraste, estados que no dependan solo del color, errores, tabla con desplazamiento localizado y presentación en móvil, tableta y escritorio según el sistema visual. Cuando la edición esté habilitada, realizar la prueba de SC-006, registrar cantidad de participantes y resultados y no afirmar el objetivo del 90 % sin medirlo. La excepción manual de TIP-01 no se extiende a esta feature.
10. Confirmar ausencia de escrituras reales en HubSpot y que la falta de correspondencia para escritura futura no bloquea configurar o asignar cuando se cumplen las demás reglas.

Consultar [contrato](contracts/api.md) y [modelo](data-model.md) para los estados y límites; no ejecutar pruebas reales sin autorización institucional.
