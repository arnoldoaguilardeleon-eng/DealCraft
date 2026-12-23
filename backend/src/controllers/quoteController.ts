import type { Request, Response } from "express";
import { notFound } from "../middleware/errors.js";
import { parseCreateQuoteBody } from "../schemas/createQuoteBody.js";
import { parseStatusBody } from "../schemas/statusBody.js";
import type { QuoteService } from "../services/quoteService.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createQuoteController(service: QuoteService) {
  return {
    async create(req: Request, res: Response) {
      const parsed = parseCreateQuoteBody(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: { code: "BAD_REQUEST", message: parsed.message } });
        return;
      }

      const outcome = await service.create(parsed.solutionId, parsed.optionIds, parsed.users);
      switch (outcome.kind) {
        case "solution_not_found":
          notFound(req, res);
          return;
        case "invalid":
          res.status(422).json({
            error: { code: "INVALID_CONFIGURATION", message: "La configuración no es válida", details: outcome.errors },
          });
          return;
        case "users_required":
          res.status(400).json({ error: { code: "BAD_REQUEST", message: "users es obligatorio para esta cotización" } });
          return;
        case "created":
          res.status(201).location(`/api/quotes/${outcome.saved.id}`).json({ data: outcome.saved });
      }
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

    async list(_req: Request, res: Response) {
      res.json({ data: await service.list() });
    },

    async getById(req: Request<{ id: string }>, res: Response) {
      // Un id que no es UUID no puede existir: se responde 404 sin molestar a la base.
      const saved = UUID.test(req.params.id) ? await service.findById(req.params.id) : undefined;
      if (!saved) {
        notFound(req, res);
        return;
      }
      res.json({ data: saved });
    },
  };
}
