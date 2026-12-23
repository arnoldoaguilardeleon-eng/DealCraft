import { parseQuoteBody } from "./quoteBody.js";

export type ParsedCreateQuoteBody =
  | { ok: true; solutionId: string; optionIds: string[]; users: number | undefined }
  | { ok: false; message: string };

/** Cuerpo de POST /api/quotes: { solutionId, optionIds, users? }. Cualquier otro campo se rechaza. */
export function parseCreateQuoteBody(body: unknown): ParsedCreateQuoteBody {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, message: "El cuerpo debe ser un objeto JSON" };
  }
  const { solutionId, ...rest } = body as { solutionId?: unknown };
  if (typeof solutionId !== "string" || solutionId.length === 0 || solutionId.length > 100) {
    return { ok: false, message: "solutionId debe ser un texto no vacío" };
  }
  const parsed = parseQuoteBody(rest);
  return parsed.ok ? { ...parsed, solutionId } : parsed;
}
