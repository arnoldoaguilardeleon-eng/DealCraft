/**
 * Pruebas contra un PostgreSQL REAL. Son opcionales: sin DEALCRAFT_TEST_DATABASE_URL se omiten.
 *
 * Cada escenario crea un esquema temporal propio (dealcraft_test_*), ejecuta ahí las migraciones
 * y seeds reales y lo elimina al terminar; no toca las tablas del esquema public. Aun así,
 * apúntalas a una base desechable (p. ej. un contenedor de Docker), nunca a datos que te importen:
 *
 *   DEALCRAFT_TEST_DATABASE_URL=postgresql://usuario:clave@localhost:5432/base_de_pruebas npm test
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, describe, it } from "node:test";
import pg from "pg";
import { createPostgresSolutionRepository } from "../src/repositories/postgresSolutionRepository.js";

const url = process.env.DEALCRAFT_TEST_DATABASE_URL;
const sql = (path: string) => readFileSync(new URL(`../database/${path}`, import.meta.url), "utf8");

const M001 = sql("migrations/001_create_solutions.sql");
const M002 = sql("migrations/002_create_options_and_rules.sql");
const M003 = sql("migrations/003_fix_solution_billing_units.sql");
const SEED_SOLUTIONS = sql("seeds/solutions.sql");
const SEED_OPTIONS = sql("seeds/options.sql");

// Seed ANTERIOR a la corrección (sin billing_unit): reproduce cómo se poblaron las bases existentes.
const OLD_SEED_SOLUTIONS = `
INSERT INTO solutions (id, name, description, category, features, license_type, base_price_cents, status)
VALUES
  ('nova-crm', 'Nova CRM', 'Seguimiento.', 'CRM', ARRAY['Contactos', 'Historial de actividades'], 'Por usuario al mes', 45000, 'active'),
  ('atlas-erp', 'Atlas ERP', 'Finanzas.', 'ERP', ARRAY['Contabilidad'], 'Por usuario al mes', 120000, 'active'),
  ('flux-auto', 'Flux Automatización', 'Flujos.', 'Automatización', ARRAY['Flujos'], 'Por paquete al mes', 300000, 'active'),
  ('legacy-pos', 'Legacy POS', 'Retirada.', 'Operaciones', ARRAY['Caja'], 'Licencia única', 500000, 'inactive')
ON CONFLICT (id) DO NOTHING;`;

const pools: pg.Pool[] = [];

/** Crea un esquema temporal, ejecuta los scripts en orden y devuelve un pool ligado a ese esquema. */
async function install(...scripts: string[]) {
  const schema = `dealcraft_test_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;
  const pool = new pg.Pool({ connectionString: url, max: 1, options: `-c search_path=${schema}` });
  pools.push(pool);
  const admin = new pg.Client({ connectionString: url });
  await admin.connect();
  await admin.query(`CREATE SCHEMA ${schema}`);
  await admin.end();
  for (const script of scripts) await pool.query(script);
  return {
    pool,
    run: (script: string) => pool.query(script),
    units: async () =>
      Object.fromEntries(
        (await pool.query<{ id: string; billing_unit: string }>("SELECT id, billing_unit FROM solutions ORDER BY id")).rows.map(
          (r) => [r.id, r.billing_unit],
        ),
      ),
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

const FRESH = { "atlas-erp": "per_user", "flux-auto": "per_organization", "legacy-pos": "per_organization", "nova-crm": "per_user" };

describe("billing_unit en PostgreSQL real", { skip: !url && "define DEALCRAFT_TEST_DATABASE_URL para ejecutarlas" }, () => {
  it("instalación nueva (001 → 002 → 003 → seeds): Flux queda per_organization y el repositorio lo recupera", async () => {
    const db = await install(M001, M002, M003, SEED_SOLUTIONS, SEED_OPTIONS);
    try {
      assert.deepEqual(await db.units(), FRESH);
      const found = await createPostgresSolutionRepository(db.pool).findAll();
      const byId = Object.fromEntries(found.map((s) => [s.id, s.billingUnit]));
      assert.deepEqual(byId, FRESH);
      assert.equal(typeof found[0]?.basePriceCents, "number");
    } finally {
      await db.drop();
    }
  });

  it("instalación con 002 ya aplicada y seed viejo: reproduce el bug (Flux per_user) y la 003 lo corrige", async () => {
    const db = await install(M001, M002, OLD_SEED_SOLUTIONS); // el UPDATE de la 002 no encontró filas
    try {
      assert.equal((await db.units())["flux-auto"], "per_user", "debía reproducir el bug original");
      await db.run(M003);
      assert.deepEqual(await db.units(), FRESH);
    } finally {
      await db.drop();
    }
  });

  it("instalación donde las filas existían antes de la 002: ya quedan bien y la 003 no cambia nada", async () => {
    const db = await install(M001, OLD_SEED_SOLUTIONS, M002);
    try {
      assert.deepEqual(await db.units(), FRESH);
      await db.run(M003);
      assert.deepEqual(await db.units(), FRESH);
    } finally {
      await db.drop();
    }
  });

  it("ejecutar seeds y la 003 otra vez es idempotente (no duplica ni altera filas)", async () => {
    const db = await install(M001, M002, M003, SEED_SOLUTIONS, SEED_OPTIONS);
    try {
      const snapshot = async () => (await db.pool.query("SELECT * FROM solutions ORDER BY id")).rows;
      const before = await snapshot();
      await db.run(SEED_SOLUTIONS);
      await db.run(SEED_OPTIONS);
      await db.run(M003);
      await db.run(M003);
      assert.deepEqual(await snapshot(), before);
      assert.equal(before.length, 4);
    } finally {
      await db.drop();
    }
  });

  it("la 003 no pisa otras filas ni falla si las soluciones aún no existen", async () => {
    const db = await install(M001, M002, M003); // tablas vacías
    try {
      assert.deepEqual(await db.units(), {});
    } finally {
      await db.drop();
    }
  });

  it("el CHECK de PostgreSQL rechaza una unidad no permitida", async () => {
    const db = await install(M001, M002, M003, SEED_SOLUTIONS);
    try {
      await assert.rejects(db.run("UPDATE solutions SET billing_unit = 'monthly' WHERE id = 'flux-auto'"), (error: { code?: string }) => {
        assert.equal(error.code, "23514"); // check_violation
        return true;
      });
      assert.equal((await db.units())["flux-auto"], "per_organization");
    } finally {
      await db.drop();
    }
  });
});
