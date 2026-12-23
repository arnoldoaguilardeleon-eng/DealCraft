SET client_encoding = 'UTF8';

-- Atlas ERP pasa a ser una licencia base más módulos (ver seeds/options.sql).
-- Antes Contabilidad, Compras e Inventario iban incluidos en la base por $1,200.
--
-- Solo cambia el catálogo: quotes y quote_lines son copias históricas y no se tocan.
-- Idempotente: solo actúa si Atlas sigue con el precio anterior. En una instalación nueva
-- no hace nada (el seed ya inserta los valores correctos).
UPDATE solutions
SET base_price_cents = 60000,
    features = ARRAY['Catálogo de productos'],
    description = 'Gestión de catálogo de productos, con módulos de inventario, compras y contabilidad.'
WHERE id = 'atlas-erp'
  AND base_price_cents = 120000;
