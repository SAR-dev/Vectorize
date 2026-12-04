"use client";

import { Checkbox, Input, Select, Textarea } from "@app/ui";
import type { ProjectFieldRow, ProjectMember } from "@/lib/issue-types";

type FieldConfig = {
  options?: Array<{ id: string; label: string }>;
  maxLength?: number;
  min?: number;
  max?: number;
};

function configOf(field: ProjectFieldRow): FieldConfig {
  return field.config as FieldConfig;
}

function inputText(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value);
}

export function customFieldValueLabel(
  field: ProjectFieldRow,
  value: unknown,
  members: ProjectMember[],
): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const config = configOf(field);

  if (field.type === "select") {
    return config.options?.find((option) => option.id === value)?.label ?? String(value);
  }

  if (field.type === "multi_select") {
    const selected = Array.isArray(value) ? value : [];
    return (
      config.options
        ?.filter((option) => selected.includes(option.id))
        .map((option) => option.label)
        .join(", ") || "—"
    );
  }

  if (field.type === "user") {
    return members.find((member) => member.id === value)?.name ?? String(value);
  }

  if (field.type === "checkbox") {
    return value ? "✓" : "—";
  }

  return String(value);
}

export function CustomFieldInput({
  field,
  value,
  members,
  idPrefix,
  disabled,
  mode,
  onChange,
  onCommit,
}: {
  field: ProjectFieldRow;
  value: unknown;
  members: ProjectMember[];
  idPrefix: string;
  disabled?: boolean;
  mode: "create" | "edit";
  onChange: (value: unknown) => void;
  onCommit?: (value: unknown) => void;
}) {
  const id = `${idPrefix}-${field.id}`;
  const config = configOf(field);
  const commit = onCommit ?? onChange;
  const textMode = mode === "create";

  if (field.type === "text" || field.type === "url") {
    return (
      <Input
        disabled={disabled}
        id={id}
        maxLength={config.maxLength}
        onBlur={
          textMode
            ? undefined
            : (event) => commit(event.target.value.trim() ? event.target.value : null)
        }
        onChange={(event) => onChange(event.target.value)}
        type={field.type === "url" ? "url" : "text"}
        value={textMode ? inputText(value) : undefined}
        defaultValue={textMode ? undefined : inputText(value)}
      />
    );
  }

  if (field.type === "textarea") {
    return (
      <Textarea
        disabled={disabled}
        id={id}
        maxLength={config.maxLength}
        onBlur={
          textMode
            ? undefined
            : (event) => commit(event.target.value.trim() ? event.target.value : null)
        }
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        value={textMode ? inputText(value) : undefined}
        defaultValue={textMode ? undefined : inputText(value)}
      />
    );
  }

  if (field.type === "number") {
    return (
      <Input
        disabled={disabled}
        id={id}
        inputMode="decimal"
        max={config.max}
        min={config.min}
        onBlur={
          textMode
            ? undefined
            : (event) => {
                const text = event.target.value.trim();
                commit(text ? Number(text) : null);
              }
        }
        onChange={(event) => onChange(event.target.value)}
        value={textMode ? inputText(value) : undefined}
        defaultValue={textMode ? undefined : inputText(value)}
      />
    );
  }

  if (field.type === "date") {
    return (
      <Input
        disabled={disabled}
        id={id}
        onBlur={textMode ? undefined : (event) => commit(event.target.value || null)}
        onChange={(event) => onChange(event.target.value)}
        type="date"
        value={textMode ? inputText(value) : undefined}
        defaultValue={textMode ? undefined : inputText(value)}
      />
    );
  }

  if (field.type === "checkbox") {
    return (
      <Checkbox
        checked={Boolean(value)}
        disabled={disabled}
        id={id}
        onChange={(event) => commit(event.target.checked)}
      />
    );
  }

  if (field.type === "select") {
    return (
      <Select
        disabled={disabled}
        id={id}
        onChange={(event) => commit(event.target.value || null)}
        value={inputText(value)}
      >
        <option value="">—</option>
        {(config.options ?? []).map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </Select>
    );
  }

  if (field.type === "multi_select") {
    const selected = Array.isArray(value) ? value : [];
    return (
      <div className="flex flex-col gap-[var(--space-2)]">
        {(config.options ?? []).map((option) => {
          const optionId = `${id}-${option.id}`;
          return (
            <label
              className="flex items-center gap-[var(--space-2)] text-[length:var(--text-sm)]"
              htmlFor={optionId}
              key={option.id}
            >
              <Checkbox
                checked={selected.includes(option.id)}
                disabled={disabled}
                id={optionId}
                onChange={(event) => {
                  const next = event.target.checked
                    ? [...selected, option.id]
                    : selected.filter((idValue) => idValue !== option.id);
                  commit(next.length > 0 ? next : null);
                }}
              />
              {option.label}
            </label>
          );
        })}
      </div>
    );
  }

  if (field.type === "user") {
    return (
      <Select
        disabled={disabled}
        id={id}
        onChange={(event) => commit(event.target.value || null)}
        value={inputText(value)}
      >
        <option value="">—</option>
        {members.map((member) => (
          <option key={member.id} value={member.id}>
            {member.name}
          </option>
        ))}
      </Select>
    );
  }

  return null;
}
