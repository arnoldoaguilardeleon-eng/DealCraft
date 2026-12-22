// Contrato de la API visto desde el cliente: solo lo que la pantalla usa.

/** Debe coincidir con BILLING_UNITS del backend y con el CHECK de billing_unit en PostgreSQL. */
export type BillingUnit = "per_user" | "per_organization";

export interface Solution {
  id: string;
  name: string;
  description: string;
  category: string;
  features: string[];
  /** Texto comercial libre; para saber cómo se cobra, la referencia es billingUnit. */
  licenseType: string;
  billingUnit: BillingUnit;
  basePriceCents: number;
  currency: string;
}
