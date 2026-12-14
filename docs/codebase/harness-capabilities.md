<!-- AGENTE: Registra aquí únicamente capacidades COMPROBADAS en el entorno corporativo actual (nunca supuestas).
Mientras una celda diga `Por verificar`, aplica degradación controlada sin asumir que la capacidad existe. -->

# Capacidades de Harnesses Corporativos — [NOMBRE DEL PROYECTO]

## 1. Matriz de capacidades verificadas

| Capacidad | Codex | Claude | Antigravity | Notas / Evidencia |
| :--- | :--- | :--- | :--- | :--- |
| Lectura automática de raíz (`AGENTS.md` / `CLAUDE.md` / `GEMINI.md`) | Por verificar | Por verificar | Por verificar | Confirmar puntero y carga inicial |
| Descubrimiento nativo de `.agents/skills/*/SKILL.md` | Por verificar | Por verificar | Por verificar | Verificar frontmatter YAML |
| Lectura y escritura de archivos del repo | Por verificar | Por verificar | Por verificar | — |
| Ejecución de terminal / Bash (`scripts/verify.sh`) | Por verificar | Por verificar | Por verificar | — |
| Acceso a Git local (`git status`, `git diff`, `HEAD`) | Por verificar | Por verificar | Por verificar | Requerido para `CANDIDATE_FINGERPRINT` |
| Docker / Testcontainers (`tests/postgres/`) | Por verificar | Por verificar | Por verificar | Obligatorio para `FULL_PASS` |
| Subagentes nativos con contexto limpio | Por verificar | Por verificar | Por verificar | — |
| Ejecución paralela de workers disjuntos | Por verificar | Por verificar | Por verificar | — |
| Inspección visual / navegador (UI / Playwright) | Por verificar | Por verificar | Por verificar | — |
| Hooks nativos o deny-list preventiva | Por verificar | Por verificar | Por verificar | Ver `.agents/security-deny-list.example.json` |

## 2. Degradación controlada (Fallback oficial)

| Capacidad ausente o restringida | Alternativa operativa autorizada |
| :--- | :--- |
| Subagentes nativos | Abrir una sesión nueva e independiente (en el mismo IDE u otro IDE corporativo) pegando el contrato de delegación de `odd-orchestration`. |
| Paralelismo real | Ejecutar las unidades `T1`, `T2`... de forma secuencial respetando sus `allowedEditSurfaces`. |
| Hooks preventivos o deny-list nativa | Mantener la regla declarativa, auditar el `git diff` antes de aprobar y delegar la prevención final al CI protegido del repositorio. |
| Docker local | Marcar `FULL_PASS` como bloqueado/no verificado en local y ejecutar la verificación completa en CI autorizado; **nunca** omitir `tests/postgres/` para forzar un verde. |
| Terminal / Bash | Operar en modo solo lectura o propuesta de cambios, marcando toda verificación de ejecución como no verificada. |
| Revisión visual integrada | Usar Playwright (si hay terminal) o inspección humana / segundo IDE con soporte visual. |

## 3. Revisión cruzada entre harnesses
Cuando el entorno corporativo habilite más de un IDE (por ejemplo, Codex + Claude + Antigravity), puedes separar implementación y revisión sin subagentes automáticos:
1. Fija `REVIEW_BASE_SHA` antes de la unidad en el IDE A. Implementa y ejecuta `bash scripts/verify.sh`; conserva la salida `FULL_PASS` con `CANDIDATE_HEAD_SHA` y `CANDIDATE_FINGERPRINT` fuera del candidato.
2. Abre el IDE B en contexto limpio cargando `.agents/skills/high-risk-4r-review/SKILL.md` y entrégale la terna de identificadores y la referencia a `docs/tasks/<id>.md` (si existe). Comprueba la identidad al inicio y al final con `bash scripts/verify.sh --fingerprint-only` en la misma copia.
