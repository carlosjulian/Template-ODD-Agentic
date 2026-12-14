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
      comment: "La capa domain/ no puede depender de Next.js, React, drivers SQL ni de application/ o infrastructure/.",
      from: { path: "^src/modules/[^/]+/domain/" },
      to: {
        path: [
          "^src/app/",
          "^src/modules/[^/]+/(application|infrastructure)/",
          "^node_modules/(next|react|react-dom|pg|drizzle-orm|@prisma)/"
        ]
      }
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
      name: "no-direct-db-in-nextjs-app",
      severity: "error",
      comment: "src/app/ (páginas, rutas, Server Actions) no puede importar drivers de BD ni infrastructure/ directamente; debe llamar casos de uso o API pública de módulos.",
      from: { path: "^src/app/" },
      to: {
        path: [
          "^src/modules/[^/]+/infrastructure/",
          "^src/shared/db/",
          "^node_modules/(pg|drizzle-orm|@prisma)/"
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
