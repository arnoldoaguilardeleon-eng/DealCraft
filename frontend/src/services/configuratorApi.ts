import type { Solution } from "../types/solution";
import type { ConfigurationIssue, SolutionOption, ValidationResult } from "../types/configurator";

export class NotFoundError extends Error {
  constructor() {
    super("No encontrado");
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

const unexpected = () => new Error("La API respondió con un formato inesperado");

export async function fetchSolution(id: string, signal: AbortSignal): Promise<Solution> {
  const response = await fetch(`/api/solutions/${encodeURIComponent(id)}`, { signal });
  if (response.status === 404) throw new NotFoundError();
  if (!response.ok) throw new Error(`La API respondió ${response.status}`);
  const body: unknown = await response.json();
  if (!isRecord(body) || !isRecord(body.data)) throw unexpected();
  return body.data as unknown as Solution;
}

export async function fetchOptions(id: string, signal: AbortSignal): Promise<SolutionOption[]> {
  const response = await fetch(`/api/solutions/${encodeURIComponent(id)}/options`, { signal });
  if (response.status === 404) throw new NotFoundError();
  if (!response.ok) throw new Error(`La API respondió ${response.status}`);
  const body: unknown = await response.json();
  if (!isRecord(body) || !Array.isArray(body.data)) throw unexpected();
  return body.data as SolutionOption[];
}

/** Pregunta al backend si la selección es válida. El backend es quien decide. */
export async function validateSelection(
  id: string,
  optionIds: string[],
  signal: AbortSignal,
): Promise<ValidationResult> {
  const response = await fetch(`/api/solutions/${encodeURIComponent(id)}/configurations/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ optionIds }),
    signal,
  });
  if (response.status === 200) return { valid: true };
  if (response.status === 404) throw new NotFoundError();
  if (response.status === 422) {
    const body: unknown = await response.json();
    const details = isRecord(body) && isRecord(body.error) ? body.error.details : undefined;
    if (!Array.isArray(details)) throw unexpected();
    return { valid: false, issues: details as ConfigurationIssue[] };
  }
  throw new Error(`La API respondió ${response.status}`);
}
