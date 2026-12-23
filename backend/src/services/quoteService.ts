import { canTransition } from "../domain/quote/statusTransitions.js";
import type { QuoteRepository } from "../repositories/quoteRepository.js";
import type { QuoteStatus, SavedQuote } from "../types/savedQuote.js";
import type { ConfigurationService, QuoteOutcome } from "./configurationService.js";

export type CreateOutcome = Exclude<QuoteOutcome, { kind: "quoted" }> | { kind: "created"; saved: SavedQuote };

export type StatusOutcome = { kind: "not_found" } | { kind: "conflict" } | { kind: "updated"; saved: SavedQuote };

export function createQuoteService(configuration: ConfigurationService, repository: QuoteRepository) {
  return {
    /** Recalcula SIEMPRE en el servidor (con precios de la base) y guarda el resultado. */
    async create(solutionId: string, optionIds: string[], users: number | undefined): Promise<CreateOutcome> {
      const outcome = await configuration.quote(solutionId, optionIds, users);
      if (outcome.kind !== "quoted") return outcome;
      const saved = await repository.save({ solutionId, users: users ?? null, quote: outcome.quote });
      return { kind: "created", saved };
    },

    async changeStatus(id: string, to: QuoteStatus): Promise<StatusOutcome> {
      const current = await repository.findById(id);
      if (!current) return { kind: "not_found" };
      const from = current.status;
      // El estado de una propuesta manda: sus cotizaciones no cambian por separado.
      if (current.proposalId || !canTransition(from, to) || !(await repository.updateStatus(id, from, to))) return { kind: "conflict" };
      return { kind: "updated", saved: { ...current, status: to } };
    },

    list() {
      return repository.list();
    },

    findById(id: string) {
      return repository.findById(id);
    },
  };
}

export type QuoteService = ReturnType<typeof createQuoteService>;
