SET client_encoding = 'UTF8';

-- 1. Unidad de cobro de la solución base.
ALTER TABLE solutions
  ADD COLUMN billing_unit text NOT NULL DEFAULT 'per_user'
  CHECK (billing_unit IN ('per_user', 'per_organization'));

UPDATE solutions SET billing_unit = 'per_organization' WHERE id IN ('flux-auto', 'legacy-pos');

-- 2. Nova CRM: el embudo y el seguimiento ahora son módulos de pago.
UPDATE solutions SET features = ARRAY['Contactos', 'Historial de actividades'] WHERE id = 'nova-crm';

-- 3. Módulos adicionales de cada solución.
CREATE TABLE solution_options (
  id            text   PRIMARY KEY,
  solution_id   text   NOT NULL REFERENCES solutions (id),
  name          text   NOT NULL,
  description   text   NOT NULL,
  price_cents   bigint NOT NULL CHECK (price_cents >= 0),
  billing_unit  text   NOT NULL DEFAULT 'per_organization'
                CHECK (billing_unit IN ('per_user', 'per_organization')),
  status        text   NOT NULL CHECK (status IN ('active', 'inactive')),
  -- Permite que las reglas apunten a (módulo, solución) y así nunca crucen soluciones.
  UNIQUE (id, solution_id)
);

CREATE INDEX solution_options_solution_idx ON solution_options (solution_id);

-- 4. Reglas entre módulos: dependencia (requires) y exclusión (excludes).
CREATE TABLE option_rules (
  solution_id        text NOT NULL,
  option_id          text NOT NULL,
  type               text NOT NULL CHECK (type IN ('requires', 'excludes')),
  related_option_id  text NOT NULL,
  PRIMARY KEY (option_id, type, related_option_id),
  -- Ambos módulos deben existir Y pertenecer a la misma solución.
  FOREIGN KEY (option_id, solution_id)         REFERENCES solution_options (id, solution_id),
  FOREIGN KEY (related_option_id, solution_id) REFERENCES solution_options (id, solution_id),
  -- Un módulo no puede relacionarse consigo mismo.
  CHECK (option_id <> related_option_id),
  -- La exclusión es mutua: se guarda una sola vez, en orden alfabético (COLLATE "C" = orden estable).
  CHECK (type <> 'excludes' OR option_id COLLATE "C" < related_option_id COLLATE "C")
);
