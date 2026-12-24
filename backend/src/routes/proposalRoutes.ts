import { Router } from "express";
import { createProposalController } from "../controllers/proposalController.js";
import type { ProposalService } from "../services/proposalService.js";

export function createProposalRouter(service: ProposalService) {
  const router = Router();
  const controller = createProposalController(service);
  router.post("/preview", controller.preview);
  router.post("/", controller.create);
  router.get("/", controller.list);
  router.get("/:id", controller.getById);
  router.patch("/:id/status", controller.changeStatus);
  return router;
}
