import { parseValidateBody } from "./validateConfigurationBody.js";

export type ParsedQuoteBody =
  | { ok: true; optionIds: string[]; users: number | undefined }
  | { ok: false; message: string };

export const MAX_USERS = 10000;

/**
 * Cuerpo de la cotización: { optionIds: string[], users?: entero }.
 * Cualquier otro campo (por ejemplo un precio o un total) se rechaza: el servidor calcula todo.
 */
export function parseQuoteBody(body: unknown): ParsedQuoteBody {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, message: "El cuerpo debe ser un objeto JSON" };
  }
  const { users, ...rest } = body as { users?: unknown };
  const parsed = parseValidateBody(rest);
  if (!parsed.ok) return parsed;

  if (users !== undefined && (typeof users !== "number" || !Number.isInteger(users) || users < 1 || users > MAX_USERS)) {
    return { ok: false, message: `users debe ser un entero entre 1 y ${MAX_USERS}` };
  }
  return { ok: true, optionIds: parsed.optionIds, users };
}
