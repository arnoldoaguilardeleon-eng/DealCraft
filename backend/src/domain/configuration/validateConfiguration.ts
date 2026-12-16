export type RuleType = "requires" | "excludes";

export interface OptionRule {
  optionId: string;
  type: RuleType;
  relatedOptionId: string;
}

export type ConfigurationErrorCode =
  | "UNKNOWN_OPTION"
  | "DUPLICATE_OPTION"
  | "MISSING_REQUIREMENT"
  | "MUTUALLY_EXCLUSIVE";

export interface ConfigurationError {
  code: ConfigurationErrorCode;
  optionId: string;
  relatedOptionId?: string;
}

export interface ValidationInput {
  /** Ids de los módulos que el usuario eligió. */
  selectedIds: string[];
  /** Ids de los módulos que existen y están activos en la solución. */
  availableIds: string[];
  rules: OptionRule[];
}

/**
 * Función pura: no usa base de datos, ni HTTP, ni reloj. Mismos datos, mismo resultado.
 * Devuelve TODOS los errores, en un orden estable. Lista vacía = configuración válida.
 */
export function validateConfiguration({ selectedIds, availableIds, rules }: ValidationInput): ConfigurationError[] {
  const errors: ConfigurationError[] = [];
  const available = new Set(availableIds);

  // 1. Ids repetidos o inexistentes: sin esto no tiene sentido evaluar reglas.
  const seen = new Set<string>();
  const reportedDuplicates = new Set<string>();
  for (const id of selectedIds) {
    if (!available.has(id)) {
      errors.push({ code: "UNKNOWN_OPTION", optionId: id });
    } else if (seen.has(id) && !reportedDuplicates.has(id)) {
      errors.push({ code: "DUPLICATE_OPTION", optionId: id });
      reportedDuplicates.add(id);
    }
    seen.add(id);
  }
  if (errors.length > 0) return errors;

  const selected = [...seen].sort();

  // 2. "requires" tiene dirección: A necesita B, pero B no necesita A.
  for (const id of selected) {
    const needed = rules
      .filter((rule) => rule.type === "requires" && rule.optionId === id)
      .map((rule) => rule.relatedOptionId)
      .sort();
    for (const relatedOptionId of needed) {
      if (!seen.has(relatedOptionId)) {
        errors.push({ code: "MISSING_REQUIREMENT", optionId: id, relatedOptionId });
      }
    }
  }

  // 3. "excludes" es mutua: se evalúa en ambos sentidos y se informa una sola vez por pareja.
  const reportedPairs = new Set<string>();
  for (const rule of rules) {
    if (rule.type !== "excludes") continue;
    if (!seen.has(rule.optionId) || !seen.has(rule.relatedOptionId)) continue;
    const [first, second] = [rule.optionId, rule.relatedOptionId].sort() as [string, string];
    const key = `${first}|${second}`;
    if (reportedPairs.has(key)) continue;
    reportedPairs.add(key);
    errors.push({ code: "MUTUALLY_EXCLUSIVE", optionId: first, relatedOptionId: second });
  }

  return errors;
}
