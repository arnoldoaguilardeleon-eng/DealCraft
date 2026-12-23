/**
 * Pruebas de cotizaciones contra un PostgreSQL REAL. Opcionales: sin DEALCRAFT_TEST_DATABASE_URL se omiten.
 * Cada escenario usa un esquema temporal propio (dealcraft_test_*) que se elimina al terminar.
 * Apúntalas a una base desechable, nunca a datos que te importen.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, describe, it } from "node:test";
import pg from "pg";
import { createPostgresQuoteRepository } from "../src/repositories/postgresQuoteRepository.js";

const url = process.env.DEALCRAFT_TEST_DATABASE_URL;
const sql = (path: string) => readFileSync(new URL(`../database/${path}`, import.meta.url), "utf8");
const SCRIPTS = [
  "migrations/001_create_solutions.sql",
  "migrations/002_create_options_and_rules.sql",
  "migrations/003_fix_solution_billing_units.sql",
  "migrations/004_create_quotes.sql",
  "migrations/006_create_proposals.sql",
  "seeds/solutions.sql",
  "seeds/options.sql",
].map(sql);

const pools: pg.Pool[] = [];

async function install() {
  const schema = `dealcraft_test_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;
  const pool = new pg.Pool({ connectionString: url, max: 2, options: `-c search_path=${schema}` });
  pools.push(pool);
  const admin = new pg.Client({ connectionString: url });
  await admin.connect();
  await admin.query(`CREATE SCHEMA ${schema}`);
  await admin.end();
  for (const script of SCRIPTS) await pool.query(script);
  return {
    pool,
    drop: async () => {
      const c = new pg.Client({ connectionString: url });
      await c.connect();
      await c.query(`DROP SCHEMA ${schema} CASCADE`);
      await c.end();
    },
  };
}

after(async () => {
  await Promise.all(pools.map((p) => p.end()));
});

const novaQuote = {
  solutionId: "nova-crm",
  users: 3,
  quote: {
    currency: "MXN" as const,
    lines: [
      { id: "nova-crm", name: "Nova CRM", kind: "base" as const, billingUnit: "per_user" as const, unitPriceCents: 45000, quantity: 3, totalCents: 135000 },
      { id: "nova-embudo", name: "Embudo de ventas", kind: "option" as const, billingUnit: "per_organization" as const, unitPriceCents: 29900, quantity: 1, totalCents: 29900 },
    ],
    subtotals: { per_user: 135000, per_organization: 29900 },
    monthlyTotalCents: 164900,
  },
};

describe("quotes en PostgreSQL real", { skip: !url && "define DEALCRAFT_TEST_DATABASE_URL para ejecutarlas" }, () => {
  it("guarda y recupera la cotización completa (ida y vuelta)", async () => {
    const db = await install();
    try {
      const repo = createPostgresQuoteRepository(db.pool);
      const saved = await repo.save(novaQuote);
      assert.match(saved.id, /^[0-9a-f-]{36}$/);
      assert.equal(saved.status, "draft");
      const found = await repo.findById(saved.id);
      assert.deepEqual(found, saved);
      assert.equal(typeof found?.quote.monthlyTotalCents, "number");
    } finally {
      await db.drop();
    }
  });

  it("guarda una cotización sin usuarios como NULL", async () => {
    const db = await install();
    try {
      const repo = createPostgresQuoteRepository(db.pool);
      const saved = await repo.save({ solutionId: "flux-auto", users: null, quote: { currency: "MXN", lines: [], subtotals: { per_user: 0, per_organization: 0 }, monthlyTotalCents: 0 } });
      assert.equal((await repo.findById(saved.id))?.users, null);
    } finally {
      await db.drop();
    }
  });

  it("es una foto: cambiar el precio del catálogo no altera la cotización guardada", async () => {
    const db = await install();
    try {
      const repo = createPostgresQuoteRepository(db.pool);
      const saved = await repo.save(novaQuote);
      await db.pool.query("UPDATE solutions SET base_price_cents = 1 WHERE id = 'nova-crm'");
      await db.pool.query("UPDATE solution_options SET price_cents = 1 WHERE id = 'nova-embudo'");
      assert.equal((await repo.findById(saved.id))?.quote.monthlyTotalCents, 164900);
    } finally {
      await db.drop();
    }
  });

  it("transacción real: si una partida viola un CHECK no queda ni la cabecera", async () => {
    const db = await install();
    try {
      const repo = createPostgresQuoteRepository(db.pool);
      const broken = structuredClone(novaQuote);
      broken.quote.lines[1]!.quantity = 0; // CHECK quantity >= 1
      await assert.rejects(repo.save(broken));
      assert.equal((await db.pool.query("SELECT count(*)::int AS n FROM quotes")).rows[0].n, 0);
      assert.equal((await db.pool.query("SELECT count(*)::int AS n FROM quote_lines")).rows[0].n, 0);
    } finally {
      await db.drop();
    }
  });

  it("los CHECK rechazan estado, unidad o moneda no permitidos y una solución inexistente", async () => {
    const db = await install();
    try {
      const repo = createPostgresQuoteRepository(db.pool);
      const saved = await repo.save(novaQuote);
      const code = (promise: Promise<unknown>) => promise.then(() => "ok", (e: { code?: string }) => e.code);
      assert.equal(await code(db.pool.query("UPDATE quotes SET status = 'paid' WHERE id = $1", [saved.id])), "23514");
      assert.equal(await code(db.pool.query("UPDATE quote_lines SET billing_unit = 'monthly' WHERE quote_id = $1", [saved.id])), "23514");
      assert.equal(await code(db.pool.query("UPDATE quotes SET currency = 'USD' WHERE id = $1", [saved.id])), "23514");
      assert.equal(await code(repo.save({ ...novaQuote, solutionId: "no-existe" })), "23503");
    } finally {
      await db.drop();
    }
  });

  it("borrar una cotización borra sus partidas (ON DELETE CASCADE)", async () => {
    const db = await install();
    try {
      const saved = await createPostgresQuoteRepository(db.pool).save(novaQuote);
      await db.pool.query("DELETE FROM quotes WHERE id = $1", [saved.id]);
      assert.equal((await db.pool.query("SELECT count(*)::int AS n FROM quote_lines")).rows[0].n, 0);
    } finally {
      await db.drop();
    }
  });
});
