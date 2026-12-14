<!-- AGENTE: Implementa aquí la propagación implícita del `tenant_id` usando `AsyncLocalStorage` de `node:async_hooks`. -->

# Contexto de Tenant (`src/shared/tenant-context/`)

## Contrato mínimo requerido
- `runWithTenantContext<T>(ctx: { tenantId: string; userId?: string; traceId: string }, fn: () => Promise<T>): Promise<T>`
- `requireTenantId(): string` — lanza error explícito (*fail-closed*) si se invoca fuera de un contexto de tenant válido.

## Regla de seguridad
El `tenantId` se obtiene únicamente desde sesión/token verificado en servidor en el borde de entrada; nunca desde parámetros enviados libremente por el cliente.
