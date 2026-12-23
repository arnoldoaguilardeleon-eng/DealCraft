import type { NewSavedQuote, QuoteStatus, SavedQuote } from "./savedQuote.js";

export interface NewProposal {
  clientName: string;
  monthlyTotalCents: number;
  quotes: NewSavedQuote[];
}

/** Fila del historial: sin el detalle de las cotizaciones. */
export interface ProposalSummary {
  id: string;
  clientName: string;
  status: QuoteStatus;
  /** ISO 8601 en UTC. */
  createdAt: string;
  currency: "MXN";
  monthlyTotalCents: number;
}

export interface SavedProposal extends ProposalSummary {
  quotes: SavedQuote[];
}
