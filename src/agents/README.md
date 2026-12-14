<!-- AGENTE: Carpeta OPCIONAL. Úsala únicamente si `[NOMBRE DEL PROYECTO]` expone agentes de IA en producción.
ANTES de escribir código aquí, carga `.agents/skills/agent-system-core/SKILL.md`.
Si el proyecto NO lleva agentes en producción, puedes eliminar `src/agents/` durante el arranque. -->

# Sistemas de Agentes en Producción (`src/agents/`)

| Subcarpeta | Responsabilidad |
| :--- | :--- |
| `workflows/` | Grafos tipados, nodos deterministas, enrutadores y pausas humanas persistentes |
| `tools/read/` | Herramientas estrechas de solo lectura (sin efectos secundarios) |
| `tools/write/` | Herramientas estrechas con `idempotency_key`, autorización server-side y confirmación (zona High-Risk) |
| `memory/` | Almacenes separados: sesión, hechos (SQL), semántica asíncrona y artefactos crudos |
| `policies/` | Guardrails deterministas, presupuestos de loop (`max_iterations`, `max_cost`) y allowlists |
| `evals/` | Casos de Outcome + Trajectory, calibración de evaluadores y regresiones de incidentes |
