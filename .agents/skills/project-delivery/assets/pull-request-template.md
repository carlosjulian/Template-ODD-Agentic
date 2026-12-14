<!-- Plantilla de Pull Request para [NOMBRE DEL PROYECTO] -->

## Qué cambia y por qué
- **Contexto / Issue:** #[NUMERO]
- **Resumen:** [Descripción concreta en 2-3 líneas]
- **Módulos afectados:** `[MODULO_1]`

## Identidad y verificación determinista (evidencia obligatoria)
- **Base SHA (`base_sha`):** `<sha>`
- **Candidate Fingerprint:** `sha256:<huella-exacta-de-verify.sh>`
- [ ] `bash scripts/verify.sh` ejecutado completo con resultado `FULL_PASS` sobre el candidato exacto listado arriba.
- [ ] Se agregó al menos 1 test RED → GREEN por cada regla nueva y 1 test de regresión por conducta tocada.
- [ ] Sin modificaciones no autorizadas en `scripts/verify.sh`, scripts de calidad en `package.json`, linters, fronteras, runners, cobertura ni tests debilitados.

## Revisión de Alto Riesgo (4R)
- [ ] ¿Toca migraciones, RLS/`tenant_id`, auth/RBAC, contratos públicos, compuertas de calidad, concurrencia, efectos externos o `src/agents/tools/write/`?
  - Si **No**: marcar N/A.
  - Si **Sí**: pegar abajo el JSON de veredicto 4R (y el recheck independiente si hubo ronda de corrección) coincidiendo con el `candidate_fingerprint` de arriba.

```json
// Pegar veredicto 4R aquí si aplica (o escribir N/A)
```

## Memoria y seguimiento
- [ ] Si se descubrió una restricción no obvia o bug sutil, se registró con procedencia (`confirmado` / `hipótesis`) en `docs/codebase/learnings.md`.
