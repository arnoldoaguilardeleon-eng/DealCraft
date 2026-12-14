import express from "express";
import { errorHandler, notFound } from "./middleware/errors.js";
import { inMemorySolutionRepository, type SolutionRepository } from "./repositories/solutionRepository.js";
import { createCatalogRouter } from "./routes/catalogRoutes.js";
import { createCatalogService } from "./services/catalogService.js";

/** Construye la app sin abrir un puerto: así las pruebas pueden inyectar otro repositorio. */
export function createApp(repository: SolutionRepository = inMemorySolutionRepository) {
  const app = express();
  app.disable("x-powered-by");

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api/solutions", createCatalogRouter(createCatalogService(repository)));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
