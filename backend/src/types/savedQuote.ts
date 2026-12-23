import type { Quote } from "../domain/quote/calculateQuote.js";

export type QuoteStatus = "draft" | "sent" | "accepted";

/** Lo que se guarda: la cotización calculada más el contexto con el que se pidió. */
export interface NewSavedQuote {
  solutionId: string;
  users: number | null;
  quote: Quote;
}

export interface SavedQuote extends NewSavedQuote {
  id: string;
  status: QuoteStatus;
  /** ISO 8601 en UTC. */
  createdAt: string;
}
