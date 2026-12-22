import type { BillingUnit } from "./billingUnit.js";

export type Category = "CRM" | "ERP" | "Gestión comercial" | "Operaciones" | "Automatización";

export interface Solution {
  id: string;
  name: string;
  description: string;
  category: Category;
  features: string[];
  /** Texto comercial libre. Para saber cómo se cobra, la referencia es billingUnit. */
  licenseType: string;
  /** Cómo se cobra la licencia base. Dato estructurado, no se deduce de licenseType. */
  billingUnit: BillingUnit;
  /** Dinero en centavos (entero) para evitar errores de punto flotante. */
  basePriceCents: number;
  currency: "MXN";
  status: "active" | "inactive";
}
