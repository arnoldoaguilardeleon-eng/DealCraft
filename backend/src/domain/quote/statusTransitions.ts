import type { QuoteStatus } from "../../types/savedQuote.js";

const NEXT: Record<QuoteStatus, QuoteStatus | null> = { draft: "sent", sent: "accepted", accepted: null };

export function canTransition(from: QuoteStatus, to: QuoteStatus): boolean {
  return NEXT[from] === to;
}
