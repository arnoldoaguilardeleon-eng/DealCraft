import type { Pool } from "pg";
import type { Solution } from "../types/solution.js";
import type { SolutionRepository } from "./solutionRepository.js";

// pg entrega BIGINT como texto para no perder precisión: hay que convertirlo.
type SolutionRow = Omit<Solution, "basePriceCents"> & { basePriceCents: string };

export function createPostgresSolutionRepository(pool: Pool): SolutionRepository {
  return {
    async findAll() {
      const result = await pool.query<SolutionRow>(`
        SELECT id, name, description, category, features,
               license_type     AS "licenseType",
               base_price_cents AS "basePriceCents",
               currency, status
        FROM solutions
        ORDER BY base_price_cents, id
      `);
      return result.rows.map((row) => ({ ...row, basePriceCents: Number(row.basePriceCents) }));
    },
  };
}
