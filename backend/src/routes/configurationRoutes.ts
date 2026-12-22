import { Router } from "express";
import { createConfigurationController } from "../controllers/configurationController.js";
import type { ConfigurationService } from "../services/configurationService.js";

export function createConfigurationRouter(service: ConfigurationService) {
  const router = Router();
  const controller = createConfigurationController(service);
  router.get("/:id/options", controller.listOptions);
  router.post("/:id/configurations/validate", controller.validate);
  router.post("/:id/quotes", controller.quote);
  return router;
}
