<!-- AGENTE: Completa este ADR junto con el usuario ANTES de implementar el primer repositorio PostgreSQL o la infraestructura de Testcontainers. -->

# ADR-001: Stack de PostgreSQL y estrategia de migraciones

- **Fecha:** [YYYY-MM-DD]
- **Estado:** Propuesto (pendiente de decisión humana)
- **Módulos afectados:** Global (`src/shared/db/`, `src/modules/*/infrastructure/`, `tests/postgres/`)

## Contexto
[NOMBRE DEL PROYECTO] necesita acceso tipado a PostgreSQL con soporte completo para transacciones explícitas, `SELECT set_config('app.current_tenant_id', $1, true)`, políticas RLS fail-closed y migraciones sin tiempo de inactividad (*expand-and-contract*).

## Decisión
- **Driver / ORM seleccionado:** `[STACK_ORM_O_DRIVER]` *(ej. `drizzle-orm` + `pg`, o `pg` + SQL tipado, o `prisma`)*
- **Herramienta de migraciones:** `[ESCRIBIR_HERRAMIENTA_MIGRACIONES]`
- **Política de migraciones:** Solo SQL versionado en repositorio, revisado por `high-risk-4r-review`, siguiendo patrón *expand-and-contract* para cambios incompatibles.
- **Rol de aplicación vs. rol de migración:**
  - Migraciones corren con rol propietario (`migrator`).
  - La aplicación y pruebas RLS corren con rol restringido (`app_user`, sin `BYPASSRLS`).

## Alternativas consideradas
- [Alternativa 1]
- [Alternativa 2]

## Consecuencias
- Permite montar la suite `tests/postgres/` con Testcontainers sobre la infraestructura definitiva sin retrabajo.
