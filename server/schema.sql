CREATE TABLE IF NOT EXISTS accounts (
  id serial PRIMARY KEY,
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  cash integer NOT NULL DEFAULT 100000 CHECK (cash >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  account_id integer NOT NULL REFERENCES accounts ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS expires_idx ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS watchlist (
  account_id integer NOT NULL REFERENCES accounts ON DELETE CASCADE,
  symbol text NOT NULL,
  PRIMARY KEY(account_id, symbol)
);
CREATE TABLE IF NOT EXISTS trades (
  id serial PRIMARY KEY,
  account_id integer NOT NULL REFERENCES accounts ON DELETE CASCADE,
  symbol text NOT NULL,
  shares integer NOT NULL CHECK (shares > 0),
  price integer NOT NULL CHECK (price > 0),
  request_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (account_id, request_id)
);
CREATE TABLE IF NOT EXISTS alerts (
  id serial PRIMARY KEY,
  account_id integer NOT NULL REFERENCES accounts ON DELETE CASCADE,
  symbol text NOT NULL,
  target integer NOT NULL CHECK (target > 0),
  enabled boolean NOT NULL DEFAULT true,
  UNIQUE (account_id, symbol, target)
);
ALTER TABLE trades ADD COLUMN IF NOT EXISTS side text NOT NULL DEFAULT 'buy' CHECK (side IN ('buy','sell'));
ALTER TABLE trades ADD COLUMN IF NOT EXISTS fee integer NOT NULL DEFAULT 0 CHECK (fee >= 0);
ALTER TABLE accounts DROP CONSTRAINT IF EXISTS accounts_cash_check;
ALTER TABLE accounts ALTER COLUMN cash TYPE bigint;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS broker_profile jsonb NOT NULL DEFAULT '{}';
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS profile_revision integer NOT NULL DEFAULT 0;
ALTER TABLE trades ALTER COLUMN fee TYPE bigint;
ALTER TABLE trades ADD COLUMN IF NOT EXISTS margin bigint;
ALTER TABLE trades ADD COLUMN IF NOT EXISTS entry_cost bigint;
ALTER TABLE trades ADD COLUMN IF NOT EXISTS leverage integer NOT NULL DEFAULT 1;
CREATE TABLE IF NOT EXISTS market_instruments (
  symbol text PRIMARY KEY,
  name text NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  change double precision NOT NULL DEFAULT 0,
  quoted_at timestamptz NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE market_instruments ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'Finnhub';
ALTER TABLE market_instruments ADD COLUMN IF NOT EXISTS points jsonb;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS chart_preferences jsonb NOT NULL DEFAULT '{}';
CREATE TABLE IF NOT EXISTS chart_levels (
  account_id integer NOT NULL REFERENCES accounts ON DELETE CASCADE,
  symbol text NOT NULL,
  levels jsonb NOT NULL DEFAULT '[]',
  PRIMARY KEY(account_id,symbol)
);
CREATE TABLE IF NOT EXISTS portfolio_snapshots (
  account_id integer NOT NULL REFERENCES accounts ON DELETE CASCADE,
  minute bigint NOT NULL,
  observed_at timestamptz NOT NULL,
  cash bigint NOT NULL,
  equity bigint NOT NULL,
  stale boolean NOT NULL DEFAULT false,
  PRIMARY KEY(account_id,minute)
);

ALTER TABLE accounts ADD COLUMN IF NOT EXISTS strategy_lab_preferences jsonb NOT NULL DEFAULT '{}';
