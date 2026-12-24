import { randomUUID } from "node:crypto";
import type { NewProposal, ProposalSummary, SavedProposal } from "../types/savedProposal.js";
import type { QuoteStatus } from "../types/savedQuote.js";
import type { QuoteRepository } from "./quoteRepository.js";

export interface ProposalRepository {
  /** Guarda la propuesta con todas sus cotizaciones, o nada. */
  save(proposal: NewProposal): Promise<SavedProposal>;
  findById(id: string): Promise<SavedProposal | undefined>;
  /** Las 50 más recientes. */
  list(): Promise<ProposalSummary[]>;
  /** Cambia el estado solo si sigue siendo `from`. Devuelve false si no cambió nada. */
  updateStatus(id: string, from: QuoteStatus, to: QuoteStatus): Promise<boolean>;
}

/** Para pruebas y desarrollo sin base. Las cotizaciones viven en el repositorio de cotizaciones. */
export function createInMemoryProposalRepository(quoteRepository: QuoteRepository): ProposalRepository {
  const store = new Map<string, { summary: ProposalSummary; quoteIds: string[] }>();

  async function findById(id: string) {
    const found = store.get(id);
    if (!found) return undefined;
    const quotes = await Promise.all(found.quoteIds.map(async (quoteId) => (await quoteRepository.findById(quoteId))!));
    return { ...found.summary, quotes };
  }

  return {
    async save({ clientName, monthlyTotalCents, quotes }) {
      const id = randomUUID();
      const quoteIds: string[] = [];
      for (const quote of quotes) quoteIds.push((await quoteRepository.save({ ...quote, proposalId: id })).id);
      const summary: ProposalSummary = {
        id, clientName, status: "draft", createdAt: new Date().toISOString(), currency: "MXN", monthlyTotalCents,
      };
      store.set(id, { summary, quoteIds });
      return (await findById(id))!;
    },
    findById,
    async list() {
      return [...store.values()].reverse().slice(0, 50).map(({ summary }) => ({ ...summary }));
    },
    async updateStatus(id, from, to) {
      const found = store.get(id);
      if (!found || found.summary.status !== from) return false;
      found.summary.status = to;
      return true;
    },
  };
}
