import type { BillingUnit } from "./billingUnit.js";

export interface SolutionOption {
  id: string;
  solutionId: string;
  name: string;
  description: string;
  /** Dinero en centavos (entero). */
  priceCents: number;
  billingUnit: BillingUnit;
  status: "active" | "inactive";
}
