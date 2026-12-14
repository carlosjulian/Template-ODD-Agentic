<!-- AGENTE: Implementa aquí el pool de PostgreSQL y el wrapper transaccional con RLS tras aprobar `docs/adr/001-stack-datos-y-migraciones.md`. -->

# Capa de Base de Datos (`src/shared/db/`)

## Contrato mínimo requerido
- `withTenantTransaction<T>(fn: (tx) => Promise<T>): Promise<T>`
  1. Obtiene `tenantId = requireTenantId()` (falla si no existe).
  2. Abre transacción (`BEGIN`).
  3. Ejecuta `SELECT set_config('app.current_tenant_id', $1, true)` (equivalente parametrizado de `SET LOCAL`).
  4. Ejecuta `fn(tx)` y hace `COMMIT` o `ROLLBACK` en caso de error.
- La conexión de aplicación debe usar un rol PostgreSQL sin `SUPERUSER` ni `BYPASSRLS`.
