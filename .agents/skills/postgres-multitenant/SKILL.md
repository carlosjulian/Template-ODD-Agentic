---
name: postgres-multitenant
description: Esquemas PostgreSQL multi-tenant, Row-Level Security (RLS) fail-closed, set_config transaccional parametrizado y migraciones seguras expand-and-contract.
---

<!-- AGENTE: Skill portable. Cargar al crear o modificar esquemas SQL, migraciones, índices, transacciones o políticas RLS. -->

# Skill: PostgreSQL Multi-Tenant y Migraciones Seguras (`postgres-multitenant`)

## Cuándo se activa
Al crear o editar migraciones SQL, definiciones de tablas, consultas críticas, índices, propagación de `tenant_id` o políticas RLS. **Todo cambio bajo esta skill es automáticamente zona HIGH-RISK (requiere [`high-risk-4r-review`](../high-risk-4r-review/SKILL.md)).**

## Reglas de esquema y aislamiento (RLS)
1. **Columna obligatoria:** Toda tabla con datos de negocio lleva `tenant_id UUID NOT NULL`.
2. **RLS forzado:** Toda tabla multi-tenant debe activar y forzar RLS en la misma migración que la crea:
   ```sql
   ALTER TABLE <tabla> ENABLE ROW LEVEL SECURITY;
   ALTER TABLE <tabla> FORCE ROW LEVEL SECURITY;

   CREATE POLICY <tabla>_tenant_isolation ON <tabla>
     USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
     WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
   ```
3. **Fail-closed:** Si `app.current_tenant_id` está vacío o no fue configurado, `NULLIF(...)::uuid` produce `NULL` y la política rechaza la lectura/escritura sin exponer filas.
4. **Índices pensados para multi-tenancy:** Coloca `tenant_id` como columna líder en índices compuestos y llaves únicas de negocio (`UNIQUE (tenant_id, codigo)`).
5. **Contexto parametrizado por transacción:** Dentro de una transacción explícita (`BEGIN`), configura siempre el tenant usando `set_config` con el tercer parámetro `true` (alcance local de transacción):
   ```sql
   SELECT set_config('app.current_tenant_id', $1, true);
   ```
   **No uses** `SET LOCAL app.current_tenant_id = $1` (PostgreSQL no admite parámetros `$1` en `SET LOCAL`) ni `set_config(..., false)` a nivel sesión en un pool compartido.

## Reglas de migraciones (*Expand-and-Contract*)
Para evitar bloqueos de tablas y caídas en despliegues continuos:
1. **Cambios destructivos bloqueados sin decisión humana:** Nunca ejecutes `DROP TABLE`, `DROP COLUMN` o cambios de tipo incompatibles en un solo paso sin `Needs your decision`.
2. **Patrón en dos fases:**
   - *Expand:* agrega nueva columna nullable o tabla nueva + doble escritura / backfill por lotes.
   - *Contract:* en un despliegue posterior, cuando ningún código lea el campo antiguo, agrega `NOT NULL` (con `NOT VALID` + `VALIDATE CONSTRAINT`) y retira lo viejo.
3. **Índices en tablas grandes:** Preferir `CREATE INDEX CONCURRENTLY` cuando la herramienta de migraciones lo soporte.

## Criterios de verificación antes de cerrar
- La migración corre limpia sobre una base vacía y es segura en producción.
- Existen pruebas reales en `tests/postgres/` validando aislamiento cross-tenant de la tabla tocada (ver [`testing-postgres`](../testing-postgres/SKILL.md)).
