import type { Quote } from "../domain/quote/calculateQuote.js";

export type QuoteStatus = "draft" | "sent" | "accepted";

/** Lo que se guarda: la cotización calculada más el contexto con el que se pidió. */
export interface NewSavedQuote {
  solutionId: string;
  users: number | null;
  quote: Quote;
  /** Solo en las cotizaciones que pertenecen a una propuesta. */
  proposalId?: string;
}

export interface SavedQuote extends NewSavedQuote {
  id: string;
  status: QuoteStatus;
  /** ISO 8601 en UTC. */
  createdAt: string;
}

/** Fila del listado: sin partidas. */
export interface QuoteSummary {
  id: string;
  solutionId: string;
  status: QuoteStatus;
  users: number | null;
  createdAt: string;
  currency: "MXN";
  monthlyTotalCents: number;
}
