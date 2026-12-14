<!-- AGENTE: Plantillas de contratos estructurados para agentes en producción (System Prompt, Handoff JSON y Veredicto del Revisor). -->

# Contratos de Prompt y Handoff para Sistemas de Agentes

## 1. Contrato de salida del agente razonador (validar siempre en aplicación)
```json
{
  "status": "continue | done | needs_input | blocked",
  "reasoning_summary": "Explicación concisa basada en hechos",
  "facts_used": ["fact_id_o_fuente"],
  "next_action": {
    "type": "tool | response | handoff",
    "name": "nombre_exacto_de_tool_o_especialista",
    "arguments": {}
  },
  "uncertainties": [],
  "success_evidence": []
}
```
*Regla:* La capa de aplicación valida este JSON contra esquema y rechaza cualquier acción fuera de la *allowlist*.

## 2. Contrato de Handoff estructurado entre agentes (nunca pasar chat completo)
```json
{
  "task_id": "id-tarea",
  "from": "agente_origen",
  "to": "agente_destino",
  "status": "completed | blocked",
  "facts": {
    "clave": "valor_verificado"
  },
  "evidence": ["fuente:identificador_respuesta"],
  "uncertainties": [],
  "requested_next_action": "accion_concreta_esperada"
}
```

## 3. Reglas base del System Prompt de producción
1. Nunca inventes resultados de herramientas, hechos externos ni acciones completadas.
2. Valida argumentos requeridos antes de solicitar una herramienta.
3. No declares éxito hasta que la herramienta devuelva confirmación explícita.
4. Si los datos entran en conflicto, expón el conflicto y solicita decisión.
5. No ejecutes acciones irreversibles sin confirmación requerida.
6. Detente en cuanto se cumplan los criterios de éxito.
7. No repitas una acción fallida indefinidamente; devuelve un bloqueo estructurado.
8. Separa hechos confirmados, inferencias y supuestos.
