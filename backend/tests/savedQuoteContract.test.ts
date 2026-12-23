import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import type { SavedQuote as FrontendSavedQuote } from "../../frontend/src/types/savedQuote.js";
import { createApp } from "../src/app.js";
import { inMemoryOptionRepository } from "../src/repositories/optionRepository.js";
import { createInMemoryQuoteRepository } from "../src/repositories/quoteRepository.js";
import { inMemorySolutionRepository } from "../src/repositories/solutionRepository.js";

// Contrato backend ↔ frontend: si la respuesta de la API deja de ser asignable al tipo que usa React,
// este archivo deja de compilar (typecheck) y la prueba falla.
describe("contrato de cotizaciones guardadas con el tipo del frontend", () => {
  it("POST y GET /api/quotes devuelven un SavedQuote compatible con el frontend", async () => {
    const server = createApp(inMemorySolutionRepository, inMemoryOptionRepository, createInMemoryQuoteRepository()).listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    const { port } = server.address() as AddressInfo;
    const base = `http://127.0.0.1:${port}`;
    try {
      const created = await fetch(`${base}/api/quotes`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ solutionId: "nova-crm", optionIds: ["nova-embudo"], users: 3 }),
      });
      assert.equal(created.status, 201);
      const fromPost: FrontendSavedQuote = (await created.json()).data;

      const fetched = await fetch(`${base}/api/quotes/${fromPost.id}`);
      assert.equal(fetched.status, 200);
      const fromGet: FrontendSavedQuote = (await fetched.json()).data;

      assert.deepEqual(fromGet, fromPost);
      assert.equal(fromGet.status, "draft");
      assert.equal(fromGet.users, 3);
      assert.equal(typeof fromGet.createdAt, "string");
      assert.equal(fromGet.quote.currency, "MXN");
      assert.ok(fromGet.quote.lines.length > 0);
    } finally {
      server.close();
    }
  });
});
