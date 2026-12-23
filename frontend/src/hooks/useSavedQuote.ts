import { useEffect, useState } from "react";
import { NotFoundError } from "../services/configuratorApi";
import { fetchSavedQuote } from "../services/quotesApi";
import type { SavedQuote } from "../types/savedQuote";

export type SavedQuoteState =
  | { status: "loading" }
  | { status: "not_found" }
  | { status: "error"; message: string }
  | { status: "ready"; saved: SavedQuote };

export function useSavedQuote(id: string) {
  const [state, setState] = useState<SavedQuoteState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });

    fetchSavedQuote(id, controller.signal)
      .then((saved) => setState({ status: "ready", saved }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof NotFoundError) setState({ status: "not_found" });
        else setState({ status: "error", message: error instanceof Error ? error.message : "Error desconocido" });
      });

    return () => controller.abort();
  }, [id, attempt]);

  return { state, retry: () => setAttempt((n) => n + 1) };
}
