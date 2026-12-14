import type { NextFunction, Request, Response } from "express";

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Recurso no encontrado" } });
}

// Express reconoce un manejador de errores porque recibe 4 parámetros.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  console.error(err); // El detalle queda en el servidor...
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Error interno" } }); // ...no en el cliente.
}
