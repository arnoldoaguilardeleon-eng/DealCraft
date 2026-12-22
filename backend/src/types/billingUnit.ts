/**
 * Unidades de cobro permitidas. Es la única fuente de verdad en TypeScript:
 * debe coincidir con el CHECK de la columna billing_unit en PostgreSQL
 * (migración 002) y con el tipo BillingUnit del frontend.
 */
export const BILLING_UNITS = ["per_user", "per_organization"] as const;

export type BillingUnit = (typeof BILLING_UNITS)[number];

export function isBillingUnit(value: unknown): value is BillingUnit {
  return typeof value === "string" && (BILLING_UNITS as readonly string[]).includes(value);
}

/** Convierte un valor externo (p. ej. una fila de la base) o falla: nunca se asume un valor por defecto. */
export function parseBillingUnit(value: unknown): BillingUnit {
  if (!isBillingUnit(value)) {
    throw new Error(`Unidad de cobro no permitida: ${JSON.stringify(value)}`);
  }
  return value;
}
