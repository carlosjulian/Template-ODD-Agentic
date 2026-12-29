#!/usr/bin/env bash
# AGENTE: Puerta única determinista de calidad para [NOMBRE DEL PROYECTO].
# ZONA HIGH-RISK: PROHIBIDO modificar, omitir pasos, debilitar controles o silenciar errores sin autorización explícita del usuario.
# Reemplaza `npm` por `[GESTOR_PAQUETES]` durante la inicialización si usas pnpm o bun.
#
# LÍMITES EXPLÍCITOS DE ESTA COMPROBACIÓN:
# 1. Este script es un control DETECTIVO, no un sandbox preventivo.
# 2. Compara el CANDIDATE_FINGERPRINT al inicio y al final de la ejecución: detecta
#    cambios persistentes ocurridos durante la corrida, pero no garantiza detectar
#    modificaciones transitorias que ocurran y se reviertan antes del cálculo final.
# 3. FAST_PASS y FULL_PASS certifican únicamente las comprobaciones automáticas sobre
#    un candidato exacto; NO equivalen automáticamente a Ready ni autorizan entrega.

set -euo pipefail
shopt -s inherit_errexit 2>/dev/null || true

case "${1---full}" in
  --fast) MODE=fast ;;
  --full) MODE=full ;;
  --fingerprint-only) MODE=fingerprint ;;
  *) MODE=invalid ;;
esac
if [[ "$MODE" == invalid || "$#" -gt 1 ]]; then
  echo "Uso: bash scripts/verify.sh [--fast | --full | --fingerprint-only]" >&2
  exit 2
fi

PKG_MGR="npm" # [GESTOR_PAQUETES]: cambiar a pnpm o bun si aplica

sha256_stream() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 | awk '{print $1}'
  elif command -v openssl >/dev/null 2>&1; then
    openssl dgst -sha256 | awk '{print $NF}'
  else
    echo "ERROR: Se requiere sha256sum, shasum u openssl para calcular CANDIDATE_FINGERPRINT." >&2
    return 1
  fi
}

sort_nul_stream() {
  if printf 'b\0a\0' | LC_ALL=C sort -z >/dev/null 2>&1; then
    LC_ALL=C sort -z
  else
    node -e 'const fs=require("fs");const items=fs.readFileSync(0,"utf8").split("\0").filter(Boolean).sort();if(items.length)process.stdout.write(items.join("\0")+"\0");'
  fi
}

# Los productores Git se conectan por tuberías con pipefail: un error de
# inventario nunca debe interpretarse como una lista vacía.
check_index_flags() {
  local entry tag flags LC_ALL=C
  git ls-files -v -z | while IFS= read -r -d '' entry; do
    tag="${entry:0:1}"
    case "$tag" in
      s) flags="assume-unchanged y skip-worktree" ;;
      S) flags="skip-worktree" ;;
      [a-z]) flags="assume-unchanged" ;;
      *) continue ;;
    esac
    printf 'ERROR: índice con %s en %q. No se modificó el índice.\n' "$flags" "${entry:2}" >&2
    return 1
  done
}

check_path_list() {
  local source="$1" p
  # El ejemplo no exime a secrets/ ni a un directorio sensible padre.
  # Rechazar también variantes de mayúsculas en sistemas sin distinción de caja.
  while IFS= read -r -d '' p; do
    if [[ "$p" =~ (^|/)secrets/ ]] ||
       [[ "$p" =~ \.(pem|key|p12|pfx)(/|$) ]] ||
       [[ "$p" =~ (^|/)\.env(\.[^/]*)?/ ]] ||
       { [[ "$p" =~ (^|/)\.env(\.[^/]*)?$ ]] && [ "${p##*/}" != ".env.example" ]; }; then
      printf 'ERROR: ruta sensible en %s: %q. No se procesan diffs.\n' "$source" "$p" >&2
      return 1
    fi
  done
}

check_sensitive_paths() (
  shopt -s nocasematch
  git ls-tree -r -z --name-only HEAD | check_path_list HEAD || return 1
  git ls-files -z | check_path_list índice || return 1
  git ls-files --others --exclude-standard -z | check_path_list 'archivos nuevos' || return 1
)

compute_candidate_fingerprint() {
  local head_sha="$1" staged_hash unstaged_hash rel_path file_hash
  check_index_flags || return 1
  check_sensitive_paths || return 1

  staged_hash="$(git diff --cached --binary --no-ext-diff --no-textconv --full-index --no-color HEAD | sha256_stream)" || return 1
  unstaged_hash="$(git diff --binary --no-ext-diff --no-textconv --full-index --no-color | sha256_stream)" || return 1

  {
    printf 'HEAD:%s\nSTAGED:%s\nUNSTAGED:%s\n' "$head_sha" "$staged_hash" "$unstaged_hash"
    git ls-files --others --exclude-standard -z | sort_nul_stream |
    while IFS= read -r -d '' rel_path; do
      if [[ -L "$rel_path" ]]; then
        file_hash="$(readlink "$rel_path" | sha256_stream)" || return 1
        printf 'UNTRACKED_SYMLINK:%s:%s\0' "$file_hash" "$rel_path"
      elif [[ -f "$rel_path" ]]; then
        file_hash="$(sha256_stream < "$rel_path")" || return 1
        printf 'UNTRACKED_FILE:%s:%s\0' "$file_hash" "$rel_path"
      else
        printf 'ERROR: archivo nuevo no comprobable: %q\n' "$rel_path" >&2
        return 1
      fi
    done
  } | sha256_stream
}

run_pkg_script() {
  local script_name="$1"
  local required="${2:-true}"

  if [[ ! -f "package.json" ]]; then
    echo "ERROR: No existe package.json en la raíz del repositorio." >&2
    exit 1
  fi

  if node -e "const p=require('./package.json'); process.exit(p.scripts && p.scripts[process.argv[1]] ? 0 : 1)" "$script_name"; then
    "$PKG_MGR" run "$script_name"
  else
    if [[ "$required" == "true" ]]; then
      echo "ERROR: Script obligatorio '$script_name' no está definido en package.json." >&2
      exit 1
    else
      echo "INFO: Script opcional '$script_name' no definido; omitido."
    fi
  fi
}

[[ "$MODE" == fingerprint ]] || echo "==> [1/7] Entorno, línea base Git y huella inicial del candidato"
command -v git  >/dev/null 2>&1 || { echo "ERROR: git es obligatorio para calcular CANDIDATE_FINGERPRINT. No se emite certificación." >&2; exit 1; }

if ! REPO_ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || [[ -z "$REPO_ROOT" ]]; then
  echo "ERROR: Este directorio no es un repositorio Git válido. No se emite certificación." >&2
  exit 1
fi
cd -- "$REPO_ROOT" || exit 1

# REVIEW_BASE_SHA es el inicio fijo de la unidad (lo proporciona quien revisa).
# No se deduce de HEAD ni entra en la huella. El alcance se obtiene con
# git diff "$REVIEW_BASE_SHA" más el inventario nuevo no ignorado; ver 4R.
# CANDIDATE_HEAD_SHA es el HEAD actual, no la base de revisión.
if [[ -n "${REVIEW_BASE_SHA:-}" ]]; then
  if [[ ! "$REVIEW_BASE_SHA" =~ ^([0-9a-f]{40}|[0-9a-f]{64})$ ]] ||
     [[ "$(git cat-file -t "$REVIEW_BASE_SHA" 2>/dev/null)" != commit ]]; then
    echo "ERROR: REVIEW_BASE_SHA debe identificar un commit existente por su SHA completo." >&2
    exit 1
  fi
  echo "REVIEW_BASE_SHA: $REVIEW_BASE_SHA"
fi

if ! CANDIDATE_HEAD_SHA="$(git rev-parse --verify HEAD 2>/dev/null)"; then
  echo "ERROR: No existe línea base HEAD (Commit 0). Establece el Commit 0 antes de certificar un candidato." >&2
  exit 1
fi

INITIAL_RAW="$(compute_candidate_fingerprint "$CANDIDATE_HEAD_SHA")" || exit 1
INITIAL_FINGERPRINT="sha256:${INITIAL_RAW}"
echo "CANDIDATE_HEAD_SHA: $CANDIDATE_HEAD_SHA"
if [[ "$MODE" == fingerprint ]]; then
  echo "CANDIDATE_FINGERPRINT: $INITIAL_FINGERPRINT"
  exit 0
fi
echo "CANDIDATE_FINGERPRINT (inicio): $INITIAL_FINGERPRINT"
command -v node >/dev/null 2>&1 || { echo "ERROR: node no está instalado." >&2; exit 1; }
command -v "$PKG_MGR" >/dev/null 2>&1 || { echo "ERROR: $PKG_MGR no está instalado." >&2; exit 1; }


echo "==> [2/7] Integridad de documentación, AGENTS.md, frontmatter y enlaces"
AI_AGENTS="$(node scripts/check-docs-integrity.mjs --print-ai-agents)" || exit 1
if [[ "$AI_AGENTS" != true && "$AI_AGENTS" != false ]]; then
  echo "ERROR: No se pudo determinar odd.capabilities.aiAgents." >&2
  exit 1
fi

echo "==> [3/7] Tipado estricto (TypeScript vía $PKG_MGR)"
run_pkg_script "typecheck" "true"

echo "==> [4/7] Lint, fronteras modulares (Dependency Cruiser) y código muerto (Knip)"
run_pkg_script "lint" "true"
run_pkg_script "arch:boundaries" "true"
run_pkg_script "arch:deadcode" "true"

echo "==> [5/7] Pruebas unitarias e integración rápida"
run_pkg_script "test:unit" "true"
run_pkg_script "test:integration" "true"

if [[ "$MODE" == "full" ]]; then
  echo "==> [6/7] PostgreSQL real (Testcontainers / RLS) y Evals de agentes"
  command -v docker >/dev/null 2>&1 || { echo "ERROR: Docker es obligatorio para verificar PostgreSQL." >&2; exit 1; }
  docker info >/dev/null 2>&1 || { echo "ERROR: El servicio de Docker no está disponible o no es accesible." >&2; exit 1; }
  run_pkg_script "test:postgres" "true"

  if [[ "$AI_AGENTS" == true ]]; then
    run_pkg_script "test:evals" "true"
  fi

  echo "==> [7/7] Build de producción y E2E"
  run_pkg_script "build" "true"
  run_pkg_script "test:e2e" "true"
fi

FINAL_CANDIDATE_HEAD_SHA="$(git rev-parse --verify HEAD)" || exit 1
FINAL_RAW="$(compute_candidate_fingerprint "$FINAL_CANDIDATE_HEAD_SHA")" || exit 1
FINAL_FINGERPRINT="sha256:${FINAL_RAW}"

if [[ "$CANDIDATE_HEAD_SHA" != "$FINAL_CANDIDATE_HEAD_SHA" ]] || [[ "$INITIAL_FINGERPRINT" != "$FINAL_FINGERPRINT" ]]; then
  echo "" >&2
  echo "ERROR: El candidato cambió durante la verificación. Certificación INVALIDADA." >&2
  echo "  Inicio -> CANDIDATE_HEAD_SHA=$CANDIDATE_HEAD_SHA  CANDIDATE_FINGERPRINT=$INITIAL_FINGERPRINT" >&2
  echo "  Final  -> CANDIDATE_HEAD_SHA=$FINAL_CANDIDATE_HEAD_SHA  CANDIDATE_FINGERPRINT=$FINAL_FINGERPRINT" >&2
  git status --short >&2 || true
  exit 1
fi

echo ""
if [[ "$MODE" == "fast" ]]; then
  echo "STATUS: FAST_PASS"
  echo "CANDIDATE_HEAD_SHA: $CANDIDATE_HEAD_SHA"
  echo "CANDIDATE_FINGERPRINT: $FINAL_FINGERPRINT"
  echo "NOTA: FAST_PASS aplica solo a iteración local; NO equivale a FULL_PASS ni a Ready."
else
  echo "STATUS: FULL_PASS"
  echo "CANDIDATE_HEAD_SHA: $CANDIDATE_HEAD_SHA"
  echo "CANDIDATE_FINGERPRINT: $FINAL_FINGERPRINT"
  echo "NOTA: FULL_PASS certifica controles automáticos sobre este candidato, pero NO equivale automáticamente a Ready ni autoriza commit/push/PR/deploy."
fi
