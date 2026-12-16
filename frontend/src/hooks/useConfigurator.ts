import { useEffect, useState } from "react";
import { NotFoundError, fetchOptions, fetchSolution, validateSelection } from "../services/configuratorApi";
import type { SolutionOption, ValidationResult } from "../types/configurator";
import type { Solution } from "../types/solution";

export type PageState =
  | { status: "loading" }
  | { status: "not_found" }
  | { status: "error"; message: string }
  | { status: "ready"; solution: Solution; options: SolutionOption[] };

export type ValidationState =
  | { status: "checking" }
  | { status: "error"; message: string }
  | ({ status: "done" } & ValidationResult);

export function useConfigurator(solutionId: string) {
  const [page, setPage] = useState<PageState>({ status: "loading" });
  const [selected, setSelected] = useState<string[]>([]);
  const [validation, setValidation] = useState<ValidationState>({ status: "checking" });
  const [attempt, setAttempt] = useState(0);

  // 1. Cargar la solución y sus módulos.
  useEffect(() => {
    const controller = new AbortController();
    setPage({ status: "loading" });
    setSelected([]);

    Promise.all([fetchSolution(solutionId, controller.signal), fetchOptions(solutionId, controller.signal)])
      .then(([solution, options]) => setPage({ status: "ready", solution, options }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof NotFoundError) setPage({ status: "not_found" });
        else setPage({ status: "error", message: error instanceof Error ? error.message : "Error desconocido" });
      });

    return () => controller.abort();
  }, [solutionId, attempt]);

  // 2. Cada vez que cambia la selección, el BACKEND la valida.
  const ready = page.status === "ready";
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    setValidation({ status: "checking" });

    validateSelection(solutionId, selected, controller.signal)
      .then((result) => setValidation({ status: "done", ...result }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return; // Llegó una selección más nueva.
        setValidation({
          status: "error",
          message: error instanceof Error ? error.message : "Error desconocido",
        });
      });

    return () => controller.abort();
  }, [ready, solutionId, selected]);

  function toggle(optionId: string) {
    setSelected((current) =>
      current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId],
    );
  }

  return { page, selected, validation, toggle, retry: () => setAttempt((n) => n + 1) };
}
