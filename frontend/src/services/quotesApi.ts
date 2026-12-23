import type { QuoteStatus, QuoteSummary, SavedQuote } from "../types/savedQuote";
import { NotFoundError } from "./configuratorApi";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

const unexpected = () => new Error("La API respondió con un formato inesperado");

/** Comprueba la forma mínima de lo que llega: TypeScript no valida datos en tiempo de ejecución. */
function toSavedQuote(body: unknown): SavedQuote {
  if (!isRecord(body) || !isRecord(body.data)) throw unexpected();
  const { data } = body;
  if (typeof data.id !== "string" || !isRecord(data.quote) || !Array.isArray(data.quote.lines)) throw unexpected();
  if (typeof data.quote.monthlyTotalCents !== "number") throw unexpected();
  return data as unknown as SavedQuote;
}

export type CreateQuoteResult = { kind: "created"; saved: SavedQuote } | { kind: "invalid" };

/**
 * Pide al backend que guarde la cotización. Solo se envía la SELECCIÓN (y los usuarios):
 * el servidor vuelve a validar y a calcular con los precios de la base de datos.
 */
export async function createQuote(
  solutionId: string,
  optionIds: string[],
  users: number | undefined,
  signal?: AbortSignal,
): Promise<CreateQuoteResult> {
  const response = await fetch("/api/quotes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(users === undefined ? { solutionId, optionIds } : { solutionId, optionIds, users }),
    signal,
  });
  if (response.status === 404) throw new NotFoundError();
  if (response.status === 422) return { kind: "invalid" };
  if (response.status !== 201) throw new Error(`La API respondió ${response.status}`);
  return { kind: "created", saved: toSavedQuote(await response.json()) };
}

export async function fetchSavedQuote(id: string, signal: AbortSignal): Promise<SavedQuote> {
  const response = await fetch(`/api/quotes/${encodeURIComponent(id)}`, { signal });
  if (response.status === 404) throw new NotFoundError();
  if (!response.ok) throw new Error(`La API respondió ${response.status}`);
  return toSavedQuote(await response.json());
}

export async function listQuotes(signal: AbortSignal): Promise<QuoteSummary[]> {
  const response = await fetch("/api/quotes", { signal });
  if (!response.ok) throw new Error(`La API respondió ${response.status}`);
  const body: unknown = await response.json();
  if (!isRecord(body) || !Array.isArray(body.data)) throw unexpected();
  return body.data as QuoteSummary[];
}

/** Un 409 significa que el estado ya cambió: no es un fallo, hay que volver a leer. */
export async function changeQuoteStatus(id: string, status: QuoteStatus): Promise<void> {
  const response = await fetch(`/api/quotes/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!response.ok && response.status !== 409) throw new Error(`La API respondió ${response.status}`);
}
