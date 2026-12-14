#!/usr/bin/env node
// AGENTE: Validador ligero sin dependencias externas.
// Verifica:
// 1. Presupuesto de líneas de AGENTS.md (<= 150) y registro válido de skills.
// 2. Subconjunto YAML estricto en todas las skills (name == carpeta, description válida).
// 3. Cero skills huérfanas en `.agents/skills/` sin registro en AGENTS.md.
// 4. Existencia de documentos obligatorios (incluyendo docs/prd/prd.md).
// 5. Integridad de enlaces Markdown relativos en README.md, docs/, skills y archivos raíz,
//    ignorando bloques de código, código inline, comentarios HTML y marcadores `[...]`/`<...>`.

// Subconjunto: solo name y description, escalares de una línea. Comillas
// dobles con escapes JSON o simples con apóstrofes duplicados; sin etiquetas,
// alias, colecciones, comentarios finales ni bloques YAML.
// Markdown: enlaces inline, definiciones de una línea (también no usadas)
// y usos [texto][id] / [id][]. Los usos abreviados [id] se comprueban por
// su definición para no confundir marcadores. No se interpretan HTML, bloques
// por sangría, escapes Markdown, etiquetas anidadas, definiciones en citas o
// listas, destinos sin delimitar con paréntesis anidados ni títulos multilínea.
// Los spans con uno o más backticks se limitan a un párrafo; no se resuelven
// escapes de delimitadores ni cercas anidadas en contenedores Markdown.

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const AGENTS_PATH = path.join(ROOT, "AGENTS.md");
const SKILLS_DIR = path.join(ROOT, ".agents", "skills");
const MAX_AGENTS_LINES = 150;
const SKILL_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

let errors = 0;

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  errors += 1;
}

function normalizeRel(p) {
  return p.split(path.sep).join("/").replace(/^\.\//, "");
}

function stripCommentsAndCodeBlocks(rawText, keepInline = true) {
  const source = rawText.replace(/\r\n/g, "\n");
  // Consumir el primer delimitador real y saltar hasta su cierre. Un ejemplo
  // de comentario dentro de código no puede ocultar los enlaces siguientes.
  const tokens = /^[ \t]*(\x60{3,}|~{3,})[^\n]*|<!--|(?<!\x60)(\x60+)(?!\x60)(?:(?!\n[ \t]*\n)[\s\S])*?(?<!\x60)\2(?!\x60)/gm;
  let clean = "";
  let cursor = 0;
  let token;
  while ((token = tokens.exec(source)) !== null) {
    const [, fence, inline] = token;
    if (inline && keepInline) continue; // Rutas del registro en AGENTS.md.
    if (fence) {
      const close = new RegExp("^[ \\t]*" + fence[0] + "{" + fence.length + ",}[ \\t]*$", "gm");
      close.lastIndex = tokens.lastIndex;
      tokens.lastIndex = close.exec(source) ? close.lastIndex : source.length;
    } else if (!inline) {
      const end = source.indexOf("-->", tokens.lastIndex);
      tokens.lastIndex = end < 0 ? source.length : end + 3;
    }
    clean += source.slice(cursor, token.index);
    clean += source.slice(token.index, tokens.lastIndex).replace(/[^\n]/g, " ");
    cursor = tokens.lastIndex;
  }
  return (clean + source.slice(cursor)).split("\n");
}

function validateSkillFrontmatter(skillAbsPath, expectedDirName) {
  const rel = normalizeRel(path.relative(ROOT, skillAbsPath));
  const raw = fs.readFileSync(skillAbsPath, "utf8");
  const lines = raw.split(/\r?\n/);

  if (lines[0] !== "---") {
    fail(`${rel}: falta frontmatter YAML al inicio del archivo (debe iniciar con '---' en la línea 1).`);
    return;
  }

  let endIdx = -1;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === "---") {
      endIdx = i;
      break;
    }
  }

  if (endIdx === -1) {
    fail(`${rel}: frontmatter YAML sin línea de cierre '---'.`);
    return;
  }

  const meta = Object.create(null);
  for (let i = 1; i < endIdx; i += 1) {
    const line = lines[i];
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const kv = line.match(/^(name|description):[ \t]+(.+)$/);
    if (!kv) return fail(`${rel}:${i + 1}: se requiere name o description sin sangría, como escalar simple.`);
    const [, key, rawValue] = kv;
    if (Object.hasOwn(meta, key)) return fail(`${rel}:${i + 1}: clave duplicada: ${key}.`);

    let val = rawValue.trim();
    if (val.startsWith('"')) {
      try {
        val = JSON.parse(val);
      } catch {
        return fail(`${rel}:${i + 1}: comillas o escapes inválidos en ${key}.`);
      }
    } else if (val.startsWith("'")) {
      if (!/^'(?:[^']|'')*'$/.test(val)) {
        return fail(`${rel}:${i + 1}: comillas simples inválidas en ${key}.`);
      }
      val = val.slice(1, -1).replaceAll("''", "'");
    } else if (
      /^[\[\]{}|>!&*#%@\x60,]|^[-?:](?:\s|$)|:(?:\s|$)|\s#/.test(val) ||
      /^(?:null|true|false|~|[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?)$/i.test(val)
    ) {
      return fail(`${rel}:${i + 1}: ${key} debe ser texto escalar; use comillas para valores ambiguos.`);
    }
    meta[key] = val;
  }

  if (!meta.name) {
    fail(`${rel}: el frontmatter YAML debe incluir 'name'.`);
  } else if (!SKILL_NAME_RE.test(meta.name)) {
    fail(`${rel}: atributo 'name' inválido ('${meta.name}'); debe ser kebab-case en minúsculas.`);
  } else if (meta.name !== expectedDirName) {
    fail(`${rel}: 'name' en frontmatter ('${meta.name}') no coincide con el nombre de la carpeta ('${expectedDirName}').`);
  }

  if (!meta.description || [...meta.description.trim()].length < 10) {
    fail(`${rel}: el frontmatter YAML debe incluir una 'description' no vacía (mínimo 10 caracteres).`);
  }
}

function collectMarkdownFiles(dirAbs, acc = []) {
  if (!fs.existsSync(dirAbs)) return acc;
  for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    const full = path.join(dirAbs, entry.name);
    if (entry.isDirectory()) {
      collectMarkdownFiles(full, acc);
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      acc.push(full);
    }
  }
  return acc;
}

function validateRelativeLinks(mdAbsPath) {
  const relFile = normalizeRel(path.relative(ROOT, mdAbsPath));
  const raw = fs.readFileSync(mdAbsPath, "utf8");
  const lines = stripCommentsAndCodeBlocks(raw, false);
  const definitions = new Set();
  const normalizeId = id => id.trim().replace(/\s+/g, " ").toLowerCase();
  const definition = /^ {0,3}\[([^\]]+)\]:[ \t]*(.*)$/;
  const inline = /!?\[[^\]]*\]\(\s*(<[^>]*>|[^)\s]+)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
  const reference = /!?\[([^\]]+)\]\[([^\]]*)\]/g;

  function checkTarget(value, lineNumber) {
    let target = value.trim();
    if (!target || /[\[\]]/.test(target)) return;
    if (target.startsWith("<") && target.endsWith(">")) {
      if (/^<[^./\\#?<>]+>$/.test(target)) return; // marcador <id>
      target = target.slice(1, -1);
    }
    if (/[<>]/.test(target) || /^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(target)) return;
    const relative = target.split(/[?#]/, 1)[0];
    if (!relative) return;
    let dest;
    try {
      dest = decodeURIComponent(relative);
    } catch {
      return fail(`${relFile}:${lineNumber}: codificación inválida en enlace.`);
    }
    if (!fs.existsSync(path.resolve(path.dirname(mdAbsPath), dest))) {
      fail(`${relFile}:${lineNumber}: enlace relativo roto -> '${target}'`);
    }
  }

  for (const [i, line] of lines.entries()) {
    const match = line.match(definition);
    if (!match) continue;
    definitions.add(normalizeId(match[1]));
    const target = match[2].match(/^(<[^>]*>|\S+)/)?.[1];
    if (target) checkTarget(target, i + 1);
    else fail(`${relFile}:${i + 1}: definición sin destino en la misma línea.`);
  }
  for (const [i, line] of lines.entries()) {
    if (definition.test(line)) continue;
    for (const match of line.matchAll(inline)) checkTarget(match[1], i + 1);
    for (const match of line.matchAll(reference)) {
      const id = normalizeId(match[2] || match[1]);
      if (id && !/[<>\[\]]/.test(id) && !definitions.has(id)) {
        fail(`${relFile}:${i + 1}: referencia no definida: [${id}].`);
      }
    }
  }
}

// 1. Validar AGENTS.md y extraer skills declaradas
const declaredSkills = new Set();

if (!fs.existsSync(AGENTS_PATH)) {
  fail("No se encontró AGENTS.md en la raíz del proyecto.");
} else {
  const rawAgents = fs.readFileSync(AGENTS_PATH, "utf8");
  const allLines = rawAgents.split(/\r?\n/);
  if (allLines.length > MAX_AGENTS_LINES) {
    fail(`AGENTS.md tiene ${allLines.length} líneas (límite máximo ODD: ${MAX_AGENTS_LINES}). Mueve el detalle a .agents/skills/ o docs/.`);
  }

  const cleanLines = stripCommentsAndCodeBlocks(rawAgents);
  const cleanText = cleanLines.join("\n");
  const skillPathMatches = cleanText.matchAll(/(?:`|\()(\.?\/?\.agents\/skills\/[^`\s)]+\/SKILL\.md)(?:`|\))/g);

  for (const match of skillPathMatches) {
    const relPath = normalizeRel(match[1]);
    if (/[\[\]<>]/.test(relPath)) continue;
    declaredSkills.add(relPath);
    const absPath = path.join(ROOT, relPath);
    if (!fs.existsSync(absPath)) {
      fail(`La ruta de skill declarada en AGENTS.md no existe: ${relPath}`);
    }
  }

  if (declaredSkills.size === 0) {
    fail("AGENTS.md no declara ninguna ruta válida hacia archivos .agents/skills/*/SKILL.md.");
  }
}

// 2. Descubrir skills en disco, detectar huérfanas y validar frontmatter
if (!fs.existsSync(SKILLS_DIR)) {
  fail("No existe el directorio .agents/skills/.");
} else {
  const entries = fs.readdirSync(SKILLS_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const skillAbs = path.join(SKILLS_DIR, entry.name, "SKILL.md");
    const skillRel = normalizeRel(path.relative(ROOT, skillAbs));

    if (!fs.existsSync(skillAbs)) {
      fail(`Directorio de skill sin SKILL.md: .agents/skills/${entry.name}/`);
      continue;
    }

    validateSkillFrontmatter(skillAbs, entry.name);

    if (!declaredSkills.has(skillRel)) {
      fail(`Skill huérfana no registrada en AGENTS.md: ${skillRel}`);
    }
  }
}

// 3. Verificar documentos obligatorios
const requiredDocs = [
  "README.md", "AGENTS.md", "CLAUDE.md", "GEMINI.md", "BOOTSTRAP-AGENT.md",
  "docs/prd/problem-statement.md",
  "docs/prd/prd.md",
  "docs/architecture/modular-monolith.md",
  "docs/architecture/multi-tenancy.md",
  "docs/codebase/mental-model.md",
  "docs/codebase/repository-map.md",
  "docs/codebase/learnings.md",
  "docs/codebase/harness-capabilities.md",
  "docs/tasks/README.md"
];

for (const doc of requiredDocs) {
  if (!fs.statSync(path.join(ROOT, doc), { throwIfNoEntry: false })?.isFile()) {
    fail(`Documento obligatorio faltante: ${doc}`);
  }
}

// 4. Validar enlaces relativos en raíz, docs/, .agents/skills/ y (si existe) template-meta/
const markdownFiles = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name.endsWith(".md"))
  .map(entry => path.join(ROOT, entry.name));
collectMarkdownFiles(path.join(ROOT, "docs"), markdownFiles);
collectMarkdownFiles(SKILLS_DIR, markdownFiles);
if (fs.existsSync(path.join(ROOT, "template-meta"))) {
  collectMarkdownFiles(path.join(ROOT, "template-meta"), markdownFiles);
}

for (const mdFile of markdownFiles) {
  validateRelativeLinks(mdFile);
}

if (errors > 0) {
  console.error(`\nIntegridad documental falló con ${errors} error(es).`);
  process.exit(1);
}

console.log(`OK: Integridad verificada (${declaredSkills.size} skills, ${requiredDocs.length} docs obligatorios, ${markdownFiles.length} archivos Markdown revisados).`);
