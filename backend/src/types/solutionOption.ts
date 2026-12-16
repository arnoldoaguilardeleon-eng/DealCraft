export interface SolutionOption {
  id: string;
  solutionId: string;
  name: string;
  description: string;
  /** Dinero en centavos (entero). */
  priceCents: number;
  billingUnit: "per_user" | "per_organization";
  status: "active" | "inactive";
}
