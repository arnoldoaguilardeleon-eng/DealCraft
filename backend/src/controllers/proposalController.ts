import type { Request, Response } from "express";
import { notFound } from "../middleware/errors.js";
import { parseCreateProposalBody, parseProposalBody } from "../schemas/proposalBody.js";
import { parseStatusBody } from "../schemas/statusBody.js";
import type { ProposalOutcome, ProposalService } from "../services/proposalService.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sendFailure(res: Response, outcome: Exclude<ProposalOutcome, { kind: "quoted" }>) {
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
  }
}

export function createProposalController(service: ProposalService) {
  return {
    async preview(req: Request, res: Response) {
      const parsed = parseProposalBody(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: { code: "BAD_REQUEST", message: parsed.message } });
        return;
      }

      const outcome = await service.preview(parsed.solutions);
      if (outcome.kind !== "quoted") return sendFailure(res, outcome);
      res.json({ data: outcome.proposal });
    },

    async create(req: Request, res: Response) {
      const parsed = parseCreateProposalBody(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: { code: "BAD_REQUEST", message: parsed.message } });
        return;
      }
      const outcome = await service.create(parsed.clientName, parsed.solutions);
      if (outcome.kind !== "created") return sendFailure(res, outcome);
      res.status(201).location(`/api/proposals/${outcome.saved.id}`).json({ data: outcome.saved });
    },

    async list(_req: Request, res: Response) {
      res.json({ data: await service.list() });
    },

    async getById(req: Request<{ id: string }>, res: Response) {
      const saved = UUID.test(req.params.id) ? await service.findById(req.params.id) : undefined;
      if (!saved) {
        notFound(req, res);
        return;
      }
      res.json({ data: saved });
    },

    async changeStatus(req: Request<{ id: string }>, res: Response) {
      const status = parseStatusBody(req.body);
      if (!status) {
        res.status(400).json({ error: { code: "BAD_REQUEST", message: "Se espera { status: draft | sent | accepted }" } });
        return;
      }
      const outcome = UUID.test(req.params.id)
        ? await service.changeStatus(req.params.id, status)
        : ({ kind: "not_found" } as const);
      switch (outcome.kind) {
        case "not_found":
          notFound(req, res);
          return;
        case "conflict":
          res.status(409).json({ error: { code: "INVALID_TRANSITION", message: "Cambio de estado no permitido" } });
          return;
        case "updated":
          res.json({ data: outcome.saved });
      }
    },
  };
}
