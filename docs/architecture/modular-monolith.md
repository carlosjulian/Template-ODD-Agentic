<!-- AGENTE: Mapa arquitectónico oficial del monolito modular de [NOMBRE DEL PROYECTO].
Actualiza esta tabla cada vez que el usuario apruebe crear o fusionar un módulo. -->

# Arquitectura: Monolito Modular — [NOMBRE DEL PROYECTO]

## 1. Principio rector
Escalamos por **módulos desacoplados con fronteras forzadas por código** (`.dependency-cruiser.cjs`), no por microservicios prematuros. Cada módulo es dueño exclusivo de sus reglas de dominio, sus puertos, sus adaptadores y sus tablas en PostgreSQL.

## 2. Mapa inicial de módulos

| Módulo (`src/modules/<nombre>`) | Responsabilidad única | API pública (`index.ts`) | Tablas propias (prefijo) |
| :--- | :--- | :--- | :--- |
| `[MODULO_1]` (ej. `acceso`) | Autenticación, sesiones, RBAC y contexto de tenant | `getSession()`, `assertPermission()` | `acc_*` |
| `[MODULO_2]` (ej. `flota`) | [ESCRIBIR RESPONSABILIDAD] | [Casos de uso y DTOs exportados] | `[prefijo]_*` |
| `[MODULO_3]` (ej. `operaciones`) | [ESCRIBIR RESPONSABILIDAD] | [Casos de uso y DTOs exportados] | `[prefijo]_*` |

## 3. Reglas inviolables de comunicación
1. **Solo vía contrato público:** El Módulo A solo puede importar desde `src/modules/modulo-b/index.ts` (nunca desde `domain/`, `application/` ni `infrastructure/` de B).
2. **Cero JOINs cruzados a tablas privadas:** Si el Módulo A necesita datos del Módulo B, consulta el puerto/servicio público de B o consume un evento interno.
3. **Next.js es solo un adaptador de entrega:** `src/app/` (RSC, Route Handlers, Server Actions) valida entrada HTTP/UI, invoca el caso de uso del módulo y traduce la salida. Jamás ejecuta SQL ni reglas de dominio.
4. **Dominio puro:** `domain/` no importa Next.js, React, PostgreSQL ni librerías de infraestructura.
