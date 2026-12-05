export const QUERY_FIELDS = [
  "status",
  "type",
  "priority",
  "assignee",
  "reporter",
  "label",
  "sprint",
  "parent",
  "epic",
  "created",
  "updated",
  "due",
  "start",
  "resolved",
  "key",
  "project",
  "field",
  "is",
] as const;

export type QueryField = (typeof QUERY_FIELDS)[number];

export const QUERY_OPERATORS = [":", "!=", ">", ">=", "<", "<="] as const;
export type QueryOperator = (typeof QUERY_OPERATORS)[number];

export type QueryTerm =
  | { kind: "text"; value: string; negated: boolean }
  | {
      kind: "field";
      field: QueryField;
      operator: QueryOperator;
      values: string[];
      negated: boolean;
    };

export type IssueSort = {
  field: "updated" | "created" | "priority" | "due" | "key" | "status" | "title";
  direction: "asc" | "desc";
};

export type IssueQuery = {
  terms: QueryTerm[];
  orderBy?: IssueSort;
};

export type QueryParseErrorCode =
  | "EMPTY_TERM"
  | "UNKNOWN_FIELD"
  | "INVALID_OPERATOR"
  | "MISSING_VALUE"
  | "UNCLOSED_QUOTE"
  | "INVALID_LIST";

export class QueryParseError extends Error {
  readonly code: QueryParseErrorCode;
  readonly position: number;
  readonly length: number;

  constructor(code: QueryParseErrorCode, message: string, position: number, length = 1) {
    super(message);
    this.name = "QueryParseError";
    this.code = code;
    this.position = position;
    this.length = length;
  }
}

const fieldSet = new Set<string>(QUERY_FIELDS);
const equalityFields = new Set<QueryField>([
  "status",
  "type",
  "assignee",
  "reporter",
  "label",
  "sprint",
  "parent",
  "epic",
  "key",
  "project",
  "field",
  "is",
]);
const orderedFields = new Set<QueryField>(["priority"]);
const dateFields = new Set<QueryField>(["created", "updated", "due", "start", "resolved"]);

function isWhitespace(character: string): boolean {
  return /\s/.test(character);
}

function isFieldOperator(character: string): boolean {
  return character === ":" || character === "!" || character === ">" || character === "<";
}

function readWord(input: string, start: number): { value: string; end: number } {
  let end = start;
  while (end < input.length && !isWhitespace(input[end] ?? "")) {
    end += 1;
  }
  return { value: input.slice(start, end), end };
}

function readIdentifier(input: string, start: number): { value: string; end: number } {
  let end = start;
  while (
    end < input.length &&
    !isWhitespace(input[end] ?? "") &&
    !isFieldOperator(input[end] ?? "")
  ) {
    end += 1;
  }
  return { value: input.slice(start, end), end };
}

function readQuoted(input: string, start: number): { value: string; end: number } {
  let value = "";
  let index = start + 1;

  while (index < input.length) {
    const character = input[index] ?? "";
    if (character === "\\" && index + 1 < input.length) {
      value += input[index + 1] ?? "";
      index += 2;
      continue;
    }

    if (character === '"') {
      return { value, end: index + 1 };
    }

    value += character;
    index += 1;
  }

  throw new QueryParseError(
    "UNCLOSED_QUOTE",
    "Close the quoted value",
    start,
    input.length - start,
  );
}

function readList(input: string, start: number): { values: string[]; end: number } {
  const values: string[] = [];
  let index = start + 1;
  let current = "";

  while (index < input.length) {
    const character = input[index] ?? "";

    if (character === '"') {
      const quoted = readQuoted(input, index);
      current += quoted.value;
      index = quoted.end;
      continue;
    }

    if (character === ",") {
      if (current.trim()) {
        values.push(current.trim());
      }
      current = "";
      index += 1;
      continue;
    }

    if (character === ")") {
      if (current.trim()) {
        values.push(current.trim());
      }

      if (values.length === 0) {
        throw new QueryParseError("INVALID_LIST", "Add at least one list value", start, 1);
      }

      return { values, end: index + 1 };
    }

    current += character;
    index += 1;
  }

  throw new QueryParseError("INVALID_LIST", "Close the list with )", start, input.length - start);
}

function readValues(input: string, start: number): { values: string[]; end: number } {
  if (input[start] === "(") {
    return readList(input, start);
  }

  if (input[start] === '"') {
    const quoted = readQuoted(input, start);
    return { values: [quoted.value], end: quoted.end };
  }

  const word = readWord(input, start);
  const values = word.value
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (values.length === 0) {
    throw new QueryParseError("MISSING_VALUE", "Add a value for the filter", start, 1);
  }

  return { values, end: word.end };
}

function validateOperator(field: QueryField, operator: QueryOperator, position: number): void {
  const allowed = dateFields.has(field)
    ? true
    : orderedFields.has(field)
      ? true
      : equalityFields.has(field) && (operator === ":" || operator === "!=");

  if (!allowed) {
    throw new QueryParseError(
      "INVALID_OPERATOR",
      `The ${field} filter does not support ${operator}`,
      position,
      operator.length,
    );
  }
}

function quoteValue(value: string): string {
  return /[\s"]/.test(value) ? `"${value.replaceAll('"', '\\"')}"` : value;
}

export function serializeQuery(query: IssueQuery): string {
  const base = query.terms
    .map((term) => {
      const prefix = term.negated ? "-" : "";

      if (term.kind === "text") {
        return `${prefix}${quoteValue(term.value)}`;
      }

      const values =
        term.values.length > 1
          ? `(${term.values.map(quoteValue).join(",")})`
          : quoteValue(term.values[0] ?? "");

      return `${prefix}${term.field}${term.operator}${values}`;
    })
    .join(" ");
  return query.orderBy
    ? `${base} ORDER BY ${query.orderBy.field} ${query.orderBy.direction.toUpperCase()}`
    : base;
}

export function parseQuery(input: string): IssueQuery {
  const orderMatch =
    /\border\s+by\s+(updated|created|priority|due|key|status|title)\s*(asc|desc)?\s*$/i.exec(input);
  const orderBy: IssueSort | undefined = orderMatch
    ? {
        field: orderMatch[1]?.toLowerCase() as IssueSort["field"],
        direction: (orderMatch[2]?.toLowerCase() as "asc" | "desc" | undefined) ?? "desc",
      }
    : undefined;
  const source = orderMatch && orderMatch.index >= 0 ? input.slice(0, orderMatch.index) : input;
  const terms: QueryTerm[] = [];
  let index = 0;

  while (index < source.length) {
    if (isWhitespace(source[index] ?? "")) {
      index += 1;
      continue;
    }

    const termStart = index;
    let negated = false;

    if (source[index] === "-") {
      negated = true;
      index += 1;
    }

    if (index >= source.length || isWhitespace(source[index] ?? "")) {
      throw new QueryParseError("EMPTY_TERM", "A filter needs a value after -", termStart, 1);
    }

    if (source[index] === '"') {
      const quoted = readQuoted(source, index);
      terms.push({ kind: "text", value: quoted.value, negated });
      index = quoted.end;
      continue;
    }

    const identifier = readIdentifier(source, index);
    const operatorCharacter = source[identifier.end] ?? "";
    let operator: QueryOperator | null = null;
    let operatorLength = 1;

    if (operatorCharacter === ":" || operatorCharacter === ">") {
      operator = operatorCharacter;
      if (source[identifier.end + 1] === "=") {
        operator = `${operatorCharacter}=` as QueryOperator;
        operatorLength = 2;
      }
    } else if (operatorCharacter === "<") {
      operator = "<";
      if (source[identifier.end + 1] === "=") {
        operator = "<=";
        operatorLength = 2;
      }
    } else if (operatorCharacter === "!" && source[identifier.end + 1] === "=") {
      operator = "!=";
      operatorLength = 2;
    }

    if (!operator) {
      const word = readWord(source, index);
      terms.push({ kind: "text", value: word.value, negated });
      index = word.end;
      continue;
    }

    const fieldName = identifier.value.toLowerCase();
    if (!fieldSet.has(fieldName)) {
      throw new QueryParseError(
        "UNKNOWN_FIELD",
        `Unknown filter field ${identifier.value}`,
        termStart + (negated ? 1 : 0),
        identifier.value.length,
      );
    }

    const field = fieldName as QueryField;
    validateOperator(field, operator, identifier.end);

    const valueStart = identifier.end + operatorLength;

    if (valueStart >= source.length || isWhitespace(source[valueStart] ?? "")) {
      throw new QueryParseError(
        "MISSING_VALUE",
        `Add a value for ${field}`,
        identifier.end,
        operatorLength,
      );
    }

    const values = readValues(source, valueStart);
    terms.push({
      kind: "field",
      field,
      operator,
      values: values.values,
      negated,
    });
    index = values.end;
  }

  return { terms, orderBy };
}
