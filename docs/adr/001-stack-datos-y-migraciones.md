<!-- AGENTE: Completa este ADR junto con el usuario ANTES de implementar el primer repositorio PostgreSQL o la infraestructura de Testcontainers. -->

# ADR-001: Stack de PostgreSQL y estrategia de migraciones

- **Fecha:** [YYYY-MM-DD]
- **Estado:** Propuesto (pendiente de decisión humana)
- **Módulos afectados:** Global (`src/shared/db/`, `src/modules/*/infrastructure/`, `tests/postgres/`)

## Contexto
[NOMBRE DEL PROYECTO] necesita acceso tipado a PostgreSQL, transacciones explícitas y migraciones compatibles con versiones de la aplicación que conviven durante el despliegue.

## Decisión
- **Driver / ORM seleccionado:** `[STACK_ORM_O_DRIVER]` *(ej. `drizzle-orm` + `pg`, o `pg` + SQL tipado, o `prisma`)*
- **Herramienta de migraciones:** `[ESCRIBIR_HERRAMIENTA_MIGRACIONES]`
- **Transacciones:** agrupa las escrituras que deben ser atómicas en una transacción explícita sobre la misma conexión. Confirma al terminar o revierte ante un error.
- **Solo con multi-tenancy:** usa [`withTenantTransaction(fn)`](../../src/shared/db/README.md) con `requireTenantId()` del contexto verificado. Después de `BEGIN`, ejecuta `SELECT set_config('app.current_tenant_id', $1, true)` antes de `fn(tx)`. Sin contexto, falla de forma cerrada.
- **Política de migraciones:** Solo SQL versionado en repositorio, revisado por `high-risk-4r-review`, siguiendo patrón *expand-and-contract* para cambios incompatibles.
- **Rol de aplicación vs. rol de migración:**
  - Migraciones corren con rol propietario (`migrator`).
  - La aplicación y sus pruebas corren con rol restringido (`app_user`, sin `SUPERUSER` ni `BYPASSRLS`).

### Migraciones seguras en toda aplicación
1. **Expandir:** introduce cambios compatibles (por ejemplo, una columna nullable), doble escritura si hace falta y carga de datos por lotes.
2. **Contraer:** verifica los datos y valida las restricciones antes de endurecerlas. Retira la estructura anterior en otro despliegue, después de retirar todos sus consumidores. No ejecutes `DROP TABLE`, `DROP COLUMN` ni cambios de tipo incompatibles en un solo paso sin decisión humana explícita.
3. **Bloqueos:** fija un `lock_timeout` finito por operación y entorno antes del DDL. Usa alcance local en migraciones transaccionales o una sesión dedicada para pasos no transaccionales. Si vence, investiga el bloqueo antes de reintentar.
4. **Índices grandes:** prefiere `CREATE INDEX CONCURRENTLY` cuando sea compatible. Ejecútalo **fuera de un bloque de transacción**; desactiva la envoltura transaccional solo para ese paso. Tras un fallo comprueba si quedó un índice `INVALID` y planifica su eliminación y recreación o reconstrucción antes de continuar.

## Alternativas consideradas
- [Alternativa 1]
- [Alternativa 2]

## Consecuencias
- Permite montar la suite `tests/postgres/` con Testcontainers sobre la infraestructura definitiva sin retrabajo.
- Las fases adicionales y la doble escritura aumentan temporalmente el costo de almacenamiento y coordinación. Un límite de espera puede interrumpir una migración; los índices concurrentes requieren más trabajo y una recuperación independiente del rollback.
