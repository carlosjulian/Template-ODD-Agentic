<!-- AGENTE: Fuente de requisitos de producto para [NOMBRE DEL PROYECTO].
REGLA DE ORO (Spec por Referencia): Si el usuario entrega requisitos literales, pégalos en la Sección 1 SIN resumir ni alterar su redacción. Toda interpretación técnica o desglose va en la Sección 2 para evitar pérdida silenciosa de requisitos. -->

# PRD — [NOMBRE DEL PROYECTO]

**Estado:** Borrador | En revisión | Aprobado  
**Versión:** 0.1.0  
**Propietario:** [NOMBRE_DEL_PROPIETARIO]

## 1. Requisitos literales de negocio (Verbatim)
> <!-- [ESCRIBIR PROYECTO]: Pega aquí los requisitos textuales del negocio o del cliente sin parafrasearlos. -->
> [PEGAR REQUISITOS LITERALES AQUÍ]

## 2. Desglose funcional por capacidad (R1..Rn)

| ID | Módulo dueño | Capacidad | Criterio de aceptación verificable (test) | Prioridad |
| :--- | :--- | :--- | :--- | :--- |
| R1 | `[MODULO_1]` | [Descripción concisa] | [Condición exacta que debe probarse] | P0 |
| R2 | `[MODULO_2]` | [Descripción concisa] | [Condición exacta que debe probarse] | P0 |
| R3 | `[MODULO_3]` | [Descripción concisa] | [Condición exacta que debe probarse] | P1 |

## 3. Reglas de negocio invariantes (RN)
<!-- Lista numerada de reglas que nunca pueden violarse; cada una debe mapear a al menos 1 test RED -> GREEN. -->
- **RN-01:** [Regla de negocio 1]
- **RN-02:** [Regla de negocio 2]

## 4. Casos de borde y fallos esperados
- [CASO_BORDE_1: ej. doble envío simultáneo / concurrencia]
- [CASO_BORDE_2: ej. tenant suspendido o sin permisos]

## 5. Matriz de autorización

| Actor | Acción | Recurso | Condición | Decisión |
| :--- | :--- | :--- | :--- | :--- |
| [ACTOR] | [ACCIÓN] | [RECURSO] | [CONDICIÓN] | Permitir / Denegar |

Deniega por defecto. Verifica los permisos en el servidor en cada punto de entrada; el módulo dueño del recurso aplica las restricciones de negocio. Para cada regla exige una prueba positiva y otra negativa (por ejemplo, un supervisor puede aprobar facturas ajenas, pero no las propias).
