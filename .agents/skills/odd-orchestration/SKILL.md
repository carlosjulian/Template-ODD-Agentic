---
name: odd-orchestration
description: Orquestación ligera ODD, contratos mínimos de Explorer, Worker y Verifier, superficies de edición autorizadas, handoffs por referencia y degradación controlada entre IDEs.
---

<!-- AGENTE: Skill portable. Cargar únicamente cuando se delegue trabajo, se definan superficies de edición disjuntas o se transfiera contexto entre sesiones/IDEs. -->

# Skill: Orquestación ODD y Contratos de Delegación (`odd-orchestration`)

## 1. Regla base (inline primero)
- **Por defecto trabaja *inline*:** no delegues por tamaño ni por cantidad de archivos.
- **Resume Test:** si petición + `git diff` bastan para retomar, no crees documento en `docs/tasks/`.
- **Spec por referencia:** cuando exista `docs/tasks/<id>.md` o `docs/prd/prd.md`, pasa siempre la ruta y los IDs (`S1..Sn`), nunca un resumen parafraseado.

## 2. Cuatro únicas razones válidas para delegar
1. **Exploración amplia (`Explorer`):** entender el cambio requiere > 5 lecturas o recorrer múltiples módulos ajenos al foco actual.
2. **Escritores paralelos (`Worker`):** existen ≥ 2 unidades independientes (`T1`, `T2`...) con `allowedEditSurfaces` estrictamente disjuntas, cada una entregando su código, pruebas y docs juntos. Prohibido separar una misma funcionalidad en coder + tester + docs.
3. **Relevo de contexto (`Worker`):** sesión larga cerca del límite de degradación de contexto.
4. **Verificación independiente (`Verifier` / `high-risk-4r-review`):** zonas de alto riesgo o recheck post-corrección en contexto limpio.

## 3. Roles y contratos mínimos

| Rol | Propósito | Escritura | Prohibiciones clave |
| :--- | :--- | :--- | :--- |
| **Orchestrator** *(sesión principal)* | Clasifica, decide, implementa *inline* o coordina | Autorizada | Delegar sin razón; expandir alcance sin permiso |
| **Explorer** | Mapea código, símbolos y dependencias | **No (solo lectura)** | Editar archivos; ejecutar cambios destructivos |
| **Worker** | Implementa 1 unidad vertical acotada (`T*`) | **Solo `allowedEditSurfaces`** | Delegación anidada; tocar compuertas; commitear |
| **Verifier** | Verifica requisitos, evidencia y riesgos en contexto limpio | **No (solo lectura)** | Reparar código silenciosamente; defender al autor |

## 4. Contrato mínimo de delegación (entrada)

Usa este bloque estructurado al lanzar un subagente o abrir una sesión independiente en otro IDE:

```text
## Delegation Contract
Role: Explorer | Worker | Verifier
Task: <T-id>
REVIEW_BASE_SHA: <commit fijo de inicio de la unidad>
CANDIDATE_HEAD_SHA: <HEAD actual>
CANDIDATE_FINGERPRINT: <sha256:... (obligatorio para Verifier)>
Specification: <ruta exacta a docs/tasks/<id>.md o docs/prd/prd.md>
Requirements: <S1, S2>

Allowed edit surfaces (solo Worker; vacío para Explorer/Verifier):
- <ruta-exacta-1/>
- <ruta-exacta-2/>

Required skills:
- <skill-1>
- <skill-2>

Required verification:
- bash scripts/verify.sh --fast   # o completo según el rol

Restrictions:
- No scope expansion outside Allowed edit surfaces.
- No nested delegation.
- No edits to quality gates without explicit human authorization.
- No git commit, push, PR, or deploy.
```

Para el Verifier, exporta el `REVIEW_BASE_SHA` recibido, ejecuta `bash scripts/verify.sh --fingerprint-only` **al inicio y al final** y exige salida 0 y coincidencia exacta de la terna recibida. La huella cubre `CANDIDATE_HEAD_SHA` más diffs staged/unstaged y nuevos no ignorados; no sustituye las pruebas. Si hay discrepancia o falta un valor, no apruebes. Revisa `git diff "$REVIEW_BASE_SHA"` (incluye commits previos de la unidad), `git diff --cached`, `git diff` y `git ls-files --others --exclude-standard`.

## 5. Contrato mínimo de retorno (salida)

Todo rol delegado debe responder con hechos verificables (nunca prosa vaga):

- **Explorer:** mapa corto `ruta:línea`, dependencias relevantes, hechos confirmados e incertidumbres abiertas.
- **Worker:** IDs `S*` implementados/pendientes, lista exacta de archivos modificados (dentro de `allowedEditSurfaces`), salida real de verificación (`FAST_PASS` / `FULL_PASS` + `CANDIDATE_FINGERPRINT`), bloqueos/incertidumbres y siguiente paso recomendado.
- **Verifier:** criterios evaluados uno a uno, `review_base_sha`, `candidate_head_sha`, `candidate_fingerprint`, hallazgos bloqueantes vs. no bloqueantes con `ruta:línea` y veredicto (usar el JSON de [`high-risk-4r-review`](../high-risk-4r-review/SKILL.md) en zonas de alto riesgo).

## 6. Degradación controlada (sin subagentes nativos)
Si el harness corporativo no soporta subagentes o paralelismo (ver [`docs/codebase/harness-capabilities.md`](../../../docs/codebase/harness-capabilities.md)):
- Ejecuta las unidades secuencialmente respetando sus `allowedEditSurfaces`.
- Para `Verifier` o revisión 4R, solicita al usuario abrir una sesión nueva (en el mismo IDE o en otro) pegando el `Delegation Contract` exacto y la terna vigente.
