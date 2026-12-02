import { getSchema, type JSONContent } from "@tiptap/core";
import { editorExtensions } from "./schema";

export class EditorValidationError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, { cause });
    this.name = "EditorValidationError";
  }
}

const schema = getSchema(editorExtensions);

export function validateDoc(doc: unknown): asserts doc is JSONContent {
  if (typeof doc !== "object" || doc === null) {
    throw new EditorValidationError("Document must be an object");
  }

  try {
    schema.nodeFromJSON(doc).check();
  } catch (error) {
    throw new EditorValidationError(
      error instanceof Error ? error.message : "Invalid editor document",
      error,
    );
  }
}
