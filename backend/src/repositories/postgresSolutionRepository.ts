import type { Pool } from "pg";
import { parseBillingUnit } from "../types/billingUnit.js";
import type { Solution } from "../types/solution.js";
import type { SolutionRepository } from "./solutionRepository.js";

// pg entrega BIGINT como texto para no perder precisión, y billing_unit llega como text
// cualquiera: ambos se convierten/validan en toSolution().
export type SolutionRow = Omit<Solution, "basePriceCents" | "billingUnit"> & {
  basePriceCents: string;
  billingUnit: string;
};

export function toSolution(row: SolutionRow): Solution {
  return {
    ...row,
    basePriceCents: Number(row.basePriceCents),
    // Falla en voz alta si la base contiene algo fuera de BILLING_UNITS (nunca se asume un valor).
    billingUnit: parseBillingUnit(row.billingUnit),
  };
}

export function createPostgresSolutionRepository(pool: Pool): SolutionRepository {
  return {
    async findAll() {
      const result = await pool.query<SolutionRow>(`
        SELECT id, name, description, category, features,
               license_type     AS "licenseType",
               billing_unit     AS "billingUnit",
               base_price_cents AS "basePriceCents",
               currency, status
        FROM solutions
        ORDER BY base_price_cents, id
      `);
      return result.rows.map(toSolution);
    },
  };
}
