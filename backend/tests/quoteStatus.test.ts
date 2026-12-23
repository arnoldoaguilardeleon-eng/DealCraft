import assert from "node:assert/strict";
import { test } from "node:test";
import { canTransition } from "../src/domain/quote/statusTransitions.js";
import { createInMemoryQuoteRepository } from "../src/repositories/quoteRepository.js";
import { parseStatusBody } from "../src/schemas/statusBody.js";
import { createQuoteService } from "../src/services/quoteService.js";

test("solo permite draft → sent → accepted", () => {
  const states = ["draft", "sent", "accepted"] as const;
  const allowed = states.flatMap((from) => states.filter((to) => canTransition(from, to)).map((to) => `${from}>${to}`));
  assert.deepEqual(allowed, ["draft>sent", "sent>accepted"]);
});

test("el cuerpo debe ser exactamente { status }", () => {
  assert.equal(parseStatusBody({ status: "sent" }), "sent");
  for (const body of [null, [], {}, { status: "x" }, { status: "sent", total: 1 }]) {
    assert.equal(parseStatusBody(body), undefined);
  }
});

test("de dos cambios simultáneos solo uno gana", async () => {
  const repository = createInMemoryQuoteRepository();
  const { id } = await repository.save({
    solutionId: "s",
    users: null,
    quote: { currency: "MXN", lines: [], subtotals: { per_user: 0, per_organization: 0 }, monthlyTotalCents: 0 },
  });
  const service = createQuoteService({} as never, repository);
  const results = await Promise.all([service.changeStatus(id, "sent"), service.changeStatus(id, "sent")]);
  assert.deepEqual(results.map((r) => r.kind).sort(), ["conflict", "updated"]);
  assert.equal((await service.changeStatus("no-existe", "sent")).kind, "not_found");
});
