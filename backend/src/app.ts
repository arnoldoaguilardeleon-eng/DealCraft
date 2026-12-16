import express from "express";
import { errorHandler, notFound } from "./middleware/errors.js";
import { inMemoryOptionRepository, type OptionRepository } from "./repositories/optionRepository.js";
import { inMemorySolutionRepository, type SolutionRepository } from "./repositories/solutionRepository.js";
import { createCatalogRouter } from "./routes/catalogRoutes.js";
import { createConfigurationRouter } from "./routes/configurationRoutes.js";
import { createCatalogService } from "./services/catalogService.js";
import { createConfigurationService } from "./services/configurationService.js";

/** Construye la app sin abrir un puerto: así las pruebas pueden inyectar otros repositorios. */
export function createApp(
  repository: SolutionRepository = inMemorySolutionRepository,
  optionRepository: OptionRepository = inMemoryOptionRepository,
) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "10kb" }));

  const catalog = createCatalogService(repository);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api/solutions", createCatalogRouter(catalog));
  app.use("/api/solutions", createConfigurationRouter(createConfigurationService(catalog, optionRepository)));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
