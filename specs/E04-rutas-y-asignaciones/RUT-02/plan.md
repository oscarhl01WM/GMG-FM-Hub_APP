# Plan de implementación: RUT-02 — Crear y versionar rutas

**Rama Git real en los tres repositorios**: `OH_RUT-02_Crear_versionar_rutas` | **Fecha**: 2026-12-28 | **Especificación**: [spec.md](spec.md)

**Estado**: planificación actualizada con la aclaración del responsable: Coordinación y SuperAdmin pueden copiar cualquier versión sin consultar asignaciones. P-RUT02-05 se mantiene en el incremento. Diseño y validación pendientes; no se acredita implementación ni despliegue.

## Resumen

El incremento crea y consulta plantillas sin período con versiones de nombre y estado propios, actividades concretas repetibles solo para tipos habilitados y requisitos por tipo repetibles cuando permiten espacios reservados; al desmarcar se conservan requisitos heredados al copiar, sin agregar nuevos. Coordinación y SuperAdmin pueden crear rutas y copiar cualquier versión, con o sin asignaciones; SuperAdmin es el único que cambia estado. La edición directa permanece excluida; asignación y avance están fuera del incremento.

El responsable confirmó que la copia no depende de las asignaciones ni de una fuente de historial. Se eliminan del alcance el estado y el control de integridad propuestos exclusivamente para autorizarla. La edición futura sigue bloqueada por cualquier asignación y se coordinará con la primera asignación en RUT-03. Véanse [investigación](research.md), [modelo](data-model.md), [contrato](contracts/api.md), [guía](quickstart.md) y [traspaso](pendientes.md).

## Contexto técnico

- **Lenguajes y dependencias**: TypeScript/Node `>=24 <27`, Next.js 16.5.3 y React 19.3.1; C#/.NET 10, ASP.NET Core, EF Core y `Gmg.Common.Core` 1.1.6 conforme al repositorio.
- **Persistencia**: SQL Server; modelo y configuración EF en backend, migración, diseñador, snapshot y SQL idempotente incremental en `../GMG-FM-HubDatabase_DB/`. Esquema propuesto, no aplicado.
- **Pruebas**: xUnit y Jest/React Testing Library. No seleccionar una herramienta o suite de integración/E2E mientras no se defina la estrategia institucional. Validar manualmente flujos, accesibilidad y SQL autorizado con datos sintéticos.
- **Dependencias**: sesión del Hub, TIP-01/TIP-02 y catálogo local RUT-01; fuente y protocolo de asignaciones de RUT-03 aún inexistentes. Sus GET administrativos actuales son SuperAdmin y no sirven para Coordinación.
- **Rendimiento/escala**: no hay volumen, latencia ni paginación aprobados; no inventar metas. CE-001, CE-004 y CE-005 se miden para el incremento; la copia por ambos roles se valida con datos sintéticos en esta entrega y los casos de CE-002 y CE-003 con asignaciones reales requieren integración posterior. No declarar metas cumplidas ahora.
- **Límites**: no crear asignaciones o resultados, calcular avance, escribir en HubSpot, usar IA, ni añadir despliegue, Docker o telemetría nueva. Conservar disponibilidad, historial y autorización por acción/registro. Sin datos reales o credenciales en pruebas.
- **Restricciones abiertas**: PRO-15/PRO-13 para otras funcionalidades; P-RUT02-05 resuelto, con implementación y validación pendientes; sus efectos se especifican abajo. P-RUT02-08/09 están resueltos por producto y requieren verificación técnica. Los marcadores de estado no son permisos de implementación.

## Chequeo de constitución

**Versión de la constitución revisada**: 4.0.0. Primera evaluación antes de investigación y reevaluación tras el diseño.

| Tema y principio | Solución o evidencia y referencias | Antes de investigación | Después del diseño |
|------------------|------------------------------------|------------------------|--------------------|
| Alcance y trazabilidad (I) | [spec.md](spec.md): P-RUT02-05 resuelto; RUT-02 admite repeticiones de actividades de tipos habilitados y conserva las existentes al desmarcar. Asignación y avance siguen fuera de alcance. | Antes faltaba la regla. | Cumple como diseño para el alcance actualizado; validar implementación. |
| Datos y reglas de negocio (II) | [Modelo](data-model.md): identidad por versión y aparición, reserva de nombre y protocolo futuro de edición/asignación. | Bloqueado para edición por falta de fuente de asignaciones. | La copia de ambos roles no depende del historial; la edición y su coordinación con RUT-03 siguen diferidas. Validar concurrencia de marca y nombres en SQL. |
| Seguridad, permisos y privacidad (III) | [Contrato](contracts/api.md): copia por ambos roles sin consultar asignaciones, selectores mínimos y autorización en servidor. | Revisión de accesos requerida. | Cumple como diseño; validar sesión, rol, acceso por acción y errores antes de habilitar. |
| Arquitectura y límites (IV) | Capas existentes, DTO propios, EF/SQL, migración y script en repo DB; contratos fijados antes del trabajo paralelo. | Cumple como diseño. | Cumple como diseño; falta implementar y revisar esquema y concurrencia. |
| HubSpot, IA y efectos externos (IV–V) | Consultar catálogo local, sin IA ni escritura remota; no abrir integración real ni inventar proveedor. | Cumple como diseño. | Cumple como diseño; datos reales por ambiente requieren autorización institucional. |
| Interfaz y accesibilidad (VI) | Sistema visual, tarjetas adaptables, teclado, foco, no depender solo del color y CSS local; [guía](quickstart.md). | Cumple como requisito. | Cumple como diseño; validación manual aún no ejecutada. |
| Pruebas unitarias y documentación (VII) | [Guía](quickstart.md): pruebas por regla y errores; carreras en SQL autorizado. | Bloqueado para supuestos no aprobados. | Diseño de pruebas para repetición actualizado; falta ejecutar y validar. RUT-03/RUT-06 comprueban asignación y resultado por aparición. |

No hay una excepción constitucional aprobada. Los resultados de diseño corresponden únicamente al incremento cuyo alcance aprobó el responsable; no declaran implementadas ni verificadas las funciones diferidas y no autorizan despliegue.

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o conflicto | Responsable | Impacto técnico y trabajo bloqueado | Trabajo independiente | Condición de desbloqueo | Estado / resolución |
|-------------|----------------------|-------------|--------------------------------------|-----------------------|-------------------------|---------------------|
| P-RUT02-05 / RF-003 | Solo actividades de tipos con `IsPlaceholder` activo pueden agregarse repetidas; desmarcar conserva las apariciones guardadas y bloquea nuevas. | Producto; responsables RUT-02/TIP-02 y RUT-03/RUT-06 | Guardado/copia comprueban el valor vigente bajo coordinación con edición de tipo; la copia no elimina silenciosamente. | Diseño, selectores mínimos y pruebas unitarias. | Implementar y validar carreras, conservación y rollback en SQL autorizado. | Decisión funcional resuelta; se incorpora a RUT-02. |
| ASIGNACIONES / RF-005–RF-007, RF-010 y RUT-01 | La copia no depende de asignaciones; la edición futura sí exige comprobar historial y coordinar primera asignación. | Responsable de producto; responsables RUT-03/RUT-01 | Preservar fuente e historial; no habilitar edición sin fuente autoritativa y protocolo común. | Crear, consultar, gestionar estado y copiar por ambos roles. | Implementar y verificar ambas carreras antes de habilitar la edición con RUT-03. | Copia decidida y planificada; edición e integración diferidas. |
| P-RUT02-08 / RF-015 | Un nombre queda libre cuando la última versión de su ruta deja de usarlo; permanece reservado mientras alguna versión lo use. | Producto | Coordinar liberación y adquisición bajo concurrencia, sin liberar nombres aún usados por versiones históricas. | Diseño, implementación y pruebas de reserva y renombrado. | Validar transacciones y carreras con SQL autorizado. | Decisión de producto resuelta; validación técnica pendiente. |
| P-RUT02-09 / RF-015 | Comparación ignora mayúsculas, tildes y espacios exteriores; `ñ` equivale a `n`, formas Unicode canónicamente equivalentes son iguales; espacios interiores y signos se distinguen. | Producto; TI para validación técnica, propuesto | Aplicar las equivalencias acordadas sin introducir otras; validar índice y límites sin truncado ni reglas de negocio arbitrarias. | Implementación y pruebas con datos sintéticos de las equivalencias acordadas. | Resultados coincidentes y concurrencia verificados en .NET/SQL autorizados; límites técnicos comprobados. | Decisión de producto resuelta; validación técnica pendiente. |
| PRO-15 / RUT-08 y PRO-13 | Denominador, actividad directa y estado de rutas sin unidades. | Producto, propuesto | No implementar fórmula productiva de avance ni interpretación de cero unidades en RUT-06. | RUT-02 requiere al menos una unidad y no calcula avance. | Decisión de producto en las funcionalidades afectadas. | Pendiente, fuera de alcance. |
| RUTA-OCULTA / RF-006, RF-014 | Ocultas se omiten en copia y bloquean nuevas asignaciones; preservan historial. | Producto; responsables RUT-01 y RUT-03 | Coordinar validación al guardar/copiar y al asignar, incluida carrera con sincronización que ya bloquea `ACTIVITY_TYPE` por tipo. | Diseñar selectores mínimos y lectura histórica. | Contrato implementado, orden de bloqueos compatible y comprobación transaccional verificada; RUT-03 verifica criterios efectivos. | Decisión funcional resuelta; integración pendiente. |
| PERMISOS / RF-001–RF-009 | Ambos roles crean y copian cualquier versión sin consultar historial; solo SuperAdmin cambia estado. Edición queda excluida del incremento. | Producto | No abrir endpoints administrativos de actividades/tipos. | Proyecciones mínimas y copia protegida por rol. | Contrato acordado y autorización comprobada en servidor. | Decisión resuelta; implementación pendiente. |
| VALIDACIÓN / CE-001–CE-005 | Objetivos de usabilidad, SQL real y seguridad no medidos. La copia por ambos roles se prueba en el incremento; los escenarios con asignaciones reales de CE-002/003 requieren RUT-03. | Equipo y TI, propuestos | No afirmar aceptación ni despliegue por diseño o pruebas dobles. | Pruebas unitarias y guía con datos sintéticos. | Ejecutar y registrar controles aplicables al incremento y los diferidos en su integración. | Validación de implementación pendiente; no bloquea la planificación. |

## Estructura del proyecto

### Documentación de esta funcionalidad

```text
specs/E04-rutas-y-asignaciones/RUT-02/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/api.md
├── quickstart.md
└── pendientes.md       # traspaso y criterios para RUT-03
```

`tasks.md` pertenece a la fase posterior de `$speckit-tasks`; no se genera en este comando.

### Código fuente y repositorios

```text
../GMG-FM-BackEndHub_APP/backend/
├── src/Hub.Api/Controllers/RoutesController.cs                  # nuevo, propuesta
├── src/Hub.Api/Program.cs                                     # composición compartida
├── src/Hub.Business/Routes/                                   # casos de uso, DTO y contratos nuevos
├── src/Hub.Models/Routes/                                     # entidades nuevas
├── src/Hub.Repositories/Routes/                                # persistencia nueva
├── src/Hub.Repositories/Persistence/HubDbContext.cs           # configuración compartida
└── tests/Hub.UnitTests/Routes/                                # pruebas nuevas
../GMG-FM-HubDatabase_DB/
├── Migraciones/                                               # migración nueva, diseñador y snapshot
└── 010-rut-02-rutas.sql                                       # tentativo; verificar consecutivo
frontend/
├── src/app/shared/routes/                                     # página, cliente, formularios, CSS y pruebas
└── src/shared/components/session-navigation/                  # navegación y prueba compartidas
docs/insumos/reglas-negocio-y-decisiones-tecnicas.md
docs/insumos/modelo-datos-borrador.md
```

Los nombres nuevos son propuestas. Un responsable por `Program.cs`, `HubDbContext.cs`, navegación, contratos y snapshot; secuenciar esos archivos con RUT-01/TIP-01/RUT-03. Backend, frontend y base pueden desarrollarse por rutas de archivo separadas después de acordar [contracts/api.md](contracts/api.md); coordinar migración y script entre PR de backend y DB, sin fusionarlos automáticamente. No agregar `src/features` ni proyecto `Infrastructure`.

## Secuencia de implementación propuesta

1. Acordar DTO y permisos con frontend, backend y dueños de RUT-01/RUT-03. Aplicar P-RUT02-05 según `IsPlaceholder`, conservar repeticiones existentes, acordar el contrato y la coordinación transaccional con TIP-02; verificar técnicamente las decisiones de nombres. Mantener la edición y su comprobación de historial diferidas; la copia no requiere fuente de asignaciones.
2. Incorporar modelo de ruta, versión, apariciones y reserva sin fingir asignaciones; configurar datos, restricciones y migración incremental más script. Revisar índices, estado por versión, consistencia de nombres e identidades separadas para apariciones repetidas admitidas.
3. Exponer selectores y copia por ambos roles con validación en servidor, sin consultar historial; conservar referencias ocultas existentes, revalidar catálogo y atender conflictos atómicamente. La comprobación de `IsPlaceholder` se coordina con los cambios del tipo; RUT-03 implementará la fuente histórica y el protocolo de bloqueo de [contracts/api.md](contracts/api.md) antes de habilitar edición y asignaciones coordinadas.
4. Construir interfaz local de tarjetas y formularios del incremento: creación, consulta, copia autorizada, separación entre actividad concreta y requisitos, identidad de versión, filtro de inactivas y cambios de estado solo para SuperAdmin. La edición sigue excluida; el cliente no sustituye las comprobaciones del servidor.
5. Ejecutar pruebas unitarias significativas y los escenarios de [quickstart.md](quickstart.md). En SQL autorizado verificar las carreras entre desmarcar el tipo y guardar o copiar una ruta; con la integración real de RUT-03 comprobar las carreras e invariantes de asignación; no representar pruebas sintéticas como validación de producción.
6. Actualizar reglas, modelo y notas de operación con decisiones finales y revisar contratos y migraciones coordinadas antes de tareas/implementación de dependencias.

## Seguimiento de complejidad

| Complejidad o excepción aprobada | Motivo | Alternativa más simple descartada | Aprobación / referencia |
|----------------------------------|--------|----------------------------------|-------------------------|
| Reserva de nombre compartida por versiones y aislada entre rutas | RF-015 admite nombre igual dentro de una ruta y lo prohíbe entre rutas, incluso bajo concurrencia; se libera al quedar sin usos. | Índice único en cada versión rompe la regla; comprobación separada tiene carrera. | Decisiones P-RUT02-08/09 confirmadas; diseño propuesto sujeto a validación técnica. |
| Protocolo común de edición y primera asignación | Preservar inmutabilidad histórica bajo concurrencia. | `rowversion` o consulta previa aislada no coordinan la creación de asignación. | Constitución II, RF-005/RF-010; comportamiento confirmado, implementación y coordinación con RUT-03 pendientes. |
| Lecturas de catálogo para selección | Coordinación crea rutas pero catálogo administrativo exige SuperAdmin. | Relajar autorización del controlador administrativo concede capacidades no requeridas. | RF-001/RF-004 y principio III; contrato propuesto. |

No se registra una excepción constitucional.
