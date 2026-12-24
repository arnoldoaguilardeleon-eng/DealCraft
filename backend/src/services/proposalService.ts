import type { ConfigurationError } from "../domain/configuration/validateConfiguration.js";
import type { Quote } from "../domain/quote/calculateQuote.js";
import { canTransition } from "../domain/quote/statusTransitions.js";
import type { ProposalRepository } from "../repositories/proposalRepository.js";
import type { ProposalItem } from "../schemas/proposalBody.js";
import type { SavedProposal } from "../types/savedProposal.js";
import type { QuoteStatus } from "../types/savedQuote.js";
import type { ConfigurationService } from "./configurationService.js";

export interface ProposalPreview {
  currency: "MXN";
  quotes: Array<{ solutionId: string; quote: Quote }>;
  monthlyTotalCents: number;
}

export type ProposalOutcome =
  | { kind: "solution_not_found"; solutionIds: string[] }
  | { kind: "users_required"; solutionIds: string[] }
  | { kind: "invalid"; errors: Array<ConfigurationError & { solutionId: string }> }
  | { kind: "quoted"; proposal: ProposalPreview };

export type CreateProposalOutcome =
  | Exclude<ProposalOutcome, { kind: "quoted" }>
  | { kind: "created"; saved: SavedProposal };

export type ProposalStatusOutcome =
  | { kind: "not_found" }
  | { kind: "conflict" }
  | { kind: "updated"; saved: SavedProposal };

export function createProposalService(configuration: ConfigurationService, repository: ProposalRepository) {
  const service = {
    /** Recalcula siempre en el servidor y guarda el resultado. */
    async create(clientName: string, items: ProposalItem[]): Promise<CreateProposalOutcome> {
      const outcome = await service.preview(items);
      if (outcome.kind !== "quoted") return outcome;
      const { monthlyTotalCents, quotes } = outcome.proposal;
      const saved = await repository.save({
        clientName,
        monthlyTotalCents,
        quotes: quotes.map(({ solutionId, quote }) => ({
          solutionId,
          quote,
          users: items.find((item) => item.solutionId === solutionId)?.users ?? null,
        })),
      });
      return { kind: "created", saved };
    },

    list: () => repository.list(),
    findById: (id: string) => repository.findById(id),

    /** Solo cambia el estado de la propuesta: precios y cotizaciones no se tocan. */
    async changeStatus(id: string, to: QuoteStatus): Promise<ProposalStatusOutcome> {
      const current = await repository.findById(id);
      if (!current) return { kind: "not_found" };
      const from = current.status;
      if (!canTransition(from, to) || !(await repository.updateStatus(id, from, to))) return { kind: "conflict" };
      return { kind: "updated", saved: { ...current, status: to } };
    },

    /** Cotiza cada solución con las mismas reglas y precios de siempre. Si una falla, falla toda. */
    async preview(items: ProposalItem[]): Promise<ProposalOutcome> {
      const notFound: string[] = [];
      const usersRequired: string[] = [];
      const errors: Array<ConfigurationError & { solutionId: string }> = [];
      const quotes: ProposalPreview["quotes"] = [];

      for (const { solutionId, optionIds, users } of items) {
        const outcome = await configuration.quote(solutionId, optionIds, users);
        switch (outcome.kind) {
          case "solution_not_found":
            notFound.push(solutionId);
            break;
          case "users_required":
            usersRequired.push(solutionId);
            break;
          case "invalid":
            errors.push(...outcome.errors.map((error) => ({ solutionId, ...error })));
            break;
          case "quoted":
            quotes.push({ solutionId, quote: outcome.quote });
        }
      }

      if (notFound.length > 0) return { kind: "solution_not_found", solutionIds: notFound };
      if (usersRequired.length > 0) return { kind: "users_required", solutionIds: usersRequired };
      if (errors.length > 0) return { kind: "invalid", errors };

      const monthlyTotalCents = quotes.reduce((total, { quote }) => total + quote.monthlyTotalCents, 0);
      if (!Number.isSafeInteger(monthlyTotalCents)) throw new Error("El total excede el rango seguro de enteros");
      return { kind: "quoted", proposal: { currency: "MXN", quotes, monthlyTotalCents } };
    },
  };
  return service;
}

export type ProposalService = ReturnType<typeof createProposalService>;
