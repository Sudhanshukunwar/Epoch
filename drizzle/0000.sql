CREATE TABLE IF NOT EXISTS rooms(id INTEGER PRIMARY KEY,title TEXT,story TEXT,owner TEXT);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,room INTEGER REFERENCES rooms(id),author TEXT,body TEXT,created INTEGER);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS thread ON messages(room,id);
