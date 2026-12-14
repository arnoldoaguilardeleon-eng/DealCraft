SET client_encoding = 'UTF8';

CREATE TABLE solutions (
  id               text    PRIMARY KEY,
  name             text    NOT NULL,
  description      text    NOT NULL,
  category         text    NOT NULL CHECK (category IN ('CRM', 'ERP', 'Gestión comercial', 'Operaciones', 'Automatización')),
  features         text[]  NOT NULL DEFAULT '{}',
  license_type     text    NOT NULL,
  base_price_cents bigint  NOT NULL CHECK (base_price_cents >= 0),
  currency         char(3) NOT NULL DEFAULT 'MXN' CHECK (currency = 'MXN'),
  status           text    NOT NULL CHECK (status IN ('active', 'inactive'))
);
