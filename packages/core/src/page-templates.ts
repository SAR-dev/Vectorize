import { fromMarkdown, type JSONContent } from "@app/editor";

export type PageTemplateId = "blank" | "meeting" | "decision" | "brief";

export type PageTemplate = {
  id: PageTemplateId;
  titleKey: string;
  body: JSONContent;
};

export const BLANK_PAGE_TEMPLATE: PageTemplate = {
  id: "blank",
  titleKey: "templateBlank",
  body: { type: "doc", content: [{ type: "paragraph" }] },
};

/**
 * Built-in templates are content, not rows: they never appear in a space tree. Per-space
 * `is_template` pages are a later cut-line item.
 */
export const PAGE_TEMPLATES: PageTemplate[] = [
  BLANK_PAGE_TEMPLATE,
  {
    id: "meeting",
    titleKey: "templateMeeting",
    body: fromMarkdown("# Attendees\n\n# Agenda\n\n# Decisions\n\n- \n\n# Actions\n\n- [ ] "),
  },
  {
    id: "decision",
    titleKey: "templateDecision",
    body: fromMarkdown("# Context\n\n# Decision\n\n# Consequences\n\n## Positive\n\n## Negative"),
  },
  {
    id: "brief",
    titleKey: "templateBrief",
    body: fromMarkdown("# Goal\n\n# Scope\n\n# Milestones\n\n# Risks\n\n# Open questions"),
  },
];

export function findPageTemplate(id: PageTemplateId): PageTemplate {
  return PAGE_TEMPLATES.find((template) => template.id === id) ?? BLANK_PAGE_TEMPLATE;
}
