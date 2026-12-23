import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import { createApp } from "../src/app.js";

const nova = { solutionId: "nova-crm", optionIds: ["nova-embudo", "nova-seguimiento-estandar"], users: 4 };
const atlas = { solutionId: "atlas-erp", optionIds: ["atlas-inventario", "atlas-compras"], users: 4 };

async function preview(body: unknown) {
  const server = createApp().listen(0);
  try {
    const { port } = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${port}/api/proposals/preview`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: (await response.json()) as any };
  } finally {
    server.close();
  }
}

describe("POST /api/proposals/preview", () => {
  it("El Pistón completo: CRM + ERP = $5,496", async () => {
    const { status, body } = await preview({ solutions: [nova, atlas] });
    assert.equal(status, 200);
    assert.deepEqual(body.data.quotes.map((q: any) => [q.solutionId, q.quote.monthlyTotalCents]), [
      ["nova-crm", 224800],
      ["atlas-erp", 324800],
    ]);
    assert.equal(body.data.monthlyTotalCents, 549600);
  });

  it("El Pistón etapa 1 (sin Compras) = $5,147", async () => {
    const { body } = await preview({ solutions: [nova, { ...atlas, optionIds: ["atlas-inventario"] }] });
    assert.equal(body.data.monthlyTotalCents, 514700);
  });

  it("una solución inválida rechaza toda la propuesta e indica cuál", async () => {
    const { status, body } = await preview({ solutions: [nova, { ...atlas, optionIds: ["atlas-compras"] }] });
    assert.equal(status, 422);
    assert.equal(body.data, undefined);
    assert.deepEqual(body.error.details, [
      { solutionId: "atlas-erp", code: "MISSING_REQUIREMENT", optionId: "atlas-compras", relatedOptionId: "atlas-inventario" },
    ]);
  });

  it("indica la solución inexistente (404) o sin usuarios (400)", async () => {
    const missing = await preview({ solutions: [nova, { solutionId: "legacy-pos", optionIds: [] }] });
    assert.equal(missing.status, 404);
    assert.deepEqual(missing.body.error.details, [{ solutionId: "legacy-pos" }]);

    const noUsers = await preview({ solutions: [{ solutionId: "atlas-erp", optionIds: [] }] });
    assert.equal(noUsers.status, 400);
    assert.deepEqual(noUsers.body.error.details, [{ solutionId: "atlas-erp" }]);
  });

  it("rechaza lista vacía, repetidas, precios o totales del cliente (400)", async () => {
    for (const body of [
      {},
      { solutions: [] },
      { solutions: [nova, nova] },
      { solutions: [{ ...nova, priceCents: 1 }] },
      { solutions: [nova], monthlyTotalCents: 1 },
      { solutions: [null] },
    ]) {
      assert.equal((await preview(body)).status, 400, JSON.stringify(body));
    }
  });
});
