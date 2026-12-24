import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { after, describe, it } from "node:test";
import pg from "pg";
import { createApp } from "../src/app.js";
import { createPostgresProposalRepository } from "../src/repositories/postgresProposalRepository.js";

const server = createApp().listen(0);
after(() => server.close());

async function request(method: string, path: string, payload?: unknown) {
  const { port } = server.address() as AddressInfo;
  const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  });
  return { status: response.status, body: (await response.json()) as any };
}

async function newProposal() {
  const created = await request("POST", "/proposals", {
    clientName: "Refaccionaria El Pistón",
    solutions: [{ solutionId: "nova-crm", optionIds: ["nova-embudo"], users: 4 }],
  });
  return created.body.data;
}

const change = (id: string, status: string) => request("PATCH", `/proposals/${id}/status`, { status });

describe("estado de una propuesta", () => {
  it("avanza de borrador a enviada y a aceptada sin tocar importes", async () => {
    const saved = await newProposal();
    assert.equal((await change(saved.id, "sent")).body.data.status, "sent");
    const accepted = await change(saved.id, "accepted");
    assert.equal(accepted.status, 200);
    assert.deepEqual(accepted.body.data, { ...saved, status: "accepted" });
    assert.deepEqual((await request("GET", `/proposals/${saved.id}`)).body.data, accepted.body.data);
  });

  it("no permite saltar, repetir ni retroceder (409)", async () => {
    const { id } = await newProposal();
    assert.equal((await change(id, "accepted")).status, 409);
    assert.equal((await change(id, "draft")).status, 409);
    await change(id, "sent");
    assert.equal((await change(id, "sent")).status, 409);
    assert.equal((await change(id, "draft")).status, 409);
  });

  it("rechaza cuerpos ajenos (400) e ids inexistentes (404)", async () => {
    const { id } = await newProposal();
    assert.equal((await change(id, "otro")).status, 400);
    assert.equal((await request("PATCH", `/proposals/${id}/status`, { status: "sent", monthlyTotalCents: 1 })).status, 400);
    assert.equal((await change("no-es-uuid", "sent")).status, 404);
    assert.equal((await change("00000000-0000-0000-0000-000000000000", "sent")).status, 404);
  });
});

const url = process.env.DEALCRAFT_TEST_DATABASE_URL;
const sql = (path: string) => readFileSync(new URL(`../database/${path}`, import.meta.url), "utf8");

describe("estado de propuesta en PostgreSQL real", { skip: !url && "define DEALCRAFT_TEST_DATABASE_URL para ejecutarlas" }, () => {
  it("de dos cambios simultáneos solo uno gana", async () => {
    const schema = `dealcraft_test_pstatus_${process.pid}`;
    const admin = new pg.Client({ connectionString: url });
    await admin.connect();
    await admin.query(`CREATE SCHEMA ${schema}`);
    const pool = new pg.Pool({ connectionString: url, max: 3, options: `-c search_path=${schema}` });
    try {
      for (const file of ["001_create_solutions", "002_create_options_and_rules", "004_create_quotes", "006_create_proposals"]) {
        await pool.query(sql(`migrations/${file}.sql`));
      }
      const repo = createPostgresProposalRepository(pool);
      const saved = await repo.save({ clientName: "Prueba", monthlyTotalCents: 0, quotes: [] });
      const results = await Promise.all([
        repo.updateStatus(saved.id, "draft", "sent"),
        repo.updateStatus(saved.id, "draft", "sent"),
      ]);
      assert.deepEqual(results.sort(), [false, true]);
      assert.equal((await repo.findById(saved.id))?.status, "sent");
    } finally {
      await pool.end();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      await admin.end();
    }
  });
});
