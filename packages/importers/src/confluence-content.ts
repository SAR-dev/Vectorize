import {
  adfToDoc,
  docFromText,
  type JSONContent,
  storageToDoc,
  toPlainText,
  validateDoc,
} from "@app/editor";
import type { ConfluenceComment, ConfluencePageItem, ConfluenceVersion } from "./confluence";

export type ConvertedConfluenceBody = {
  doc: JSONContent;
  bodyText: string;
  format: "adf" | "storage" | "empty";
  warnings: string[];
};

export function confluenceBodyToDoc(
  page: ConfluencePageItem | ConfluenceComment | ConfluenceVersion,
): ConvertedConfluenceBody {
  const warnings: string[] = [];
  const adf = page.body?.atlas_doc_format?.value;
  const storage = page.body?.storage?.value;

  if (adf) {
    try {
      const doc = adfToDoc(JSON.parse(adf));
      validateDoc(doc);
      return { doc, bodyText: toPlainText(doc), format: "adf", warnings };
    } catch (error) {
      warnings.push(
        `ADF conversion failed: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    }
  }

  if (storage) {
    const doc = storageToDoc(storage);
    validateDoc(doc);
    return { doc, bodyText: toPlainText(doc), format: "storage", warnings };
  }

  const doc = docFromText("");
  return { doc, bodyText: "", format: "empty", warnings };
}
