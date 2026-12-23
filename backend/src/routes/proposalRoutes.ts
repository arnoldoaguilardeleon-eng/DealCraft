import { Router } from "express";
import { createProposalController } from "../controllers/proposalController.js";
import type { ProposalService } from "../services/proposalService.js";

export function createProposalRouter(service: ProposalService) {
  const router = Router();
  const controller = createProposalController(service);
  router.post("/preview", controller.preview);
  return router;
}
