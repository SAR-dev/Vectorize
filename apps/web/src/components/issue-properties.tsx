"use client";

import { Field, FieldLabel } from "@app/ui";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { CustomFieldInput, customFieldValueLabel } from "@/components/custom-field-input";
import type { IssueDetail, ProjectMember, ProjectSprint } from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";
import type { IssuePriority, Patch } from "@/lib/use-issue-detail";

function formatStamp(value: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function IssueProperties({
  detail,
  members,
  sprints,
  canEdit,
  saving,
  estimate,
  startDate,
  dueDate,
  setEstimate,
  setStartDate,
  setDueDate,
  save,
  idPrefix,
}: {
  detail: IssueDetail;
  members: ProjectMember[];
  sprints: ProjectSprint[];
  canEdit: boolean;
  saving: boolean;
  estimate: string;
  startDate: string;
  dueDate: string;
  setEstimate: (value: string) => void;
  setStartDate: (value: string) => void;
  setDueDate: (value: string) => void;
  save: (patch: Patch) => void;
  idPrefix: string;
}) {
  const t = useTranslations("issues");
  const locale = useLocale();
  const [components, setComponents] = useState<Array<{ id: string; name: string }>>([]);
  const [versions, setVersions] = useState<Array<{ id: string; name: string }>>([]);
  const [securityLevels, setSecurityLevels] = useState<Array<{ id: string; name: string }>>([]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      trpc.projects.components.query({ projectId: detail.project.id }),
      trpc.projects.versions.query({ projectId: detail.project.id }),
      trpc.permissions.levels.query({ projectId: detail.project.id }),
    ])
      .then(([nextComponents, nextVersions, nextLevels]) => {
        if (!cancelled) {
          setComponents(nextComponents);
          setVersions(nextVersions);
          setSecurityLevels(nextLevels.map((level) => ({ id: level.id, name: level.name })));
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [detail.project.id]);

  return (
    <>
      <label className="field" htmlFor={`${idPrefix}-assignee`}>
        <span className="label">{t("assignee")}</span>
        <select
          className="input"
          disabled={saving || !canEdit}
          id={`${idPrefix}-assignee`}
          onChange={(event) => void save({ assigneeId: event.target.value || null })}
          value={detail.assignee?.id ?? ""}
        >
          <option value="">{t("unassigned")}</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </label>

      <div className="field">
        <span className="label">{t("reporter")}</span>
        <span className="text-fg-subtle">{detail.reporter?.name ?? t("none")}</span>
      </div>

      <label className="field" htmlFor={`${idPrefix}-priority`}>
        <span className="label">{t("priority")}</span>
        <select
          className="input"
          disabled={saving || !canEdit}
          id={`${idPrefix}-priority`}
          onChange={(event) => void save({ priority: event.target.value as IssuePriority })}
          value={detail.priority}
        >
          <option value="lowest">{t("priorityLowest")}</option>
          <option value="low">{t("priorityLow")}</option>
          <option value="medium">{t("priorityMedium")}</option>
          <option value="high">{t("priorityHigh")}</option>
          <option value="highest">{t("priorityHighest")}</option>
        </select>
      </label>

      <div className="field">
        <span className="label">{t("parent")}</span>
        {detail.parent ? (
          <Link
            className="font-[family-name:var(--font-mono)] text-fg-subtle"
            href={`/browse/${detail.parent.key}`}
            title={detail.parent.title}
          >
            {detail.parent.key}
          </Link>
        ) : (
          <span className="text-fg-subtle">{t("none")}</span>
        )}
      </div>

      {securityLevels.length > 0 ? (
        <label className="field" htmlFor={`${idPrefix}-security-level`}>
          <span className="label">{t("securityLevel")}</span>
          <select
            className="input"
            disabled={saving || !canEdit || !detail.canSetSecurity}
            id={`${idPrefix}-security-level`}
            onChange={(event) => void save({ securityLevelId: event.target.value || null })}
            value={detail.securityLevel?.id ?? ""}
          >
            <option value="">{t("none")}</option>
            {securityLevels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <label className="field" htmlFor={`${idPrefix}-estimate`}>
        <span className="label">{t("estimate")}</span>
        <input
          className="input"
          disabled={saving || !canEdit}
          id={`${idPrefix}-estimate`}
          inputMode="decimal"
          onBlur={() => {
            const next = estimate.trim();
            if (next !== (detail.estimate ?? "")) {
              void save({ estimate: next || null });
            }
          }}
          onChange={(event) => setEstimate(event.target.value)}
          value={estimate}
        />
      </label>

      <label className="field" htmlFor={`${idPrefix}-remaining`}>
        <span className="label">{t("remainingEstimate")}</span>
        <input
          className="input"
          defaultValue={detail.remainingEstimate ?? ""}
          disabled={saving || !canEdit}
          id={`${idPrefix}-remaining`}
          inputMode="decimal"
          key={detail.remainingEstimate ?? ""}
          onBlur={(event) => {
            const next = event.target.value.trim();
            if (next !== (detail.remainingEstimate ?? "")) {
              void save({ remainingEstimate: next || null });
            }
          }}
        />
      </label>

      <label className="field" htmlFor={`${idPrefix}-start`}>
        <span className="label">{t("startDate")}</span>
        <input
          className="input"
          disabled={saving || !canEdit}
          id={`${idPrefix}-start`}
          onChange={(event) => {
            setStartDate(event.target.value);
            void save({ startDate: event.target.value || null });
          }}
          type="date"
          value={startDate}
        />
      </label>

      <label className="field" htmlFor={`${idPrefix}-due`}>
        <span className="label">{t("dueDate")}</span>
        <input
          className="input"
          disabled={saving || !canEdit}
          id={`${idPrefix}-due`}
          onChange={(event) => {
            setDueDate(event.target.value);
            void save({ dueDate: event.target.value || null });
          }}
          type="date"
          value={dueDate}
        />
      </label>

      <label className="field" htmlFor={`${idPrefix}-sprint`}>
        <span className="label">{t("sprint")}</span>
        <select
          className="input"
          disabled={saving || !canEdit}
          id={`${idPrefix}-sprint`}
          onChange={(event) => void save({ sprintId: event.target.value || null })}
          value={detail.sprintId ?? ""}
        >
          <option value="">{t("none")}</option>
          {sprints.map((sprint) => (
            <option key={sprint.id} value={sprint.id}>
              {sprint.name}
            </option>
          ))}
        </select>
      </label>

      <label className="field" htmlFor={`${idPrefix}-component`}>
        <span className="label">{t("component")}</span>
        <select
          className="input"
          disabled={saving || !canEdit}
          id={`${idPrefix}-component`}
          onChange={(event) => void save({ componentId: event.target.value || null })}
          value={detail.component?.id ?? ""}
        >
          <option value="">{t("none")}</option>
          {components.map((component) => (
            <option key={component.id} value={component.id}>
              {component.name}
            </option>
          ))}
        </select>
      </label>

      <label className="field" htmlFor={`${idPrefix}-fix-version`}>
        <span className="label">{t("fixVersion")}</span>
        <select
          className="input"
          disabled={saving || !canEdit}
          id={`${idPrefix}-fix-version`}
          onChange={(event) => void save({ fixVersionId: event.target.value || null })}
          value={detail.fixVersion?.id ?? ""}
        >
          <option value="">{t("none")}</option>
          {versions.map((version) => (
            <option key={version.id} value={version.id}>
              {version.name}
            </option>
          ))}
        </select>
      </label>

      <label className="field" htmlFor={`${idPrefix}-affects-version`}>
        <span className="label">{t("affectsVersion")}</span>
        <select
          className="input"
          disabled={saving || !canEdit}
          id={`${idPrefix}-affects-version`}
          onChange={(event) => void save({ affectsVersionId: event.target.value || null })}
          value={detail.affectsVersion?.id ?? ""}
        >
          <option value="">{t("none")}</option>
          {versions.map((version) => (
            <option key={version.id} value={version.id}>
              {version.name}
            </option>
          ))}
        </select>
      </label>

      <div className="field">
        <span className="label">{t("created")}</span>
        <span className="text-fg-subtle">{formatStamp(detail.createdAt, locale)}</span>
      </div>

      <div className="field">
        <span className="label">{t("updated")}</span>
        <span className="text-fg-subtle">{formatStamp(detail.updatedAt, locale)}</span>
      </div>

      {detail.fieldValues.map(({ field, value }) => {
        const id = `${idPrefix}-cf-${field.id}`;
        return (
          <Field key={field.id}>
            {field.archivedAt || !canEdit ? (
              <FieldLabel>{field.name}</FieldLabel>
            ) : (
              <FieldLabel htmlFor={id}>
                {field.name}
                {field.required ? " *" : ""}
              </FieldLabel>
            )}
            {field.archivedAt || !canEdit ? (
              <span className="text-fg-subtle text-[length:var(--text-sm)]">
                {customFieldValueLabel(field, value, members)}
              </span>
            ) : (
              <CustomFieldInput
                disabled={saving}
                field={field}
                idPrefix={`${idPrefix}-cf`}
                members={members}
                mode="edit"
                onChange={() => undefined}
                onCommit={(next) => save({ fieldValues: [{ fieldId: field.id, value: next }] })}
                value={value}
              />
            )}
          </Field>
        );
      })}
    </>
  );
}
