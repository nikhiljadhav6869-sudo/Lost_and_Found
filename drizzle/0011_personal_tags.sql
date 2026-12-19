CREATE TABLE personal_tags (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 token TEXT NOT NULL UNIQUE, label TEXT NOT NULL, created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX personal_tags_owner ON personal_tags(owner,created);
--> statement-breakpoint
CREATE TABLE tag_contacts (
 tagId TEXT NOT NULL REFERENCES personal_tags(id) ON DELETE CASCADE,
 reportId TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
 notificationId TEXT NOT NULL UNIQUE, created INTEGER NOT NULL,
 PRIMARY KEY(tagId,reportId)
);
--> statement-breakpoint
CREATE TRIGGER remove_tag_notification AFTER DELETE ON tag_contacts BEGIN
 DELETE FROM notifications WHERE id=OLD.notificationId;
END;
