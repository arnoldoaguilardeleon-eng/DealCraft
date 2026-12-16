import type { ConfigurationIssue, SolutionOption } from "../types/configurator";

/** Convierte un código del backend en una frase para la persona usuaria. */
export function describeIssue(issue: ConfigurationIssue, options: SolutionOption[]): string {
  const nameOf = (id?: string) => options.find((option) => option.id === id)?.name ?? id ?? "";

  switch (issue.code) {
    case "MISSING_REQUIREMENT":
      return `«${nameOf(issue.optionId)}» requiere «${nameOf(issue.relatedOptionId)}».`;
    case "MUTUALLY_EXCLUSIVE":
      return `«${nameOf(issue.optionId)}» y «${nameOf(issue.relatedOptionId)}» no se pueden contratar juntos: elige solo uno.`;
    default:
      return "La selección contiene un módulo que ya no está disponible. Recarga la página.";
  }
}
