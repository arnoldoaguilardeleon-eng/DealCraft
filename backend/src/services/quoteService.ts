import type { QuoteRepository } from "../repositories/quoteRepository.js";
import type { SavedQuote } from "../types/savedQuote.js";
import type { ConfigurationService, QuoteOutcome } from "./configurationService.js";

export type CreateOutcome = Exclude<QuoteOutcome, { kind: "quoted" }> | { kind: "created"; saved: SavedQuote };

export function createQuoteService(configuration: ConfigurationService, repository: QuoteRepository) {
  return {
    /** Recalcula SIEMPRE en el servidor (con precios de la base) y guarda el resultado. */
    async create(solutionId: string, optionIds: string[], users: number | undefined): Promise<CreateOutcome> {
      const outcome = await configuration.quote(solutionId, optionIds, users);
      if (outcome.kind !== "quoted") return outcome;
      const saved = await repository.save({ solutionId, users: users ?? null, quote: outcome.quote });
      return { kind: "created", saved };
    },

    findById(id: string) {
      return repository.findById(id);
    },
  };
}

export type QuoteService = ReturnType<typeof createQuoteService>;
