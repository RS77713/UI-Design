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
