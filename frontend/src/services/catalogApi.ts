import type { Solution } from "../types/solution";

export async function fetchSolutions(signal: AbortSignal): Promise<Solution[]> {
  const response = await fetch("/api/solutions", { signal });
  // fetch NO lanza error con un 404 o 500: hay que revisarlo a mano.
  if (!response.ok) {
    throw new Error(`La API respondió ${response.status}`);
  }
  const body: unknown = await response.json();
  // TypeScript no valida datos en tiempo de ejecución: comprobamos la forma.
  if (typeof body !== "object" || body === null || !("data" in body) || !Array.isArray(body.data)) {
    throw new Error("La API respondió con un formato inesperado");
  }
  return body.data as Solution[];
}
