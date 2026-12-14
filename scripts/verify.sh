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

MODE="full"
if [[ "${1:-}" == "--fast" ]]; then
  MODE="fast"
elif [[ -n "${1:-}" && "${1:-}" != "--full" ]]; then
  echo "Uso: bash scripts/verify.sh [--fast | --full]" >&2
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

is_sensitive_path() {
  local p="$1"
  if [[ "$p" =~ (^|/)\.env\.example$ ]]; then
    return 1
  fi
  if [[ "$p" =~ (^|/)\.env(\..+)?$ ]] || [[ "$p" =~ \.(pem|key|p12|pfx)$ ]] || [[ "$p" =~ (^|/)secrets/ ]]; then
    return 0
  fi
  return 1
}

check_sensitive_paths() {
  local rel_path
  while IFS= read -r -d '' rel_path; do
    if is_sensitive_path "$rel_path"; then
      echo "ERROR: Archivo potencialmente sensible trackeado en Git ('$rel_path'). Retíralo del índice; verify.sh nunca lee ni certifica secretos." >&2
      return 1
    fi
  done < <(git ls-files -z)

  while IFS= read -r -d '' rel_path; do
    if is_sensitive_path "$rel_path"; then
      echo "ERROR: Archivo potencialmente sensible no ignorado ('$rel_path'). Agrégalo a .gitignore o retíralo; verify.sh nunca lee ni certifica secretos." >&2
      return 1
    fi
  done < <(git ls-files --others --exclude-standard -z)
}

compute_candidate_fingerprint() {
  local base_sha="$1"
  local staged_hash unstaged_hash rel_path file_hash

  check_sensitive_paths || return 1

  staged_hash="$(git diff --cached --binary --no-ext-diff --full-index --no-color HEAD | sha256_stream)" || return 1
  unstaged_hash="$(git diff --binary --no-ext-diff --full-index --no-color | sha256_stream)" || return 1

  {
    printf 'HEAD:%s\n' "$base_sha"
    printf 'STAGED:%s\n' "$staged_hash"
    printf 'UNSTAGED:%s\n' "$unstaged_hash"
    while IFS= read -r -d '' rel_path; do
      if [[ -L "$rel_path" ]]; then
        printf 'UNTRACKED_SYMLINK:%s:%s\n' "$(readlink "$rel_path")" "$rel_path"
      elif [[ -f "$rel_path" ]]; then
        file_hash="$(sha256_stream < "$rel_path")" || return 1
        printf 'UNTRACKED_FILE:%s:%s\n' "$file_hash" "$rel_path"
      fi
    done < <(git ls-files --others --exclude-standard -z | sort_nul_stream)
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

echo "==> [1/7] Entorno, línea base Git y huella inicial del candidato"
command -v git  >/dev/null 2>&1 || { echo "ERROR: git es obligatorio para calcular CANDIDATE_FINGERPRINT. No se emite certificación." >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "ERROR: node no está instalado." >&2; exit 1; }
command -v "$PKG_MGR" >/dev/null 2>&1 || { echo "ERROR: $PKG_MGR no está instalado." >&2; exit 1; }

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "ERROR: Este directorio no es un repositorio Git válido. No se emite certificación." >&2
  exit 1
fi

if ! BASE_SHA="$(git rev-parse --verify HEAD 2>/dev/null)"; then
  echo "ERROR: No existe línea base HEAD (Commit 0). Establece el Commit 0 antes de certificar un candidato." >&2
  exit 1
fi

INITIAL_RAW="$(compute_candidate_fingerprint "$BASE_SHA")" || exit 1
INITIAL_FINGERPRINT="sha256:${INITIAL_RAW}"
echo "BASE_SHA: $BASE_SHA"
echo "CANDIDATE_FINGERPRINT (inicio): $INITIAL_FINGERPRINT"

echo "==> [2/7] Integridad de documentación, AGENTS.md, frontmatter y enlaces"
node scripts/check-docs-integrity.mjs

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
  command -v docker >/dev/null 2>&1 || { echo "ERROR: Docker es obligatorio para FULL_PASS (nunca omitir tests de Postgres)." >&2; exit 1; }
  run_pkg_script "test:postgres" "true"

  if [[ -d "src/agents/evals" ]]; then
    run_pkg_script "test:evals" "true"
  fi

  echo "==> [7/7] Build de producción y E2E"
  run_pkg_script "build" "true"
  run_pkg_script "test:e2e" "true"
fi

FINAL_BASE_SHA="$(git rev-parse --verify HEAD)" || exit 1
FINAL_RAW="$(compute_candidate_fingerprint "$FINAL_BASE_SHA")" || exit 1
FINAL_FINGERPRINT="sha256:${FINAL_RAW}"

if [[ "$BASE_SHA" != "$FINAL_BASE_SHA" ]] || [[ "$INITIAL_FINGERPRINT" != "$FINAL_FINGERPRINT" ]]; then
  echo "" >&2
  echo "ERROR: El candidato cambió durante la verificación. Certificación INVALIDADA." >&2
  echo "  Inicio -> BASE_SHA=$BASE_SHA  CANDIDATE_FINGERPRINT=$INITIAL_FINGERPRINT" >&2
  echo "  Final  -> BASE_SHA=$FINAL_BASE_SHA  CANDIDATE_FINGERPRINT=$FINAL_FINGERPRINT" >&2
  git status --short >&2 || true
  exit 1
fi

echo ""
if [[ "$MODE" == "fast" ]]; then
  echo "STATUS: FAST_PASS"
  echo "BASE_SHA: $BASE_SHA"
  echo "CANDIDATE_FINGERPRINT: $FINAL_FINGERPRINT"
  echo "NOTA: FAST_PASS aplica solo a iteración local; NO equivale a FULL_PASS ni a Ready."
else
  echo "STATUS: FULL_PASS"
  echo "BASE_SHA: $BASE_SHA"
  echo "CANDIDATE_FINGERPRINT: $FINAL_FINGERPRINT"
  echo "NOTA: FULL_PASS certifica controles automáticos sobre este candidato, pero NO equivale automáticamente a Ready ni autoriza commit/push/PR/deploy."
fi
