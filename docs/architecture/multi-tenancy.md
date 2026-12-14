<!-- AGENTE: Documento normativo de aislamiento multi-tenant para [NOMBRE DEL PROYECTO].
Cualquier cambio que afecte este flujo es automáticamente zona HIGH-RISK (requiere revisión 4R). -->

# Estrategia Multi-Tenant — [NOMBRE DEL PROYECTO]

## 1. Modelo de aislamiento
- **Estrategia:** Base de datos compartida con columna `tenant_id` obligatoria + **Row-Level Security (RLS)** forzado a nivel motor PostgreSQL (`FORCE ROW LEVEL SECURITY`).
- **Regla de oro:** Nunca confiamos únicamente en cláusulas `WHERE tenant_id = $1` escritas a mano en la capa de aplicación.

## 2. Flujo de propagación del `tenant_id`
1. **Borde de entrada (Next.js / Node):** El middleware o guard de sesión resuelve `tenant_id` exclusivamente desde credenciales verificadas en servidor (sesión/JWT firmado), **nunca** desde un header, query param o body editable por el cliente.
2. **Contexto implícito:** Se envuelve la ejecución en `AsyncLocalStorage` (`src/shared/tenant-context/`). Si el código de negocio intenta acceder a la BD sin contexto de tenant activo, la ejecución falla de forma cerrada (*fail-closed*).
3. **Transacción en PostgreSQL:** El adaptador de BD (`src/shared/db/`) abre una transacción explícita (`BEGIN`) y ejecuta:
   ```sql
   SELECT set_config('app.current_tenant_id', $1, true);
   ```
   El tercer argumento (`true`) limita el valor únicamente a la transacción activa (equivalente parametrizado y seguro de `SET LOCAL`). Al hacer `COMMIT` o `ROLLBACK`, la conexión regresa limpia al pool sin contaminar peticiones posteriores.
4. **Rol sin bypass:** La aplicación conecta con un rol de PostgreSQL **sin** `SUPERUSER` ni `BYPASSRLS`.

## 3. Políticas RLS obligatorias por tabla
Toda tabla con datos de cliente debe incluir:
- Columna `tenant_id UUID NOT NULL` (primera columna en índices compuestos críticos).
- `ALTER TABLE <tabla> ENABLE ROW LEVEL SECURITY;`
- `ALTER TABLE <tabla> FORCE ROW LEVEL SECURITY;`
- Política `USING` y `WITH CHECK` fail-closed comparando contra:
  ```sql
  NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  ```

## 4. Verificación obligatoria
Toda tabla nueva debe estar cubierta por la matriz de 7 escenarios en [`tests/postgres/README.md`](../../tests/postgres/README.md) contra un contenedor real de PostgreSQL (ver [`.agents/skills/testing-postgres/SKILL.md`](../../.agents/skills/testing-postgres/SKILL.md)).
