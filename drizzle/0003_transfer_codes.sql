CREATE TABLE transfer_codes (
 id INTEGER PRIMARY KEY,
 createdAt INTEGER NOT NULL DEFAULT (unixepoch()),
 code_hash TEXT NOT NULL UNIQUE,
 user_key TEXT NOT NULL,
 expires_at INTEGER NOT NULL,
 used_at INTEGER
);
--> statement-breakpoint
CREATE INDEX transfer_user ON transfer_codes(user_key);
--> statement-breakpoint
CREATE TABLE transfer_attempts (
 ip_hash TEXT PRIMARY KEY NOT NULL,
 window_start INTEGER NOT NULL,
 failures INTEGER NOT NULL
);
