import { Router } from "express";
import { createQuoteController } from "../controllers/quoteController.js";
import type { QuoteService } from "../services/quoteService.js";

export function createQuoteRouter(service: QuoteService) {
  const router = Router();
  const controller = createQuoteController(service);
  router.post("/", controller.create);
  router.get("/", controller.list);
  router.get("/:id", controller.getById);
  router.patch("/:id/status", controller.changeStatus);
  return router;
}
