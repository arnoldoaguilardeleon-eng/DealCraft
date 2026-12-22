import type { BillingUnit } from "../../types/billingUnit.js";

/** Una partida cotizable: la licencia base de la solución o un módulo adicional. */
export interface Priced {
  id: string;
  name: string;
  /** Centavos por unidad de cobro (por usuario o por organización, según billingUnit). */
  priceCents: number;
  billingUnit: BillingUnit;
}

export interface QuoteInput {
  base: Priced;
  options: Priced[];
  /** Número de usuarios. Solo se usa en partidas per_user; es obligatorio si hay alguna. */
  users?: number;
}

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
  currency: "MXN";
  /** Todos los importes son recurrentes mensuales, en centavos y sin impuestos. */
  lines: QuoteLine[];
  /** Desglose separado por unidad de cobro. */
  subtotals: Record<BillingUnit, number>;
  monthlyTotalCents: number;
}

export type QuoteResult = { ok: true; quote: Quote } | { ok: false; code: "USERS_REQUIRED" };

/**
 * Función pura: mismos datos, mismo resultado. No valida reglas del configurador
 * (eso lo hace validateConfiguration) ni lee precios del cliente.
 * Aritmética solo con enteros (centavos): sin decimales ni punto flotante.
 */
export function calculateQuote({ base, options, users }: QuoteInput): QuoteResult {
  const items: Array<[Priced, "base" | "option"]> = [[base, "base"], ...options.map((o): [Priced, "option"] => [o, "option"])];

  const needsUsers = items.some(([item]) => item.billingUnit === "per_user");
  if (needsUsers && (users === undefined || !Number.isInteger(users) || users < 1)) {
    return { ok: false, code: "USERS_REQUIRED" };
  }

  const lines: QuoteLine[] = items.map(([item, kind]) => {
    const quantity = item.billingUnit === "per_user" ? (users as number) : 1;
    return {
      id: item.id,
      name: item.name,
      kind,
      billingUnit: item.billingUnit,
      unitPriceCents: item.priceCents,
      quantity,
      totalCents: item.priceCents * quantity,
    };
  });

  const subtotals: Record<BillingUnit, number> = { per_user: 0, per_organization: 0 };
  for (const line of lines) subtotals[line.billingUnit] += line.totalCents;

  const monthlyTotalCents = subtotals.per_user + subtotals.per_organization;
  if (!Number.isSafeInteger(monthlyTotalCents)) throw new Error("El total excede el rango seguro de enteros");

  return { ok: true, quote: { currency: "MXN", lines, subtotals, monthlyTotalCents } };
}
