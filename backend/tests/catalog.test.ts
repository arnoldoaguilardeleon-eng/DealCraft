import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import { createApp } from "../src/app.js";
import type { SolutionRepository } from "../src/repositories/solutionRepository.js";

async function request(path: string, repository?: SolutionRepository) {
  const server = createApp(repository).listen(0); // 0 = cualquier puerto libre
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  try {
    const response = await fetch(`http://127.0.0.1:${port}${path}`);
    return { status: response.status, body: await response.json() };
  } finally {
    server.close();
  }
}

describe("API del catálogo", () => {
  it("responde el health check", async () => {
    const { status, body } = await request("/api/health");
    assert.equal(status, 200);
    assert.deepEqual(body, { status: "ok" });
  });

  it("publica solo las soluciones activas", async () => {
    const { status, body } = await request("/api/solutions");
    assert.equal(status, 200);
    const ids = body.data.map((s: { id: string }) => s.id);
    assert.deepEqual(ids, ["nova-crm", "atlas-erp", "flux-auto"]);
  });

  it("responde 404 en JSON para rutas inexistentes", async () => {
    const { status, body } = await request("/api/no-existe");
    assert.equal(status, 404);
    assert.equal(body.error.code, "NOT_FOUND");
  });

  it("responde 500 sin filtrar detalles si falla el repositorio", async (t) => {
    t.mock.method(console, "error", () => {});
    const { status, body } = await request("/api/solutions", {
      findAll: async () => {
        throw new Error("password=secreto");
      },
    });
    assert.equal(status, 500);
    assert.equal(body.error.code, "INTERNAL_ERROR");
    assert.ok(!JSON.stringify(body).includes("secreto"));
  });
});

describe("GET /api/solutions/:id", () => {
  it("devuelve una solución activa", async () => {
    const { status, body } = await request("/api/solutions/nova-crm");
    assert.equal(status, 200);
    assert.equal(body.data.name, "Nova CRM");
  });
});

describe("GET /api/solutions/:id (casos negativos)", () => {
  it("responde 404 si el id no existe", async () => {
    const { status, body } = await request("/api/solutions/no-existe");
    assert.equal(status, 404);
    assert.equal(body.error.code, "NOT_FOUND");
  });

  it("responde 404 si la solución está inactiva", async () => {
    const { status, body } = await request("/api/solutions/legacy-pos");
    assert.equal(status, 404);
    assert.equal(body.error.code, "NOT_FOUND");
  });
});
