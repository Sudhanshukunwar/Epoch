# Epoch

Use Node.js 22.13 or later. No npm packages, API keys or external database are needed locally.

1. Extract the folder. On Windows, double-click Start Epoch.cmd or run `node local.mjs` in this directory.
2. Open http://127.0.0.1:4173 and leave the terminal running. Press Ctrl+C to stop.
3. Scroll through the scene, or press Play for a 29-second sequence. Use / for the index and left or right to change events. Open two browser profiles to try discussions.

The local server is for personal development on loopback. Email addresses are identifiers only. Save the recovery key shown once on registration. Account data and public room messages are stored in epoch.sqlite. Do not distribute that file. Bookmarks stay in browser storage.

Production uses Vercel with web/ for static assets and api/[action].js for the Node API. Set DATABASE_URL to a sensitive production variable pointing to Neon PostgreSQL. The schema initializes on first use. Rate limits are per function instance. Password resets require the recovery key. The older Worker target uses Sites identity and D1. Rooms are shared with everyone who has site access. Messages refresh every three seconds while a room is open. The list shows the newest 200 rooms and latest 100 messages per room. Before a public launch add moderation, abuse controls and privacy settings.

Story metadata lives in web/stories.js. Scene directions and animation code are in web/app.js. Each event has two numbered WebP images. Dates are approximate where indicated. The ruler uses one step per story. The Sources menu links the Wikimedia Commons records for the resized images. See web/media.js for attribution and licenses. All graphics over the imagery are interpretive. Review text and images before classroom use. The era groups are broad browsing categories.

Run `node build.mjs` then `node test.mjs` to build the self-contained Worker and test against an in-memory database.

Music is an original Web Audio score, enabled by default. Browsers may wait for the first interaction. Music and volume preferences are saved on this device. The reader includes a volume slider. Swipe horizontally in the introduction to switch stories. Did you know? opens the current topic and links to a searchable list. Entries in web/notes.js use numeric story IDs.

## Explore
The globe uses approximate positions, selected route waypoints and historical snapshots. See map-data/README.md for provenance. The museum uses attributed photos and illustrative geometry. Folklore and branching fiction are separately labeled. Reader polls record opinions independently of the source notes.

The English reader has five chapters and an afterword. Hindi is a condensed five-part retelling. The original soundtracks are modern compositions. Browser autoplay rules still apply. Change the soundtrack, motion or data settings from Explore.

The service worker runs on HTTPS or localhost. Its offline cache stores the public interface. Full reading requires an online session. The /api/library endpoint checks authentication before serving the full text from outside web/. Repository access is separate from site authentication. It excludes account, room, passport, vote and audio responses. Clear site storage to remove local data. Registered accounts store quiz stamps and one editable vote per topic in PostgreSQL. Polls and rooms refresh periodically while open.

Production runs node score.mjs before serving the web directory. The project generates the audio during build. Keep the server configuration and database URL private.

