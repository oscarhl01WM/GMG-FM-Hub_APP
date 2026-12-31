# Validación de REP-01

Guía para ejecutar después de implementar; durante la planificación no se afirma que estas pruebas hayan pasado. Usar datos sintéticos y ambientes autorizados.

## Preparación

1. Tener repositorios frontend y backend hermanos y dependencias instaladas. Usar Node 24 y .NET 10 según el proyecto.
2. Configurar una base de datos de pruebas y las dependencias institucionales siguiendo los README existentes; no usar credenciales ni información real en ejemplos.
3. Preparar al menos 10 negocios en SoyCambio: activos e históricos, dos del mismo contacto, distintas coordinaciones incluidas homónimas, dos períodos y período vacío, con y sin ruta, rutas con unidades y resultados, fuente indisponible y registros no autorizados. Incluir una ruta asignada sin unidades como inconsistencia sintética.
4. Preparar cuentas de ambos roles, una sin acceso y escenarios de revocación y de guardia de sincronización indisponible. Mantener los bloqueos y la guardia habilitados.

## Comandos

En `../GMG-FM-BackEndHub_APP/backend/`:

```powershell
dotnet restore Hub.sln
dotnet build Hub.sln --no-restore -m:1
dotnet test Hub.sln
dotnet run --project src/Hub.Api
```

En `frontend/`:

```powershell
npm ci
npm run lint
npm run test
npm run build
npm run dev
```

Ejecutar pruebas focalizadas de nuevos servicios y pantalla durante desarrollo y la batería aplicable antes de entrega. Para bloqueos y concurrencia usar SQL Server de pruebas; un proveedor en memoria no demuestra aislamiento ni guardias.

## Recorrido y resultados esperados

1. Abrir Consultas → Avance de ruta. Ver una fila por negocio autorizado, incluidos negocios sin ruta, con información y avance coherentes con RUT-06. Confirmar que dos negocios del mismo contacto no se fusionan y que no hay operaciones de Estudiantes ni resultados individuales.
2. Aplicar período, ruta, coordinación y ambos estados por separado y combinados. Confirmar intersección antes de paginar, valor inicial Activo, histórico/todos, homónimos y 10/25/50; limpiar y navegar conforme a [interfaz](contracts/interfaz.md). Confirmar permisos también sobre opciones y totales.
3. Probar ausencia confirmada de ruta, 0 %, unidades inconsistentes, fuente indisponible y filtro de seguimiento o ruta indeterminado. Confirmar lista y total parciales, incluido vacío parcial, y que falla no se transforma en cero o ausencia.
4. Probar 202 inicial, 400, 401/403, 409 y 503; restablecimiento de referencias, advertencia de caché desactualizada y reintento según [contrato](contracts/reporte.md). Las respuestas antiguas no deben sobrescribir filtros nuevos.
5. Revocar acceso durante lectura y simular falla de guardia o evidencia: datos no autorizados nunca se revelan y los indicadores no se inventan. Verificar con pruebas de concurrencia que rutas y resultados se leen coherentemente y se preserva el orden de bloqueo.
6. Verificar teclado, foco, etiquetas, mensaje accesible de aproximación y texto además de color en móvil y escritorio. Validar que Estudiantes, REP-02 y REP-03 mantienen su comportamiento.
7. Medir con hasta 1.000 negocios sintéticos y condiciones documentadas: al menos 95 % de primeras páginas en menos de 5 s (SC-005). Documentar volumen, latencias, carga y contención; no desactivar permisos o guardias para alcanzar el objetivo. Evaluar usabilidad según SC-003 con participantes reales y datos ficticios.

Documentar evidencia, fallas, versiones y límites. Validación institucional con datos reales requiere las autorizaciones ya definidas en el proyecto.

## Evidencia de implementación

- La configuración y los repositorios existentes se reutilizan; el equipo backend es propietario de servicio y controlador, y frontend de pantalla y navegación.
- `StudentCacheReadScope.IndividualResults` exige contacto y período de permanencia para los estados admitidos y resuelve propietarios; la cobertura con datos reales requiere validación autorizada.
- `SqlRouteProgressSource` vuelve a validar sesión y permisos, usa transacción serializable y conserva guardia y evidencia; no se sustituyó su implementación.
- REP-01 se registra en la API y el menú con los mismos roles existentes; no se requiere ni existe configuración manual para habilitarla.
- Pendientes: pruebas de concurrencia con SQL Server, medición de SC-005 y conciliación de RUT06-D03 / PRO-16.

### Resultados locales

- Frontend: `npm run lint` y `npm run build` completaron; la batería completa reportó 90 suites y 608 pruebas aprobadas. Los escenarios nuevos de filtros se verificaron adicionalmente en ejecución focalizada.
- Backend: `dotnet test Hub.sln --no-restore --configuration Release -m:1` pasó 1.481 pruebas y omitió 38 que requieren condiciones adicionales, incluidas pruebas con SQL Server. Tras añadir pruebas HTTP se ejecutó la selección `StudentRouteProgress`: 43 aprobadas.
- La API que estaba ejecutándose mantenía bloqueados los binarios Debug; se usó Release sin detener el proceso. La API activa requiere reinicio para cargar el nuevo endpoint.
- No se ejecutó la medición de 1.000 negocios ni la validación de concurrencia con SQL Server; no se afirma validación con datos reales.

- Las pruebas focalizadas finales del backend incluyen control de acceso, revocación, referencias ligadas a otro actor, filtros y errores HTTP: 45 aprobadas. Las pruebas de privacidad se agregaron sin cambiar el contrato de autorización existente.
