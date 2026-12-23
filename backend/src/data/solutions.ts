import type { Solution } from "../types/solution.js";

// Datos 100 % ficticios. Espejo de database/seeds/solutions.sql (incluida la unidad de cobro).
export const solutions: Solution[] = [
  {
    id: "nova-crm",
    name: "Nova CRM",
    description: "Seguimiento de prospectos y clientes para equipos comerciales.",
    category: "CRM",
    features: ["Contactos", "Embudo de ventas", "Recordatorios"],
    licenseType: "Por usuario al mes",
    billingUnit: "per_user",
    basePriceCents: 45000,
    currency: "MXN",
    status: "active",
  },
  {
    id: "atlas-erp",
    name: "Atlas ERP",
    description: "Gestión de catálogo de productos, con módulos de inventario, compras y contabilidad.",
    category: "ERP",
    features: ["Catálogo de productos"],
    licenseType: "Por usuario al mes",
    billingUnit: "per_user",
    basePriceCents: 60000,
    currency: "MXN",
    status: "active",
  },
  {
    id: "flux-auto",
    name: "Flux Automatización",
    description: "Flujos para automatizar tareas repetitivas entre áreas.",
    category: "Automatización",
    features: ["Flujos", "Notificaciones", "Aprobaciones"],
    licenseType: "Por paquete al mes",
    billingUnit: "per_organization",
    basePriceCents: 300000,
    currency: "MXN",
    status: "active",
  },
  {
    id: "legacy-pos",
    name: "Legacy POS",
    description: "Solución retirada: sirve para comprobar que no se publica.",
    category: "Operaciones",
    features: ["Caja"],
    licenseType: "Licencia única",
    // LIMITACIÓN CONOCIDA: BillingUnit solo modela cobros recurrentes (por usuario / por
    // organización al mes) y Legacy POS es una licencia única. Se conserva "per_organization"
    // (el valor que ya le asignaba la migración 002) como marcador: la solución está inactiva,
    // el catálogo nunca la publica y por eso su unidad no llega al frontend. Si se reactiva,
    // habrá que añadir un valor "one_time" a BILLING_UNITS, al CHECK de PostgreSQL (migración
    // nueva) y a billingUnitLabel() del frontend.
    billingUnit: "per_organization",
    basePriceCents: 500000,
    currency: "MXN",
    status: "inactive",
  },
];
