SET client_encoding = 'UTF8';

-- Propuestas comerciales: agrupan una cotización por solución.
CREATE TABLE proposals (
  id                   uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name          text        NOT NULL CHECK (char_length(client_name) BETWEEN 1 AND 120),
  status               text        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'accepted')),
  currency             char(3)     NOT NULL CHECK (currency = 'MXN'),
  monthly_total_cents  bigint      NOT NULL CHECK (monthly_total_cents >= 0),
  created_at           timestamptz NOT NULL DEFAULT now()
);

-- Las cotizaciones sueltas (las que ya existen) quedan con ambas columnas en NULL.
ALTER TABLE quotes
  ADD COLUMN proposal_id uuid REFERENCES proposals (id) ON DELETE CASCADE,
  ADD COLUMN proposal_position integer CHECK (proposal_position >= 0),
  ADD CONSTRAINT quotes_proposal_pair CHECK ((proposal_id IS NULL) = (proposal_position IS NULL)),
  ADD CONSTRAINT quotes_proposal_solution UNIQUE (proposal_id, solution_id),
  ADD CONSTRAINT quotes_proposal_order UNIQUE (proposal_id, proposal_position);
