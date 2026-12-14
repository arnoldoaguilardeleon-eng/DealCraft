import type { Request, Response } from "express";
import type { CatalogService } from "../services/catalogService.js";

export function createCatalogController(service: CatalogService) {
  return {
    async list(_req: Request, res: Response) {
      res.json({ data: await service.listPublished() });
    },
  };
}
