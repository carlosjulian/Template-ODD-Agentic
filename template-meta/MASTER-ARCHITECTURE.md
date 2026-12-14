<!-- AGENTE: Documento exclusivo del REPOSITORIO MAESTRO de la plantilla (ODD Agentic V3.1).
Se elimina ÚNICAMENTE al inicializar una aplicación derivada con autorización del usuario; NUNCA se elimina del repositorio maestro. -->

# Master Architecture Specification — ODD Agentic Template V3.1 (Versión Ligera)

**Versión:** 1.1 (para V3.1) · **Audiencia:** Mantenedores de la plantilla (no es un protocolo operativo adicional para cada app).

## 1. Propósito y alcance
- **Qué resuelve:** Proveer una capa ligera, portable y verificable dentro de cada repositorio para dirigir agentes de programación en proyectos modulares sobre Next.js + Node + PostgreSQL, con extensiones opcionales para aislamiento multi-tenant (`src/shared/tenant-context/` + RLS, si el sistema atiende múltiples empresas/clientes) y sistemas de agentes en producción (`src/agents/`).
- **Qué NO resuelve:** No sustituye el IDE corporativo ni construye un runtime propio de orquestación, CLI de agentes, motor de grafos, telemetría escrita por el LLM ni RDD completo.

## 2. Restricciones corporativas
- Opera sobre los harnesses provistos por la empresa (**Codex**, **Claude**, **Antigravity**) sin instalar Gentle AI, Engram, servidores MCP adicionales, APIs/claves propias ni configuraciones globales obligatorias.
- Toda regla de ingeniería vive versionada dentro del repositorio.

## 3. Principios ODD
- **Inline por defecto:** Ejecutar en un solo hilo mientras el cambio pase el *Resume Test* (retomable desde petición + `git diff`).
- **Spec-by-reference:** Cuando falla el *Resume Test*, crear `docs/tasks/<id>.md` con requisitos literales (`S1..Sn`) e IDs de unidades (`T1..Tn`), sin parafrasear en handoffs.
- **Delegación justificada:** Solo por exploración > 5 lecturas, ≥ 2 unidades con superficies disjuntas, relevo de contexto o verificación/4R independiente.

## 4. Arquitectura mínima del repositorio
- **Raíz canónica:** `AGENTS.md` (≤ 150 líneas) + punteros delgados `CLAUDE.md` y `GEMINI.md` + `BOOTSTRAP-AGENT.md` + `README.md`.
- **Conocimiento bajo demanda:** `.agents/skills/*/SKILL.md` con frontmatter YAML restringido (`name` idéntico a la carpeta, `description` válida) y cero skills huérfanas.
- **Documentación y memoria:** `docs/prd/`, `docs/architecture/`, `docs/adr/`, `docs/codebase/` (`learnings.md` con procedencia `confirmado`/`hipótesis`, `harness-capabilities.md`) y `docs/tasks/` (vacía por defecto).
- **Verificación:** `scripts/verify.sh` y `scripts/check-docs-integrity.mjs`, más `.dependency-cruiser.cjs` y `knip.json`.

## 5. Autoridad humana y tres niveles de guardrails
- **Declarativo:** Markdown y skills (orientan; jamás se presentan como garantías preventivas).
- **Detectivo:** `scripts/verify.sh`, huella de candidato, linters, tests y diffs.
- **Preventivo:** Permisos del IDE corporativo, CI protegido y roles PostgreSQL de mínimo privilegio *(sin `BYPASSRLS` cuando aplica RLS)*.
- **Protección de compuertas:** Modificar `scripts/verify.sh`, scripts de calidad en `package.json`, configuraciones de runners, cobertura, exclusiones o CI es **High-Risk** y requiere autorización humana explícita.

## 6. Evidencia y calidad
- Distinguir siempre `FAST_PASS` y `FULL_PASS` de `Ready`. Guarda resultados y JSON 4R fuera del candidato (terminal, descripción del PR, artefacto CI o `.odd-evidence/` local ignorada). `docs/tasks/<id>.md` forma parte del candidato: solo especificación literal, unidades, decisiones humanas, estado y reanudación; actualizar antes de verificar.
- `REVIEW_BASE_SHA`: inicio fijo de la unidad. Revisar `git diff "$REVIEW_BASE_SHA"` (incluye commits previos), `git diff --cached`, `git diff` y `git ls-files --others --exclude-standard`.
- `CANDIDATE_HEAD_SHA`: HEAD actual. `CANDIDATE_FINGERPRINT`: ese HEAD más diffs staged/unstaged y nuevos no ignorados. `bash scripts/verify.sh --fingerprint-only` comprueba identidad, no pruebas. Rechazar índices con `assume-unchanged`/`skip-worktree` y rutas sensibles en HEAD, índice o archivos nuevos no ignorados antes de procesar diffs.
- `FULL_PASS` exige línea base Git (`HEAD`), controles obligatorios en verde y `CANDIDATE_FINGERPRINT` inalterado al inicio y al final (excluyendo ignorados y fallando en cerrado ante secretos). No constituye sandbox ni garantiza detectar cambios transitorios revertidos a mitad de corrida.
- **Ready** requiere cumplimiento de requisitos + `FULL_PASS` vigente + revisión 4R aprobada sobre el mismo `(review_base_sha, candidate_head_sha, candidate_fingerprint)` si aplica por riesgo, con **recheck independiente** tras 1 ronda máxima de corrección. **Ready no autoriza commit, push, PR ni deploy.**

## 7. Compatibilidad y degradación controlada
- Ninguna capacidad de IDE se asume; se comprueba y registra en `docs/codebase/harness-capabilities.md`.
- Cuando falten subagentes nativos, paralelismo o hooks, el flujo degrada a ejecución secuencial, sesiones independientes entre IDEs y CI protegido.

## 8. Regla de evolución (antídoto contra la sobre-ingeniería)
> **Prohibido agregar capas, carpetas, scripts, dependencias o abstracciones a esta plantilla si no resuelven un fallo real demostrado en el benchmark [`E01–E08`](./harness-benchmark-E01-E08.md) o en un proyecto piloto real.**
