import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  validateConfiguration,
  type ConfigurationError,
  type OptionRule,
} from "../src/domain/configuration/validateConfiguration.js";

// E = embudo, S = seguimiento estándar, A = seguimiento avanzado (los módulos de Nova CRM).
const E = "nova-embudo";
const S = "nova-seguimiento-estandar";
const A = "nova-seguimiento-avanzado";

const availableIds = [E, S, A];
const rules: OptionRule[] = [
  { optionId: S, type: "requires", relatedOptionId: E },
  { optionId: A, type: "requires", relatedOptionId: E },
  { optionId: A, type: "excludes", relatedOptionId: S }, // guardada una sola vez
];

const validate = (selectedIds: string[]) => validateConfiguration({ selectedIds, availableIds, rules });

const missing = (optionId: string): ConfigurationError => ({
  code: "MISSING_REQUIREMENT",
  optionId,
  relatedOptionId: E,
});
const exclusive: ConfigurationError = { code: "MUTUALLY_EXCLUSIVE", optionId: A, relatedOptionId: S };

describe("validateConfiguration: las 8 combinaciones de Nova CRM", () => {
  const cases: Array<[string, string[], ConfigurationError[]]> = [
    ["ninguno", [], []],
    ["E", [E], []],
    ["E + S", [E, S], []],
    ["E + A", [E, A], []],
    ["S (falta E)", [S], [missing(S)]],
    ["A (falta E)", [A], [missing(A)]],
    ["S + A (falta E en ambas y se excluyen)", [S, A], [missing(A), missing(S), exclusive]],
    ["E + S + A (se excluyen)", [E, S, A], [exclusive]],
  ];

  for (const [name, selection, expected] of cases) {
    it(name, () => {
      assert.deepEqual(validate(selection), expected);
    });
  }
});

describe("validateConfiguration: casos adicionales", () => {
  it("el orden de la selección no cambia el resultado", () => {
    assert.deepEqual(validate([A, S, E]), validate([E, S, A]));
    assert.deepEqual(validate([S, A]), validate([A, S]));
  });

  it("la exclusión funciona aunque la regla esté guardada en el otro sentido", () => {
    const reversed: OptionRule[] = [
      { optionId: S, type: "excludes", relatedOptionId: A },
      { optionId: S, type: "requires", relatedOptionId: E },
      { optionId: A, type: "requires", relatedOptionId: E },
    ];
    const result = validateConfiguration({ selectedIds: [E, S, A], availableIds, rules: reversed });
    assert.deepEqual(result, [exclusive]);
  });

  it("si la regla existe en ambos sentidos, informa la exclusión una sola vez", () => {
    const both: OptionRule[] = [...rules, { optionId: S, type: "excludes", relatedOptionId: A }];
    assert.deepEqual(validateConfiguration({ selectedIds: [E, S, A], availableIds, rules: both }), [exclusive]);
  });

  it("la dependencia no es mutua: E solo no exige S ni A", () => {
    assert.deepEqual(validate([E]), []);
  });

  it("rechaza un módulo inexistente", () => {
    assert.deepEqual(validate(["no-existe"]), [{ code: "UNKNOWN_OPTION", optionId: "no-existe" }]);
  });

  it("rechaza un módulo repetido una sola vez, aunque se repita muchas veces", () => {
    assert.deepEqual(validate([E, E, E]), [{ code: "DUPLICATE_OPTION", optionId: E }]);
  });

  it("no modifica los datos que recibe", () => {
    const selection = [S, E];
    validate(selection);
    assert.deepEqual(selection, [S, E]);
  });
});
