import { solutions } from "../data/solutions.js";
import type { Solution } from "../types/solution.js";

/** Contrato de acceso a datos. PostgreSQL implementará esta misma interfaz. */
export interface SolutionRepository {
  findAll(): Promise<Solution[]>;
}

export const inMemorySolutionRepository: SolutionRepository = {
  async findAll() {
    return solutions;
  },
};
