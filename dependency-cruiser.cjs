/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "core-no-ui-frameworks",
      comment: "Domain logic must stay independent of Next.js, React, and tRPC.",
      severity: "error",
      from: { path: "^packages/core/" },
      to: { path: "node_modules/(next|react|react-dom|@trpc)/" },
    },
    {
      name: "core-no-apps",
      comment: "Domain logic must not depend on an application shell.",
      severity: "error",
      from: { path: "^packages/core/" },
      to: { path: "^apps/" },
    },
    {
      name: "db-no-core",
      comment: "The database package owns persistence and must not depend on domain services.",
      severity: "error",
      from: { path: "^packages/db/" },
      to: { path: "^packages/core/" },
    },
    {
      name: "editor-no-db",
      comment: "The editor is a pure content package and must not access the database.",
      severity: "error",
      from: { path: "^packages/editor/" },
      to: { path: "^packages/db/" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(node_modules|\\.next|dist|coverage)" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.base.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default"],
    },
  },
};
