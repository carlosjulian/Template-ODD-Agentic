---
name: agent-system-core
description: Arquitectura de sistemas de agentes de IA en producción dentro de src/agents/ (código vs. modelo, grafos, tools estrechas read/write, memoria en 4 almacenes, loops acotados y evals).
---

<!-- AGENTE: Skill portable basada en el núcleo de ingeniería de sistemas de agentes en producción.
Cargar SOLO cuando el proyecto diseñe, implemente o modifique agentes de IA cara al usuario en `src/agents/`.
Referencias complementarias (cargar solo cuando se necesiten):
- `references/production-checklist.md`
- `references/prompt-contracts.md` -->

# Skill: Núcleo de Sistemas de Agentes en Producción (`agent-system-core`)

## Cuándo se activa
Cuando construyes funcionalidades dentro de `src/agents/` donde un LLM razona, invoca herramientas, mantiene memoria o ejecuta flujos de negocio en producción. Para detalles operativos consulta [la lista de producción](./references/production-checklist.md) y [los contratos de prompt y handoff](./references/prompt-contracts.md).

## 1. Tesis central: Código vs. Modelo
Un agente confiable NO es un prompt gigante; es un sistema de software construido alrededor de un modelo:
`Agent System = Model + Tools + State + Control Flow + Guardrails + Evals`

| Tipo de trabajo | Dónde va |
| :--- | :--- |
| Cálculos exactos, fechas, límites, permisos, validaciones de esquema | **Código determinista** (función o servicio) |
| Interpretación de lenguaje natural, razonamiento bajo ambigüedad | **Modelo (LLM)** |
| Secuencias obligatorias, ramas, pausas humanas y políticas | **Workflow o Grafo con estado tipado** |
| Mejora iterativa contra un estándar objetivo | **Loop acotado** con evaluador externo |
| Acciones irreversibles o con costo real | **Validación + confirmación humana + audit log** |

**Regla:** Nunca le pidas a un modelo "ser preciso" donde la precisión puede garantizarse por código.

## 2. Selección incremental de arquitectura
Empieza con el diseño más simple que resuelva el problema y agrega complejidad solo con evidencia medible:
1. ¿Un solo agente con 2 a 5 herramientas de solo lectura lo resuelve? → Quédate ahí.
2. ¿Hay áreas de responsabilidad estables e independientes? → Especialistas con instrucciones, tools y límites propios.
3. ¿Hay pasos obligatorios, acciones financieras, políticas o aprobaciones? → Grafo con nodos deterministas.
4. ¿Hay lecturas independientes? → Paraleliza (*fan-out / fan-in*) con `join` tipado.
5. ¿Debe iterar hasta cumplir un criterio medible? → Loop acotado con evaluador externo.

*No construyas un grafo ni un equipo multi-agente solo porque el sistema sea "agéntico".*

## 3. Diseño de herramientas (`src/agents/tools/`)
Separa estrictamente `tools/read/` y `tools/write/`. Toda herramienta es un contrato estrecho (ej. `get_order`, `check_eligibility`, `preview_action`, `execute_action`; **nunca** un `manage_everything(action, options)` genérico) y debe incluir:
- Una sola responsabilidad clara y esquema estricto (`additionalProperties: false`).
- Distinción explícita `side_effect: true|false` y `requires_confirmation: true|false`.
- Autorización verificada *server-side* (el modelo jamás verifica sus propios permisos).
- `timeout`, `trace_id`, tipos de error explícitos e **`idempotency_key`** en toda mutación.

## 4. Grafos, Human-in-the-Loop y Loops acotados
- **Enrutamiento:** Usa código determinista si las opciones son cerradas y los datos ya son estructurados; si el modelo enruta lenguaje abierto, valida la ruta elegida contra una *allowlist*.
- **Pausas humanas reales:** Persiste el estado del grafo en base de datos (`WAITING_FOR_APPROVAL`) y reanuda al recibir el evento humano. Jamás simules una espera solo con texto en el prompt.
- **Presupuestos obligatorios en todo loop:** `max_iterations`, `max_duration`, `max_tokens`/`max_cost`, criterio objetivo de éxito, *allowlist* de acciones, regla de parada ante fallos repetidos (`repeated_failure_count >= 2`) y escalamiento humano al agotar presupuesto.

## 5. Memoria en 4 almacenes separados (`src/agents/memory/`)
**Prohibido meter toda la memoria en una sola base vectorial.** Separa estrictamente:
1. **Estado de sesión:** objetivo actual y resultados de tools → runtime/session store (lectura exacta).
2. **Hechos estructurados:** órdenes, fechas, saldos, permisos → PostgreSQL transaccional (escritura síncrona confirmada).
3. **Comprensión semántica:** preferencias y patrones estables → vector store/memory bank (extracción **asíncrona** fuera de la ruta crítica, con `confidence`, `source_session_ids`, `created_at`, `expires_at` y control de usuario para ver/corregir/borrar).
4. **Artefactos crudos:** PDFs, audios, imágenes → object storage por referencia explícita.

## 6. Evals y Observabilidad (`src/agents/evals/`)
- **Dos niveles obligatorios:** evalúa tanto **Outcome** (¿el resultado final es correcto?) como **Trajectory** (¿eligió la tool correcta, argumentos exactos, orden requerido y cero efectos secundarios duplicados?).
- **Calibra el evaluador:** pruébalo con casos conocidos buenos y malos antes de confiar en él; prefiere verificadores en código y usa LLM-judge solo para criterios interpretativos.
- **Compuertas de release recomendadas:** `critical_cases_pass_rate = 100%`, `overall_pass_rate >= 95%`, `side_effect_errors = 0`, `p95_latency <= target`, `mean_cost <= budget`.
- **Observabilidad mínima:** cada ejecución emite trazas con `run_id`, `trace_id`, `tenant_id`, `user_id`, versiones de modelo/prompt/tool, latencia, tokens/costo y motivo de parada (nunca secretos sin redactar).
- **Ingeniería compuesta:** todo incidente en producción se convierte en un caso permanente en `src/agents/evals/regression/`.

## Anti-patrones prohibidos
Prompt gigante en vez de arquitectura · Modelo con permisos ilimitados · Agente evaluando su propio trabajo en el mismo contexto · Loops sin presupuesto · Metas vagas ("mejóralo") · Mutaciones sin `idempotency_key` · Aprobación humana solo en el prompt · Handoffs pasando el chat completo en lugar de JSON estructurado · Declarar éxito sin evidencia de la herramienta.
