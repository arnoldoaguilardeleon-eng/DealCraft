import {
  validateConfiguration,
  type ConfigurationError,
} from "../domain/configuration/validateConfiguration.js";
import { calculateQuote, type Quote } from "../domain/quote/calculateQuote.js";
import type { OptionRepository } from "../repositories/optionRepository.js";
import type { BillingUnit } from "../types/billingUnit.js";
import type { CatalogService } from "./catalogService.js";

export type ValidationOutcome =
  | { kind: "solution_not_found" }
  | { kind: "checked"; errors: ConfigurationError[] };

export type QuoteOutcome =
  | { kind: "solution_not_found" }
  | { kind: "invalid"; errors: ConfigurationError[] }
  | { kind: "users_required" }
  | { kind: "quoted"; quote: Quote };

/** Lo que se muestra al público de cada módulo. No incluye estado ni ids internos. */
export interface PublicOption {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  billingUnit: BillingUnit;
}

export function createConfigurationService(catalog: CatalogService, optionRepository: OptionRepository) {
  return {
    /** Módulos que el público puede elegir. Devuelve undefined si la solución no está publicada. */
    async listPublicOptions(solutionId: string): Promise<PublicOption[] | undefined> {
      const solution = await catalog.findPublishedById(solutionId);
      if (!solution) return undefined;

      const { options } = await optionRepository.findBySolutionId(solution.id);
      return options
        .filter((option) => option.status === "active")
        .map(({ id, name, description, priceCents, billingUnit }) => ({
          id,
          name,
          description,
          priceCents,
          billingUnit,
        }));
    },

    async validate(solutionId: string, selectedIds: string[]): Promise<ValidationOutcome> {
      // Una solución inactiva "no existe" para el público, igual que en el catálogo.
      const solution = await catalog.findPublishedById(solutionId);
      if (!solution) return { kind: "solution_not_found" };

      const { options, rules } = await optionRepository.findBySolutionId(solution.id);
      // Regla de negocio: solo se pueden elegir módulos activos de ESTA solución.
      const availableIds = options.filter((option) => option.status === "active").map((option) => option.id);

      return { kind: "checked", errors: validateConfiguration({ selectedIds, availableIds, rules }) };
    },

    /** Valida la selección y calcula el total con los precios de la base de datos, nunca del cliente. */
    async quote(solutionId: string, selectedIds: string[], users: number | undefined): Promise<QuoteOutcome> {
      const solution = await catalog.findPublishedById(solutionId);
      if (!solution) return { kind: "solution_not_found" };

      const { options, rules } = await optionRepository.findBySolutionId(solution.id);
      const active = options.filter((option) => option.status === "active");
      const errors = validateConfiguration({ selectedIds, availableIds: active.map((o) => o.id), rules });
      if (errors.length > 0) return { kind: "invalid", errors };

      const chosen = new Set(selectedIds);
      const result = calculateQuote({
        base: { id: solution.id, name: solution.name, priceCents: solution.basePriceCents, billingUnit: solution.billingUnit },
        options: active.filter((o) => chosen.has(o.id)),
        users,
      });
      return result.ok ? { kind: "quoted", quote: result.quote } : { kind: "users_required" };
    },
  };
}

export type ConfigurationService = ReturnType<typeof createConfigurationService>;
