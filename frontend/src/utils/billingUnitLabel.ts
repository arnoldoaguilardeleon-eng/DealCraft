import type { BillingUnit } from "../types/solution";

const LABELS: Record<BillingUnit, string> = {
  per_user: "por usuario al mes",
  per_organization: "por organización al mes",
};

export function billingUnitLabel(unit: BillingUnit): string {
  // El tipo ya impide valores fuera de BillingUnit; el fallback solo protege si la API enviara uno
  // inesperado en runtime (se muestra el valor crudo en vez de un hueco vacío).
  return LABELS[unit] ?? unit;
}
