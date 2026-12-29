---
name: modular-hexagonal
description: Reglas de monolito modular y arquitectura hexagonal (dominio puro, puertos, adaptadores, API pública en index.ts y fronteras sin SQL en Next.js).
---

<!-- AGENTE: Skill portable. Cargar al crear o modificar módulos, dominio, puertos, adaptadores o importaciones entre capas. -->

# Skill: Arquitectura Modular y Hexagonal (`modular-hexagonal`)

## Cuándo se activa
Al diseñar o editar cualquier archivo dentro de `src/modules/`, `src/app/` (cuando invoca casos de uso) o contratos compartidos entre módulos.

## Estructura obligatoria de cada módulo
```text
src/modules/<nombre>/
├── README.md            # Contrato público, invariantes y eventos emitidos/consumidos
├── index.ts             # ÚNICO punto de entrada público del módulo
├── domain/              # Entidades, Value Objects, errores de dominio y puertos (interfaces)
├── application/         # Casos de uso (orquestan dominio + puertos; sin detalles HTTP ni SQL)
└── infrastructure/      # Adaptadores concretos (repositorios PostgreSQL, clientes externos)
```

## Reglas inviolables
1. **Dominio 100% puro:** En `domain/` están prohibidas las importaciones de `next/*`, `react`, `pg`, ORMs, `fetch` o relojes/random no inyectados cuando afecten determinismo.
2. **Puertos en el centro:** Las interfaces de repositorio o servicios externos se definen en `domain/` (o `application/ports/`) y se implementan en `infrastructure/`.
3. **Frontera entre módulos:** Un módulo NUNCA importa archivos internos de otro módulo (`src/modules/otro/domain/...`). Toda interacción cruza exclusivamente por `src/modules/otro/index.ts` usando DTOs explícitos o eventos internos.
4. **Next.js como adaptador fino:** Los componentes, Route Handlers y Server Actions en `src/app/` solo validan entrada (ej. Zod), extraen sesión/tenant, invocan el caso de uso del módulo y mapean el resultado a HTTP/UI.
5. **Validación de entrada en el borde:** Toda entrada externa al módulo se valida antes de tocar el dominio.

## Contratos de red
Si hay consumidores desplegados de forma independiente, el módulo propietario debe definir un contrato verificable de entradas, salidas y errores. Valida en ejecución en el adaptador y comprueba la compatibilidad con los consumidores existentes. No dupliques el esquema en un almacén global.

## Estados e idempotencia en operaciones críticas
Aplica estas responsabilidades a cambios de estado relevantes y a operaciones con efectos externos, como pagos o entregas:

| Capa | Responsabilidad |
| :--- | :--- |
| Dominio | Definir invariantes y transiciones permitidas; rechazar las inválidas. |
| Aplicación | Coordinar la idempotencia, los reintentos acotados y la recuperación ante fallos parciales. Si se desconoce el resultado externo, conciliar antes de repetir el efecto. |
| Infraestructura | Controlar concurrencia, persistir el resultado y deduplicar de forma atómica por operación y ámbito. |
| Adaptadores | Validar el contrato, traducir errores y propagar la misma clave de idempotencia al reintentar la misma operación. |

## Criterios de verificación antes de cerrar
- El script `arch:boundaries` (Dependency Cruiser) pasa con 0 errores.
- Ningún tipo interno de base de datos o fila cruda de SQL se filtra fuera de `infrastructure/`.
- Si cambiaste la firma exportada en `index.ts`, márcalo como **High-Risk** (contrato público compartido).
