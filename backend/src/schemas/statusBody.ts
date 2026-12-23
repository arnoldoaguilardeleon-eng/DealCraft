import type { QuoteStatus } from "../types/savedQuote.js";

/** Cuerpo de PATCH /api/quotes/:id/status: exactamente { status }. */
export function parseStatusBody(body: unknown): QuoteStatus | undefined {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return undefined;
  if (Object.keys(body).length !== 1) return undefined;
  const { status } = body as { status?: unknown };
  return status === "draft" || status === "sent" || status === "accepted" ? status : undefined;
}
