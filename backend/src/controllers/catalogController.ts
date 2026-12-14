import type { Request, Response } from "express";
import { notFound } from "../middleware/errors.js";
import type { CatalogService } from "../services/catalogService.js";

export function createCatalogController(service: CatalogService) {
  return {
    async list(_req: Request, res: Response) {
      res.json({ data: await service.listPublished() });
    },
    async getById(req: Request<{ id: string }>, res: Response) {
      const solution = await service.findPublishedById(req.params.id);
      if (!solution) {
        notFound(req, res);
        return;
      }
      res.json({ data: solution });
    },
  };
}
