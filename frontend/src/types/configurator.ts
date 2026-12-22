import type { BillingUnit } from "./solution";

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
