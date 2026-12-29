<!-- AGENTE: Índice raíz de control (plano operativo ODD).
REGLA CRÍTICA: Mantén este archivo por debajo de 150 líneas (~4 KB).
NO agregues tutoriales ni documentación extensa aquí; el detalle vive en `.agents/skills/` y `docs/`.
Al inicializar un proyecto derivado, lee `BOOTSTRAP-AGENT.md` en modo solo lectura y reemplaza los marcadores `[...]`. -->

# [NOMBRE DEL PROYECTO] · Sistema Operativo ODD

Maestro: `node scripts/check-docs-integrity.mjs --master` (solo integridad documental, sin certificar la aplicación).
Aplicación derivada: `[GESTOR_PAQUETES] run dev` · `[GESTOR_PAQUETES] run build` · `bash scripts/verify.sh --fast` · `bash scripts/verify.sh`

Lee cada `SKILL.md` aplicable **antes** de escribir código. Toda skill presente en `.agents/skills/` debe estar registrada aquí, incluso si es opcional. Prefijo `[PREFIJO_PROYECTO]-*`: local; resto: portable.

| Skill | Disparador (Trigger) | Ruta |
| :--- | :--- | :--- |
| `odd-orchestration` | Delegación (`Explorer`/`Worker`/`Verifier`), superficies de edición o handoffs entre IDEs | `.agents/skills/odd-orchestration/SKILL.md` |
| `modular-hexagonal` | Módulos, dominio, puertos, adaptadores, SQL o importaciones | `.agents/skills/modular-hexagonal/SKILL.md` |
| `postgres-multitenant` | *(Opcional — si el sistema atiende múltiples empresas/clientes)* Esquemas SQL, migraciones, índices, `tenant_id` o políticas RLS | `.agents/skills/postgres-multitenant/SKILL.md` |
| `testing-postgres` | Repositorios, transacciones, Testcontainers *(y aislamiento cross-tenant si es multi-tenant)* | `.agents/skills/testing-postgres/SKILL.md` |
| `work-unit-commits` | Commits atómicos o división de cambios en PRs pequeños/encadenados | `.agents/skills/work-unit-commits/SKILL.md` |
| `high-risk-4r-review` | Solo cambios de alto riesgo (lista abajo); ejecutar en contexto limpio | `.agents/skills/high-risk-4r-review/SKILL.md` |
| `agent-system-core` | *(Opcional)* Agentes de IA en producción (`src/agents/`): grafos, tools, memoria, evals | `.agents/skills/agent-system-core/SKILL.md` |
| `[PREFIJO_PROYECTO]-delivery` | CI, verificación, PRs, releases o convenciones específicas del repo | `.agents/skills/project-delivery/SKILL.md` |

## 1. Flujo ODD, Continuidad y Delegación
- **Idioma y solo lectura:** Responde en español. Consultas, auditorías y propuestas son de solo lectura; no edites archivos sin autorización explícita.
- **Inline por defecto (*Resume Test*):** Si la tarea cabe en contexto, tiene riesgo acotado y se retoma leyendo solo la petición + `git diff`, ejecútala *inline* sin documentos intermedios ni subagentes. El número de archivos no convierte una tarea en grande.
- **Spec por referencia:** Solo si falla el *Resume Test* crea `docs/tasks/<id>.md` siguiendo [`docs/tasks/README.md`](./docs/tasks/README.md) con los requisitos **verbatim** e IDs estables (`S1..Sn`, `T1..Tn`, `D1..Dn`). Nunca parafrasees specs en handoffs.
- **Delegación justificada:** Delega solo por (1) exploración > 5 lecturas (`Explorer`), (2) ≥ 2 unidades independientes con superficies disjuntas (`Worker`, entregando código + pruebas + docs juntos), (3) relevo de contexto, o (4) verificación/4R independiente (`Verifier`). Usa siempre `odd-orchestration` y consulta [`docs/codebase/harness-capabilities.md`](./docs/codebase/harness-capabilities.md) para degradación controlada.

## 2. Verificación, Protección de Compuertas y Alto Riesgo
- **Niveles de guardrails:** Las reglas en Markdown son **declarativas** (orientan); `scripts/verify.sh` y los diffs son **detectivos**; los permisos del IDE y CI protegido son **preventivos**. No presentes una regla declarativa como garantía preventiva.
- **Test-first por defecto:** 1 test RED por cada regla nueva + 1 test de regresión por conducta tocada. Prioriza PostgreSQL real sobre mocks en persistencia.
- **Anti-trampa en compuertas (prohibido sin autorización explícita):** No modifiques `scripts/verify.sh`, `scripts/check-docs-integrity.mjs`, scripts de calidad ni `odd.capabilities` en `package.json`, `.dependency-cruiser.cjs`, `knip.json`, configuraciones de runners (Vitest/Playwright/ESLint/TS), umbrales de cobertura, exclusiones ni workflows de CI; ni añadas `.skip` o debilites tests existentes. Todo cambio en compuertas es **High-Risk**.
- **Límite de bucle:** Si `scripts/verify.sh` falla **2 veces seguidas** por la misma causa, detén el ciclo y escala a `Needs your decision` con el diagnóstico crudo.
- **Zonas High-Risk (disparan `high-risk-4r-review` independiente):** migraciones SQL, esquema, auth/RBAC/sesiones, *(RLS/`tenant_id` si es multi-tenant)*, secretos, contratos públicos entre módulos, compuertas de calidad, concurrencia, efectos externos (pagos/webhooks/APIs/ERPs), `src/agents/tools/write/` o falta de cobertura. Máximo 1 ronda de corrección seguida de **recheck independiente** sobre el nuevo candidato.
- **Seguridad y memoria:** Prohibido leer, imprimir o commitear `.env`, `.env.*` (excepto `.env.example` sin secretos), claves privadas o credenciales. Registra aprendizajes en [`docs/codebase/learnings.md`](./docs/codebase/learnings.md) con procedencia (`confirmado` vs. `hipótesis`). Patrón *Ratchet*: cero deuda nueva.

## 3. Estados (`FAST_PASS` / `FULL_PASS` ≠ `Ready`) y Decisiones
- `REVIEW_BASE_SHA`: inicio fijo de la unidad. Revisa `git diff "$REVIEW_BASE_SHA"` (commits y cambios locales), el índice por separado y los nuevos no ignorados (`git ls-files --others --exclude-standard`).
- `CANDIDATE_HEAD_SHA`: HEAD actual. `CANDIDATE_FINGERPRINT`: huella de ese HEAD, diffs staged/unstaged y archivos nuevos no ignorados. `bash scripts/verify.sh --fingerprint-only` solo identifica; no certifica.
- `FAST_PASS` sirve para iterar; `FULL_PASS` exige verificación completa. Conserva ambos y el JSON 4R fuera del candidato: terminal, PR, artefacto CI o `.odd-evidence/` ignorada. En tareas solo especificación literal, unidades, decisiones, estado y reanudación.
- **Ready** exige los cuatro criterios juntos: (1) cumplimiento de requerimientos aplicables, (2) `FULL_PASS` vigente, (3) evidencia asociada al `CANDIDATE_FINGERPRINT` actual sin mutaciones posteriores, y (4) revisión 4R aprobada sobre ese mismo candidato si aplica por riesgo. **Ready nunca autoriza automáticamente commit, push, PR, release ni deploy.**
- **Needs your decision:** Haz **una sola pregunta enfocada** únicamente si cambia alcance, impacto irreversible, seguridad/permisos, compuertas, costos/efectos externos, riesgo residual o entrega.
