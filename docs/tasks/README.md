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

## 1. Estado y punto de reanudación
- **Estado actual:** `Working | Checking | Needs your decision`
- **Punto exacto de reanudación:** `<próximo paso concreto y unidad T* activa>`

## 2. Especificación literal (Verbatim — NUNCA parafrasear)
> Pegar aquí los requisitos textuales del usuario divididos con IDs estables:
- **S1:** <requisito literal 1>
- **S2:** <requisito literal 2>

## 3. Unidades de trabajo (`T1..Tn`)
| ID | Requisitos (`S*`) | Superficies de edición autorizadas (`allowedEditSurfaces`) | Riesgo | Estado |
| :--- | :--- | :--- | :--- | :--- |
| T1 | S1 | `src/modules/<m>/`, `tests/` | Normal / High-Risk | `pending | in_progress | implemented | blocked` |
| T2 | S2 | `src/modules/<m2>/`, `tests/` | Normal / High-Risk | `pending | in_progress | implemented | blocked` |

## 4. Decisiones humanas registradas (`D1..Dn`)
- **D1 (YYYY-MM-DD):** <pregunta planteada> → **Decisión:** <respuesta literal del usuario y alcance autorizado>.
```

## Evidencia separada: no copiar dentro de la tarea

No ignores `docs/tasks/`. Antes de verificar, termina de editar la especificación, unidades, decisiones, estado y reanudación. Incluso cambiar el estado después invalida la huella: comunica el resultado definitivo fuera del archivo.

- `REVIEW_BASE_SHA`: commit fijo de inicio de la unidad. Revisa `git diff "$REVIEW_BASE_SHA"`, los cambios staged y unstaged por separado y `git ls-files --others --exclude-standard` para los nuevos no ignorados.
- `CANDIDATE_HEAD_SHA`: HEAD actual (`git rev-parse --verify HEAD`).
- `CANDIDATE_FINGERPRINT`: huella de ese HEAD, ambos diffs locales y los nuevos no ignorados.

Asocia esos tres valores y las unidades a la salida real (`FAST_PASS` o `FULL_PASS`) y al JSON 4R cuando aplique. Conserva la evidencia en terminal, descripción de PR, artefacto CI o `.odd-evidence/` local ignorada. No la escribas en ningún archivo del candidato. `FULL_PASS` no equivale automáticamente a `Ready`, ni autoriza entrega.
