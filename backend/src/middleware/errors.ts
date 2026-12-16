import type { NextFunction, Request, Response } from "express";

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Recurso no encontrado" } });
}

// Express reconoce un manejador de errores porque recibe 4 parámetros.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  // Errores del lector de JSON: son culpa del cliente, no del servidor.
  const type = typeof err === "object" && err !== null && "type" in err ? err.type : undefined;
  if (type === "entity.parse.failed") {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "JSON mal formado" } });
    return;
  }
  if (type === "entity.too.large") {
    res.status(413).json({ error: { code: "PAYLOAD_TOO_LARGE", message: "El cuerpo es demasiado grande" } });
    return;
  }
  console.error(err); // El detalle queda en el servidor...
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Error interno" } }); // ...no en el cliente.
}
