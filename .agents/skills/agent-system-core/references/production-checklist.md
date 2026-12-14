<!-- AGENTE: Referencia complementaria de `agent-system-core`. Cargar antes de llevar un agente a producción o durante una revisión 4R de `src/agents/`. -->

# Checklist de Producción para Sistemas de Agentes

## Arquitectura
- [ ] Cada llamada al modelo tiene una razón clara para existir.
- [ ] Todas las reglas exactas y cálculos viven en código determinista.
- [ ] La secuencia obligatoria se impone por workflow/grafo, no por sugerencia en el prompt.
- [ ] Las operaciones paralelas son genuinamente independientes.
- [ ] Cada especialista tiene frontera de responsabilidad, tools y criterio de cierre propios.

## Herramientas y Seguridad
- [ ] Entradas y salidas de tools tienen esquemas estrictos (`additionalProperties: false`).
- [ ] Operaciones de lectura (`tools/read/`) y escritura (`tools/write/`) están separadas.
- [ ] Efectos secundarios requieren confirmación humana e incluyen `idempotency_key`.
- [ ] Autorización y aislamiento `tenant_id` se aplican en servidor.
- [ ] Secretos inaccesibles para el modelo y ausentes de logs.
- [ ] El agente no puede modificar sus propias compuertas ni evaluadores.

## Loops y Estabilidad
- [ ] Existen límites duros de iteraciones, tiempo, tokens y costo.
- [ ] La condición de éxito es objetivamente verificable.
- [ ] Fallos repetidos (`>= 2`) detienen el loop y escalan a humano.
- [ ] Pausas humanas persisten estado real en aplicación/BD.

## Memoria
- [ ] Estado de sesión, hechos exactos (SQL), memoria semántica y artefactos están separados.
- [ ] Memorias semánticas guardan procedencia, confianza y política de expiración.
- [ ] La extracción semántica corre asíncronamente sin bloquear la latencia de respuesta.
- [ ] El usuario puede inspeccionar, corregir y eliminar sus memorias.

## Evaluaciones y Observabilidad
- [ ] Se evalúan tanto Outcome como Trajectory (elección, argumentos y orden de tools).
- [ ] Existen casos multi-turno, datos conflictivos, tools caídas, prompt injection y handoffs.
- [ ] Los evaluadores fueron calibrados con ejemplos etiquetados buenos y malos.
- [ ] Casos críticos se repiten para medir consistencia y bloquean el release si regresionan.
- [ ] Toda corrida tiene traza con versiones de modelo/prompt/tool, latencia p95 y costo.
- [ ] Cada incidente real se convierte en un caso permanente de regresión.
