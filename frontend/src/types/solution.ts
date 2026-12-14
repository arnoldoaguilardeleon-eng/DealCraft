// Contrato de la API visto desde el cliente: solo lo que la pantalla usa.
export interface Solution {
  id: string;
  name: string;
  description: string;
  category: string;
  features: string[];
  licenseType: string;
  basePriceCents: number;
  currency: string;
}
