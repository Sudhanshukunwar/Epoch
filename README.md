# Epoch

Use Node.js 22.13 or later. No npm packages, API keys or external database are needed locally.

1. Extract the folder. On Windows, double-click Start Epoch.cmd or run `node local.mjs` in this directory.
2. Open http://127.0.0.1:4173 and leave the terminal running. Press Ctrl+C to stop.
3. Scroll through the scene, or press Play for a 29-second sequence. Use / for the index and left or right to change events. Open two browser profiles to try discussions.

The local server is for personal development on loopback. Email addresses are identifiers only. Save the recovery key shown once on registration. Account data and public room messages are stored in epoch.sqlite. Do not distribute that file. Bookmarks stay in browser storage.

Production uses Vercel with web/ for static assets and api/[action].js for the Node API. Set DATABASE_URL to a sensitive production variable pointing to Neon PostgreSQL. The schema initializes on first use. Rate limits are per function instance. Password resets require the recovery key. The older Worker target uses Sites identity and D1. Rooms are shared with everyone who has site access. Messages refresh every five seconds while a room is open. The list shows the newest 200 rooms and latest 100 messages per room. Before a public launch add moderation, abuse controls and privacy settings.

Story metadata lives in web/stories.js. Scene directions and animation code are in web/app.js. Each event has two numbered WebP images. Dates are approximate where indicated. The ruler uses one step per story. The Sources menu links the Wikimedia Commons records for the resized images. See web/media.js for attribution and licenses. All graphics over the imagery are interpretive. Review text and images before classroom use. The era groups are broad browsing categories.

Run `node build.mjs` then `node test.mjs` to build the self-contained Worker and test against an in-memory database.

Music is an original instrumental track rendered by score.mjs before deployment, enabled by default. Browsers may wait for the first interaction. Music and volume preferences are saved on this device. The reader includes a volume slider on browsers supporting media volume control. Swipe horizontally in the introduction to switch stories. Did you know? opens the current topic and links to a searchable list. Entries in web/notes.js use numeric story IDs.