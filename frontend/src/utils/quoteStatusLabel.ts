import type { QuoteStatus } from "../types/savedQuote";

const LABELS: Record<QuoteStatus, string> = {
  draft: "Borrador",
  sent: "Enviada",
  accepted: "Aceptada",
};

export function quoteStatusLabel(status: QuoteStatus): string {
  // El fallback solo protege si la API enviara un estado inesperado en runtime.
  return LABELS[status] ?? status;
}
