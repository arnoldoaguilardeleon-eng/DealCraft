import type { SolutionRepository } from "../repositories/solutionRepository.js";

export function createCatalogService(repository: SolutionRepository) {
  /** Regla de negocio: solo se publican las soluciones activas. */
  async function listPublished() {
    const all = await repository.findAll();
    return all.filter((solution) => solution.status === "active");
  }

  return {
    listPublished,
    /** Busca solo entre las publicadas: una inactiva "no existe" para el público. */
    async findPublishedById(id: string) {
      const published = await listPublished();
      return published.find((solution) => solution.id === id);
    },
  };
}

export type CatalogService = ReturnType<typeof createCatalogService>;
