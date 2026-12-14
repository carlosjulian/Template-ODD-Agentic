<!-- AGENTE: Mantén este documento debajo de 60 líneas. Explica en alto nivel cómo viaja una petición de punta a punta en [NOMBRE DEL PROYECTO]. -->

# Modelo Mental — [NOMBRE DEL PROYECTO]

## Flujo de una petición típica
```text
Cliente (Browser / API)
  ↓
src/app/ (Next.js App Router: valida entrada con Zod, resuelve sesión)
  ↓
src/shared/tenant-context/ (inyecta tenant_id verificado en AsyncLocalStorage)
  ↓
src/modules/<dominio>/index.ts (caso de uso en application/)
  ↓
domain/ (reglas puras, entidades, invariantes — cero I/O)
  ↓
infrastructure/ (adaptador PostgreSQL usando src/shared/db/ con set_config(..., true) + RLS)
  ↓
Respuesta tipada / Evento interno
```

## Si el proyecto incluye agentes en producción (`src/agents/`)
```text
Evento / Usuario → Validación + Auth → Router determinista / Grafo → Nodos de lectura / Modelo / Políticas → Tools estrechas (read/write) → Revisor / Aprobación humana → Audit log → Respuesta
```

## Puntos críticos del dominio
- [ESCRIBIR PUNTO CRÍTICO 1 del dominio]
- [ESCRIBIR PUNTO CRÍTICO 2 del dominio]
