import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { inMemoryOptionRepository, type OptionRepository } from "../src/repositories/optionRepository.js";

async function get(path: string, optionRepository?: OptionRepository) {
  const server = createApp(undefined, optionRepository).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  try {
    const response = await fetch(`http://127.0.0.1:${port}${path}`);
    return { status: response.status, body: await response.json() };
  } finally {
    server.close();
  }
}

describe("GET /api/solutions/:id/options", () => {
  it("devuelve los 3 módulos de Nova CRM con su precio y unidad de cobro", async () => {
    const { status, body } = await get("/api/solutions/nova-crm/options");
    assert.equal(status, 200);
    assert.deepEqual(
      body.data.map((o: { id: string; priceCents: number; billingUnit: string }) => [o.id, o.priceCents, o.billingUnit]),
      [
        ["nova-embudo", 29900, "per_organization"],
        ["nova-seguimiento-estandar", 14900, "per_organization"],
        ["nova-seguimiento-avanzado", 29900, "per_organization"],
      ],
    );
  });

  it("no expone campos internos", async () => {
    const { body } = await get("/api/solutions/nova-crm/options");
    assert.deepEqual(Object.keys(body.data[0]).sort(), ["billingUnit", "description", "id", "name", "priceCents"]);
  });

  it("una solución sin módulos devuelve una lista vacía", async () => {
    const { status, body } = await get("/api/solutions/atlas-erp/options");
    assert.equal(status, 200);
    assert.deepEqual(body.data, []);
  });

  it("no publica los módulos inactivos", async () => {
    const withInactive: OptionRepository = {
      async findBySolutionId(solutionId) {
        const base = await inMemoryOptionRepository.findBySolutionId(solutionId);
        return { ...base, options: base.options.map((o) => (o.id === "nova-embudo" ? { ...o, status: "inactive" as const } : o)) };
      },
    };
    const { body } = await get("/api/solutions/nova-crm/options", withInactive);
    assert.equal(body.data.length, 2);
    assert.ok(!body.data.some((o: { id: string }) => o.id === "nova-embudo"));
  });

  it("responde 404 si la solución no existe o está inactiva", async () => {
    assert.equal((await get("/api/solutions/no-existe/options")).status, 404);
    assert.equal((await get("/api/solutions/legacy-pos/options")).status, 404);
  });
});
