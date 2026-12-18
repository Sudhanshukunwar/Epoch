# Epoch

Use Node.js 22.13 or later. No npm packages, API keys or external database are needed locally.

1. Extract the folder. On Windows, double-click Start Epoch.cmd or run `node local.mjs` in this directory.
2. Open http://127.0.0.1:4173 and leave the terminal running. Press Ctrl+C to stop.
3. On the Epoch welcome screen choose a date on the ruler to start a film. Scroll through its scenes, or press Play for a 29-second sequence. Use / for the index and left or right to change events. Open two browser profiles to try discussions.

The local server is for personal development on loopback. Email addresses are identifiers only. Save the recovery key shown once on registration. Account data and public room messages are stored in epoch.sqlite. Do not distribute that file. Bookmarks stay in browser storage.

Production uses Vercel with web/ for static assets and api/[action].js for the Node API. Set DATABASE_URL to a sensitive production variable pointing to Neon PostgreSQL. The schema initializes on first use. Rate limits are per function instance. Password resets require the recovery key. The older Worker target uses Sites identity and D1. Rooms are shared with everyone who has site access. Messages refresh every three seconds while a room is open. The list shows the newest 200 rooms and latest 100 messages per room. Before a public launch add moderation, abuse controls and privacy settings.

Story metadata lives in web/stories.js. Scene directions and animation code are in web/app.js. Each event has two numbered WebP images. Dates are approximate where indicated. The ruler uses one step per story. The Sources menu links the Wikimedia Commons records for the resized images. See web/media.js for attribution and licenses. All graphics over the imagery are interpretive. Review text and images before classroom use. The era groups are broad browsing categories.

Run `node build.mjs` then `node test.mjs` to build the self-contained Worker and test against an in-memory database.

Music is an original Web Audio score, enabled by default. Browsers may wait for the first interaction. Music and volume preferences are saved on this device. The reader includes a volume slider. Swipe horizontally in the introduction to switch stories. Did you know? opens the current topic and links to a searchable list. Entries in web/notes.js use numeric story IDs.

## Explore
The globe uses approximate positions, selected route waypoints and historical snapshots. See map-data/README.md for provenance. The museum uses attributed photos and illustrative geometry. Folklore and branching fiction are separately labeled. Reader polls record opinions independently of the source notes.

The English reader has five chapters and an afterword. Hindi, French and Spanish are condensed five-part retellings. New encyclopedia articles are in English. The original soundtracks are modern compositions. Browser autoplay rules still apply. Change the soundtrack, motion or data settings from Explore.

The service worker runs on HTTPS or localhost. Its offline cache stores the public interface. Full reading requires an online session. The /api/library endpoint checks authentication before serving the full text from outside web/. Repository access is separate from site authentication. It excludes account, room, passport, vote and audio responses. Clear site storage to remove local data. Registered accounts store quiz stamps and one editable vote per topic in PostgreSQL. Polls and rooms refresh periodically while open.

Production runs node score.mjs before serving the web directory. The project generates the audio during build. Keep the server configuration and database URL private.


## Global catalogue

Open **Explore → All history** or select **Explore the timeline** on the welcome screen. Search and combine continent, present-day place, civilization or theme, period and format. Use **Use timeline** to put the filtered set on the original slider. Move with touch, mouse or arrow keys. Press Enter on a selected stop to open it. **Return to films** restores the 27 cinematic stops. The Stories search also includes these new entries. Use the dedicated catalogue for detailed filters.

The initial catalogue has 128 dated stops (27 documentaries, 24 illustrated readings, 21 existing biographies and 56 new readings including 15 biographies). The separate folklore and mysteries collections remain searchable in Stories. Dates assigned to literary documentaries refer to a tradition or text. Undated folklore has no invented timeline position. Timeline spacing represents one entry per step. Entries sharing a date remain separate.

Periods are broad navigation bins based on a representative date. Biography placement generally uses birth or, when uncertain, a documented period of activity. Some events span several periods. Geographic labels are modern finding aids and can cross several continents. They imply no historical border or sovereignty judgment. Worldwide themes can omit a country. There is no live news feed. Contemporary entries are dated historical snapshots requiring editorial review.

### Adding or updating a reading

1. Add a record to the exported array in `history-data.js`. Keep its lowercase hyphenated ID permanent. Use a signed integer sort year (negative for BCE, never zero) with uncertainty shown in the display date. Provide a name, Event or Biography type, continent codes from `web/catalogue.js`, present-day countries or territories and relevant groups or themes.
2. Write three original paragraphs covering setting, turning point and consequence, or early life, work and legacy. Link primary records and reliable scholarship in the HTTPS sources array. For disputed accounts, identify who made each claim and distinguish evidence from interpretation. Check links and dates against the documents before publishing. Correct an existing article in place to preserve its ID.
3. Run `node catalogue-test.mjs`, `node test.mjs` and `node build.mjs`. Review the new item on a small screen and desktop. No timeline count or SQL migration is needed for these records. Original films and illustrated shelves use a separate positional crosswalk in `web/catalogue.js`. Update it when changing their order.
4. Add a verified photograph, scan, painting or source document as `web/art-ID.webp`. Record its Commons filename, author and license in `web/artwork.js`. Add the matching small WebP data URL to `web/miniatures.js` for scrubbing. Run `node generate-index.mjs` before testing whenever metadata changes. Bump the shell version in `web/sw.js` whenever cached assets change.
5. The browser filters public metadata locally, displaying 20 results at a time. After authentication it warms the protected library once in memory. The service worker skips API data. Logout and expiry clear reading state. The no-store single-entry API is still available. As the library grows, split the signed-in prefetch into smaller batches. Source texts in this repository are public. The sign-in requirement controls website access only.

Image credits link to the original Commons file records. Images are resized and WebP-encoded. Some show the landscape, a surviving object, later art or satellite observations associated with a subject. They should not be taken as eyewitness depictions of the event.
