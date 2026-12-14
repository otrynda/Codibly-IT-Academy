ALTER TABLE chargers ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION CHECK (lat BETWEEN -90 AND 90);
ALTER TABLE chargers ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION CHECK (lng BETWEEN -180 AND 180);

CREATE UNIQUE INDEX IF NOT EXISTS chargers_name_key ON chargers (name);

CREATE INDEX IF NOT EXISTS reservations_client_id_idx ON reservations (client_id);
CREATE INDEX IF NOT EXISTS reservations_ends_at_idx ON reservations (ends_at);
