CREATE TABLE generated_previews (
 id TEXT PRIMARY KEY,
 userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 spec TEXT NOT NULL,
 state TEXT NOT NULL DEFAULT 'pending',
 lease TEXT,
 expires INTEGER NOT NULL,
 created INTEGER NOT NULL,
 image TEXT
);
--> statement-breakpoint
CREATE INDEX generated_previews_user ON generated_previews(userId,created);
--> statement-breakpoint
CREATE INDEX generated_previews_queue ON generated_previews(state,created);
