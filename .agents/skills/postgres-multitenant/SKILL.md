---
name: postgres-multitenant
description: Esquemas PostgreSQL multi-tenant, Row-Level Security (RLS) fail-closed, set_config transaccional parametrizado y migraciones seguras expand-and-contract.
---

<!-- AGENTE: Skill portable. Cargar al crear o modificar esquemas SQL, migraciones, índices, transacciones o políticas RLS. -->

# Skill: PostgreSQL Multi-Tenant y Migraciones Seguras (`postgres-multitenant`)

## Cuándo se activa
Al crear o editar migraciones SQL, definiciones de tablas, consultas críticas, índices, propagación de `tenant_id` o políticas RLS. **Todo cambio bajo esta skill es automáticamente zona HIGH-RISK (requiere [`high-risk-4r-review`](../high-risk-4r-review/SKILL.md)).**

## Reglas de esquema y aislamiento (RLS)
1. **Columna obligatoria:** Toda tabla con datos propios de un tenant lleva `tenant_id UUID NOT NULL`.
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
6. **Referencias del mismo tenant:** Las comprobaciones de integridad referencial omiten RLS. Exige `FOREIGN KEY (tenant_id, ref_id) REFERENCES tabla (tenant_id, id)` y una clave primaria o única sobre `(tenant_id, id)` en el destino. No aplica a referencias a catálogos globales sin tenant.
7. **Vistas de aplicación:** En PostgreSQL 15 o posterior, usa `WITH (security_invoker = true)` sobre datos multi-tenant para aplicar permisos y políticas del invocador. Concede al rol de aplicación solo los privilegios necesarios sobre la vista y sus relaciones base. Si la versión no admite esta opción, no expongas la vista sin una alternativa de aislamiento revisada y probada.

## Reglas de migraciones
Aplica el [ADR-001](../../../docs/adr/001-stack-datos-y-migraciones.md) para roles, `withTenantTransaction(fn)`, cambios destructivos, *expand-and-contract*, límites de bloqueo e índices concurrentes.

## Criterios de verificación antes de cerrar
- La migración corre limpia sobre una base vacía y es segura en producción.
- Existen pruebas reales en `tests/postgres/` validando aislamiento cross-tenant de la tabla tocada (ver [`testing-postgres`](../testing-postgres/SKILL.md)).
