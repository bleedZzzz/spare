/**
 * Rough token estimate: ~4 characters per token. Deterministic and
 * dependency-free; good enough for budget assertions, not for billing.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}
