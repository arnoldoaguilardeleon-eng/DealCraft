SET client_encoding = 'UTF8';

-- Corrige la unidad de cobro de las soluciones que se insertaron DESPUÉS de la migración 002
-- (o con un seed que no declaraba billing_unit): el UPDATE de la 002 no encontró filas y
-- quedaron con el DEFAULT 'per_user'. La 002 no se edita porque puede estar ya aplicada.
--
-- Idempotente: solo toca filas que difieren y es un no-op si las filas no existen todavía
-- (instalación nueva: el seed ya las inserta con la unidad correcta) o ya están bien.
-- Legacy POS conserva 'per_organization' como marcador (ver seeds/solutions.sql).
UPDATE solutions
SET billing_unit = 'per_organization'
WHERE id IN ('flux-auto', 'legacy-pos')
  AND billing_unit <> 'per_organization';
