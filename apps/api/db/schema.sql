CREATE TABLE games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aggregator text NOT NULL,
  external_id text NOT NULL,
  name text NOT NULL,
  provider text NOT NULL,
  category text NOT NULL,
  UNIQUE (aggregator, external_id)
);

CREATE INDEX games_name_idx ON games (name);
