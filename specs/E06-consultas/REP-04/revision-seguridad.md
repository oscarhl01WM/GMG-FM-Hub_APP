# Revisión de seguridad propuesta: REP-04

**Estado:** preparado para revisión; no aprobado por seguridad. La exportación continúa deshabilitada.

**Decisión funcional:** los datos, asociaciones y permisos pueden cambiar durante una consulta o exportación; se aceptan lecturas confirmadas con bloqueos breves, sin bloqueos globales y sin cambios de configuración de SQL Server. Esto no sustituye las autorizaciones habituales ni elimina la auditoría de denegaciones.

## Controles existentes identificados

1. Los controladores limitan los roles a SuperAdmin y Coordinación. `ReportAuthorization.AuthorizeAsync` verifica la cuenta y llama a autorización en lote para los negocios. `BusinessAuthorizationService` permite actualmente la acción de lectura a ambos roles admitidos; esa regla es específica de lectura y no debe extrapolarse a mutaciones ni a campos adicionales sin validar.
2. `BusinessAuthorizationService.AuthorizeAsync` y la autorización por lote registran denegaciones. `SecurityEventRepository` usa el mismo `HubDbContext`, por lo que un evento escrito en una transacción que luego se revierta puede perderse.
3. `ReportExportService` valida un catálogo permitido por actor antes de proyectar, comprueba que los negocios usados pertenezcan al conjunto autorizado y llama a `ReportExportAuthorization.RevalidateAsync` después de crear el libro. Este valida sesión, filas y columnas; si falla, el servicio borra los bytes. No se debe sustituir por autorización indiscriminada de todo el catálogo.
4. `SqlRouteProgressSource` utiliza una transacción serializable, bloqueos de actor y estudiante y guardias de sincronización. `StudentActivityResultsValuesSource` y `SyncEvidenceReader` toman la guardia de capacidad compartida y bloqueos por barrera de envío. No basta con quitar sus pistas de bloqueo: también impiden interpretar como ausencia una evidencia no disponible o temporalmente protegida.
5. `ActivityTrackingReportQuery` se modificó para lecturas confirmadas ordinarias sin transacción serializable global. Esto no acredita que las otras fuentes carezcan de bloqueos amplios.

## Diseño para evaluación

- Resolver sesión y permisos de acción antes de consultar perfiles; validar los IDs de columnas mediante un proveedor de permisos por actor y catálogo cerrado. Los atributos adicionales solo se habilitan después de validar su alcance por perfil.
- Obtener candidatos mediante lecturas confirmadas ordinarias y aplicar la autorización existente para cada negocio antes de leer sus datos. Las consultas y fuentes de reportes no deben abrir una transacción que abarque el directorio completo ni adquirir bloqueos globales de estudiantes. Los accesos internos deben poder producir las denegaciones auditadas por el mismo camino que las consultas existentes; una falla de auditoría no se interpreta como autorización.
- Mantener una lista interna de todos los negocios que contribuyen al archivo, incluidos los que participan en agregados; no añadir esos identificadores al libro de REP-02. Antes de entregar el archivo, conservar la validación de sesión, filas y columnas de `ReportExportAuthorization` y descartar el binario si falla. `ReportPage` agregado actualmente no expone esa procedencia; debe añadirse al resultado interno, no al contrato público.
- Revisar por separado la lectura de evidencia para REP-01 y REP-03. La alternativa debe demostrar que conserva las comprobaciones de capacidad, confirmación y protección temporal sin retener un bloqueo global durante todo el reporte. Hasta demostrarlo, no sustituir `SyncEvidenceReader` ni reutilizar una variante sin guardias. Conservar sin cambios el comportamiento de los escritores y de otros consumidores.
- Preservar auditoría durable de denegaciones, también ante cancelación, error de consulta o falla de generación. Si se usan transacciones breves para una guardia individual, documentar alcance, duración y orden frente a los escritores; la lectura agregada o la escritura del XLSX no deben quedar dentro de ellas.
- Aceptar expresamente el límite funcional: sin una instantánea global, las filas pueden reflejar momentos distintos. La revalidación es una comprobación en un instante, no una garantía de que no habrá un cambio después de ella. No usar `READ UNCOMMITTED` ni depender de habilitar SNAPSHOT.

## Evidencia necesaria antes de habilitar

- Pruebas de cuenta inactiva, sesión inválida, rol no admitido, fila y columna denegadas; confirmar que el dato no se consulta ni se descarga y que la denegación queda registrada. Repetir con revalidación fallida, cancelación y error de auditoría.
- Pruebas con permisos o asociaciones modificados entre lecturas, verificando que la conducta corresponde al alcance aceptado y que no se filtran datos que no pasen la comprobación de acceso.
- Probar por separado evidencia ausente, confirmada, temporalmente protegida y no disponible, además de cambios concurrentes de capacidad/envío. El resultado ambiguo debe permanecer no disponible; una excepción no debe generar un archivo exitoso.
- En SQL sintético autorizado, medir con dos sesiones que una lectura no retenga bloqueos globales ni impida una escritura no relacionada durante la preparación y generación; documentar también el efecto sobre la guardia de sincronización. No modificar estado global en `HubFM` durante estas pruebas.
- Verificar 27 filas en las tres consultas, columnas visibles, filtros, datos parciales fuera de página y permisos de REP-02. No habilitar campos adicionales sin validar REP04-D01.

## Decisión solicitada al revisor

Confirmar si el diseño propuesto preserva autorización y auditoría, y acordar la alternativa de lectura de evidencia que cumple la restricción de bloqueo. Ninguna aprobación está registrada en este documento.
