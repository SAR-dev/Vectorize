---

name: editor-extension
description: Use before adding or changing a Tiptap/ProseMirror node, mark, menu, paste rule, or editor dependency.
---

# Editor extension review

1. Check the dependency license (MIT/BSD/Apache only). Never add a paid Tiptap Pro extension.
2. Add the node/mark to `packages/editor/src/schema.ts` and a `validateDoc` test.
3. Add a Markdown round-trip where representable, and `toPlainText`/reference extraction behavior.
4. Keep the server as the source of truth: every write validates the document.
5. Handle Japanese IME: Enter must not submit, confirm a slash/mention item, or trigger an input rule
   while `event.isComposing` is true.
6. Add a paste fixture for Word/Docs/Confluence HTML when changing paste behavior; unknown nodes
   must be dropped.
7. Run editor tests, `pnpm typecheck`, `pnpm lint`, and the editor/comments Playwright flows.
