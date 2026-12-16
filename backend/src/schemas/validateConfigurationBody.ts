export type ParsedBody = { ok: true; optionIds: string[] } | { ok: false; message: string };

const MAX_OPTIONS = 50;
const MAX_ID_LENGTH = 100;

/**
 * Valida la FORMA del cuerpo. Nunca confiamos en lo que manda el cliente.
 * Solo se acepta { "optionIds": string[] }: cualquier otro campo (por ejemplo un precio) se rechaza.
 */
export function parseValidateBody(body: unknown): ParsedBody {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, message: "El cuerpo debe ser un objeto JSON" };
  }
  const extra = Object.keys(body).filter((key) => key !== "optionIds");
  if (extra.length > 0) {
    return { ok: false, message: `Campos no permitidos: ${extra.join(", ")}` };
  }
  const { optionIds } = body as { optionIds?: unknown };
  if (!Array.isArray(optionIds)) {
    return { ok: false, message: "optionIds debe ser una lista" };
  }
  if (optionIds.length > MAX_OPTIONS) {
    return { ok: false, message: `optionIds admite como máximo ${MAX_OPTIONS} elementos` };
  }
  if (!optionIds.every((id) => typeof id === "string" && id.length > 0 && id.length <= MAX_ID_LENGTH)) {
    return { ok: false, message: "Cada elemento de optionIds debe ser un texto no vacío" };
  }
  return { ok: true, optionIds: optionIds as string[] };
}
