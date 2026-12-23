SET client_encoding = 'UTF8';

-- Cotizaciones guardadas. Es una FOTO: nombres, precios y cantidades se copian al guardar,
-- para que cambiar el catálogo después no altere una cotización ya emitida.
CREATE TABLE quotes (
  id                   uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  solution_id          text        NOT NULL REFERENCES solutions (id),
  status               text        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'accepted')),
  users                integer     CHECK (users IS NULL OR users BETWEEN 1 AND 10000),
  currency             char(3)     NOT NULL CHECK (currency = 'MXN'),
  monthly_total_cents  bigint      NOT NULL CHECK (monthly_total_cents >= 0),
  created_at           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX quotes_solution_idx ON quotes (solution_id);

-- Partidas de la cotización. No referencian solution_options a propósito (es una copia histórica).
CREATE TABLE quote_lines (
  quote_id          uuid    NOT NULL REFERENCES quotes (id) ON DELETE CASCADE,
  position          integer NOT NULL CHECK (position >= 0),
  item_id           text    NOT NULL,
  name              text    NOT NULL,
  kind              text    NOT NULL CHECK (kind IN ('base', 'option')),
  billing_unit      text    NOT NULL CHECK (billing_unit IN ('per_user', 'per_organization')),
  unit_price_cents  bigint  NOT NULL CHECK (unit_price_cents >= 0),
  quantity          integer NOT NULL CHECK (quantity >= 1),
  total_cents       bigint  NOT NULL CHECK (total_cents >= 0),
  PRIMARY KEY (quote_id, position)
);
