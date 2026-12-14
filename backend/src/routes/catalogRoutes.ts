import { Router } from "express";
import { createCatalogController } from "../controllers/catalogController.js";
import type { CatalogService } from "../services/catalogService.js";

export function createCatalogRouter(service: CatalogService) {
  const router = Router();
  const controller = createCatalogController(service);
  router.get("/", controller.list);
  router.get("/:id", controller.getById);
  return router;
}
