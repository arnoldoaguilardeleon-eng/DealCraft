import type { Request, Response } from "express";
import { parseProposalBody } from "../schemas/proposalBody.js";
import type { ProposalService } from "../services/proposalService.js";

export function createProposalController(service: ProposalService) {
  return {
    async preview(req: Request, res: Response) {
      const parsed = parseProposalBody(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: { code: "BAD_REQUEST", message: parsed.message } });
        return;
      }

      const outcome = await service.preview(parsed.solutions);
      switch (outcome.kind) {
        case "solution_not_found":
          res.status(404).json({
            error: { code: "NOT_FOUND", message: "Solución no encontrada", details: outcome.solutionIds.map((solutionId) => ({ solutionId })) },
          });
          return;
        case "users_required":
          res.status(400).json({
            error: { code: "BAD_REQUEST", message: "users es obligatorio", details: outcome.solutionIds.map((solutionId) => ({ solutionId })) },
          });
          return;
        case "invalid":
          res.status(422).json({
            error: { code: "INVALID_CONFIGURATION", message: "La configuración no es válida", details: outcome.errors },
          });
          return;
        case "quoted":
          res.json({ data: outcome.proposal });
      }
    },
  };
}
