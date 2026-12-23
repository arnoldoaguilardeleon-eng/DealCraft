import { randomUUID } from "node:crypto";
import type { NewSavedQuote, SavedQuote } from "../types/savedQuote.js";

/** Contrato de acceso a datos de cotizaciones guardadas. */
export interface QuoteRepository {
  save(quote: NewSavedQuote): Promise<SavedQuote>;
  findById(id: string): Promise<SavedQuote | undefined>;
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
  };
}

export const inMemoryQuoteRepository = createInMemoryQuoteRepository();
