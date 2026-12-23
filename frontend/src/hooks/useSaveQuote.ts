import { useState } from "react";
import { NotFoundError } from "../services/configuratorApi";
import { createQuote } from "../services/quotesApi";
import type { SavedQuote } from "../types/savedQuote";

export type SaveState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "error"; message: string };

/** Guarda la selección actual. Devuelve la cotización guardada, o undefined si no se pudo (el motivo queda en `state`). */
export function useSaveQuote() {
  const [state, setState] = useState<SaveState>({ status: "idle" });

  async function save(solutionId: string, optionIds: string[], users: number | undefined): Promise<SavedQuote | undefined> {
    if (state.status === "saving") return undefined; // Evita guardar dos veces con doble clic.
    setState({ status: "saving" });
    try {
      const result = await createQuote(solutionId, optionIds, users);
      if (result.kind === "invalid") {
        setState({ status: "error", message: "La configuración ya no es válida. Revisa los avisos y vuelve a intentarlo" });
        return undefined;
      }
      setState({ status: "idle" });
      return result.saved;
    } catch (error: unknown) {
      const message =
        error instanceof NotFoundError
          ? "Esa solución ya no está disponible"
          : error instanceof Error
            ? error.message
            : "Error desconocido";
      setState({ status: "error", message: `No pudimos guardar la cotización. ${message}` });
      return undefined;
    }
  }

  return { state, save };
}
