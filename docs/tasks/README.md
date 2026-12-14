<!-- AGENTE: Carpeta reservada para tareas grandes que NO pasan el Resume Test.
NO crees archivos aquí para cambios pequeños o medianos que puedan retomarse con petición + `git diff`.
NO crees plantillas paralelas: usa exactamente la estructura inline definida abajo cuando necesites crear `docs/tasks/<id-corto>.md`. -->

# Tareas de Largo Aliento (`docs/tasks/`)

Esta carpeta permanece **vacía por defecto**.

## Cuándo crear `docs/tasks/<id-corto>.md` (*Resume Test*)
- **NO crear archivo:** si la tarea cabe en contexto, tiene riesgo acotado y se retoma leyendo únicamente la petición original + `git diff`.
- **SÍ crear archivo:** si abarca múltiples sesiones, involucra esperas/decisiones externas, cambia de IDE a mitad del trabajo o tiene requisitos demasiado extensos para sobrevivir compactación de contexto.

## Estructura obligatoria de `docs/tasks/<id-corto>.md`

Copia y completa esta estructura directamente dentro del archivo de tarea:

```markdown
# Tarea: <id-corto> — <título>

## 1. Metadatos y punto de reanudación
- **ID:** `<id-corto>`
- **Base SHA (`base_sha`):** `<sha-de-inicio>`
- **Estado actual:** `Working | Checking | Ready | Needs your decision`
- **Último harness usado:** `Codex | Claude | Antigravity`
- **Punto exacto de reanudación:** `<próximo paso concreto y unidad T* activa>`

## 2. Especificación literal (Verbatim — NUNCA parafrasear)
> Pegar aquí los requisitos textuales del usuario divididos con IDs estables:
- **S1:** <requisito literal 1>
- **S2:** <requisito literal 2>

## 3. Unidades de trabajo (`T1..Tn`)
| ID | Requisitos (`S*`) | Superficies de edición autorizadas (`allowedEditSurfaces`) | Riesgo | Estado |
| :--- | :--- | :--- | :--- | :--- |
| T1 | S1 | `src/modules/<m>/`, `tests/` | Normal / High-Risk | `pending | in_progress | verified | blocked` |
| T2 | S2 | `src/modules/<m2>/`, `tests/` | Normal / High-Risk | `pending | in_progress | verified | blocked` |

## 4. Decisiones humanas registradas (`D1..Dn`)
- **D1 (YYYY-MM-DD):** <pregunta planteada> → **Decisión:** <respuesta literal del usuario y alcance autorizado>.

## 5. Evidencia por candidato (se invalida si cambia el código)
- **Unidad(es) cubiertas:** `T1`
- **Base SHA:** `<sha>`
- **Candidate Fingerprint:** `sha256:<huella-exacta-de-verify.sh>`
- **Resultado `scripts/verify.sh`:** `FAST_PASS | FULL_PASS | FAIL` (fecha y salida resumida)
- **Revisión 4R (si aplica):** `N/A | pass | fail | uncertain` (ronda `1 | 2`, mismo `candidate_fingerprint`, verificador independiente)
- **Nota de autoridad:** `FULL_PASS` no equivale automáticamente a `Ready`, y `Ready` no autoriza commit, push, PR ni deploy.
```
