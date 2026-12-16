import { Router } from "express";
import { createConfigurationController } from "../controllers/configurationController.js";
import type { ConfigurationService } from "../services/configurationService.js";

export function createConfigurationRouter(service: ConfigurationService) {
  const router = Router();
  const controller = createConfigurationController(service);
  router.post("/:id/configurations/validate", controller.validate);
  return router;
}
