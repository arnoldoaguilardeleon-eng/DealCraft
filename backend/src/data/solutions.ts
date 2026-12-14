import type { Solution } from "../types/solution.js";

// Datos 100 % ficticios. En el siguiente paso se moverán a PostgreSQL.
export const solutions: Solution[] = [
  {
    id: "nova-crm",
    name: "Nova CRM",
    description: "Seguimiento de prospectos y clientes para equipos comerciales.",
    category: "CRM",
    features: ["Contactos", "Embudo de ventas", "Recordatorios"],
    licenseType: "Por usuario al mes",
    basePriceCents: 45000,
    currency: "MXN",
    status: "active",
  },
  {
    id: "atlas-erp",
    name: "Atlas ERP",
    description: "Finanzas, compras e inventario en un solo sistema.",
    category: "ERP",
    features: ["Contabilidad", "Compras", "Inventario"],
    licenseType: "Por usuario al mes",
    basePriceCents: 120000,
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
    basePriceCents: 500000,
    currency: "MXN",
    status: "inactive",
  },
];
