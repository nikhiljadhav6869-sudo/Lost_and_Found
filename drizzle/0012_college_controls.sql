ALTER TABLE workspaces ADD COLUMN collectionGuide TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE workspaces ADD COLUMN inviteExpires INTEGER;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS workspace_invitation ON workspaces(inviteHash);
