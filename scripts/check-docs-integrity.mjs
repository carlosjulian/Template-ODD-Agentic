#!/usr/bin/env node
// AGENTE: Validador ligero sin dependencias externas.
// Verifica:
// 1. Presupuesto de líneas de AGENTS.md (<= 150) y registro válido de skills.
// 2. Frontmatter YAML estándar en todas las skills (name == carpeta, description válida).
// 3. Cero skills huérfanas en `.agents/skills/` sin registro en AGENTS.md.
// 4. Existencia de documentos obligatorios (incluyendo docs/prd/prd.md).
// 5. Integridad de enlaces Markdown relativos en README.md, docs/, skills y archivos raíz,
//    ignorando bloques de código, código inline, comentarios HTML y marcadores `[...]`/`<...>`.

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

function stripCommentsAndCodeBlocks(rawText) {
  const lines = rawText.split(/\r?\n/);
  const kept = [];
  let inFence = false;
  let fenceChar = "";
  let inHtmlComment = false;

  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i];

    if (inFence) {
      if (new RegExp(`^\\s*${fenceChar}{3,}\\s*$`).test(line)) {
        inFence = false;
        fenceChar = "";
      }
      kept.push("");
      continue;
    }

    const fenceMatch = line.match(/^\s*(```|~~~)/);
    if (fenceMatch) {
      inFence = true;
      fenceChar = fenceMatch[1][0];
      kept.push("");
      continue;
    }

    if (inHtmlComment) {
      const endIdx = line.indexOf("-->");
      if (endIdx !== -1) {
        line = line.slice(endIdx + 3);
        inHtmlComment = false;
      } else {
        kept.push("");
        continue;
      }
    }

    // Remover comentarios HTML de una línea o inicio de comentario multilínea
    while (true) {
      const startIdx = line.indexOf("<!--");
      if (startIdx === -1) break;
      const endIdx = line.indexOf("-->", startIdx + 4);
      if (endIdx !== -1) {
        line = line.slice(0, startIdx) + line.slice(endIdx + 3);
      } else {
        line = line.slice(0, startIdx);
        inHtmlComment = true;
        break;
      }
    }

    kept.push(line);
  }
  return kept;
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

  const meta = {};
  let currentKey = null;
  for (let i = 1; i < endIdx; i += 1) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith("#")) continue;

    if (/^\s+/.test(line) && currentKey) {
      meta[currentKey] = `${meta[currentKey]} ${line.trim()}`.trim();
      continue;
    }

    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) {
      fail(`${rel}:${i + 1}: línea inválida dentro del frontmatter YAML ('${line}').`);
      return;
    }
    const key = kv[1];
    let val = kv[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1).trim();
    }
    meta[key] = val;
    currentKey = key;
  }

  if (!meta.name) {
    fail(`${rel}: el frontmatter YAML debe incluir 'name'.`);
  } else if (!SKILL_NAME_RE.test(meta.name)) {
    fail(`${rel}: atributo 'name' inválido ('${meta.name}'); debe ser kebab-case en minúsculas.`);
  } else if (meta.name !== expectedDirName) {
    fail(`${rel}: 'name' en frontmatter ('${meta.name}') no coincide con el nombre de la carpeta ('${expectedDirName}').`);
  }

  if (!meta.description || meta.description.length < 10) {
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
  const cleanLines = stripCommentsAndCodeBlocks(raw);
  const linkRe = /!?\[[^\]]*\]\(([^)]+)\)/g;

  for (let i = 0; i < cleanLines.length; i += 1) {
    // Eliminar spans de código inline para no validar ejemplos entre backticks
    const lineNoInline = cleanLines[i].replace(/`[^`]*`/g, "");
    for (const match of lineNoInline.matchAll(linkRe)) {
      let target = match[1].trim();
      if (!target) continue;

      // Extraer destino antes de un posible título opcional `[t](ruta "título")`
      target = target.split(/\s+/)[0];
      if (target.startsWith("<") && target.endsWith(">")) {
        target = target.slice(1, -1);
      }

      // Ignorar URLs externas, anclas internas y marcadores de inicialización
      if (
        /^(https?:|mailto:|tel:|#)/i.test(target) ||
        /[\[\]<>]/.test(target)
      ) {
        continue;
      }

      const cleanTarget = target.split("#")[0].split("?")[0];
      if (!cleanTarget) continue;

      const resolved = path.resolve(path.dirname(mdAbsPath), cleanTarget);
      if (!fs.existsSync(resolved)) {
        fail(`${relFile}:${i + 1}: enlace relativo roto -> '${target}'`);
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
  if (!fs.existsSync(path.join(ROOT, doc))) {
    fail(`Documento obligatorio faltante: ${doc}`);
  }
}

// 4. Validar enlaces relativos en raíz, docs/, .agents/skills/ y (si existe) template-meta/
const markdownFiles = [];
for (const rootMd of ["README.md", "AGENTS.md", "GEMINI.md", "CLAUDE.md", "BOOTSTRAP-AGENT.md"]) {
  const p = path.join(ROOT, rootMd);
  if (fs.existsSync(p)) markdownFiles.push(p);
}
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
