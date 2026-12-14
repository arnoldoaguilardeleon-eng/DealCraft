SET client_encoding = 'UTF8';

INSERT INTO solutions (id, name, description, category, features, license_type, base_price_cents, status)
VALUES
  ('nova-crm', 'Nova CRM', 'Seguimiento de prospectos y clientes para equipos comerciales.', 'CRM',
   ARRAY['Contactos', 'Embudo de ventas', 'Recordatorios'], 'Por usuario al mes', 45000, 'active'),
  ('atlas-erp', 'Atlas ERP', 'Finanzas, compras e inventario en un solo sistema.', 'ERP',
   ARRAY['Contabilidad', 'Compras', 'Inventario'], 'Por usuario al mes', 120000, 'active'),
  ('flux-auto', 'Flux Automatización', 'Flujos para automatizar tareas repetitivas entre áreas.', 'Automatización',
   ARRAY['Flujos', 'Notificaciones', 'Aprobaciones'], 'Por paquete al mes', 300000, 'active'),
  ('legacy-pos', 'Legacy POS', 'Solución retirada: sirve para comprobar que no se publica.', 'Operaciones',
   ARRAY['Caja'], 'Licencia única', 500000, 'inactive')
ON CONFLICT (id) DO NOTHING;
