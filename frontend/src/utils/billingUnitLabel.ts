export function billingUnitLabel(unit: string): string {
  if (unit === "per_user") return "por usuario al mes";
  if (unit === "per_organization") return "por organización al mes";
  return unit;
}
