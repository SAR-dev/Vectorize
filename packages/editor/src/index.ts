export type { JSONContent } from "@tiptap/core";
export {
  docFromText,
  type EditorReference,
  extractReferences,
  fromMarkdown,
  toMarkdown,
  toPlainText,
} from "./convert";
export { editorExtensions } from "./schema";
export { EditorValidationError, validateDoc } from "./validate";
