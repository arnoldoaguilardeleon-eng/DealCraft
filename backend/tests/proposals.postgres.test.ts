/** PostgreSQL REAL (opcional). Usa un esquema temporal que se borra al terminar. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import pg from "pg";
import { createApp } from "../src/app.js";
import { createPostgresOptionRepository } from "../src/repositories/postgresOptionRepository.js";
import { createPostgresProposalRepository } from "../src/repositories/postgresProposalRepository.js";
import { createPostgresQuoteRepository } from "../src/repositories/postgresQuoteRepository.js";
import { createPostgresSolutionRepository } from "../src/repositories/postgresSolutionRepository.js";

const url = process.env.DEALCRAFT_TEST_DATABASE_URL;
const sql = (path: string) => readFileSync(new URL(`../database/${path}`, import.meta.url), "utf8");

describe("propuestas en PostgreSQL real", { skip: !url && "define DEALCRAFT_TEST_DATABASE_URL para ejecutarlas" }, () => {
  it("guarda todo o nada y conserva los precios", async () => {
    const schema = `dealcraft_test_proposals_${process.pid}`;
    const admin = new pg.Client({ connectionString: url });
    await admin.connect();
    await admin.query(`CREATE SCHEMA ${schema}`);
    const pool = new pg.Pool({ connectionString: url, max: 3, options: `-c search_path=${schema}` });
    try {
      for (const file of [
        "migrations/001_create_solutions", "migrations/002_create_options_and_rules",
        "migrations/004_create_quotes", "migrations/006_create_proposals", "seeds/solutions", "seeds/options",
      ]) {
        await pool.query(sql(`${file}.sql`));
      }
      const count = async () =>
        (await pool.query("SELECT (SELECT count(*) FROM proposals) + (SELECT count(*) FROM quotes) + (SELECT count(*) FROM quote_lines) AS n")).rows[0].n;

      const proposals = createPostgresProposalRepository(pool);
      const line = { id: "nova-crm", name: "Nova CRM", kind: "base" as const, billingUnit: "per_user" as const, unitPriceCents: 45000, quantity: 1, totalCents: 45000 };
      const quote = {
        solutionId: "nova-crm", users: 1,
        quote: { currency: "MXN" as const, lines: [line], subtotals: { per_user: 45000, per_organization: 0 }, monthlyTotalCents: 45000 },
      };
      // La segunda cotización repite la solución: la base la rechaza y no debe quedar nada.
      await assert.rejects(proposals.save({ clientName: "Fallo", monthlyTotalCents: 90000, quotes: [quote, quote] }));
      assert.equal(await count(), "0");

      const server = createApp(
        createPostgresSolutionRepository(pool), createPostgresOptionRepository(pool),
        createPostgresQuoteRepository(pool), proposals,
      ).listen(0);
      try {
        const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/proposals`;
        const response = await fetch(base, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            clientName: "Refaccionaria El Pistón",
            solutions: [
              { solutionId: "nova-crm", optionIds: ["nova-embudo", "nova-seguimiento-estandar"], users: 4 },
              { solutionId: "atlas-erp", optionIds: ["atlas-inventario", "atlas-compras"], users: 4 },
            ],
          }),
        });
        assert.equal(response.status, 201);
        const saved = ((await response.json()) as any).data;
        assert.equal(saved.monthlyTotalCents, 549600);

        await pool.query("UPDATE solutions SET base_price_cents = 99900; UPDATE solution_options SET price_cents = 99900");
        const found = ((await (await fetch(`${base}/${saved.id}`)).json()) as any).data;
        assert.deepEqual(found, saved);
      } finally {
        server.close();
      }
    } finally {
      await pool.end();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      await admin.end();
    }
  });
});
