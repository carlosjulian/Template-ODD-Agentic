---
name: work-unit-commits
description: División de cambios en commits atómicos reversibles (vertical slices), Pull Requests encadenados y convenciones de mensajes sin ejecutar Git sin permiso.
---

<!-- AGENTE: Skill portable. Cargar al planear la división de cambios en commits atómicos o PRs encadenados (stacked PRs). -->

# Skill: Commits Atómicos y Unidades de Entrega (`work-unit-commits`)

## Cuándo se activa
Cuando se prepara una implementación para commit, se divide un cambio grande en unidades pequeñas o se estructuran Pull Requests encadenados.

## Principio de unidad atómica (*Vertical Slice*)
Cada unidad de entrega (commit o PR) debe ser:
1. **Autocontenida y verificable:** Agrupa el código, sus pruebas y la documentación actualizada en la misma unidad. Nunca separes un commit de "código" y otro posterior de "tests".
2. **Reversible sin romper el resto:** Si se hace `git revert` de la unidad, el repositorio sigue compilando y pasando `scripts/verify.sh`.
3. **Pequeña y fácil de revisar:** Si un PR supera ~400–500 líneas de lógica o mezcla refactors con nuevas features, divídelo en PRs secuenciales (ej. PR 1: refactor preparatorio sin cambio de conducta; PR 2: migración *expand*; PR 3: feature nueva).

## Convención de mensajes (Conventional Commits en español)
```text
<tipo>(<módulo-o-alcance>): <resumen imperativo corto>

- Por qué: <motivo de negocio o técnico>
- Verificación: <referencia externa a los controles previos al commit>
```
Tipos permitidos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`, `security`.

## Alcance y vigencia
Fija `REVIEW_BASE_SHA` al inicio de la unidad, incluso si incluye varios commits. Examina `git diff "$REVIEW_BASE_SHA"` junto con `git diff --cached`, `git diff` y los archivos nuevos no ignorados de `git ls-files --others --exclude-standard`.

`CANDIDATE_HEAD_SHA` es el HEAD actual. `CANDIDATE_FINGERPRINT` cubre ese HEAD, los diffs staged/unstaged y los nuevos no ignorados. Crear el commit cambia el candidato: vuelve a verificar y, si aplica, renueva 4R antes de entregar. Guarda la evidencia en PR, CI, terminal o `.odd-evidence/` ignorada.

## Regla de autoridad
**Nunca ejecutes `git commit`, `git push` ni abras un PR sin autorización explícita del usuario.** Incluso el estado `Ready` no autoriza entrega automática.
