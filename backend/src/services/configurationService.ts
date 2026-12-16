import {
  validateConfiguration,
  type ConfigurationError,
} from "../domain/configuration/validateConfiguration.js";
import type { OptionRepository } from "../repositories/optionRepository.js";
import type { CatalogService } from "./catalogService.js";

export type ValidationOutcome =
  | { kind: "solution_not_found" }
  | { kind: "checked"; errors: ConfigurationError[] };

export function createConfigurationService(catalog: CatalogService, optionRepository: OptionRepository) {
  return {
    async validate(solutionId: string, selectedIds: string[]): Promise<ValidationOutcome> {
      // Una solución inactiva "no existe" para el público, igual que en el catálogo.
      const solution = await catalog.findPublishedById(solutionId);
      if (!solution) return { kind: "solution_not_found" };

      const { options, rules } = await optionRepository.findBySolutionId(solution.id);
      // Regla de negocio: solo se pueden elegir módulos activos de ESTA solución.
      const availableIds = options.filter((option) => option.status === "active").map((option) => option.id);

      return { kind: "checked", errors: validateConfiguration({ selectedIds, availableIds, rules }) };
    },
  };
}

export type ConfigurationService = ReturnType<typeof createConfigurationService>;
