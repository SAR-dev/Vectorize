import { cjkRuns, isCjkCharacter, normalizeForSearch } from "./normalize";

export type SearchRun = {
  cjk: boolean;
  text: string;
  tokens: string[];
};

export type SearchQuery = {
  tsquery: string | null;
  likeTerm: string | null;
  oneCharacterCjk: boolean;
  highlightTerms: string[];
};

const WORD_PATTERN = /[a-z0-9]+(?:[-_][a-z0-9]+)*/g;

export function tokenizeRuns(input: string): SearchRun[] {
  const normalized = normalizeForSearch(input);
  const runs: SearchRun[] = [];

  for (const run of cjkRuns(normalized)) {
    if (isCjkCharacter(run.text[0] ?? "")) {
      const characters = Array.from(run.text);
      const tokens =
        characters.length === 1
          ? characters
          : characters
              .slice(0, -1)
              .map((character, index) => `${character}${characters[index + 1]}`);

      runs.push({ cjk: true, text: run.text, tokens });
    } else {
      const tokens = run.text.match(WORD_PATTERN) ?? [];
      runs.push({ cjk: false, text: run.text, tokens });
    }
  }

  return runs.filter((run) => run.tokens.length > 0);
}

/**
 * NFKC-normalized, lowercase search text. CJK runs become overlapping bigrams; a one-character
 * CJK run stays as one token. Latin identifiers keep internal `-` and `_`.
 */
export function tokenizeForSearch(input: string): string {
  // Keep the generated tsvector below PostgreSQL's 1 MB limit even for maximum-length bodies.
  return tokenizeRuns(input.slice(0, 50_000))
    .flatMap((run) => run.tokens)
    .join(" ");
}

function quoteLexeme(token: string): string {
  return `'${token.replaceAll("'", "''")}'`;
}

/**
 * Builds a `to_tsquery` expression and the UI hint. The caller must pass `tsquery` as a bound
 * parameter to `to_tsquery('simple', $1)`.
 */
export function buildSearchQuery(input: string): SearchQuery {
  const runs = tokenizeRuns(input);
  const groups: string[] = [];
  const highlightTerms = new Set<string>();
  let oneCharacterCjk = false;
  let likeTerm: string | null = null;

  const lastRun = runs.at(-1);
  const trailingLatin = lastRun ? !lastRun.cjk : false;

  for (const run of runs) {
    if (run.cjk) {
      const characters = Array.from(run.text);
      if (characters.length === 1) {
        oneCharacterCjk = true;
        if (runs.length === 1) {
          likeTerm = run.text;
        }
        continue;
      }

      highlightTerms.add(run.text);
      groups.push(run.tokens.map(quoteLexeme).join("<->"));
      continue;
    }

    for (const token of run.tokens) {
      highlightTerms.add(token);
    }

    const isTrailingWord = trailingLatin && run === lastRun;
    groups.push(
      run.tokens
        .map((token, index) =>
          isTrailingWord && index === run.tokens.length - 1
            ? `${quoteLexeme(token)}:*`
            : quoteLexeme(token),
        )
        .join(" & "),
    );
  }

  return {
    tsquery: groups.length > 0 ? groups.join(" & ") : null,
    likeTerm,
    oneCharacterCjk,
    highlightTerms: [...highlightTerms],
  };
}
