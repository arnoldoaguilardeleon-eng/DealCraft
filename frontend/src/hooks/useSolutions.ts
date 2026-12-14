import { useEffect, useState } from "react";
import { fetchSolutions } from "../services/catalogApi";
import type { Solution } from "../types/solution";

// Unión discriminada: es imposible estar "cargando" y "con error" a la vez.
export type CatalogState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; solutions: Solution[] };

export function useSolutions() {
  const [state, setState] = useState<CatalogState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });

    fetchSolutions(AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]))
      .then((solutions) => setState({ status: "success", solutions }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return; // El componente ya no está en pantalla.
        const message = error instanceof Error ? error.message : "Error desconocido";
        setState({ status: "error", message });
      });

    return () => controller.abort();
  }, [attempt]);

  return { state, retry: () => setAttempt((n) => n + 1) };
}
