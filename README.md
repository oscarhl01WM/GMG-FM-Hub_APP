# GMG-FM-Hub_APP

Aplicación web y documentación del Hub de Fundación Monge. `frontend/` contiene la aplicación Next.js, `docs/` los insumos y la arquitectura, `specs/` las especificaciones por funcionalidad y `.specify/` la constitución y los flujos del proyecto. `.agents/` contiene las habilidades del proyecto.

Para trabajar con la API y la base de datos, coloca los repositorios `GMG-FM-Hub_APP`, `GMG-FM-BackEndHub_APP` y `GMG-FM-HubDatabase_DB` como carpetas hermanas. Las rutas entre repositorios citadas en la documentación se expresan desde esta raíz, salvo los enlaces relativos a cada documento.

Spec Kit se ejecuta desde la raíz de `GMG-FM-Hub_APP`, donde están `.specify/` y `specs/`. Sus scripts requieren Bash (por ejemplo, Git Bash); al iniciarlo desde otra carpeta se puede definir `SPECIFY_INIT_DIR` con la ruta absoluta de este repositorio.

Con Node.js 24, npm 11 y OpenSSL, desde `frontend/` ejecuta `npm ci` y `npm run dev`. El servidor usa `https://localhost:3000`; la API local usa `https://localhost:7200`. La configuración de ejemplo está en `frontend/.env.example`. Para comprobaciones, desde `frontend/` ejecuta `npm run lint`, `npm run test` y `npm run build`.

La aplicación consume la API por HTTP. Consulta `.specify/memory/constitution.md`, `docs/insumos/` y `specs/` para las reglas y decisiones vigentes. La configuración local y los certificados copiados son propios del entorno y requieren gestión segura antes de publicar el repositorio.


RUT-04 permite añadir actividades desde la ficha (`/shared/students/[id]/assign-activities`) o desde «Asignar estudiantes» (`/shared/assign-students/activities`). Reutiliza la creación de actividades de rutas y conserva asignaciones e historial: con ruta sin vínculo muestra «Complementaria»; sin ruta, «Sin ruta · directa». La selección y la revisión solo duran en la pantalla. Tras error o interrupción, consultar las fichas y hacer una selección/revisión nueva. No requiere una migración propia. Alcance, pruebas y límite de revisión visual en [verificación RUT-04](specs/E04-rutas-y-asignaciones/RUT-04/verificacion.md).
