/**
 * Phase 7 §7.2 — pure display helpers for the 400px popup. Extracted from the
 * components so the truncation/collapse rules are unit-testable.
 */

/** §7.2: explanation is cut at 200 characters with an inline "more" toggle. */
export const EXPLANATION_LIMIT = 200;

/** §7.2: red flags and action steps collapse beyond 3 items. */
export const COLLAPSED_ITEM_LIMIT = 3;

export interface TruncatedText {
  text: string;
  truncated: boolean;
}

export function truncateExplanation(
  explanation: string,
  limit: number = EXPLANATION_LIMIT,
): TruncatedText {
  if (explanation.length <= limit) return { text: explanation, truncated: false };
  return { text: `${explanation.slice(0, limit).trimEnd()}...`, truncated: true };
}

/** First `limit` items plus the hidden remainder count. */
export function collapseItems<T>(
  items: readonly T[],
  limit: number = COLLAPSED_ITEM_LIMIT,
): { visible: T[]; hiddenCount: number } {
  if (items.length <= limit) return { visible: [...items], hiddenCount: 0 };
  return { visible: items.slice(0, limit), hiddenCount: items.length - limit };
}

/** "1 token" / "3 tokens" — used by the compact PII notice. */
export function tokenLabel(count: number): string {
  return count === 1 ? "1 token" : `${count} tokens`;
}

/**
 * Count anonymization placeholders in stripped text. The WASM stripper emits
 * `[EMAIL]`, `[PHONE]`, `[NAME]`, `[ADDRESS]`, `[CREDENTIAL]`.
 */
export function countAnonymizedTokens(stripped: string): number {
  const matches = stripped.match(/\[(EMAIL|PHONE|NAME|ADDRESS|CREDENTIAL)\]/g);
  return matches === null ? 0 : matches.length;
}
