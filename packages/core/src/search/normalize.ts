const CJK_PATTERN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

export function isCjkCharacter(character: string): boolean {
  return CJK_PATTERN.test(character);
}

export function normalizeForSearch(input: string): string {
  return input.normalize("NFKC").toLowerCase();
}

export type TextRun = {
  text: string;
};

/** Splits normalized text into contiguous CJK and non-CJK runs. */
export function cjkRuns(input: string): TextRun[] {
  const runs: TextRun[] = [];
  let current = "";
  let currentCjk: boolean | null = null;

  for (const character of input) {
    const cjk = isCjkCharacter(character);

    if (currentCjk === null) {
      current = character;
      currentCjk = cjk;
      continue;
    }

    if (cjk === currentCjk) {
      current += character;
      continue;
    }

    runs.push({ text: current });
    current = character;
    currentCjk = cjk;
  }

  if (current) {
    runs.push({ text: current });
  }

  return runs;
}
