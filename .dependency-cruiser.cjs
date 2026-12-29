// AGENTE: Este archivo hace cumplir las fronteras del monolito modular y arquitectura hexagonal en CI y en scripts/verify.sh.
// ZONA HIGH-RISK: PROHIBIDO debilitar, comentar, agregar excepciones o desactivar reglas sin autorización explícita del usuario.

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment: "Prohibidas dependencias circulares entre módulos o archivos.",
      from: {},
      to: { circular: true }
    },
    {
      name: "domain-must-be-pure",
      severity: "error",
      comment: "El dominio no depende de adaptadores, agentes, persistencia ni casos de uso.",
      from: { path: "^src/modules/[^/]+/domain/" },
      to: {
        path: [
          "^src/(app|agents|shared/db)/",
          "^src/modules/[^/]+/(application|infrastructure)/",
          "(^|/)node_modules/(next|react|react-dom|pg|drizzle-orm|@prisma)/"
        ]
      }
    },
    {
      name: "domain-no-node-core",
      severity: "error",
      comment: "El dominio no importa módulos nativos de Node.js, con o sin el prefijo node:.",
      from: { path: "^src/modules/[^/]+/domain/" },
      to: { dependencyTypes: ["core"] }
    },
    {
      name: "application-uses-ports",
      severity: "error",
      comment: "Los casos de uso dependen de puertos, no de adaptadores concretos.",
      from: { path: "^src/modules/[^/]+/application/" },
      to: { path: ["^src/modules/[^/]+/infrastructure/", "^src/(app|shared/db)/"] }
    },
    {
      name: "no-cross-module-internals",
      severity: "error",
      comment: "Un módulo solo puede importar la API pública (index.ts) de otro módulo, nunca sus archivos internos.",
      from: { path: "^src/modules/([^/]+)/" },
      to: {
        path: "^src/modules/([^/]+)/.+",
        pathNot: [
          "^src/modules/$1/",
          "^src/modules/[^/]+/index\\.ts$"
        ]
      }
    },
    {
      name: "external-module-entry-only",
      severity: "error",
      comment: "Los consumidores externos de producción solo acceden al index.ts raíz de cada módulo.",
      from: { path: "^src/", pathNot: "^src/modules/[^/]+/" },
      to: { path: "^src/modules/[^/]+/", pathNot: "^src/modules/[^/]+/index\\.ts$" }
    },
    {
      name: "shared-independent",
      severity: "error",
      comment: "La base compartida no depende de módulos de negocio, adaptadores de entrega ni agentes.",
      from: { path: "^src/shared/" },
      to: { path: "^src/(modules|app|agents)/" }
    },
    {
      name: "no-direct-db-in-nextjs-app",
      severity: "error",
      comment: "src/app/ (páginas, rutas, Server Actions) no puede importar drivers de BD ni infrastructure/ directamente; debe llamar casos de uso o API pública de módulos.",
      from: { path: "^src/app/" },
      to: {
        path: [
          "^src/modules/[^/]+/infrastructure/",
          "^src/shared/db/",
          "(^|/)node_modules/(pg|drizzle-orm|@prisma)/"
        ]
      }
    },
    {
      name: "agents-tools-read-cannot-import-write",
      severity: "error",
      comment: "Las herramientas de solo lectura en src/agents/tools/read/ no pueden importar herramientas con efectos secundarios de write/.",
      from: { path: "^src/agents/tools/read/" },
      to: { path: "^src/agents/tools/write/" }
    }
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default"]
    }
  }
};
