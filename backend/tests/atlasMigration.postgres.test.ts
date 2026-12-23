/**
 * PostgreSQL REAL (opcional): actualiza una instalación con el Atlas anterior.
 * Usa un esquema temporal que se borra al terminar.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import pg from "pg";

const url = process.env.DEALCRAFT_TEST_DATABASE_URL;
const sql = (path: string) => readFileSync(new URL(`../database/${path}`, import.meta.url), "utf8");

const OLD_ATLAS = `
INSERT INTO solutions (id, name, description, category, features, license_type, billing_unit, base_price_cents, status)
VALUES ('atlas-erp', 'Atlas ERP', 'Anterior.', 'ERP', ARRAY['Contabilidad', 'Compras', 'Inventario'],
        'Por usuario al mes', 'per_user', 120000, 'active');
WITH q AS (
  INSERT INTO quotes (solution_id, users, currency, monthly_total_cents)
  VALUES ('atlas-erp', 2, 'MXN', 240000) RETURNING id
)
INSERT INTO quote_lines (quote_id, position, item_id, name, kind, billing_unit, unit_price_cents, quantity, total_cents)
SELECT id, 0, 'atlas-erp', 'Atlas ERP', 'base', 'per_user', 120000, 2, 240000 FROM q;`;

describe("migración 005 en PostgreSQL real", { skip: !url && "define DEALCRAFT_TEST_DATABASE_URL para ejecutarlas" }, () => {
  it("actualiza Atlas, es idempotente y no altera cotizaciones guardadas", async () => {
    const schema = `dealcraft_test_m005_${process.pid}`;
    const client = new pg.Client({ connectionString: url });
    await client.connect();
    try {
      await client.query(`CREATE SCHEMA ${schema}`);
      await client.query(`SET search_path TO ${schema}`);
      for (const file of ["001_create_solutions", "002_create_options_and_rules", "004_create_quotes"]) {
        await client.query(sql(`migrations/${file}.sql`));
      }
      await client.query(OLD_ATLAS);
      const history = async () => ({
        quotes: (await client.query("SELECT * FROM quotes")).rows,
        lines: (await client.query("SELECT * FROM quote_lines")).rows,
      });
      const before = await history();

      for (let run = 0; run < 2; run++) {
        await client.query(sql("migrations/005_atlas_erp_modules.sql"));
        await client.query(sql("seeds/solutions.sql"));
        await client.query(sql("seeds/options.sql"));
      }

      const atlas = await client.query("SELECT base_price_cents, features FROM solutions WHERE id = 'atlas-erp'");
      assert.deepEqual(atlas.rows, [{ base_price_cents: "60000", features: ["Catálogo de productos"] }]);
      const modules = await client.query("SELECT count(*)::int AS n FROM solution_options WHERE solution_id = 'atlas-erp'");
      assert.equal(modules.rows[0].n, 3);
      assert.deepEqual(await history(), before);
    } finally {
      await client.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
      await client.end();
    }
  });
});
