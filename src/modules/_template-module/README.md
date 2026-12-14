<!-- AGENTE: Copia esta carpeta al crear cada módulo de negocio en `src/modules/<nombre>/` y reemplaza `[NOMBRE_MODULO]`. -->

# Módulo: `[NOMBRE_MODULO]`

## Responsabilidad única
[Describir en 1-2 líneas qué dominio posee este módulo]

## Superficie pública (`index.ts`)
- Casos de uso exportados: `[listar]`
- DTOs / tipos públicos: `[listar]`
- Eventos de dominio emitidos: `[listar o Ninguno]`

## Tablas PostgreSQL propias
- `[prefijo]_<tabla>` (todas con `tenant_id UUID NOT NULL` y RLS forzado)
