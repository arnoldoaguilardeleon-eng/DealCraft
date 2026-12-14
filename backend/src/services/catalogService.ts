import type { SolutionRepository } from "../repositories/solutionRepository.js";

export function createCatalogService(repository: SolutionRepository) {
  return {
    /** Regla de negocio: solo se publican las soluciones activas. */
    async listPublished() {
      const all = await repository.findAll();
      return all.filter((solution) => solution.status === "active");
    },
  };
}

export type CatalogService = ReturnType<typeof createCatalogService>;
