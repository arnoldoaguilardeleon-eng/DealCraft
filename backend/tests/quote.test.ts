import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { calculateQuote, type Priced } from "../src/domain/quote/calculateQuote.js";

const nova: Priced = { id: "nova-crm", name: "Nova CRM", priceCents: 45000, billingUnit: "per_user" };
const flux: Priced = { id: "flux-auto", name: "Flux", priceCents: 300000, billingUnit: "per_organization" };
const embudo: Priced = { id: "nova-embudo", name: "Embudo", priceCents: 29900, billingUnit: "per_organization" };
const porUsuario: Priced = { id: "x", name: "X", priceCents: 1000, billingUnit: "per_user" };

describe("calculateQuote (función pura)", () => {
  it("licencia por usuario se multiplica por usuarios; módulo por organización no", () => {
    const result = calculateQuote({ base: nova, options: [embudo], users: 3 });
    assert.ok(result.ok);
    assert.equal(result.quote.lines[0]?.totalCents, 135000);
    assert.equal(result.quote.lines[1]?.totalCents, 29900);
    assert.deepEqual(result.quote.subtotals, { per_user: 135000, per_organization: 29900 });
    assert.equal(result.quote.monthlyTotalCents, 164900);
  });

  it("Flux (por organización) no depende del número de usuarios", () => {
    for (const users of [undefined, 1, 500]) {
      const result = calculateQuote({ base: flux, options: [], users });
      assert.ok(result.ok);
      assert.equal(result.quote.monthlyTotalCents, 300000);
      assert.equal(result.quote.lines[0]?.quantity, 1);
    }
  });

  it("exige usuarios válidos si hay alguna partida por usuario", () => {
    for (const users of [undefined, 0, -1, 1.5, Number.NaN]) {
      assert.deepEqual(calculateQuote({ base: nova, options: [], users }), { ok: false, code: "USERS_REQUIRED" });
    }
    assert.deepEqual(calculateQuote({ base: flux, options: [porUsuario] }), { ok: false, code: "USERS_REQUIRED" });
  });

  it("no modifica los datos que recibe", () => {
    const input = { base: { ...nova }, options: [{ ...embudo }], users: 2 };
    const copy = structuredClone(input);
    calculateQuote(input);
    assert.deepEqual(input, copy);
  });

  it("falla en voz alta si el total no es un entero seguro", () => {
    const huge: Priced = { ...nova, priceCents: Number.MAX_SAFE_INTEGER };
    assert.throws(() => calculateQuote({ base: huge, options: [], users: 2 }), /rango seguro/);
  });
});

async function post(path: string, body: unknown) {
  const server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  try {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  } finally {
    server.close();
  }
}

describe("POST /api/solutions/:id/quotes", () => {
  it("cotiza Nova CRM con embudo y 3 usuarios con precios de los datos", async () => {
    const { status, body } = await post("/api/solutions/nova-crm/quotes", { optionIds: ["nova-embudo"], users: 3 });
    assert.equal(status, 200);
    assert.equal(body.data.monthlyTotalCents, 164900);
    assert.equal(body.data.currency, "MXN");
    assert.deepEqual(body.data.lines.map((l: { id: string }) => l.id), ["nova-crm", "nova-embudo"]);
  });

  it("cotiza Flux sin usuarios", async () => {
    const { status, body } = await post("/api/solutions/flux-auto/quotes", { optionIds: [] });
    assert.equal(status, 200);
    assert.equal(body.data.monthlyTotalCents, 300000);
  });

  it("configuración sin módulos es válida", async () => {
    const { body } = await post("/api/solutions/nova-crm/quotes", { optionIds: [], users: 2 });
    assert.equal(body.data.monthlyTotalCents, 90000);
  });

  it("responde 422 si la selección rompe las reglas y no calcula nada", async () => {
    const { status, body } = await post("/api/solutions/nova-crm/quotes", { optionIds: ["nova-seguimiento-estandar"], users: 3 });
    assert.equal(status, 422);
    assert.equal(body.error.code, "INVALID_CONFIGURATION");
    assert.equal(body.data, undefined);
  });

  it("responde 400 si faltan usuarios en una solución por usuario", async () => {
    const { status, body } = await post("/api/solutions/nova-crm/quotes", { optionIds: [] });
    assert.equal(status, 400);
    assert.equal(body.error.code, "BAD_REQUEST");
  });

  it("rechaza precios o totales enviados por el cliente", async () => {
    for (const extra of [{ priceCents: 1 }, { total: 1 }, { monthlyTotalCents: 1 }]) {
      const { status, body } = await post("/api/solutions/nova-crm/quotes", { optionIds: [], users: 1, ...extra });
      assert.equal(status, 400);
      assert.match(body.error.message, /Campos no permitidos/);
    }
  });

  it("rechaza usuarios inválidos", async () => {
    for (const users of [0, -3, 1.5, "3", null, 10001]) {
      const { status } = await post("/api/solutions/nova-crm/quotes", { optionIds: [], users });
      assert.equal(status, 400, `users=${JSON.stringify(users)}`);
    }
  });

  it("responde 404 si la solución no existe o está inactiva", async () => {
    assert.equal((await post("/api/solutions/no-existe/quotes", { optionIds: [] })).status, 404);
    assert.equal((await post("/api/solutions/legacy-pos/quotes", { optionIds: [] })).status, 404);
  });
});
