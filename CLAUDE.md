@AGENTS.md

## graphify

The project graph is built. For codebase questions, query it before grepping:

```bash
graphify query "<question>"
graphify path "<A>" "<B>"
graphify explain "<concept>"
```

Read `GRAPH_REPORT.md` for broad architecture context. After changing code, run
`graphify update .`; at sprint end regenerate `GRAPH_REPORT.md` as described in `AGENTS.md`.
`graphify-out/` is ignored; do not commit generated graph data yet.
