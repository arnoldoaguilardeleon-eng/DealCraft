import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, describe, it } from "node:test";
import { createApp } from "../src/app.js";

const solutions = [
  { solutionId: "nova-crm", optionIds: ["nova-embudo", "nova-seguimiento-estandar"], users: 4 },
  { solutionId: "atlas-erp", optionIds: ["atlas-inventario", "atlas-compras"], users: 4 },
];
const body = { clientName: "Refaccionaria El Pistón", solutions };

const server = createApp().listen(0);
after(() => server.close());

async function request(method: string, path: string, payload?: unknown) {
  const { port } = server.address() as AddressInfo;
  const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  });
  return { status: response.status, location: response.headers.get("location"), body: (await response.json()) as any };
}

describe("propuestas guardadas", () => {
  it("guarda El Pistón con $5,496 y lo recupera igual", async () => {
    const created = await request("POST", "/proposals", body);
    assert.equal(created.status, 201);
    const saved = created.body.data;
    assert.equal(created.location, `/api/proposals/${saved.id}`);
    assert.equal(saved.clientName, "Refaccionaria El Pistón");
    assert.equal(saved.status, "draft");
    assert.equal(saved.monthlyTotalCents, 549600);
    assert.deepEqual(saved.quotes.map((q: any) => q.solutionId), ["nova-crm", "atlas-erp"]);

    assert.deepEqual((await request("GET", `/proposals/${saved.id}`)).body.data, saved);
    const [first] = (await request("GET", "/proposals")).body.data;
    assert.equal(first.id, saved.id);
    assert.equal(first.quotes, undefined);
  });

  it("sus cotizaciones no cambian de estado solas ni salen en la lista suelta", async () => {
    const saved = (await request("POST", "/proposals", body)).body.data;
    const child = saved.quotes[0].id;
    assert.equal((await request("PATCH", `/quotes/${child}/status`, { status: "sent" })).status, 409);
    const loose = (await request("GET", "/quotes")).body.data;
    assert.ok(!loose.some((q: any) => q.id === child));
  });

  it("no guarda nada si falta el cliente, hay totales ajenos o una solución es inválida", async () => {
    const before = (await request("GET", "/proposals")).body.data.length;
    for (const [payload, status] of [
      [{ solutions }, 400],
      [{ clientName: "   ", solutions }, 400],
      [{ clientName: "x".repeat(121), solutions }, 400],
      [{ ...body, monthlyTotalCents: 1 }, 400],
      [{ clientName: "Prueba", solutions: [solutions[0], { ...solutions[1], optionIds: ["atlas-compras"] }] }, 422],
    ] as const) {
      assert.equal((await request("POST", "/proposals", payload)).status, status);
    }
    assert.equal((await request("GET", "/proposals")).body.data.length, before);
  });

  it("responde 404 con un id inexistente o que no es UUID", async () => {
    for (const id of ["no-es-uuid", "00000000-0000-0000-0000-000000000000"]) {
      assert.equal((await request("GET", `/proposals/${id}`)).status, 404);
    }
  });
});
