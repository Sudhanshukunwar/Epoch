CREATE TABLE IF NOT EXISTS rooms(id INTEGER PRIMARY KEY,title TEXT,story TEXT,owner TEXT);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,room INTEGER REFERENCES rooms(id),author TEXT,body TEXT,created INTEGER);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS thread ON messages(room,id);


--> statement-breakpoint
CREATE TABLE IF NOT EXISTS epoch_votes(topic INTEGER NOT NULL, voter TEXT NOT NULL, choice INTEGER NOT NULL, PRIMARY KEY(topic,voter));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS epoch_stamps(reader TEXT NOT NULL, story INTEGER NOT NULL, earned BIGINT NOT NULL, PRIMARY KEY(reader,story));
