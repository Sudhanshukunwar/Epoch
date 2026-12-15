CREATE TABLE IF NOT EXISTS rooms(id INTEGER PRIMARY KEY,title TEXT,story TEXT,owner TEXT);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,room INTEGER REFERENCES rooms(id),author TEXT,body TEXT,created INTEGER);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS thread ON messages(room,id);


--> statement-breakpoint
CREATE TABLE IF NOT EXISTS epoch_votes(topic INTEGER NOT NULL, voter TEXT NOT NULL, choice INTEGER NOT NULL, PRIMARY KEY(topic,voter));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS epoch_stamps(reader TEXT NOT NULL, story INTEGER NOT NULL, earned BIGINT NOT NULL, PRIMARY KEY(reader,story));


--> statement-breakpoint
CREATE TABLE IF NOT EXISTS reader_profiles(reader TEXT PRIMARY KEY,bio TEXT NOT NULL,photo TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS reader_likes(reader TEXT,person INTEGER,PRIMARY KEY(reader,person));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS reader_days(reader TEXT,day TEXT,PRIMARY KEY(reader,day));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS post_actions(reader TEXT,post INTEGER,kind TEXT,PRIMARY KEY(reader,post,kind));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS hidden_posts(post INTEGER PRIMARY KEY);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS quiz_games(code TEXT PRIMARY KEY,host TEXT,category TEXT,rounds TEXT,created BIGINT,begins BIGINT);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS quiz_players(code TEXT,player TEXT,PRIMARY KEY(code,player));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS quiz_answers(code TEXT,player TEXT,turn INTEGER,points INTEGER,marked BIGINT,PRIMARY KEY(code,player,turn));