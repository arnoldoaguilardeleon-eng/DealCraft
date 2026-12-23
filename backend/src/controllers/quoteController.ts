import type { Request, Response } from "express";
import { notFound } from "../middleware/errors.js";
import { parseCreateQuoteBody } from "../schemas/createQuoteBody.js";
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
