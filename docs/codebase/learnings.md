<!-- AGENTE: Memoria viva versionada en Git.
REGLA: Cada vez que resuelvas un bug sutil o descubras una restricción real del stack, añade UNA entrada breve arriba de la lista indicando explícitamente su estado (`confirmado` o `hipótesis`) y su fuente.
Una `hipótesis` observada en una sesión NUNCA se convierte automáticamente en regla permanente (`confirmado`) sin verificación objetiva o confirmación humana. -->

# Learnings Operativos — [NOMBRE DEL PROYECTO]

Formato obligatorio:
```markdown
### YYYY-MM-DD · <archivo-o-módulo> · [confirmado | hipótesis]
Fuente: <test-ejecutado | decisión-usuario | incidente | observación-sesión>.
Restricción: <qué falló o qué limitación real existe>.
Prevención: <regla concreta o test que evita repetirlo>.
```

---

### [YYYY-MM-DD] · Plantilla inicial · [confirmado]
Fuente: decisión-arquitectura.
Restricción: Un linter estático verifica imports entre módulos, pero no demuestra aislamiento de filas en PostgreSQL ni sustituye controles preventivos del runtime.
Prevención: Toda tabla multi-tenant lleva política RLS forzada (`NULLIF(current_setting(...), '')::uuid`) y pruebas reales en `tests/postgres/`.
