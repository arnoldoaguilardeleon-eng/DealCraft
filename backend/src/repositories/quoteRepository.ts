import { randomUUID } from "node:crypto";
import type { NewSavedQuote, QuoteStatus, QuoteSummary, SavedQuote } from "../types/savedQuote.js";

/** Contrato de acceso a datos de cotizaciones guardadas. */
export interface QuoteRepository {
  save(quote: NewSavedQuote): Promise<SavedQuote>;
  findById(id: string): Promise<SavedQuote | undefined>;
  /** Cambia el estado solo si sigue siendo `from`. Devuelve false si no cambió nada. */
  updateStatus(id: string, from: QuoteStatus, to: QuoteStatus): Promise<boolean>;
  /** Las 50 más recientes. */
  list(): Promise<QuoteSummary[]>;
}

/** Para pruebas y desarrollo sin base: vive en memoria y se pierde al reiniciar. */
export function createInMemoryQuoteRepository(): QuoteRepository {
  const store = new Map<string, SavedQuote>();
  return {
    async save(quote) {
      const saved: SavedQuote = structuredClone({
        ...quote,
        id: randomUUID(),
        status: "draft",
        createdAt: new Date().toISOString(),
      });
      store.set(saved.id, saved);
      return structuredClone(saved);
    },
    async findById(id) {
      const found = store.get(id);
      return found && structuredClone(found);
    },
    async list() {
      return [...store.values()]
        .filter((saved) => !saved.proposalId)
        .reverse()
        .slice(0, 50)
        .map(({ id, solutionId, status, users, createdAt, quote }) => ({
          id, solutionId, status, users, createdAt, currency: quote.currency, monthlyTotalCents: quote.monthlyTotalCents,
        }));
    },
    async updateStatus(id, from, to) {
      const found = store.get(id);
      if (!found || found.status !== from) return false;
      found.status = to;
      return true;
    },
  };
}

export const inMemoryQuoteRepository = createInMemoryQuoteRepository();
