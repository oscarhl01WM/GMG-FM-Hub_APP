# Plan de implementación: RUT-01 — Catálogo local de actividades existentes

**Rama Git real**: `OH_RUT-01_Catalogo_actividades` | **Fecha**: 2026-12-24 | **Especificación**: [spec.md](spec.md)

**Estado: incremento funcional implementado y validado localmente; entrega completa condicionada.** La rama activa es `OH_RUT-01_Catalogo_actividades`. Las decisiones y validaciones en [pendientes.md](pendientes.md) permanecen abiertas y los gates aplicables no se consideran aprobados. Las cuatro casillas de calidad abiertas requieren el tratamiento indicado por `$speckit-implement`; no se marcan como cumplidas sin evidencia.

## Summary

Consultar las opciones de las propiedades principales de tipos configurados y mantener un catálogo local de actividades con criterios, campos propios y Compañía. Una operación propia permitirá solo a SuperAdmin consultar y actualizar el catálogo sin ampliar los endpoints administrativos de TIP-01. Conservar usuario y fecha de creación y última edición sin crear un historial detallado de eventos del catálogo; preservar identidad, configuración e historial al reconciliar opciones; el responsable autorizó la edición antes de implementar asignaciones; habilitar asignaciones exigirá comprobar vigencia y coordinarla atómicamente con la edición. Los detalles, dependencias y contratos propuestos están en [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md) y [quickstart.md](quickstart.md).

## Technical Context

- **Lenguajes y versiones**: TypeScript/Node 24 y C#/.NET 10; Next.js, React y ASP.NET Core según el repositorio.
- **Persistencia**: EF Core y SQL Server; migración, metadatos, snapshot y script idempotente en `../GMG-FM-HubDatabase_DB/` conforme a su README.
- **Dependencias existentes**: sesión y autorización del Hub; TIP-01 y su adaptador de metadatos de HubSpot. TIP-01 no almacena opciones de la propiedad principal; esta feature amplía el tipo con criterios predeterminados y Compañía.
- **Pruebas**: xUnit, Jest y React Testing Library; SQL y HTTP fueron comprobados con datos sintéticos en una base local temporal. La estrategia institucional de integración y extremo a extremo sigue sin definir; validar funcionalmente y con SQL real solo cuando haya ambiente autorizado.
- **Objetivos de rendimiento**: no hay volumen ni latencia aprobados; consultas y reintentos acotados, cancelación y medición sin prometer una cifra.
- **Restricciones**: API como límite de seguridad y acceso; no escribir en HubSpot ni usar IA; no crear rutas, asignaciones ni resultados en esta feature; no agregar Docker ni telemetría nueva.
- **Escala**: catálogo de opciones por tipo de actividad configurado; cardinalidad y paginación aún no están aprobadas. No inferir un límite productivo.
- **Aclaraciones de negocio abiertas**: P-07 — valores y validaciones de criterios, módulos y campos; ACT-03 — ejemplo; ACCESO-CRM — identidad y acceso. Sin decidir P-07 no se implementan las configuraciones afectadas como reglas finales. [pendientes.md](pendientes.md) registra responsables propuestos, límites y criterios de resolución.

## Constitution Check

**Constitución**: 4.0.0. Evaluación antes de investigación y después del diseño.

| Tema y principio | Solución o evidencia | Antes de investigación | Después del diseño |
|------------------|----------------------|------------------------|--------------------|
| Alcance y trazabilidad (I) | RUT-01 y RF-001–RF-014; exclusiones y decisiones en [spec.md](spec.md). Los artefactos se trasladaron a la estructura exigida `specs/[epica]/[tarea]/` y se actualizó el apuntador de Spec Kit. | Bloqueado: ubicación anterior | Cumple: ubicación y apuntador corregidos. |
| Datos e historial (II) | [Modelo](data-model.md): identidad provisional, preservación histórica y protocolo compartido con asignaciones. | Bloqueado: P-07, ASIGNACIONES, IDENTIDAD | Bloqueado: P-07, ASIGNACIONES, IDENTIDAD; las partes independientes se pueden diseñar. |
| Seguridad y privacidad (III) | [Contrato](contracts/api.md): sesión, roles, controles en servidor y eventos generales de seguridad aplicables; metadatos de creación y última edición para el catálogo conforme a FR-015. Edición habilitada por decisión del responsable mientras no exista asignaciones; sin datos reales en pruebas. | Incremento local | Asignaciones debe implementar fuente autoritativa y exclusión mutua antes de habilitarse. |
| Arquitectura y límites (IV) | API/Business/Repositories/Models, contratos propios y EF/SQL; frontend por ruta. | Cumple como diseño | Cumple como diseño; integración entre repositorios requiere coordinación. |
| HubSpot, IA y efectos externos (IV–V) | Solo lectura de propiedades de negocio; sin IA ni escrituras. | Bloqueado: ACCESO-CRM para datos reales | Bloqueado: ACCESO-CRM para cada ambiente; pruebas con dobles independientes. |
| Interfaz y accesibilidad (VI) | Sistema visual, navegación por teclado, foco y adaptación móvil; revisar [quickstart](quickstart.md). | Cumple como diseño | Cumple como diseño; validación manual queda pendiente. |
| Pruebas y documentación (VII) | Pruebas de unidad y comprobaciones reales solo en entorno autorizado; reglas y modelo deben alinearse. | Bloqueado: P-07 y ASIGNACIONES | Bloqueado para pruebas de comportamientos no definidos; no se selecciona herramienta E2E. |

## Decisiones pendientes y dependencias

| ID y fuente | Decisión o conflicto | Responsable | Impacto técnico y trabajo bloqueado | Trabajo independiente | Condición de desbloqueo | Estado |
|-------------|----------------------|-------------|--------------------------------------|-----------------------|-------------------------|--------|
| TRAZA-CAT / decisión del responsable y AUTH-02 FR-014 | Mantener solo usuario y fecha de creación y última edición del catálogo; no se requiere historial detallado de eventos del catálogo. | Responsable del producto | Añadir metadatos al modelo, contrato y pruebas; conciliar el alcance específico con AUTH-02 sin eliminar los eventos generales de seguridad. | Avanzar diseño y pruebas de creación y edición local. | Decisión confirmada en esta conversación. | Resuelto para catálogo. |
| TRAZA-SYNC / FR-015 | Los cambios confirmados de sincronización actualizan usuario y fecha de última edición; fallos y repeticiones sin cambios no los alteran. | Responsable del producto | Registrar al usuario que inició la sincronización y la fecha en cada actividad cambiada. | Implementar y probar junto con reconciliación. | Decisión del responsable. | Resuelto en esta conversación. |
| UBICACIÓN / constitución y convenciones | La feature se generó inicialmente en una carpeta secuencial; fue trasladada a `specs/E04-rutas-y-asignaciones/RUT-01/` y se actualizó `.specify/feature.json`. | Equipo de planificación | El resolvedor y los enlaces deben usar la nueva carpeta. | Diseño en la carpeta conforme a convenciones. | Verificar el resolvedor y vínculos tras el traslado. | Corregido durante planificación. |
| P-07 / spec; SEG-08–SEG-09 | Valores y validaciones de criterios, módulos y campos de selección no confirmados. Nota mínima 0–100 ya consta en TIP-01. | Fundación Monge y Coordinación | No implementar como final ni cerrar validación de semánticas no aprobadas. | Contratos de categorías y lectura, interfaz y pruebas de reglas confirmadas. | Decisión documentada sobre los valores y validaciones afectados. | Pendiente; el responsable confirmó que aún no está definido. |
| ASIGNACIONES / FR-005–FR-006 | La fuente SQL y el protocolo coordinado están implementados y cuentan con pruebas parciales sintéticas; falta completar T047 y la habilitación institucional. | Responsables de RUT-01 y asignaciones | El responsable autorizó edición antes de implementar asignaciones. | Catálogo y edición con control de versión. | Implementar fuente y exclusión mutua antes de activar asignaciones; verificar concurrencia SQL. | Pendiente para asignaciones. |
| PREDETERMINADOS / TIP-02–TIP-03, TIP-07 | RUT-01 amplía el tipo con criterios y Compañía y los copia al crear actividades. | Responsable de tipos y producto | Configuración básica e independencia de copias. | Implementadas y probadas con datos sintéticos. | Completar detalles de evaluación conforme a P-07. | Parcialmente resuelto. |
| ACCESO-CRM / spec y CAT-01 | Acceso por ambiente, identidad estable y comparación exacta de valores de opción no validados. | TI y administración CRM | Uso real e índice de unicidad definitivo; SQL Server puede tratar valores distintos como iguales. | Pruebas sintéticas de identidad provisional; validar casos límite con SQL. | Verificación documentada por ambiente y semántica de igualdad aprobada. | Pendiente. |
| RUTA-OCULTA / FR-002 y asignaciones | Efecto de una actividad oculta que ya figura en una ruta al hacer una nueva asignación. | Responsable del producto y responsables de RUT-02/RUT-03, propuestos | Bloquea decidir si la ruta se puede asignar con esa actividad; no confundir con la selección de actividades nuevas. | Catálogo, ocultación y demás diseño independiente. | Decisión funcional documentada en la feature de asignación. | Pendiente. |
| ACT-03 / spec | Incorporación de actividad de ejemplo en datos reales. | Responsable del producto, propuesto | Carga de registro de ejemplo productivo. | Datos sintéticos en pruebas. | Decisión explícita para datos reales. | Pendiente. |
| CAT-03 / spec | Opciones ocultas o ausentes de respuesta válida se ocultan; conserva historial y reaparecen si activas. | Responsable del producto | Una respuesta válida incompleta puede ocultar temporalmente actividades. | Reconciliación aislada por propiedad y pruebas de error. | Decisión ya registrada; mantener el riesgo visible. | Resuelto. |
| INT-04 / spec | Falta de correspondencia de escritura no bloquea configuración ni asignación local. | Responsable del producto | No agregar estado de borrador ni escrituras por inferencia. | Diseño y configuración local. | Decisión ya registrada; autorización externa separada para escrituras futuras. | Resuelto. |

## Project Structure

### Documentation (this feature)

```text
specs/E04-rutas-y-asignaciones/RUT-01/  # ubicación activa conforme a convenciones
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/api.md
└── quickstart.md
```

`tasks.md` no se genera en esta fase.

### Source Code (repository root)

```text
../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Controllers/ActivitiesController.cs
../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/ActivityTypes/HubSpotPropertyClient.cs
../GMG-FM-BackEndHub_APP/backend/src/Hub.Api/Program.cs
../GMG-FM-BackEndHub_APP/backend/src/Hub.Business/Activities/
../GMG-FM-BackEndHub_APP/backend/src/Hub.Models/Activities/
../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Activities/
../GMG-FM-BackEndHub_APP/backend/src/Hub.Repositories/Persistence/HubDbContext.cs
../GMG-FM-BackEndHub_APP/backend/tests/Hub.UnitTests/Activities/
../GMG-FM-HubDatabase_DB/Migraciones/
../GMG-FM-HubDatabase_DB/<siguiente-script>-rut-01-actividades.sql
frontend/src/app/shared/activities/
frontend/src/shared/components/session-navigation/session-navigation.tsx
docs/insumos/reglas-negocio-y-decisiones-tecnicas.md
docs/insumos/modelo-datos-borrador.md
```

Las rutas nuevas y nombres de clases son propuestas. `Program.cs`, `HubDbContext.cs`, el adaptador HubSpot, navegación, contratos del tipo y esquema son puntos compartidos: acordar propiedad y orden antes de paralelizar. Añadir la página al submenú Administración visible solo para SuperAdmin y verificar ese mismo rol en el servidor. No usar `src/features` ni un proyecto Infrastructure.

## Coordinación de archivos compartidos

Una sola línea de trabajo controla por ahora `Program.cs`, `HubDbContext.cs`, el adaptador de HubSpot y `session-navigation.tsx`; los cambios se integran secuencialmente después de fijar el contrato. El frontend y el backend usan ramas locales `OH_RUT-01_Catalogo_actividades` desde sus respectivos `main`. La base de datos usa la rama RUT-01 e incluye la migración, el snapshot y el script idempotente 008.

Las guías instaladas de Next.js revisadas cubren rutas y páginas del App Router, límites de componentes de servidor/cliente y pruebas con Jest. Los componentes interactivos se delimitan con `use client`; el backend conserva claves y autorización. La documentación se escribe en español, el código usa identificadores en inglés y se aplican las convenciones de ruta de Spec Kit y los controles de la constitución.

## Diseño y secuencia

1. Integrar lista, sincronización y edición parcial; la evaluación de criterios y la habilitación de asignaciones quedan para sus historias correspondientes.
2. Acordar contratos de lista y reconciliación por tipo, sin acoplarlos a la sincronización privilegiada de TIP-01. Probar lectura y reconciliación con dobles; leer HubSpot fuera de transacciones y aplicar por tipo respuestas validadas cuando las dependencias y permisos estén resueltos.
3. Modelar actividades y configuración con control de concurrencia; coordinar identidad exacta, migración, snapshot y SQL idempotente entre repositorios. No producir esquema definitivo para datos no decididos.
4. Implementar consulta y reconciliación con autorización por operación; fallos, cambios del tipo remoto o respuestas malformadas conservan estado previo. Coordinar sincronizaciones por tipo entre instancias o descartar respuestas remotas obsoletas sin mantener transacciones abiertas durante la lectura. No registrar credenciales ni respuestas sensibles.
5. Con fuente de asignaciones y protocolo compartido disponibles, habilitar edición transaccional y versión para prevenir pérdida de cambios. Coordinar la instantánea de configuración histórica con la feature que efectúa la asignación.
6. Añadir navegación, listado, actualización y formulario accesibles con estados de error/vacío. Las clases exactas y validaciones de P-07 no se inventan.
7. Ejecutar pruebas, revisión de migración/script, validaciones con datos sintéticos y actualización de documentación. Los ensayos reales de SQL y HubSpot requieren autorización.

## Complexity Tracking

| Complejidad o excepción | Motivo | Alternativa | Aprobación / referencia |
|-------------------------|--------|-------------|-------------------------|
| Coordinación de edición y asignación | Evitar editar a la vez que se crea una asignación vigente. | Un `rowversion` aislado de actividad no detecta inserciones de asignaciones que no lo modifiquen. | FR-005–FR-006; protocolo implementado para las vías actuales, con validación SQL parcial en RUT-03. |
| Ubicación de artefactos | La configuración secuencial creó una carpeta que no seguía la convención del repositorio. | Mantenerla dejaría un gate constitucional sin resolver. | Carpeta y apuntador actualizados durante planificación; no se solicita excepción. |
