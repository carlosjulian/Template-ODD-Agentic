---
name: project-delivery
description: Entrega local, comandos canónicos, CI/CD, protección de compuertas y política de Pull Requests para [NOMBRE DEL PROYECTO].
---

<!-- AGENTE: Skill LOCAL del proyecto.
Al inicializar una app derivada:
1. Renombra esta carpeta a `.agents/skills/[PREFIJO_PROYECTO]-delivery/`.
2. Actualiza el atributo `name:` del frontmatter arriba a `[PREFIJO_PROYECTO]-delivery` para que coincida exactamente con el nombre de la carpeta.
3. Actualiza la ruta en `AGENTS.md` y reemplaza todos los marcadores `[...]`. -->

# Skill: Entrega y Operaciones Locales (`[PREFIJO_PROYECTO]-delivery`)

## Cuándo se activa
Al configurar CI/CD, preparar un Pull Request, correr el pipeline completo de verificación o documentar una entrega de `[NOMBRE DEL PROYECTO]`.

## Comandos canónicos de la aplicación derivada
- Desarrollo: `[GESTOR_PAQUETES] run dev`
- Verificación rápida (bucle diario → `FAST_PASS`): `bash scripts/verify.sh --fast`
- Verificación completa (evidencia de candidato → `FULL_PASS`): `bash scripts/verify.sh`
- Build de producción: `[GESTOR_PAQUETES] run build`

## Política de Pull Requests y autoridad
1. Usa la plantilla en [`assets/pull-request-template.md`](./assets/pull-request-template.md).
2. Todo PR debe adjuntar la evidencia real `FULL_PASS` de `bash scripts/verify.sh` junto con `REVIEW_BASE_SHA` (inicio fijo de la unidad), `CANDIDATE_HEAD_SHA` (HEAD actual) y `CANDIDATE_FINGERPRINT` (ese HEAD, diffs staged/unstaged y nuevos no ignorados). Revisa `git diff "$REVIEW_BASE_SHA"` incluidos los commits previos, ambos diffs locales por separado y `git ls-files --others --exclude-standard`.
3. Si el diff tocó zonas *High-Risk* (incluidas compuertas de calidad), adjunta el JSON de veredicto de [`high-risk-4r-review`](../high-risk-4r-review/SKILL.md) (y el recheck independiente si hubo corrección) sobre esa misma terna.
4. Si se proponen nuevas dependencias en `package.json`, listar versiones exactas y justificación antes de instalar.
5. **Entrega siempre humana:** `FULL_PASS` no equivale automáticamente a `Ready`, y `Ready` jamás autoriza commit, push, apertura de PR, merge ni deploy sin aprobación explícita.

Conserva `FAST_PASS`, `FULL_PASS` y el JSON 4R fuera del candidato: terminal, descripción del PR, artefacto CI o `.odd-evidence/` local ignorada. Usa `docs/tasks/<id>.md` solo para especificación literal, unidades, decisiones humanas, estado y reanudación; editarlo invalida la evidencia.

## Antes de producción: escaneo de secretos
En toda aplicación derivada, ejecuta un escaneo del **contenido** del código y la configuración versionada con la herramienta autorizada por el proyecto. El filtro de rutas sensibles de `verify.sh` no inspecciona secretos incrustados. Bloquea la entrega si falta evidencia o quedan hallazgos sin resolver. Registra herramienta, alcance, resultado y huella del candidato en la evidencia de entrega, sin valores sensibles.

## Variables de entorno requeridas (solo nombres, nunca valores)
- `DATABASE_URL`: conexión con rol restringido (`app_user`, sin `BYPASSRLS`).
- `DATABASE_MIGRATION_URL`: conexión exclusiva para migraciones (`migrator`).
- `[AGREGAR_OTRAS_VARIABLES_DEL_PROYECTO]`
