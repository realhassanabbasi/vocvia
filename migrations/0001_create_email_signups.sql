CREATE TABLE IF NOT EXISTS email_signups (
  email TEXT PRIMARY KEY COLLATE NOCASE CHECK (length(email) <= 254),
  site_updates INTEGER NOT NULL CHECK (site_updates IN (0, 1)),
  product_news INTEGER NOT NULL CHECK (product_news IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
