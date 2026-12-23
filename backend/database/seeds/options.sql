SET client_encoding = 'UTF8';

INSERT INTO solution_options (id, solution_id, name, description, price_cents, billing_unit, status)
VALUES
  ('nova-embudo', 'nova-crm', 'Embudo de ventas',
   'Administración de oportunidades y etapas del proceso comercial.', 29900, 'per_organization', 'active'),
  ('nova-seguimiento-estandar', 'nova-crm', 'Automatización de seguimiento estándar',
   'Recordatorios y tareas automáticas de seguimiento.', 14900, 'per_organization', 'active'),
  ('nova-seguimiento-avanzado', 'nova-crm', 'Automatización de seguimiento avanzada',
   'Flujos de seguimiento configurables y reglas de automatización.', 29900, 'per_organization', 'active')
ON CONFLICT (id) DO NOTHING;

INSERT INTO option_rules (solution_id, option_id, type, related_option_id)
VALUES
  ('nova-crm', 'nova-seguimiento-estandar', 'requires', 'nova-embudo'),
  ('nova-crm', 'nova-seguimiento-avanzado', 'requires', 'nova-embudo'),
  ('nova-crm', 'nova-seguimiento-avanzado', 'excludes', 'nova-seguimiento-estandar')
ON CONFLICT DO NOTHING;

INSERT INTO solution_options (id, solution_id, name, description, price_cents, billing_unit, status)
VALUES
  ('atlas-inventario', 'atlas-erp', 'Inventarios',
   'Control de entradas, salidas y existencias de productos.', 49900, 'per_organization', 'active'),
  ('atlas-compras', 'atlas-erp', 'Compras y proveedores',
   'Órdenes de compra y registro de proveedores.', 34900, 'per_organization', 'active'),
  ('atlas-contabilidad', 'atlas-erp', 'Contabilidad',
   'Registro contable y reportes financieros.', 69900, 'per_organization', 'active')
ON CONFLICT (id) DO NOTHING;

INSERT INTO option_rules (solution_id, option_id, type, related_option_id)
VALUES
  ('atlas-erp', 'atlas-compras', 'requires', 'atlas-inventario')
ON CONFLICT DO NOTHING;
