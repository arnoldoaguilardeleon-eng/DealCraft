import type { Request, Response } from "express";
import { notFound } from "../middleware/errors.js";
import { parseValidateBody } from "../schemas/validateConfigurationBody.js";
import type { ConfigurationService } from "../services/configurationService.js";

export function createConfigurationController(service: ConfigurationService) {
  return {
    async listOptions(req: Request<{ id: string }>, res: Response) {
      const options = await service.listPublicOptions(req.params.id);
      if (!options) {
        notFound(req, res);
        return;
      }
      res.json({ data: options });
    },

    async validate(req: Request<{ id: string }>, res: Response) {
      const parsed = parseValidateBody(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: { code: "BAD_REQUEST", message: parsed.message } });
        return;
      }

      const outcome = await service.validate(req.params.id, parsed.optionIds);
      if (outcome.kind === "solution_not_found") {
        notFound(req, res);
        return;
      }
      if (outcome.errors.length > 0) {
        res.status(422).json({
          error: {
            code: "INVALID_CONFIGURATION",
            message: "La configuración no es válida",
            details: outcome.errors,
          },
        });
        return;
      }
      res.json({ data: { valid: true } });
    },
  };
}
