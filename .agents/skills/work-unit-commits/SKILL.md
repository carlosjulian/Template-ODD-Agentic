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
- Verificación: FULL_PASS · base_sha=<sha> · candidate_fingerprint=sha256:<huella>
```
Tipos permitidos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`, `security`.

## Regla de autoridad
**Nunca ejecutes `git commit`, `git push` ni abras un PR sin autorización explícita del usuario.** Incluso el estado `Ready` no autoriza entrega automática.
