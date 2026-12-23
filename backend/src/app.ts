import express from "express";
import { errorHandler, notFound } from "./middleware/errors.js";
import { inMemoryOptionRepository, type OptionRepository } from "./repositories/optionRepository.js";
import { createInMemoryProposalRepository, type ProposalRepository } from "./repositories/proposalRepository.js";
import { inMemoryQuoteRepository, type QuoteRepository } from "./repositories/quoteRepository.js";
import { inMemorySolutionRepository, type SolutionRepository } from "./repositories/solutionRepository.js";
import { createCatalogRouter } from "./routes/catalogRoutes.js";
import { createProposalRouter } from "./routes/proposalRoutes.js";
import { createConfigurationRouter } from "./routes/configurationRoutes.js";
import { createQuoteRouter } from "./routes/quoteRoutes.js";
import { createCatalogService } from "./services/catalogService.js";
import { createConfigurationService } from "./services/configurationService.js";
import { createProposalService } from "./services/proposalService.js";
import { createQuoteService } from "./services/quoteService.js";

/** Construye la app sin abrir un puerto: así las pruebas pueden inyectar otros repositorios. */
export function createApp(
  repository: SolutionRepository = inMemorySolutionRepository,
  optionRepository: OptionRepository = inMemoryOptionRepository,
  quoteRepository: QuoteRepository = inMemoryQuoteRepository,
  proposalRepository: ProposalRepository = createInMemoryProposalRepository(quoteRepository),
) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "10kb" }));

  const catalog = createCatalogService(repository);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api/solutions", createCatalogRouter(catalog));
  const configuration = createConfigurationService(catalog, optionRepository);
  app.use("/api/solutions", createConfigurationRouter(configuration));
  app.use("/api/quotes", createQuoteRouter(createQuoteService(configuration, quoteRepository)));
  app.use("/api/proposals", createProposalRouter(createProposalService(configuration, proposalRepository)));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
