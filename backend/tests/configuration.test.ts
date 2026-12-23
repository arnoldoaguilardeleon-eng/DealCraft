import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { options } from "../src/data/options.js";
import { inMemoryOptionRepository, type OptionRepository } from "../src/repositories/optionRepository.js";

const E = "nova-embudo";
const S = "nova-seguimiento-estandar";
const A = "nova-seguimiento-avanzado";
const URL_VALIDATE = "/api/solutions/nova-crm/configurations/validate";

interface PostOptions {
  optionRepository?: OptionRepository;
  raw?: string; // cuerpo tal cual, para probar JSON mal formado
}

async function post(path: string, body: unknown, { optionRepository, raw }: PostOptions = {}) {
  const server = createApp(undefined, optionRepository).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  try {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: raw ?? JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  } finally {
    server.close();
  }
}

const missing = (optionId: string) => ({ code: "MISSING_REQUIREMENT", optionId, relatedOptionId: E });
const exclusive = { code: "MUTUALLY_EXCLUSIVE", optionId: A, relatedOptionId: S };

describe("POST validate: las 8 combinaciones por HTTP", () => {
  const valid: Array<[string, string[]]> = [
    ["ninguno", []],
    ["E", [E]],
    ["E + S", [E, S]],
    ["E + A", [E, A]],
  ];
  for (const [name, optionIds] of valid) {
    it(`${name} → 200`, async () => {
      const { status, body } = await post(URL_VALIDATE, { optionIds });
      assert.equal(status, 200);
      assert.deepEqual(body, { data: { valid: true } });
    });
  }

  const invalid: Array<[string, string[], unknown[]]> = [
    ["S (falta E)", [S], [missing(S)]],
    ["A (falta E)", [A], [missing(A)]],
    ["S + A", [S, A], [missing(A), missing(S), exclusive]],
    ["E + S + A", [E, S, A], [exclusive]],
  ];
  for (const [name, optionIds, details] of invalid) {
    it(`${name} → 422`, async () => {
      const { status, body } = await post(URL_VALIDATE, { optionIds });
      assert.equal(status, 422);
      assert.equal(body.error.code, "INVALID_CONFIGURATION");
      assert.deepEqual(body.error.details, details);
    });
  }

  it("el orden de la selección no cambia la respuesta", async () => {
    const one = await post(URL_VALIDATE, { optionIds: [S, A] });
    const two = await post(URL_VALIDATE, { optionIds: [A, S] });
    assert.deepEqual(one, two);
  });
});

describe("POST validate: el backend no confía en el cliente", () => {
  it("rechaza un módulo inexistente (422)", async () => {
    const { status, body } = await post(URL_VALIDATE, { optionIds: ["fantasma"] });
    assert.equal(status, 422);
    assert.deepEqual(body.error.details, [{ code: "UNKNOWN_OPTION", optionId: "fantasma" }]);
  });

  it("rechaza un módulo de otra solución (422)", async () => {
    const { status, body } = await post("/api/solutions/atlas-erp/configurations/validate", { optionIds: [E] });
    assert.equal(status, 422);
    assert.equal(body.error.details[0].code, "UNKNOWN_OPTION");
  });

  it("rechaza un módulo inactivo (422)", async () => {
    const withInactive: OptionRepository = {
      async findBySolutionId(solutionId) {
        const base = await inMemoryOptionRepository.findBySolutionId(solutionId);
        return { ...base, options: base.options.map((o) => (o.id === E ? { ...o, status: "inactive" as const } : o)) };
      },
    };
    const { status, body } = await post(URL_VALIDATE, { optionIds: [E] }, { optionRepository: withInactive });
    assert.equal(status, 422);
    assert.equal(body.error.details[0].code, "UNKNOWN_OPTION");
  });

  it("rechaza un módulo repetido (422)", async () => {
    const { status, body } = await post(URL_VALIDATE, { optionIds: [E, E] });
    assert.equal(status, 422);
    assert.deepEqual(body.error.details, [{ code: "DUPLICATE_OPTION", optionId: E }]);
  });

  it("una solución sin módulos acepta la selección vacía (200)", async () => {
    const { status } = await post("/api/solutions/flux-auto/configurations/validate", { optionIds: [] });
    assert.equal(status, 200);
  });

  it("responde 404 si la solución no existe o está inactiva", async () => {
    assert.equal((await post("/api/solutions/no-existe/configurations/validate", { optionIds: [] })).status, 404);
    assert.equal((await post("/api/solutions/legacy-pos/configurations/validate", { optionIds: [] })).status, 404);
  });
});

describe("POST validate: cuerpos mal formados (400)", () => {
  const bad: Array<[string, unknown]> = [
    ["sin optionIds", {}],
    ["optionIds no es lista", { optionIds: "nova-embudo" }],
    ["elementos que no son texto", { optionIds: [1, 2] }],
    ["elemento vacío", { optionIds: [""] }],
    ["cuerpo que es una lista", [E]],
    ["intento de mandar un precio", { optionIds: [E], price: 1 }],
    ["demasiados elementos", { optionIds: Array.from({ length: 51 }, (_, i) => `m${i}`) }],
  ];
  for (const [name, payload] of bad) {
    it(name, async () => {
      const { status, body } = await post(URL_VALIDATE, payload);
      assert.equal(status, 400);
      assert.equal(body.error.code, "BAD_REQUEST");
    });
  }

  it("JSON roto", async () => {
    const { status, body } = await post(URL_VALIDATE, undefined, { raw: '{"optionIds": [' });
    assert.equal(status, 400);
    assert.equal(body.error.code, "BAD_REQUEST");
  });

  it("cuerpo demasiado grande → 413", async () => {
    const { status } = await post(URL_VALIDATE, undefined, { raw: JSON.stringify({ optionIds: ["x".repeat(20000)] }) });
    assert.equal(status, 413);
  });
});

describe("POST validate: fallos internos", () => {
  it("responde 500 sin filtrar detalles si falla el repositorio", async (t) => {
    t.mock.method(console, "error", () => {});
    const broken: OptionRepository = {
      findBySolutionId: async () => {
        throw new Error("password=secreto");
      },
    };
    const { status, body } = await post(URL_VALIDATE, { optionIds: [] }, { optionRepository: broken });
    assert.equal(status, 500);
    assert.ok(!JSON.stringify(body).includes("secreto"));
  });

  it("los módulos en memoria son los mismos que los de la semilla", () => {
    const seed = readFileSync(new URL("../database/seeds/options.sql", import.meta.url), "utf8");
    const ids = [...seed.matchAll(/\('([a-z-]+)', '(?:nova-crm|atlas-erp)',/g)].map((m) => m[1]);
    assert.deepEqual(options.map((o) => o.id).sort(), ids.sort());
  });
});
