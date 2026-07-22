CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aggregator text NOT NULL,
  external_id text NOT NULL,
  name text NOT NULL,
  provider text NOT NULL,
  category text NOT NULL,
  -- игры пропадают из выдачи агрегатора; удалять нельзя — на них могут
  -- ссылаться исторические данные (ставки, сессии)
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (aggregator, external_id)
);

-- листинг по категории — основной фильтр каталога
CREATE INDEX games_category_idx ON games (category) WHERE is_active;

-- поиск по подстроке названия: btree бесполезен для ILIKE '%...%', нужен trigram
CREATE INDEX games_name_trgm_idx ON games USING gin (name gin_trgm_ops);

-- пример upsert, который реализует контракт Repository.saveMany:
-- INSERT INTO games (aggregator, external_id, name, provider, category)
-- VALUES ($1, $2, $3, $4, $5)
-- ON CONFLICT (aggregator, external_id)
-- DO UPDATE SET name = EXCLUDED.name, provider = EXCLUDED.provider,
--               category = EXCLUDED.category, is_active = true, updated_at = now();
