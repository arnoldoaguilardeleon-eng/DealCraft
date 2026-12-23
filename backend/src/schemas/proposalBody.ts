import { parseCreateQuoteBody } from "./createQuoteBody.js";

export interface ProposalItem {
  solutionId: string;
  optionIds: string[];
  users: number | undefined;
}

export type ParsedProposalBody = { ok: true; solutions: ProposalItem[] } | { ok: false; message: string };

export const MAX_SOLUTIONS = 10;

/** Cuerpo de la propuesta: { solutions: [{ solutionId, optionIds, users? }] }. Nada de precios ni totales. */
export function parseProposalBody(body: unknown): ParsedProposalBody {
  if (typeof body !== "object" || body === null || Array.isArray(body) || Object.keys(body).join() !== "solutions") {
    return { ok: false, message: "Se espera exactamente { solutions: [...] }" };
  }
  const { solutions } = body as { solutions: unknown };
  if (!Array.isArray(solutions) || solutions.length < 1 || solutions.length > MAX_SOLUTIONS) {
    return { ok: false, message: `solutions debe tener entre 1 y ${MAX_SOLUTIONS} elementos` };
  }

  const items: ProposalItem[] = [];
  for (const [index, entry] of solutions.entries()) {
    const parsed = parseCreateQuoteBody(entry);
    if (!parsed.ok) return { ok: false, message: `solutions[${index}]: ${parsed.message}` };
    const { solutionId, optionIds, users } = parsed;
    if (items.some((item) => item.solutionId === solutionId)) {
      return { ok: false, message: `La solución ${solutionId} está repetida` };
    }
    items.push({ solutionId, optionIds, users });
  }
  return { ok: true, solutions: items };
}

export type ParsedCreateProposalBody =
  | { ok: true; clientName: string; solutions: ProposalItem[] }
  | { ok: false; message: string };

/** Cuerpo de POST /api/proposals: el de la vista previa más clientName. */
export function parseCreateProposalBody(body: unknown): ParsedCreateProposalBody {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, message: "El cuerpo debe ser un objeto JSON" };
  }
  const { clientName, ...rest } = body as { clientName?: unknown };
  const name = typeof clientName === "string" ? clientName.trim() : "";
  if (name.length < 1 || name.length > 120) {
    return { ok: false, message: "clientName debe tener entre 1 y 120 caracteres" };
  }
  const parsed = parseProposalBody(rest);
  return parsed.ok ? { ...parsed, clientName: name } : parsed;
}
