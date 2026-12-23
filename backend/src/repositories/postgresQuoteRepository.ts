import type { Pool, PoolClient } from "pg";
import type { Quote, QuoteLine } from "../domain/quote/calculateQuote.js";
import { parseBillingUnit } from "../types/billingUnit.js";
import type { NewSavedQuote, SavedQuote, QuoteStatus, QuoteSummary } from "../types/savedQuote.js";
import type { QuoteRepository } from "./quoteRepository.js";

interface QuoteRow {
  proposalId?: string | null;
  id: string;
  solutionId: string;
  status: QuoteStatus;
  users: number | null;
  currency: "MXN";
  monthlyTotalCents: string; // BIGINT llega como texto
  createdAt: Date;
}

interface LineRow {
  itemId: string;
  name: string;
  kind: "base" | "option";
  billingUnit: string;
  unitPriceCents: string;
  quantity: number;
  totalCents: string;
}

/** Inserta cabecera y partidas dentro de una transacción que abre quien la llama. */
export async function insertQuote(client: PoolClient, { solutionId, users, quote, proposalId }: NewSavedQuote, position?: number) {
  const header = await client.query<{ id: string; status: QuoteStatus; createdAt: Date }>(
    `INSERT INTO quotes (solution_id, users, currency, monthly_total_cents, proposal_id, proposal_position)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, status, created_at AS "createdAt"`,
    [solutionId, users, quote.currency, quote.monthlyTotalCents, proposalId ?? null, position ?? null],
  );
  const row = header.rows[0];
  if (!row) throw new Error("No se pudo guardar la cotización");

  for (const [index, line] of quote.lines.entries()) {
    await client.query(
      `INSERT INTO quote_lines
         (quote_id, position, item_id, name, kind, billing_unit, unit_price_cents, quantity, total_cents)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [row.id, index, line.id, line.name, line.kind, line.billingUnit, line.unitPriceCents, line.quantity, line.totalCents],
    );
  }
  return row;
}

export function createPostgresQuoteRepository(pool: Pool): QuoteRepository {
  return {
    async save({ solutionId, users, quote }) {
      // Cabecera y partidas se guardan juntas o no se guarda nada.
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const row = await insertQuote(client, { solutionId, users, quote });
        await client.query("COMMIT");
        return { id: row.id, status: row.status, createdAt: row.createdAt.toISOString(), solutionId, users, quote };
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },

    async list() {
      const result = await pool.query<QuoteRow>(
        `SELECT id, solution_id AS "solutionId", status, users, currency,
                monthly_total_cents AS "monthlyTotalCents", created_at AS "createdAt"
         FROM quotes WHERE proposal_id IS NULL ORDER BY created_at DESC LIMIT 50`,
      );
      return result.rows.map((row): QuoteSummary => ({
        ...row,
        monthlyTotalCents: Number(row.monthlyTotalCents),
        createdAt: row.createdAt.toISOString(),
      }));
    },

    async updateStatus(id, from, to) {
      // La condición va en el mismo UPDATE: de dos peticiones simultáneas solo una afecta la fila.
      const result = await pool.query("UPDATE quotes SET status = $2 WHERE id = $1 AND status = $3", [id, to, from]);
      return result.rowCount === 1;
    },

    async findById(id) {
      const header = await pool.query<QuoteRow>(
        `SELECT id, solution_id AS "solutionId", status, users, currency,
                monthly_total_cents AS "monthlyTotalCents", created_at AS "createdAt", proposal_id AS "proposalId"
         FROM quotes WHERE id = $1`,
        [id],
      );
      const row = header.rows[0];
      if (!row) return undefined;

      const linesResult = await pool.query<LineRow>(
        `SELECT item_id AS "itemId", name, kind, billing_unit AS "billingUnit",
                unit_price_cents AS "unitPriceCents", quantity, total_cents AS "totalCents"
         FROM quote_lines WHERE quote_id = $1 ORDER BY position`,
        [id],
      );
      const lines: QuoteLine[] = linesResult.rows.map((line) => ({
        id: line.itemId,
        name: line.name,
        kind: line.kind,
        billingUnit: parseBillingUnit(line.billingUnit),
        unitPriceCents: Number(line.unitPriceCents),
        quantity: line.quantity,
        totalCents: Number(line.totalCents),
      }));

      // Los subtotales no se guardan: se derivan de las partidas, así no pueden contradecirlas.
      const subtotals: Quote["subtotals"] = { per_user: 0, per_organization: 0 };
      for (const line of lines) subtotals[line.billingUnit] += line.totalCents;

      return {
        id: row.id,
        solutionId: row.solutionId,
        ...(row.proposalId ? { proposalId: row.proposalId } : {}),
        status: row.status,
        users: row.users,
        createdAt: row.createdAt.toISOString(),
        quote: { currency: row.currency, lines, subtotals, monthlyTotalCents: Number(row.monthlyTotalCents) },
      };
    },
  };
}
