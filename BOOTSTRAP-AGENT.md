<!-- AGENTE: Lee este archivo únicamente cuando el usuario inicialice una aplicación derivada a partir de esta plantilla (cuando existan marcadores `[...]`).
REGLA CRÍTICA: Nunca elimines `template-meta/` si estás trabajando en el repositorio maestro de la plantilla; solo elimínala durante la inicialización autorizada de una aplicación derivada. -->

# Protocolo de Inicialización para el Agente (Modo Solo Lectura Inicial)

Este repositorio es una **plantilla reutilizable (ODD Agentic V3.2)** que combina:
1. **Sistema nervioso ODD (Organic Driven Development):** flujo *inline* por defecto, divulgación progresiva vía [`AGENTS.md`](./AGENTS.md) + `.agents/skills/`, verificación determinista con huella de candidato (`scripts/verify.sh`), revisión 4R en zonas de alto riesgo y memoria versionada en `docs/codebase/`.
2. **Extensión multi-tenant (`src/shared/tenant-context/` + `.agents/skills/postgres-multitenant/`):** opcional, activada únicamente si el proyecto aísla datos de múltiples empresas o clientes con `tenant_id` y RLS.
3. **Núcleo de sistemas de agentes en producción (`.agents/skills/agent-system-core/`):** opcional, activado solo si el producto incluye agentes de IA cara al usuario dentro de `src/agents/`.

## Paso 1: Auditoría e inventario de marcadores (SIN EDITAR ARCHIVOS)

Antes de modificar cualquier archivo, busca los marcadores pendientes y presenta al usuario una lista compacta y única de preguntas para completarlos:

| Marcador | Qué significa | Ejemplo |
| :--- | :--- | :--- |
| `[NOMBRE DEL PROYECTO]` | Nombre oficial del sistema | `FleetOps Portal` |
| `[PREFIJO_PROYECTO]` | Prefijo corto en minúsculas para skills locales | `fms`, `mdn`, `erp` |
| `[ESCRIBIR PROYECTO]` | Descripción breve del propósito del proyecto | `Portal operativo de gestión de flotillas` |
| `[GESTOR_PAQUETES]` | Gestor de paquetes del proyecto | `npm`, `pnpm`, `bun` |
| `[STACK_ORM_O_DRIVER]` | Driver/ORM y herramienta de migraciones PostgreSQL | `Drizzle + pg`, `Prisma`, `pg + node-pg-migrate` |
| `[MODULO_1]`, `[MODULO_2]`, ... | Lista inicial de módulos de dominio del monolito modular | `acceso`, `flota`, `conductores`, `mantenimiento` |
| `[ES_MULTITENANT]` | ¿El proyecto aislará datos de múltiples empresas/clientes con `tenant_id` y RLS? | `Sí` / `No` |
| `[INCLUYE_AGENTES_IA]` | ¿El producto final tendrá agentes de IA en `src/agents/`? | `Sí` / `No` |

## Paso 2: Confirmación y configuración inicial (tras aprobación explícita del usuario)

Solo cuando el usuario responda y autorice:
1. Reemplaza los marcadores `[...]` en `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `README.md`, `docs/` y `.agents/skills/`. En el `package.json` de la **aplicación derivada**, registra ambas respuestas como booleanos obligatorios: `odd.capabilities.multiTenant` ← `[ES_MULTITENANT]` y `odd.capabilities.aiAgents` ← `[INCLUYE_AGENTES_IA]` (Sí = `true`, No = `false`). No uses cadenas ni deduzcas respuestas de las carpetas. Ejemplo para un portal interno con agentes:

   ```json
   { "odd": { "capabilities": { "multiTenant": false, "aiAgents": true } } }
   ```

2. Renombra `.agents/skills/project-delivery/` a `.agents/skills/[PREFIJO_PROYECTO]-delivery/`, actualiza **también el atributo `name:` de su frontmatter YAML** a `[PREFIJO_PROYECTO]-delivery`, y actualiza su ruta en `AGENTS.md` y enlaces internos.
3. **Bifurcación según `[ES_MULTITENANT]`:**
   - **Si `[ES_MULTITENANT]` es `Sí`:** conserva `src/shared/tenant-context/`, `docs/architecture/multi-tenancy.md`, `.agents/skills/postgres-multitenant/` y los 7 escenarios cross-tenant en `tests/postgres/` y `.agents/skills/testing-postgres/SKILL.md`.
   - **Si `[ES_MULTITENANT]` es `No` (single-tenant / portal interno):**
     1. Elimina `src/shared/tenant-context/` y `docs/architecture/multi-tenancy.md`.
     2. Conserva las reglas comunes de transacciones, migraciones y roles del ADR-001. El validador consulta `odd.capabilities.multiTenant`; **no edites el validador** para cambiar de modalidad.
     3. Elimina `.agents/skills/postgres-multitenant/` junto con su fila en `AGENTS.md` (manteniendo cero skills huérfanas y cero enlaces rotos).
     4. Simplifica `src/shared/db/README.md`, `docs/adr/001-stack-datos-y-migraciones.md`, `docs/codebase/mental-model.md`, `docs/codebase/repository-map.md`, `docs/codebase/learnings.md`, `src/modules/_template-module/README.md`, `.agents/skills/testing-postgres/SKILL.md` y `tests/postgres/README.md` a transacciones estándar de PostgreSQL y reglas reales de autorización (sin `tenant_id`, sin `set_config('app.current_tenant_id', ...)` ni matriz cross-tenant).
     5. Limpia las menciones residuales a multi-tenant/RLS en `README.md`, `docs/prd/problem-statement.md`, `docs/prd/prd.md`, `docs/architecture/modular-monolith.md`, `AGENTS.md`, `.agents/skills/modular-hexagonal/SKILL.md`, `.agents/skills/high-risk-4r-review/SKILL.md`, `.agents/skills/[PREFIJO_PROYECTO]-delivery/SKILL.md` y `.agents/skills/[PREFIJO_PROYECTO]-delivery/assets/pull-request-template.md` (y en `.agents/skills/agent-system-core/` si `[INCLUYE_AGENTES_IA]` es `Sí`).
4. **Agentes de IA:** Si `aiAgents=true`, conserva `src/agents/` y la skill `agent-system-core`. Define `test:evals` y casos reales en `src/agents/evals/`; el script debe fallar si no ejecuta casos. Si es `false`, elimina `src/agents/` y no declares `test:evals`; conserva la skill registrada o, con autorización, elimínala junto con su fila. En ambas bifurcaciones actualiza enlaces y registros de `AGENTS.md` para que no queden referencias rotas ni skills huérfanas.
5. **Limpieza de `template-meta/` (solo en aplicaciones derivadas):** Si estás inicializando una aplicación derivada (NO el repositorio maestro de la plantilla) y el usuario lo autoriza, elimina la carpeta `template-meta/`. Nunca elimines `template-meta/` del repositorio maestro.
6. Completa `docs/prd/problem-statement.md`, `docs/prd/prd.md`, `docs/architecture/modular-monolith.md`, `docs/adr/001-stack-datos-y-migraciones.md`, `docs/codebase/repository-map.md` y registra las capacidades observadas en `docs/codebase/harness-capabilities.md`.
7. Ajusta `PKG_MGR` en `scripts/verify.sh` al `[GESTOR_PAQUETES]` elegido y asegúrate de definir los scripts obligatorios en `package.json` (`typecheck`, `lint`, `arch:boundaries`, `arch:deadcode`, `test:unit`, `test:integration`, `test:postgres`, `build`, `test:e2e`).
8. Desde la raíz, ejecuta `node scripts/check-docs-integrity.mjs` para verificar capacidades, componentes, frontmatter, registro de skills, documentos y enlaces. Corrige inconsistencias antes de continuar. Nunca uses `--master` en una derivada, aunque conserve `template-meta/`.

## Paso 3: Línea base estable (Commit 0)

**NO crees commits sin autorización explícita.** Al finalizar el Paso 2, informa al usuario que la plantilla está personalizada y recuérdale establecer el **Commit 0**:

```bash
git init
git add .
git commit -m "chore: línea base inicial con arnés ODD V3.2"
```

**Propósito del Commit 0:** Establece una línea base estable (`HEAD`) a partir de la cual `REVIEW_BASE_SHA` (inicio de cada unidad), `CANDIDATE_HEAD_SHA` (HEAD actual), `CANDIDATE_FINGERPRINT`, los diffs por unidad, el *Resume Test* y el patrón *Ratchet* operan de forma determinista y auditable. Sin una línea base válida en Git, `scripts/verify.sh` rechazará emitir `FAST_PASS` o `FULL_PASS`.
