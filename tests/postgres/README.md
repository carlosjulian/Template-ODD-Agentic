<!-- AGENTE: Aquí viven las pruebas reales contra PostgreSQL (Testcontainers) usando rol sin BYPASSRLS. -->

# Pruebas de PostgreSQL Real y Aislamiento (`tests/postgres/`)

Todo módulo con tablas propias debe cubrir estos 7 escenarios reales (ver `.agents/skills/testing-postgres/SKILL.md`):

| # | Escenario | Resultado exigido |
| :--- | :--- | :--- |
| 1 | Tenant A consulta recursos propios | Permitido |
| 2 | Tenant A consulta recursos de Tenant B | Denegado / 0 filas |
| 3 | Tenant A modifica o elimina recursos de Tenant B | Denegado / 0 filas afectadas |
| 4 | Petición sin contexto `tenant_id` | Error (*fail-closed*) |
| 5 | Reutilización de conexión del pool (A → B) | Sin contaminación de contexto |
| 6 | Transacciones concurrentes (A y B en paralelo) | Aislamiento comprobado |
| 7 | Operación fallida dentro de transacción | Rollback completo sin cambios parciales |
