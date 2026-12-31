# Arquitectura del Hub

## Soluciones

El repositorio aloja dos aplicaciones independientes: `frontend/` (Next.js) y `../GMG-FM-BackEndHub_APP/backend/Hub.sln` (.NET 10). Cada lado tiene su gestor de dependencias y comandos. El frontend consume la API por HTTP y no referencia proyectos o modelos internos del backend.

La configuración de herramientas vive junto a la solución que la usa: `../GMG-FM-BackEndHub_APP/backend/global.json`, `../GMG-FM-BackEndHub_APP/backend/NuGet.Config` y `../GMG-FM-BackEndHub_APP/backend/Directory*.props` para .NET; `frontend/.node-version` y `frontend/.editorconfig` para el frontend. Ejecutar comandos dentro de `../GMG-FM-BackEndHub_APP/backend/` o `frontend/` hace que las herramientas detecten la configuración de esa solución. En la raíz se mantienen únicamente reglas aplicables a todo el repositorio, como `.gitignore` y `.gitattributes`.

## Backend

```text
Hub.Api → Hub.Business → Hub.Models
   └────→ Hub.Repositories → Hub.Business / Hub.Models
```

- **Api**: controladores, OpenAPI y composición del host. `Program.cs` registra directamente servicios y repositorios.
- **Business**: servicios, casos de uso, lógica de negocio, DTOs y contratos de repositorio.
- **Repositories**: implementaciones de repositorios y acceso a datos con Entity Framework Core. Este proyecto implementa los contratos definidos en Business.
- **Models**: modelos y entidades utilizados por el Hub, sin dependencias hacia las demás capas.

La API registra `HubDbContext` con Entity Framework Core y el proveedor SQL Server. La cadena `ConnectionStrings:Hub` se configura por ambiente. Las migraciones y sus scripts SQL se mantienen en `../GMG-FM-HubDatabase_DB/`; las conexiones reales y el despliegue requieren validación institucional. El modelo evoluciona por funcionalidad conforme a las decisiones aprobadas.

La restauración de `Gmg.Common.Core` 1.1.6 reportó dependencias transitivas antiguas con avisos de vulnerabilidad. `../GMG-FM-BackEndHub_APP/backend/Directory.Packages.props` fija versiones de reemplazo con parches de seguridad para esas transitivas y para OpenAPI. NuGet Audit debe seguir activo; si vuelve a informar vulnerabilidades, coordinar actualización o mitigación con TI antes de producción.

La auditoría npm actual reporta 18 hallazgos moderados en dependencias de desarrollo, asociados al árbol de Jest (`glob`/`minimatch`). El arreglo automático requiere forzar una versión de Jest que no coincide con `jest-environment-jsdom`; no se fuerza esa actualización. Mantener el hallazgo visible y revisar versiones compatibles antes de usar datos o recursos sensibles en el entorno de desarrollo.

## Frontend

`src/app` contiene el App Router, layouts y páginas organizadas por ruta. El frontend no usa `src/features`; `src/shared` se reserva para UI, configuración y funciones HTTP realmente comunes. `src/styles/tokens.css` es una copia de `docs/insumos/sistema-visual-hub/tokens-hub.css` para que Next.js pueda compilarla dentro de la raíz del frontend; sincronizar ambos archivos cuando cambien los tokens. No importar `prototipo-v3-original.css` como hoja global.

Los tipos del frontend describen el contrato HTTP y no se acoplan a entidades del backend. El cliente HTTP compartido configura la URL de la API y envía las credenciales de sesión; cada funcionalidad trata las respuestas y errores de su contrato.

## Decisiones confirmadas y diferidas

- Confirmados: React/Next.js, .NET 10, arquitectura backend Api/Business/Repositories/Models, Entity Framework Core con SQL Server, acceso propio por correo y contraseña sin restricción de dominio, `Gmg.Common.Core` 1.1.6 compatible con .NET 10.
- Para una etapa posterior: Application Insights, Docker y despliegue.
- Pendientes: validación institucional de conexiones y despliegue, decisiones de negocio anotadas en los insumos, configuración de recuperación de contraseña, validación de la integración con HubSpot por ambiente y tratamiento de datos para cualquier uso de IA.

## Contratos y trabajo paralelo

Cada funcionalidad define su contrato HTTP, autorización por acción/registro, errores y cambios de datos en su plan antes de separar tareas frontend/backend. Las carpetas de especificación `specs/<id>-<nombre>/` no obligan a organizar el código frontend por features. Los contratos compartidos, archivos globales de configuración y cambios de esquema necesitan coordinación y revisión cruzada.

