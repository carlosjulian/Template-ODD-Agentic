<!-- AGENTE: Este documento define el POR QUÉ de negocio del proyecto.
NO lo parafrasees en handoffs; cítalo por ruta.
Distingue claramente los requisitos literales del usuario/negocio frente a supuestos o síntesis tuyas. -->

# Problem Statement — [NOMBRE DEL PROYECTO]

## 1. Contexto y problema real
<!-- [ESCRIBIR PROYECTO]: Describe qué duele hoy, quién lo sufre, cómo se resuelve actualmente (hojas de cálculo, procesos manuales, sistema legado) y qué costo tiene no resolverlo. -->
[ESCRIBIR PROYECTO: Descripción del problema actual]

## 2. Usuarios objetivo y modelo de aislamiento
- **Alcance de aislamiento (`[ES_MULTITENANT]`):** [ESCRIBIR: ej. Single-tenant / Portal interno, o Multi-tenant por Empresa cliente / Organización / Sucursal]
- **Roles principales:**
  1. [ROL_1]: [Responsabilidad principal]
  2. [ROL_2]: [Responsabilidad principal]
  3. [ROL_3]: [Responsabilidad principal]

## 3. Objetivo medible de la v1
<!-- Define 2 a 4 resultados concretos y verificables, no adjetivos vagos. -->
- [OBJETIVO_1]
- [OBJETIVO_2]
- [OBJETIVO_3]

## 4. Fuera de alcance explícito (Non-Goals v1)
<!-- Lo que NO vamos a construir en esta fase para evitar sobre-ingeniería. -->
- No microservicios distribuidos (iniciamos como Monolito Modular).
- [EXCLUSION_1]
- [EXCLUSION_2]

## 5. Restricciones críticas
- **Aislamiento y control de acceso:** [ESCRIBIR: ej. Permisos por rol/registro en servidor (o cero fugas entre tenants con RLS en PostgreSQL si atiende múltiples empresas/clientes)].
- **Integraciones externas:** [ESCRIBIR: ej. SAP, ERP, webhooks GPS, pasarela de pago o "Ninguna en v1"].
- **Cumplimiento / auditoría:** [ESCRIBIR: ej. bitácora inmutable de cambios críticos].
