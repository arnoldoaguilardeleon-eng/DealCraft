import { options, rulesBySolution } from "../data/options.js";
import type { OptionRule } from "../domain/configuration/validateConfiguration.js";
import type { SolutionOption } from "../types/solutionOption.js";

export interface SolutionOptions {
  options: SolutionOption[];
  rules: OptionRule[];
}

/** Contrato de acceso a datos de módulos y reglas. */
export interface OptionRepository {
  findBySolutionId(solutionId: string): Promise<SolutionOptions>;
}

export const inMemoryOptionRepository: OptionRepository = {
  async findBySolutionId(solutionId) {
    return {
      options: options.filter((option) => option.solutionId === solutionId),
      rules: rulesBySolution[solutionId] ?? [],
    };
  },
};
