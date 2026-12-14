---
name: testing-postgres
description: Estrategia Test-First (ODD), pruebas reales con PostgreSQL en Testcontainers, matriz obligatoria de 7 escenarios cross-tenant y protección anti-trampa de pruebas.
---

<!-- AGENTE: Skill portable. Cargar al escribir pruebas unitarias de dominio, integración con PostgreSQL real o pruebas de aislamiento cross-tenant. -->

# Skill: Estrategia de Pruebas y PostgreSQL Real (`testing-postgres`)

## Cuándo se activa
Al diseñar o escribir pruebas en `tests/unit/`, `tests/integration/`, `tests/postgres/` o al modificar repositorios y transacciones.

## Principio *Test-First* (ODD)
1. **1 RED por regla nueva:** Antes de implementar una nueva regla de negocio o comportamiento, escribe un test que falle por la razón exacta esperada.
2. **1 regresión por conducta existente tocada:** Si modificas un flujo existente, agrega una prueba que garantice que el comportamiento previo sigue intacto.
3. **Cero relleno:** No escribas tests triviales de getters ni mocks frágiles que solo validan que un mock llamó a otro mock.

## Pirámide de pruebas para Next.js + Node + PostgreSQL
- **`tests/unit/`:** Lógica de dominio pura (`domain/`), validadores, máquinas de estado y reglas matemáticas/comerciales. Rápidas, sin I/O.
- **`tests/integration/`:** Casos de uso (`application/`) + contratos entre módulos.
- **`tests/postgres/` (mayor retorno de inversión):** Repositorios reales contra **PostgreSQL efímero en Testcontainers/Docker** usando el rol restringido (`app_user`, sin `BYPASSRLS`).
- **`tests/e2e/`:** Solo flujos críticos de negocio y acceso en navegador (Playwright).

## Matriz obligatoria de aislamiento Multi-Tenant (`tests/postgres/`)
Todo módulo con persistencia multi-tenant debe probar estos 7 escenarios reales:
1. **Tenant A lee propios:** permitido.
2. **Tenant A lee recursos de Tenant B:** denegado / 0 filas.
3. **Tenant A modifica o elimina recursos de Tenant B:** denegado / 0 filas afectadas.
4. **Petición sin contexto `tenant_id`:** falla cerrada (*fail-closed*).
5. **Reutilización de conexión del pool (A → B):** cero contaminación de contexto entre transacciones consecutivas.
6. **Transacciones concurrentes (A y B en paralelo):** aislamiento comprobado bajo `Promise.all`.
7. **Operación fallida a mitad de transacción:** rollback limpio sin cambios parciales.

## Reglas anti-trampa (protección de compuertas)
- Un test nuevo debe fallar primero contra la implementación anterior.
- Prohibido usar `.skip`, `.only`, debilitar aserciones, reducir umbrales de cobertura o modificar configuraciones de runners (`vitest.config.*`, `playwright.config.*`, `package.json`, `scripts/verify.sh`) para forzar un verde.
- Si Docker o una dependencia obligatoria no está disponible al correr `scripts/verify.sh` completo, el comando **debe fallar explícitamente** y no emitir `FULL_PASS`; nunca omitas `tests/postgres/` silenciosamente.
- No modifiques pruebas existentes para acomodarlas a un cambio sin autorización explícita del usuario (salvo cambio de requerimiento aprobado con evidencia).
