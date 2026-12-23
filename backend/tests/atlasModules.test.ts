import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import { createApp } from "../src/app.js";

const INV = "atlas-inventario";
const COM = "atlas-compras";
const CON = "atlas-contabilidad";

async function request(path: string, body?: unknown) {
  const server = createApp().listen(0);
  try {
    const { port } = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${port}/api/solutions/atlas-erp${path}`, {
      ...(body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, body: (await response.json()) as any };
  } finally {
    server.close();
  }
}

describe("Atlas ERP por módulos", () => {
  it("publica los tres módulos con sus precios", async () => {
    const { body } = await request("/options");
    assert.deepEqual(
      body.data.map((o: any) => [o.id, o.priceCents, o.billingUnit]),
      [[INV, 49900, "per_organization"], [COM, 34900, "per_organization"], [CON, 69900, "per_organization"]],
    );
  });

  it("Compras sin Inventarios se rechaza (422), también al cotizar", async () => {
    const expected = [{ code: "MISSING_REQUIREMENT", optionId: COM, relatedOptionId: INV }];
    for (const [path, body] of [
      ["/configurations/validate", { optionIds: [COM] }],
      ["/quotes", { optionIds: [COM], users: 4 }],
    ] as const) {
      const result = await request(path, body);
      assert.equal(result.status, 422);
      assert.deepEqual(result.body.error.details, expected);
    }
  });

  it("Inventarios y Contabilidad no requieren Compras", async () => {
    for (const optionIds of [[], [INV], [CON], [INV, CON], [INV, COM, CON]]) {
      assert.equal((await request("/configurations/validate", { optionIds })).status, 200);
    }
  });

  it("caso El Pistón: 4 usuarios con Inventarios y Compras = $3,248", async () => {
    const { status, body } = await request("/quotes", { optionIds: [INV, COM], users: 4 });
    assert.equal(status, 200);
    assert.equal(body.data.monthlyTotalCents, 324800);
  });
});
