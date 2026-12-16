import type { OptionRule } from "../domain/configuration/validateConfiguration.js";
import type { SolutionOption } from "../types/solutionOption.js";

// Datos ficticios para pruebas y desarrollo sin base. Espejo de database/seeds/options.sql.
export const options: SolutionOption[] = [
  {
    id: "nova-embudo",
    solutionId: "nova-crm",
    name: "Embudo de ventas",
    description: "Administración de oportunidades y etapas del proceso comercial.",
    priceCents: 29900,
    billingUnit: "per_organization",
    status: "active",
  },
  {
    id: "nova-seguimiento-estandar",
    solutionId: "nova-crm",
    name: "Automatización de seguimiento estándar",
    description: "Recordatorios y tareas automáticas de seguimiento.",
    priceCents: 14900,
    billingUnit: "per_organization",
    status: "active",
  },
  {
    id: "nova-seguimiento-avanzado",
    solutionId: "nova-crm",
    name: "Automatización de seguimiento avanzada",
    description: "Flujos de seguimiento configurables y reglas de automatización.",
    priceCents: 29900,
    billingUnit: "per_organization",
    status: "active",
  },
];

export const rulesBySolution: Record<string, OptionRule[]> = {
  "nova-crm": [
    { optionId: "nova-seguimiento-estandar", type: "requires", relatedOptionId: "nova-embudo" },
    { optionId: "nova-seguimiento-avanzado", type: "requires", relatedOptionId: "nova-embudo" },
    { optionId: "nova-seguimiento-avanzado", type: "excludes", relatedOptionId: "nova-seguimiento-estandar" },
  ],
};
