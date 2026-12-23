import { useEffect, useState } from "react";
import { NotFoundError, fetchOptions, fetchQuote, fetchSolution, validateSelection } from "../services/configuratorApi";
import { MAX_USERS, type Quote, type SolutionOption, type ValidationResult } from "../types/configurator";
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

export type QuoteState =
  | { status: "needs_users" }
  | { status: "loading" }
  | { status: "invalid" }
  | { status: "error"; message: string }
  | { status: "ready"; quote: Quote };

/** Texto del campo → entero válido, o undefined. El backend vuelve a validarlo. */
function parseUsers(text: string): number | undefined {
  if (!/^\d+$/.test(text.trim())) return undefined;
  const value = Number(text);
  return value >= 1 && value <= MAX_USERS ? value : undefined;
}

export function useConfigurator(solutionId: string) {
  const [page, setPage] = useState<PageState>({ status: "loading" });
  const [selected, setSelected] = useState<string[]>([]);
  const [validation, setValidation] = useState<ValidationState>({ status: "checking" });
  const [attempt, setAttempt] = useState(0);
  const [usersText, setUsersText] = useState("");
  const [quote, setQuote] = useState<QuoteState>({ status: "needs_users" });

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

  // 3. El total lo calcula el BACKEND con precios de la base; aquí solo se pide y se muestra.
  const users = parseUsers(usersText);
  const needsUsers =
    page.status === "ready" &&
    (page.solution.billingUnit === "per_user" ||
      page.options.some((option) => selected.includes(option.id) && option.billingUnit === "per_user"));

  useEffect(() => {
    if (!ready) return;
    if (needsUsers && users === undefined) {
      setQuote({ status: "needs_users" });
      return;
    }
    const controller = new AbortController();
    setQuote({ status: "loading" });

    fetchQuote(solutionId, selected, users, controller.signal)
      .then((result) => setQuote(result.kind === "quoted" ? { status: "ready", quote: result.quote } : { status: "invalid" }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setQuote({ status: "error", message: error instanceof Error ? error.message : "Error desconocido" });
      });

    return () => controller.abort();
  }, [ready, solutionId, selected, users, needsUsers]);

  function toggle(optionId: string) {
    setSelected((current) =>
      current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId],
    );
  }

  return {
    page,
    selected,
    validation,
    toggle,
    usersText,
    setUsersText,
    needsUsers,
    users,
    quote,
    retry: () => setAttempt((n) => n + 1),
  };
}
