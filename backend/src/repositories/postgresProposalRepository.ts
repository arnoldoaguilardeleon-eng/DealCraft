import type { Pool } from "pg";
import type { ProposalSummary } from "../types/savedProposal.js";
import { createPostgresQuoteRepository, insertQuote } from "./postgresQuoteRepository.js";
import type { ProposalRepository } from "./proposalRepository.js";

interface ProposalRow {
  id: string;
  clientName: string;
  status: ProposalSummary["status"];
  currency: "MXN";
  monthlyTotalCents: string; // BIGINT llega como texto
  createdAt: Date;
}

const SELECT = `SELECT id, client_name AS "clientName", status, currency,
       monthly_total_cents AS "monthlyTotalCents", created_at AS "createdAt"
  FROM proposals`;

const toSummary = (row: ProposalRow): ProposalSummary => ({
  ...row,
  monthlyTotalCents: Number(row.monthlyTotalCents),
  createdAt: row.createdAt.toISOString(),
});

export function createPostgresProposalRepository(pool: Pool): ProposalRepository {
  const quoteRepository = createPostgresQuoteRepository(pool);

  async function findById(id: string) {
    const header = await pool.query<ProposalRow>(`${SELECT} WHERE id = $1`, [id]);
    const row = header.rows[0];
    if (!row) return undefined;
    const ids = await pool.query<{ id: string }>("SELECT id FROM quotes WHERE proposal_id = $1 ORDER BY proposal_position", [id]);
    const quotes = [];
    for (const quote of ids.rows) quotes.push((await quoteRepository.findById(quote.id))!);
    return { ...toSummary(row), quotes };
  }

  return {
    async save({ clientName, monthlyTotalCents, quotes }) {
      // Una sola transacción para la propuesta, sus cotizaciones y sus partidas.
      const client = await pool.connect();
      let id: string;
      try {
        await client.query("BEGIN");
        const header = await client.query<{ id: string }>(
          "INSERT INTO proposals (client_name, currency, monthly_total_cents) VALUES ($1, 'MXN', $2) RETURNING id",
          [clientName, monthlyTotalCents],
        );
        id = header.rows[0]!.id;
        for (const [position, quote] of quotes.entries()) {
          await insertQuote(client, { ...quote, proposalId: id }, position);
        }
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
      return (await findById(id))!;
    },
    findById,
    async list() {
      const result = await pool.query<ProposalRow>(`${SELECT} ORDER BY created_at DESC LIMIT 50`);
      return result.rows.map(toSummary);
    },
    async updateStatus(id, from, to) {
      // La condición va en el mismo UPDATE: de dos peticiones simultáneas solo una afecta la fila.
      const result = await pool.query("UPDATE proposals SET status = $2 WHERE id = $1 AND status = $3", [id, to, from]);
      return result.rowCount === 1;
    },
  };
}
