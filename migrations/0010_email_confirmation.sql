CREATE TABLE IF NOT EXISTS email_confirmations (
  email TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  product_news INTEGER NOT NULL,
  issued_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS confirmation_time ON email_confirmations(issued_at);
