import type { Quote } from "./configurator.js";

/** Debe coincidir con QuoteStatus del backend y con el CHECK de quotes.status en PostgreSQL. */
export type QuoteStatus = "draft" | "sent" | "accepted";

/** Cotización guardada, tal como la devuelve POST/GET /api/quotes. */
export interface SavedQuote {
  id: string;
  solutionId: string;
  users: number | null;
  status: QuoteStatus;
  /** ISO 8601 en UTC. */
  createdAt: string;
  quote: Quote;
}

/** Fila de GET /api/quotes. */
export interface QuoteSummary {
  id: string;
  solutionId: string;
  status: QuoteStatus;
  users: number | null;
  createdAt: string;
  currency: "MXN";
  monthlyTotalCents: number;
}
