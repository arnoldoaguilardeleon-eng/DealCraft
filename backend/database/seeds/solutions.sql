SET client_encoding = 'UTF8';

-- Requiere la columna billing_unit (migración 002). Orden en una instalación nueva:
--   migraciones 001 → 002 → 003, luego seeds/solutions.sql y seeds/options.sql.
-- La unidad de cobro se declara de forma explícita: no se depende del DEFAULT de la columna.
-- Idempotente: si la solución ya existe no se modifica (las instalaciones que ya tenían
-- datos se corrigen con la migración 003).
INSERT INTO solutions (id, name, description, category, features, license_type, billing_unit, base_price_cents, status)
VALUES
  ('nova-crm', 'Nova CRM', 'Seguimiento de prospectos y clientes para equipos comerciales.', 'CRM',
   ARRAY['Contactos', 'Historial de actividades'], 'Por usuario al mes', 'per_user', 45000, 'active'),
  ('atlas-erp', 'Atlas ERP', 'Gestión de catálogo de productos, con módulos de inventario, compras y contabilidad.', 'ERP',
   ARRAY['Catálogo de productos'], 'Por usuario al mes', 'per_user', 60000, 'active'),
  ('flux-auto', 'Flux Automatización', 'Flujos para automatizar tareas repetitivas entre áreas.', 'Automatización',
   ARRAY['Flujos', 'Notificaciones', 'Aprobaciones'], 'Por paquete al mes', 'per_organization', 300000, 'active'),
  -- Legacy POS es una licencia única, pero billing_unit solo admite cobros recurrentes.
  -- 'per_organization' es un marcador (ya lo usaba la migración 002); está inactiva y no se publica.
  ('legacy-pos', 'Legacy POS', 'Solución retirada: sirve para comprobar que no se publica.', 'Operaciones',
   ARRAY['Caja'], 'Licencia única', 'per_organization', 500000, 'inactive')
ON CONFLICT (id) DO NOTHING;
