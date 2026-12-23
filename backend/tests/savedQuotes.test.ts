import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import type { Pool } from "pg";
import { createApp } from "../src/app.js";
import { createPostgresQuoteRepository } from "../src/repositories/postgresQuoteRepository.js";
import { createInMemoryQuoteRepository, type QuoteRepository } from "../src/repositories/quoteRepository.js";
import { inMemoryOptionRepository } from "../src/repositories/optionRepository.js";
import { inMemorySolutionRepository } from "../src/repositories/solutionRepository.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function call(method: string, path: string, body?: unknown, quotes: QuoteRepository = createInMemoryQuoteRepository()) {
  const server = createApp(inMemorySolutionRepository, inMemoryOptionRepository, quotes).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  try {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, location: response.headers.get("location"), body: await response.json() };
  } finally {
    server.close();
  }
}

describe("POST /api/quotes (cotizaciones guardadas)", () => {
  it("guarda la cotización y responde 201 con id, estado draft y el total calculado por el servidor", async () => {
    const { status, location, body } = await call("POST", "/api/quotes", {
      solutionId: "nova-crm",
      optionIds: ["nova-embudo"],
      users: 3,
    });
    assert.equal(status, 201);
    assert.match(body.data.id, UUID);
    assert.equal(location, `/api/quotes/${body.data.id}`);
    assert.equal(body.data.status, "draft");
    assert.equal(body.data.solutionId, "nova-crm");
    assert.equal(body.data.users, 3);
    assert.equal(body.data.quote.monthlyTotalCents, 164900);
    assert.ok(!Number.isNaN(Date.parse(body.data.createdAt)));
  });

  it("GET devuelve exactamente lo que se guardó", async () => {
    const repo = createInMemoryQuoteRepository();
    const created = await call("POST", "/api/quotes", { solutionId: "nova-crm", optionIds: ["nova-embudo"], users: 2 }, repo);
    const fetched = await call("GET", `/api/quotes/${created.body.data.id}`, undefined, repo);
    assert.equal(fetched.status, 200);
    assert.deepEqual(fetched.body.data, created.body.data);
  });

  it("Flux se guarda sin usuarios (users = null)", async () => {
    const { status, body } = await call("POST", "/api/quotes", { solutionId: "flux-auto", optionIds: [] });
    assert.equal(status, 201);
    assert.equal(body.data.users, null);
    assert.equal(body.data.quote.monthlyTotalCents, 300000);
  });

  it("no guarda nada si la selección es inválida (422) o faltan usuarios (400)", async () => {
    let saves = 0;
    const counting: QuoteRepository = {
      async save() {
        saves += 1;
        throw new Error("no debía guardar");
      },
      async findById() {
        return undefined;
      },
      async list() {
        return [];
      },
      async updateStatus() {
        return false;
      },
    };
    const invalid = await call("POST", "/api/quotes", { solutionId: "nova-crm", optionIds: ["nova-seguimiento-estandar"], users: 2 }, counting);
    assert.equal(invalid.status, 422);
    const noUsers = await call("POST", "/api/quotes", { solutionId: "nova-crm", optionIds: [] }, counting);
    assert.equal(noUsers.status, 400);
    assert.equal(saves, 0);
  });

  it("rechaza precios o totales enviados por el cliente y campos desconocidos", async () => {
    for (const extra of [{ priceCents: 1 }, { monthlyTotalCents: 1 }, { status: "accepted" }, { quote: {} }]) {
      const { status, body } = await call("POST", "/api/quotes", { solutionId: "nova-crm", optionIds: [], users: 1, ...extra });
      assert.equal(status, 400);
      assert.match(body.error.message, /Campos no permitidos/);
    }
  });

  it("valida solutionId y la forma del cuerpo", async () => {
    for (const bad of [{}, { optionIds: [] }, { solutionId: "", optionIds: [] }, { solutionId: 5, optionIds: [] }, [], "x"]) {
      assert.equal((await call("POST", "/api/quotes", bad)).status, 400, JSON.stringify(bad));
    }
  });

  it("responde 404 si la solución no existe o está inactiva", async () => {
    assert.equal((await call("POST", "/api/quotes", { solutionId: "no-existe", optionIds: [] })).status, 404);
    assert.equal((await call("POST", "/api/quotes", { solutionId: "legacy-pos", optionIds: [] })).status, 404);
  });

  it("GET responde 404 si el id no existe o no es un UUID", async () => {
    assert.equal((await call("GET", "/api/quotes/00000000-0000-4000-8000-000000000000")).status, 404);
    assert.equal((await call("GET", "/api/quotes/no-es-uuid")).status, 404);
    assert.equal((await call("GET", "/api/quotes/1;DROP TABLE quotes")).status, 404);
  });

  it("dos cotizaciones iguales son registros distintos", async () => {
    const repo = createInMemoryQuoteRepository();
    const body = { solutionId: "flux-auto", optionIds: [] };
    const a = await call("POST", "/api/quotes", body, repo);
    const b = await call("POST", "/api/quotes", body, repo);
    assert.notEqual(a.body.data.id, b.body.data.id);
  });

  it("una cotización guardada no cambia si se modifica el objeto que se recibió", async () => {
    const repo = createInMemoryQuoteRepository();
    const saved = await repo.save({
      solutionId: "flux-auto",
      users: null,
      quote: { currency: "MXN", lines: [], subtotals: { per_user: 0, per_organization: 0 }, monthlyTotalCents: 5 },
    });
    saved.quote.monthlyTotalCents = 999;
    assert.equal((await repo.findById(saved.id))?.quote.monthlyTotalCents, 5);
  });
});

/** Cliente simulado: registra el SQL. NO es PostgreSQL. */
function fakePool(options: { failOnInsertLine?: number } = {}) {
  const log: string[] = [];
  let released = 0;
  let lineInserts = 0;
  const client = {
    async query(text: string) {
      const kind = text.trim().split(/\s+/).slice(0, 3).join(" ");
      log.push(kind);
      if (kind.startsWith("INSERT INTO quote_lines")) {
        lineInserts += 1;
        if (options.failOnInsertLine === lineInserts) throw new Error("fallo simulado");
      }
      if (kind.startsWith("INSERT INTO quotes")) return { rows: [{ id: "11111111-1111-4111-8111-111111111111", status: "draft", createdAt: new Date("2026-12-21T00:00:00Z") }] };
      return { rows: [] };
    },
    release() {
      released += 1;
    },
  };
  const pool = { connect: async () => client } as unknown as Pool;
  return { pool, log, released: () => released };
}

const sampleQuote = {
  solutionId: "nova-crm",
  users: 3,
  quote: {
    currency: "MXN" as const,
    lines: [
      { id: "nova-crm", name: "Nova CRM", kind: "base" as const, billingUnit: "per_user" as const, unitPriceCents: 45000, quantity: 3, totalCents: 135000 },
      { id: "nova-embudo", name: "Embudo", kind: "option" as const, billingUnit: "per_organization" as const, unitPriceCents: 29900, quantity: 1, totalCents: 29900 },
    ],
    subtotals: { per_user: 135000, per_organization: 29900 },
    monthlyTotalCents: 164900,
  },
};

describe("Repositorio PostgreSQL de cotizaciones (cliente simulado, sin base real)", () => {
  it("guarda cabecera y partidas dentro de una transacción y libera la conexión", async () => {
    const { pool, log, released } = fakePool();
    const saved = await createPostgresQuoteRepository(pool).save(sampleQuote);
    assert.deepEqual(log, ["BEGIN", "INSERT INTO quotes", "INSERT INTO quote_lines", "INSERT INTO quote_lines", "COMMIT"]);
    assert.equal(released(), 1);
    assert.equal(saved.id, "11111111-1111-4111-8111-111111111111");
    assert.equal(saved.createdAt, "2026-12-21T00:00:00.000Z");
  });

  it("si falla una partida hace ROLLBACK, no hace COMMIT, propaga el error y libera la conexión", async () => {
    const { pool, log, released } = fakePool({ failOnInsertLine: 2 });
    await assert.rejects(createPostgresQuoteRepository(pool).save(sampleQuote), /fallo simulado/);
    assert.ok(log.includes("ROLLBACK"));
    assert.ok(!log.includes("COMMIT"));
    assert.equal(released(), 1);
  });
});
