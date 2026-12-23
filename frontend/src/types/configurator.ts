import type { BillingUnit } from "./solution.js";

export interface SolutionOption {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  billingUnit: BillingUnit;
}

/** Un problema que el backend encontró en la selección. */
export interface ConfigurationIssue {
  code: string;
  optionId: string;
  relatedOptionId?: string;
}

export type ValidationResult = { valid: true } | { valid: false; issues: ConfigurationIssue[] };

/** Cotización calculada por el backend. Todos los importes son centavos mensuales, sin impuestos. */
export interface QuoteLine {
  id: string;
  name: string;
  kind: "base" | "option";
  billingUnit: BillingUnit;
  unitPriceCents: number;
  quantity: number;
  totalCents: number;
}

export interface Quote {
  currency: string;
  lines: QuoteLine[];
  subtotals: Record<BillingUnit, number>;
  monthlyTotalCents: number;
}

/** Cantidad de usuarios que el backend acepta (debe coincidir con MAX_USERS del backend). */
export const MAX_USERS = 10000;
