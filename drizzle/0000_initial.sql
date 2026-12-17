CREATE TABLE topics (
 id INTEGER PRIMARY KEY,
 createdAt INTEGER NOT NULL DEFAULT (unixepoch()),
 slug TEXT NOT NULL UNIQUE,
 optionA TEXT NOT NULL,
 optionB TEXT NOT NULL,
 category TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE votes (
 id INTEGER PRIMARY KEY,
 createdAt INTEGER NOT NULL DEFAULT (unixepoch()),
 topicId INTEGER NOT NULL REFERENCES topics(id),
 choice TEXT NOT NULL CHECK(choice IN ('A','B')),
 userKey TEXT NOT NULL,
 ageGroup TEXT, gender TEXT, residencePref TEXT, originPref TEXT
);
--> statement-breakpoint
CREATE UNIQUE INDEX one_vote ON votes(topicId,userKey);
--> statement-breakpoint
CREATE INDEX history ON votes(userKey);
