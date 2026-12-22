import type { Pool } from "pg";
import type { OptionRule } from "../domain/configuration/validateConfiguration.js";
import { parseBillingUnit } from "../types/billingUnit.js";
import type { SolutionOption } from "../types/solutionOption.js";
import type { OptionRepository } from "./optionRepository.js";

type OptionRow = Omit<SolutionOption, "priceCents" | "billingUnit"> & { priceCents: string; billingUnit: string };

export function createPostgresOptionRepository(pool: Pool): OptionRepository {
  return {
    async findBySolutionId(solutionId) {
      // $1 es un parámetro: el valor viaja separado del SQL (protege contra inyección SQL).
      const [optionsResult, rulesResult] = await Promise.all([
        pool.query<OptionRow>(
          `SELECT id, solution_id AS "solutionId", name, description,
                  price_cents AS "priceCents", billing_unit AS "billingUnit", status
           FROM solution_options
           WHERE solution_id = $1
           ORDER BY id`,
          [solutionId],
        ),
        pool.query<OptionRule>(
          `SELECT option_id AS "optionId", type, related_option_id AS "relatedOptionId"
           FROM option_rules
           WHERE solution_id = $1
           ORDER BY option_id, type, related_option_id`,
          [solutionId],
        ),
      ]);
      return {
        options: optionsResult.rows.map((row) => ({
          ...row,
          priceCents: Number(row.priceCents),
          billingUnit: parseBillingUnit(row.billingUnit),
        })),
        rules: rulesResult.rows,
      };
    },
  };
}
