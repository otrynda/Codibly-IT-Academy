CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS chargers (
  id       SERIAL PRIMARY KEY,
  name     TEXT    NOT NULL,
  location TEXT    NOT NULL,
  power_kw INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reservations (
  id         SERIAL PRIMARY KEY,
  charger_id INTEGER     NOT NULL REFERENCES chargers(id),
  client_id  TEXT        NOT NULL,
  starts_at  TIMESTAMPTZ NOT NULL,
  ends_at    TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CONSTRAINT no_overlap EXCLUDE USING gist (
    charger_id WITH =,
    tstzrange(starts_at, ends_at) WITH &&
  )
);
