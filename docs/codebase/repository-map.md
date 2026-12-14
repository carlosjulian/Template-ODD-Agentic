<!-- AGENTE: Índice de descubribilidad. Lee este mapa ANTES de lanzar búsquedas amplias en el repositorio. Actualízalo cuando se creen carpetas o módulos nuevos. -->

# Mapa del Repositorio — [NOMBRE DEL PROYECTO]

| Ruta | Qué vive aquí | Regla clave |
| :--- | :--- | :--- |
| [`AGENTS.md`](../../AGENTS.md) | Índice raíz ODD y tabla de triggers | Máximo 150 líneas |
| `.agents/skills/` | Skills portables y locales (`SKILL.md` con frontmatter YAML) | Todas registradas en `AGENTS.md` |
| [`docs/prd/`](../prd/problem-statement.md) | Problem Statement y PRD | Fuente de negocio (no parafrasear) |
| [`docs/architecture/`](../architecture/modular-monolith.md) | Monolito modular *(y multi-tenancy opcional)* | Fronteras del sistema |
| [`docs/adr/`](../adr/000-template.md) | Decisiones técnicas duraderas | El *por qué* de cada elección |
| [`docs/codebase/learnings.md`](./learnings.md) | Restricciones reales y bugs resueltos | Entradas breves con procedencia |
| [`docs/codebase/harness-capabilities.md`](./harness-capabilities.md) | Capacidades reales de Codex, Claude y Antigravity | Degradación controlada sin suposiciones |
| [`docs/tasks/README.md`](../tasks/README.md) | Tareas grandes que no pasan el *Resume Test* | Vacía por defecto |
| `scripts/verify.sh` | Puerta determinista (`FAST_PASS` / `FULL_PASS` + huella) | Compuerta High-Risk (requiere permiso) |
| `scripts/check-docs-integrity.mjs` | Validador de `AGENTS.md`, frontmatter, huérfanas y enlaces | Corre en `--fast` y `--full` |
| `src/app/` | Páginas, layouts, Route Handlers, Server Actions | Prohibido SQL directo |
| `src/shared/tenant-context/` | *(Opcional — si el sistema atiende múltiples empresas/clientes)* `AsyncLocalStorage` de `tenant_id` | Fail-closed si falta contexto |
| `src/shared/db/` | Pool PostgreSQL + transacciones explícitas *(y `set_config(..., true)` si usa RLS)* | Rol de mínimo privilegio |
| `src/modules/<m>/` | `domain/`, `application/`, `infrastructure/`, `index.ts` | Solo exportar por `index.ts` |
| `src/agents/` | *(Opcional)* Grafos, tools, memoria 4 capas, evals | Requiere skill `agent-system-core` |
| `tests/postgres/` | Pruebas reales en Testcontainers *(y matriz cross-tenant opcional)* | Nunca mockear reglas en BD |
