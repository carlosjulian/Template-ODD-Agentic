<!-- AGENTE: Reemplaza `[NOMBRE DEL PROYECTO]`, `[ESCRIBIR PROYECTO]` y `[GESTOR_PAQUETES]` durante la inicialización. Mantén este README orientado a desarrolladores humanos. -->

# [NOMBRE DEL PROYECTO]

> **[ESCRIBIR PROYECTO]:** Descripción breve en 1-2 líneas del sistema, a quién sirve y qué problema de negocio resuelve.

## Arquitectura y principios

Este proyecto está estructurado como un **Monolito Modular con Arquitectura Hexagonal** sobre PostgreSQL *(con aislamiento **Multi-Tenant** opcional mediante `Row-Level Security` + contexto implícito si atiende múltiples empresas/clientes)*, operado bajo el flujo ligero y verificable **ODD (Organic Driven Development)**.

- **Stack base:** Next.js (App Router) · Node.js · TypeScript estricto · PostgreSQL · `[STACK_ORM_O_DRIVER]`
- **Gobernanza de agentes:** [`AGENTS.md`](./AGENTS.md) (fuente canónica) + punteros delgados [`CLAUDE.md`](./CLAUDE.md) y [`GEMINI.md`](./GEMINI.md) + `.agents/skills/` (carga bajo demanda)
- **Puerta de calidad de la aplicación:** `bash scripts/verify.sh` (`--fast` produce `FAST_PASS`; completo produce `FULL_PASS`)

## Qué verificar en cada repositorio

| Contexto | Comprobación desde la raíz |
| :--- | :--- |
| Plantilla maestra (sin `package.json`) | `node scripts/check-docs-integrity.mjs --master` exige las dos extensiones, documentos, enlaces y skills. No ejecuta pruebas ni emite `FAST_PASS` o `FULL_PASS`. Valida los cambios funcionales en una derivada desechable. |
| Aplicación derivada | `node scripts/check-docs-integrity.mjs` comprueba también las capacidades de producto. Ejecuta `bash scripts/verify.sh --fast` para iterar y `bash scripts/verify.sh` para la verificación completa. |

En la derivada, `package.json` declara dos booleanos obligatorios en `odd.capabilities`: `multiTenant` controla el aislamiento y `aiAgents` exige evaluaciones de IA si está activo. Su ausencia o incoherencia bloquea la validación; no convierte la aplicación en plantilla. Consulta el [protocolo de inicialización](./BOOTSTRAP-AGENT.md).

La verificación completa exige Docker operativo y PostgreSQL real incluso sin multi-tenancy. Con IA requiere además `test:evals` y casos en `src/agents/evals/`; la verificación rápida comprueba la configuración pero no ejecuta las evaluaciones.

## Tres niveles de guardrails (sin falsa seguridad)

| Nivel | Mecanismo en este repositorio | Qué garantiza realmente |
| :--- | :--- | :--- |
| **Declarativo** | `AGENTS.md` y `.agents/skills/*/SKILL.md` | Orienta al agente; **no** constituye garantía preventiva por sí solo. |
| **Detectivo** | `scripts/verify.sh`, `CANDIDATE_FINGERPRINT`, `check-docs-integrity.mjs`, diffs y pruebas | Detecta incumplimientos, mutaciones persistentes y regresiones. |
| **Preventivo** | Permisos/sandbox del IDE corporativo, CI protegido y roles PostgreSQL de mínimo privilegio *(sin `BYPASSRLS` cuando usa RLS)* | Impide técnicamente operaciones prohibidas. |

## `FAST_PASS` y `FULL_PASS` frente a `Ready`

- **`FAST_PASS` (`bash scripts/verify.sh --fast`):** Validación rápida para iteración local. No equivale a `FULL_PASS` ni a `Ready`.
- **`FULL_PASS` (`bash scripts/verify.sh`):** Certifica las verificaciones completas asociadas a `CANDIDATE_HEAD_SHA` y `CANDIDATE_FINGERPRINT` exactos. **No equivale automáticamente a `Ready`.**
- **`Ready`:** Requiere cumplimiento de los requerimientos aplicables, `FULL_PASS` vigente sobre el candidato actual, revisión 4R independiente sobre ese mismo candidato cuando corresponda por riesgo, y **nunca autoriza automáticamente commit, push, PR, release ni despliegue**.
- **Límite explícito de `CANDIDATE_FINGERPRINT`:** Compara el candidato al inicio y al final de `scripts/verify.sh` (incluyendo `HEAD`, cambios *staged*/*unstaged*, eliminaciones, binarios y archivos nuevos no ignorados). No es un sandbox y no garantiza detectar una modificación transitoria que ocurra y se revierta completamente a mitad de ejecución.

### Revisar sin invalidar la evidencia

- `REVIEW_BASE_SHA` es el commit de inicio de la unidad. Fíjalo antes del trabajo, no lo recalcules a partir del último commit. Revisa `git diff "$REVIEW_BASE_SHA"` (commits y cambios locales), `git diff --cached`, `git diff` y los nuevos no ignorados de `git ls-files --others --exclude-standard`. Un diff agregado puede ocultar cambios compensados.
- `CANDIDATE_HEAD_SHA` es el HEAD actual (`git rev-parse --verify HEAD`); `CANDIDATE_FINGERPRINT` identifica ese HEAD más ambos diffs locales y los nuevos no ignorados. La base de revisión no entra en la huella. Si se proporciona `REVIEW_BASE_SHA` en el entorno, el script valida y muestra el SHA completo del commit; no lo infiere.
- Comprueba HEAD y huella al abrir y cerrar la revisión con `bash scripts/verify.sh --fingerprint-only`. No ejecuta pruebas ni emite aprobaciones. El índice con `assume-unchanged` o `skip-worktree` y las rutas sensibles en HEAD, índice o nuevos no ignorados bloquean el cálculo.
- Conserva `FAST_PASS`, `FULL_PASS` y el JSON 4R con sus tres identificadores en terminal, descripción de PR, artefactos de CI o `.odd-evidence/` local ignorada. En `docs/tasks/<id>.md` solo van especificación literal, unidades, decisiones humanas, estado y reanudación. Actualízalos **antes** de verificar: toda edición posterior, incluso de estado, requiere evidencia nueva.

## Arranque rápido (si inicializas una aplicación derivada)

1. Abre tu agente en esta carpeta y dile:
   > *"Lee `BOOTSTRAP-AGENT.md` en modo solo lectura y ayúdame a inicializar este proyecto."*
2. Configura la lista de bloqueo nativa de tu IDE tomando como base [`.agents/security-deny-list.example.json`](./.agents/security-deny-list.example.json).
3. Completa la definición inicial en [`docs/prd/problem-statement.md`](./docs/prd/problem-statement.md), [`docs/prd/prd.md`](./docs/prd/prd.md), [`docs/architecture/modular-monolith.md`](./docs/architecture/modular-monolith.md) y [`docs/adr/001-stack-datos-y-migraciones.md`](./docs/adr/001-stack-datos-y-migraciones.md).
4. Establece el **Commit 0** (`chore: línea base inicial con arnés ODD V3.2`) para fijar una línea base estable (`HEAD`) antes de desarrollar el primer módulo.

## Comandos principales de la aplicación derivada

```bash
# Desarrollo local
[GESTOR_PAQUETES] run dev

# Verificación rápida durante iteración local (produce FAST_PASS)
bash scripts/verify.sh --fast

# Verificación completa obligatoria antes de revisión / Ready (produce FULL_PASS)
bash scripts/verify.sh

# Validar frontmatter de skills, ausencia de huérfanas, docs obligatorios y enlaces
node scripts/check-docs-integrity.mjs
```

## Mapa rápido del repositorio

| Ruta | Responsabilidad |
| :--- | :--- |
| [`AGENTS.md`](./AGENTS.md) | Índice operativo ODD, tabla de triggers y guardrails |
| [`docs/prd/`](./docs/prd/problem-statement.md) | Problem Statement y PRD de producto (fuente de negocio) |
| [`docs/architecture/`](./docs/architecture/modular-monolith.md) | Monolito modular *(y `multi-tenancy.md` opcional si atiende múltiples empresas/clientes)* |
| [`docs/adr/`](./docs/adr/000-template.md) | Decisiones técnicas duraderas (el *por qué*) |
| [`docs/codebase/`](./docs/codebase/repository-map.md) | Modelo mental, mapa, `learnings.md` con procedencia y `harness-capabilities.md` |
| [`docs/tasks/README.md`](./docs/tasks/README.md) | Carpeta vacía por defecto; solo cuando falla el *Resume Test* |
| `.agents/skills/` | Skills portables y locales con frontmatter YAML restringido |
| `scripts/verify.sh` | Puerta determinista (`FAST_PASS` / `FULL_PASS` + `CANDIDATE_FINGERPRINT`) |
| `src/modules/` | Dominios de negocio aislados con arquitectura hexagonal |
| `src/shared/` | Base de datos, utilidades transversales *(y `tenant-context/` opcional si atiende múltiples empresas/clientes)* |
| `src/agents/` | *(Opcional)* Sistemas de agentes de IA en producción |
| `tests/` | Pruebas unitarias, integración, PostgreSQL real *(y matriz cross-tenant opcional)* y E2E |
| `template-meta/` | *(Solo repositorio maestro de la plantilla; se elimina al inicializar una app derivada)* |
