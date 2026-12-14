export type Category = "CRM" | "ERP" | "Gestión comercial" | "Operaciones" | "Automatización";

export interface Solution {
  id: string;
  name: string;
  description: string;
  category: Category;
  features: string[];
  licenseType: string;
  /** Dinero en centavos (entero) para evitar errores de punto flotante. */
  basePriceCents: number;
  currency: "MXN";
  status: "active" | "inactive";
}
