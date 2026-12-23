import { useState } from "react";
import { changeQuoteStatus } from "../services/quotesApi";
import type { QuoteStatus } from "../types/savedQuote";

const ACTIONS: Record<QuoteStatus, { to: QuoteStatus; label: string } | null> = {
  draft: { to: "sent", label: "Marcar como enviada" },
  sent: { to: "accepted", label: "Marcar como aceptada" },
  accepted: null,
};

interface Props {
  id: string;
  status: QuoteStatus;
  onChanged: () => void;
}

export function StatusActions({ id, status, onChanged }: Props) {
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const action = ACTIONS[status];
  if (!action) return null;

  async function change(to: QuoteStatus) {
    setSending(true);
    setFailed(false);
    try {
      await changeQuoteStatus(id, to);
      onChanged(); // También tras un 409: se vuelve a leer el estado real.
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <p>
      <button type="button" disabled={sending} onClick={() => change(action.to)}>
        {sending ? "Guardando…" : action.label}
      </button>
      {failed && <span role="alert"> No se pudo cambiar el estado. Intenta de nuevo.</span>}
    </p>
  );
}
