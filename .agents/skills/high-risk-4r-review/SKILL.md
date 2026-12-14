---
name: high-risk-4r-review
description: Revisión independiente en contexto limpio para zonas de alto riesgo con lentes 4R, vinculada a base_sha y candidate_fingerprint, con recheck obligatorio tras corrección.
---

<!-- AGENTE: Skill portable que combina la revisión 4R de ODD con el protocolo de revisor independiente.
IMPORTANTE: Ejecutar siempre en un contexto LIMPIO e independiente del agente que escribió el código (subagente dedicado o segundo IDE corporativo). -->

# Skill: Revisión Independiente de Alto Riesgo — 4R (`high-risk-4r-review`)

## Cuándo se activa (Zonas High-Risk explícitas)
Activa esta revisión **únicamente** cuando los cambios de la unidad o funcionalidad toquen cualquiera de estos elementos:
- Migraciones SQL, cambios de esquema, políticas RLS o propagación de `tenant_id`.
- Autenticación, autorización (RBAC), sesiones, criptografía o manejo de secretos.
- Contratos públicos compartidos entre módulos (`src/modules/*/index.ts`).
- **Compuertas de calidad y seguridad:** `scripts/verify.sh`, scripts de calidad en `package.json`, `.dependency-cruiser.cjs`, `knip.json`, configuraciones de runners, umbrales de cobertura, exclusiones o workflows de CI.
- Integraciones externas con efectos secundarios (pagos, webhooks, correos, ERPs).
- Lógica de concurrencia, bloqueos o transacciones complejas.
- Herramientas con efectos secundarios de agentes (`src/agents/tools/write/`) o políticas de autorización.
- Cambios sin prueba automatizada capaz de detectar una regresión.

## Alcance e identidad del candidato
1. **Alcance completo de la unidad/funcionalidad:** Revisa todos los cambios respecto a `base_sha` (commits de la unidad + cambios *staged*, *unstaged* y archivos nuevos no ignorados), **no solamente el último commit**.
2. **Vinculación estricta:** Toda aprobación 4R queda ligada a un par exacto (`base_sha` + `candidate_fingerprint` emitido por `scripts/verify.sh`). Cualquier cambio posterior en el código invalida la aprobación previa.

## Rol y reglas del revisor independiente
1. **Independencia total:** No creaste este código y **prohibido defender** las decisiones del agente autor.
2. **Solo lectura:** No repares el código silenciosamente durante la revisión.
3. **Evidencia real:** Verifica el diff completo contra `base_sha`, los requisitos literales (por referencia, sin parafrasear) y la salida real `FULL_PASS` de `scripts/verify.sh`. Nunca apruebes por prosa.
4. **Lentes proporcionales (4R):** Aplica las lentes relevantes al diff y justifica cuáles aplicaste:
   - **Risk (Riesgo):** Fugas cross-tenant, bypass de permisos, inyección SQL, datos irreversibles, exposición de secretos, debilitamiento de compuertas o regresiones silenciosas.
   - **Resilience (Resiliencia):** Timeouts, reintentos, idempotencia, fallos parciales de red/BD, rollback limpio, valores borde.
   - **Readability (Legibilidad):** Respeto a fronteras hexagonales, complejidad accidental, contratos claros y mantenibles.
   - **Reliability (Confiabilidad):** Determinismo, concurrencia, consistencia transaccional, cobertura real contra Postgres.

## Protocolo de corrección y recheck obligatorio
1. **Límite de 1 ronda de corrección:** Si existen `blocking_issues`, el implementador tiene **máximo 1 ronda acotada de corrección** enfocada únicamente en resolver esos bloqueantes.
2. **Nueva verificación + recheck independiente obligatorio:** Tras la corrección, debe ejecutarse de nuevo `scripts/verify.sh` hasta obtener un nuevo `FULL_PASS` con un nuevo `candidate_fingerprint`, y el **revisor independiente debe ejecutar un recheck (ronda 2)** comprobando cada bloqueante resuelto sobre ese nuevo candidato.
3. **Invalidación por ampliación de alcance o nuevo riesgo:** Si el cambio correctivo amplía el alcance fuera de los bloqueantes originales o introduce riesgos nuevos (`scope_expanded_or_new_risk: true`), **no reutilices automáticamente la aprobación anterior**; se invalida la revisión previa y se escala a `Needs your decision` (o revisión 4R completa si el usuario autoriza).

## Contrato de salida obligatorio (JSON estructurado)

```json
{
  "verdict": "pass | fail | uncertain",
  "review_round": 1,
  "base_sha": "<sha-base-de-la-unidad>",
  "candidate_fingerprint": "sha256:<huella-exacta-de-verify.sh>",
  "scope_expanded_or_new_risk": false,
  "lenses_applied": ["Risk", "Resilience", "Readability", "Reliability"],
  "lenses_rationale": "Justificación breve de las lentes aplicadas al diff completo",
  "blocking_issues": [
    {
      "lens": "Risk",
      "location": "src/ruta/archivo.ts:42",
      "issue": "Descripción precisa del defecto bloqueante",
      "evidence": "Evidencia observada en el diff o en la ejecución"
    }
  ],
  "non_blocking_issues": [
    {
      "lens": "Readability",
      "location": "src/ruta/archivo.ts:88",
      "suggestion": "Mejora recomendada no bloqueante"
    }
  ],
  "evidence_checked": [
    "git diff <base_sha>",
    "bash scripts/verify.sh -> FULL_PASS (sha256:...)"
  ],
  "recommended_next_step": "accept | revise | recheck_required | human_review"
}
```
