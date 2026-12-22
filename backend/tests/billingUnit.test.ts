import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import type { Pool } from "pg";
import type { Solution as FrontendSolution, BillingUnit as FrontendBillingUnit } from "../../frontend/src/types/solution.js";
import { createApp } from "../src/app.js";
import { solutions } from "../src/data/solutions.js";
import { createPostgresOptionRepository } from "../src/repositories/postgresOptionRepository.js";
import { createPostgresSolutionRepository, type SolutionRow } from "../src/repositories/postgresSolutionRepository.js";
import { BILLING_UNITS, isBillingUnit, parseBillingUnit, type BillingUnit } from "../src/types/billingUnit.js";

const EXPECTED: Record<string, BillingUnit> = {
  "nova-crm": "per_user",
  "atlas-erp": "per_user",
  "flux-auto": "per_organization",
  // Marcador documentado: licencia única, inactiva y nunca publicada (ver src/data/solutions.ts).
  "legacy-pos": "per_organization",
};

const sql = (path: string) => readFileSync(new URL(`../database/${path}`, import.meta.url), "utf8");

async function request(path: string, repository?: Parameters<typeof createApp>[0]) {
  const server = createApp(repository).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  try {
    const response = await fetch(`http://127.0.0.1:${port}${path}`);
    return { status: response.status, body: await response.json() };
  } finally {
    server.close();
  }
}

/** Pool falso: guarda el SQL recibido y devuelve filas fijas. NO es PostgreSQL. */
function fakePool(rows: unknown[]) {
  const queries: string[] = [];
  const pool = {
    async query(text: string) {
      queries.push(text);
      return { rows };
    },
  } as unknown as Pool;
  return { pool, queries };
}

const fluxRow: SolutionRow = {
  id: "flux-auto",
  name: "Flux Automatización",
  description: "Flujos",
  category: "Automatización",
  features: ["Flujos"],
  licenseType: "Por paquete al mes",
  billingUnit: "per_organization",
  basePriceCents: "300000", // pg entrega BIGINT como texto
  currency: "MXN",
  status: "active",
};

describe("BillingUnit (tipo y validación)", () => {
  it("solo admite per_user y per_organization", () => {
    assert.deepEqual([...BILLING_UNITS], ["per_user", "per_organization"]);
    assert.equal(isBillingUnit("per_user"), true);
    assert.equal(isBillingUnit("per_organization"), true);
  });

  it("rechaza valores no permitidos en vez de aceptarlos o corregirlos", () => {
    for (const bad of ["monthly", "PER_USER", "", " per_user", null, undefined, 1, {}]) {
      assert.equal(isBillingUnit(bad), false, `debería rechazar ${JSON.stringify(bad)}`);
      assert.throws(() => parseBillingUnit(bad), /Unidad de cobro no permitida/);
    }
  });

  it("el compilador impide valores no permitidos", () => {
    // @ts-expect-error "monthly" no pertenece a BillingUnit
    const invalid: BillingUnit = "monthly";
    assert.equal(invalid, "monthly"); // solo existe para que @ts-expect-error se verifique en typecheck
  });

  it("el tipo del backend y el del frontend son idénticos (verificado al compilar)", () => {
    type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
    const aligned: Equal<BillingUnit, FrontendBillingUnit> = true;
    assert.equal(aligned, true);
  });

  it("el CHECK de la migración 002 lista exactamente las mismas unidades", () => {
    const match = sql("migrations/002_create_options_and_rules.sql").match(/CHECK \(billing_unit IN \(([^)]*)\)\)/);
    assert.ok(match, "no se encontró el CHECK de billing_unit");
    const units = [...match[1]!.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    assert.deepEqual(units, [...BILLING_UNITS]);
  });
});

describe("Datos en memoria", () => {
  it("todas las soluciones tienen una unidad de cobro explícita y válida", () => {
    for (const solution of solutions) {
      assert.ok(Object.hasOwn(solution, "billingUnit"), `${solution.id} no declara billingUnit`);
      assert.ok(isBillingUnit(solution.billingUnit), `${solution.id} tiene una unidad inválida`);
    }
  });

  it("asigna la unidad esperada a cada solución", () => {
    assert.deepEqual(
      Object.fromEntries(solutions.map((s) => [s.id, s.billingUnit])),
      EXPECTED,
    );
  });
});

describe("API: la respuesta incluye billingUnit", () => {
  it("GET /api/solutions: Flux per_organization, Nova CRM y Atlas ERP per_user", async () => {
    const { status, body } = await request("/api/solutions");
    assert.equal(status, 200);
    const byId = Object.fromEntries(body.data.map((s: { id: string; billingUnit: string }) => [s.id, s.billingUnit]));
    assert.deepEqual(byId, {
      "nova-crm": "per_user",
      "atlas-erp": "per_user",
      "flux-auto": "per_organization",
    });
  });

  it("GET /api/solutions/:id incluye billingUnit", async () => {
    const { body } = await request("/api/solutions/flux-auto");
    assert.equal(body.data.billingUnit, "per_organization");
    assert.equal((await request("/api/solutions/nova-crm")).body.data.billingUnit, "per_user");
    assert.equal((await request("/api/solutions/atlas-erp")).body.data.billingUnit, "per_user");
  });

  it("Legacy POS (inactiva) no se publica, así que su unidad marcador no sale de la API", async () => {
    const list = await request("/api/solutions");
    assert.ok(!list.body.data.some((s: { id: string }) => s.id === "legacy-pos"));
    assert.equal((await request("/api/solutions/legacy-pos")).status, 404);
  });

  it("el payload cumple el contrato del frontend (Solution con billingUnit)", async () => {
    const { body } = await request("/api/solutions");
    for (const item of body.data) {
      const asFrontend: FrontendSolution = item; // falla al compilar si el contrato diverge
      assert.ok(isBillingUnit(asFrontend.billingUnit));
      assert.equal(typeof asFrontend.licenseType, "string");
    }
  });
});

describe("Repositorio PostgreSQL (con pool simulado, sin base real)", () => {
  it("la consulta recupera billing_unit como billingUnit", async () => {
    const { pool, queries } = fakePool([fluxRow]);
    await createPostgresSolutionRepository(pool).findAll();
    assert.equal(queries.length, 1);
    assert.match(queries[0]!, /billing_unit\s+AS "billingUnit"/);
  });

  it("conserva billingUnit y convierte BIGINT (texto) a number", async () => {
    const { pool } = fakePool([fluxRow]);
    const [flux] = await createPostgresSolutionRepository(pool).findAll();
    assert.equal(flux?.billingUnit, "per_organization");
    assert.equal(flux?.basePriceCents, 300000);
    assert.equal(typeof flux?.basePriceCents, "number");
  });

  it("la API devuelve billingUnit tal como lo entregó el repositorio PostgreSQL", async () => {
    const { pool } = fakePool([fluxRow, { ...fluxRow, id: "nova-crm", name: "Nova CRM", billingUnit: "per_user" }]);
    const { body } = await request("/api/solutions", createPostgresSolutionRepository(pool));
    assert.deepEqual(
      body.data.map((s: { id: string; billingUnit: string }) => [s.id, s.billingUnit]),
      [["flux-auto", "per_organization"], ["nova-crm", "per_user"]],
    );
  });

  it("una unidad inválida en la base falla en voz alta (500), no se publica en silencio", async (t) => {
    t.mock.method(console, "error", () => {});
    const { pool } = fakePool([{ ...fluxRow, billingUnit: "monthly" }]);
    await assert.rejects(createPostgresSolutionRepository(pool).findAll(), /Unidad de cobro no permitida/);
    const { status, body } = await request("/api/solutions", createPostgresSolutionRepository(pool));
    assert.equal(status, 500);
    assert.equal(body.error.code, "INTERNAL_ERROR");
  });

  it("el repositorio de módulos también valida billingUnit", async () => {
    const option = { id: "x", solutionId: "nova-crm", name: "X", description: "X", priceCents: "100", status: "active" };
    const good = fakePool([{ ...option, billingUnit: "per_organization" }]);
    const ok = await createPostgresOptionRepository(good.pool).findBySolutionId("nova-crm");
    assert.equal(ok.options[0]?.billingUnit, "per_organization");
    assert.equal(ok.options[0]?.priceCents, 100);

    const bad = fakePool([{ ...option, billingUnit: "yearly" }]);
    await assert.rejects(createPostgresOptionRepository(bad.pool).findBySolutionId("nova-crm"), /Unidad de cobro no permitida/);
  });
});

describe("SQL (análisis estático de los archivos, NO ejecuta PostgreSQL)", () => {
  /** Extrae [id, billing_unit] de cada fila del INSERT del seed. */
  function seedUnits(): Record<string, string> {
    const seed = sql("seeds/solutions.sql");
    const columns = seed.match(/INSERT INTO solutions \(([^)]*)\)/)?.[1] ?? "";
    assert.match(columns, /\bbilling_unit\b/, "el seed debe declarar billing_unit explícitamente");
    const rows = [...seed.matchAll(/\('([a-z-]+)',[\s\S]*?'(per_user|per_organization)',\s*\d+,\s*'(?:active|inactive)'\)/g)];
    return Object.fromEntries(rows.map((m) => [m[1]!, m[2]!]));
  }

  it("el seed inserta la unidad de cobro explícita de cada solución, igual que los datos en memoria", () => {
    assert.deepEqual(seedUnits(), EXPECTED);
    assert.deepEqual(seedUnits(), Object.fromEntries(solutions.map((s) => [s.id, s.billingUnit])));
  });

  it("el seed conserva su idempotencia (ON CONFLICT DO NOTHING)", () => {
    assert.match(sql("seeds/solutions.sql"), /ON CONFLICT \(id\) DO NOTHING/);
  });

  it("existe la migración 003 y corrige Flux sin editar la 002", () => {
    const fix = sql("migrations/003_fix_solution_billing_units.sql");
    assert.match(fix, /UPDATE solutions/);
    assert.match(fix, /'flux-auto'/);
    assert.match(fix, /SET billing_unit = 'per_organization'/);
    assert.match(fix, /billing_unit <> 'per_organization'/); // idempotente: solo toca filas distintas
  });
});
