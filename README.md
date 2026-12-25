# Lost & Found

A full-stack community lost-and-found application, with a responsive teal/navy/coral interface, persistent SQLite records and images, private ownership claims, explainable matches, and mutually confirmed returns.

## Download your updated application

- [Android app](https://lost-and-found-yzfl.onrender.com/download/android)
- [iPhone installation](https://lost-and-found-yzfl.onrender.com/?install=1)
- [Web application](https://lost-and-found-yzfl.onrender.com/)
- [Installation QR code](https://lost-and-found-yzfl.onrender.com/downloads/install-qr.png)

## Download, install and share

**Android 7 or newer** — Open the downloaded APK and confirm installation on your phone.

**iPhone** — Open the installation link in Safari and select **Share → Add to Home Screen** to install the web app.

**Web** — Open the app in your browser. To report an item or contact its finder, enter your email address and the six-digit code sent to your inbox.

**QR code** — Save or print the image below. Scan it to open the [installation guide](https://lost-and-found-yzfl.onrender.com/downloads/install.html). The free server may need about a minute to wake up after inactivity.

[![QR code for the public Lost & Found installation guide](public/downloads/install-qr.png)](https://lost-and-found-yzfl.onrender.com/downloads/install.html)

[GitHub repository](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found)

## Illustrate a lost item without a photo

Choose **I lost something → No photo? Create realistic AI photo**. Enter the item name, colour and public description. Tap **Check item details**, confirm the suggested features and tap **Generate realistic photo**. Keep the form open. Review the private image before choosing **Use AI photo** and publishing. The [Cloudflare Workers Free option](docs/CLOUD-PHOTOS.md) runs independently of a laptop once configured. The [Windows generator](docs/LOCAL-WORKER.md#optional-realistic-item-images) also works on its own. Both use the same private preview queue.

For an instant offline drawing, choose **I lost something → No photo? Create AI illustration**. Enter the item name, colour and a public description such as “A navy backpack with two white stripes and a front pocket.” Tap **Generate illustration**, correct the preview, then choose **Use this illustration**. Add the approximate location and tap **Publish report**.

The on-device classifier selects from 28 common item shapes. The drawing is approximate and labelled. Descriptions can be typed or dictated using the existing voice controls. See [illustrations and shopping references](docs/EMAIL-AND-PRODUCT-REPORTING.md) for limits and privacy.

## Mobile shortcuts and recovery certificates

On phones, use the two illustrated reporting buttons to start a lost or found report. The bottom bar opens Home, Browse, My items and My claims. The dashboard shows all account tabs in a grid.

After a confirmed return, the recipient can open **My claims → Open conversation → View certificate → Download certificate**. The PNG includes a reference and QR code. Scan it and sign in to the recipient account to compare it with the current app record. The app checks the completed handover and the recipient’s access each time. A screenshot can be edited. This is a receipt for the handover, not a legal title or a government credential.

Platform administrators can open **Moderation → Run deployment checks** and export the results. See the [institutional pilot checklist](docs/PILOT-REVIEW.md) before deployment.

## Finding an item with a personal QR tag

1. Open your dashboard, select **QR tags**, give the item a private label and choose **Create tag**.
2. Download the PNG, print it and attach it to your item. Check that it opens the right app before using it. The code contains a random link. The private label, name and email stay out of the code.
3. A finder scans the tag, signs in and selects or creates their own open public found report. They choose **Notify tag owner** to send a link. Scanning alone sends nothing.
4. Open the in-app notification, check the item and use the private claim process. Anyone can copy a tag. Always verify ownership separately.

You can keep up to 25 tags. **Revoke** disables every copy of a tag and removes its linked alerts. It leaves the finder's report intact.

## Guided recovery

Open one of your active reports and tap **Help me recover this item**. The assistant can suggest a comparison, ask for more detail, search older reports or direct a finder to a pending claim. An answer under **Search only** applies to the current search. Choose **Update details** to edit the report separately. You decide whether to send a claim or accept a return.

The server applies `drizzle/0011_personal_tags.sql` at startup. Use the matching release to restore an encrypted backup. For an older archive, restore with its original release first, then upgrade the restored database.

## Claim review, maps and voice reports

- **Check before approving** highlights possible issues in pending claims. Examples include repeating public words, very little detail, links and requests for money or a code. The finder sees the prompts for an ordinary claim. For items in custody only the authorised reviewer sees them. These rules can miss problems or flag a genuine claim. Verify a hidden detail in either case.
- **Show map** opens a Leaflet map of the current page of filtered results. Reports with identical rounded coordinates share a numbered pin. Select a pin for nearby results within 200 m, or choose **Fit all pins** to reset. Typed places stay in a separate list. The map loads [OpenStreetMap tiles](https://operations.osmfoundation.org/policies/tiles/) only when opened. Check the tile policy before a large rollout.
- **Fill by voice** works on lost and found forms. Choose the item name, location, description, colour or brand, then correct and apply the transcript. Switch app language to choose English, Hindi or Marathi dictation. Availability depends on browser, language and microphone access. Your browser may send audio to its speech provider. You can always type instead. Private verification notes stay manual.

## Analytics and college controls

Open **Moderation → Report analytics** for a platform overview or **College workspace → Report analytics** for staff figures from one college. Choose 7, 30 or 90 UTC dates, including today. The comparison uses the preceding period of the same length. Hidden and demo reports are excluded. Each daily row counts reports created that day. A return is counted against the day the found report was created, so earlier figures can change as items come back. Pending claims and the 48-hour queue cover all dates. The CSV contains dates and counts only.

College administrators can publish pickup instructions and issue student invitations for 24 hours, 7 days (default) or 30 days. Creating a new invitation replaces the previous one. Revoking a code leaves existing members in place. Replace older invitations that have no expiry. The server applies `drizzle/0012_college_controls.sql` at startup.

## Quick reporting and appearance

Choose **I found something**, enter the item name and approximate location, then publish. Photos, a description, and additional identifying details are optional; the date starts at today and can be edited directly. Lost-item reports still require a public description. All detail fields are visible without an extra section toggle. Signing in resumes the action you selected.

Photos can be **up to 15 MB each**, with up to five JPEG, PNG, or still WebP photos per report. The report form resizes photos before uploading and removes location metadata. Use the labelled **Dark mode / Light mode** button in the header; the first visit follows the device theme and later visits remember your choice.

Report drafts now save automatically on each change. Switching to the camera, reloading, or reopening the app in the same browser restores the unfinished form, including private notes and successfully uploaded photo references. **Save & close** keeps a draft for later; successful publication and signing out remove it. Drafts are account-specific, expire after seven days, and stay on the current device/browser rather than syncing across devices. A visible warning appears if browser storage is unavailable. Clearing browser data also clears drafts; a photo whose upload was interrupted may need to be selected again.

Both lost and found forms offer **Use current location**. Location is requested only after a click and the browser's permission check. The field receives coordinates rounded to three decimal places; it does not automatically look up a street address. **Check on Google Maps** opens the selected area using a free Maps URL, without a Google API key or billing setup. Use this only when near where the item was lost/found, or replace it with a public landmark. The displayed location becomes public when published and is included in automatic drafts. When both reports use map coordinates, matching is limited to an inclusive **0–200 metre radius** around the saved approximate positions. Reports beyond that radius are excluded from automatic suggestions and new match alerts, including AI-based matching. Phone accuracy and rounding affect the distance estimate; estimates wider than 200 metres show a warning. Typed landmarks retain text-based matching because their distance is unknown.

## Production optimization update

The upgrade adds clearer authentication recovery, qualitative match labels, separate demo browsing, optional real image/text inference, semantic/photo search, automatic device-local drafts, notification preferences, operational visibility and encrypted backup scheduling tools. See the [eight-problem improvement report](docs/IMPROVEMENT-REPORT.md), [test evidence](docs/TEST-REPORT.md) and [upgrade deployment guide](docs/DEPLOYMENT-UPGRADE.md). AI processing runs on GitHub with a Windows fallback while the configured user is signed in. See the [college upgrade and release evidence](docs/COLLEGE-UPGRADE.md) for photo suggestions, college workspaces, secure collection, offline submissions and optional push. Daily private backups are enabled for 07:00 India time; see [verified operations status](docs/OPERATIONS-STATUS.md). The [signed Android APK](https://lost-and-found-yzfl.onrender.com/download/android) is available for testing on Android 7.0 and newer. Installation and launch passed on an emulator. Physical-phone validation remains outstanding.

## Production setup update

The public deployment uses Render with an external Turso database, private Supabase photos and Brevo account email. See [DEPLOYMENT.md](DEPLOYMENT.md) to configure your own deployment, administrator access, encrypted backups and cleanup. [COMPLETION.md](COMPLETION.md) records which checks have actually passed and which still require testing on real devices.

## Run locally

Use **Node.js 24 or later** and npm. From this directory:

```sh
npm ci
npm run setup:env
npm run build:local
npm start
```

Open **http://127.0.0.1:3000**. Register through **Sign in → Create an account**. No API keys or paid services are required. The first start applies migrations and loads nine clearly labelled demonstration reports. Discovery shows real reports by default; use **Explore Demo** to view samples. Demo listings cannot receive claims and are excluded from real community statistics. Create accounts in separate browser profiles to demonstrate a finder and claimant.

The portable runner uses Node's built-in SQLite engine. It runs the **same API handlers, authentication, matching and React components** as the hosted Cloudflare build. This runner was added because the Cloudflare Workers emulator crashed in the provided Windows environment.

### Work in VS Code

Open this folder with **File → Open Folder**. Install Node.js 24+ and Git if they are not already available, then run `npm ci` in **Terminal → New Terminal** for a fresh clone.

Use **Terminal → Run Task → Lost & Found: Start local** to set up the local environment, build, and start the app. Open **http://127.0.0.1:3000** after the server starts. Stop the task with Ctrl+C before rebuilding or restarting. The task menu also includes Build local, Test, and Typecheck; Ctrl+Shift+B runs the local build.

The **Source Control** view shows changes and commits. Local configuration (`.dev.vars`), databases, uploaded images, dependencies, and build output are excluded from Git. Each new checkout generates its own local authentication secret with the setup task.

### Useful commands

```sh
npm run verify          # All local checks, build and isolated browser workflows
npm run test:browser    # Isolated browser workflows; Linux needs Playwright Chromium
npm run ai:worker      # Optional separate model worker (see docs/AI-MATCHING.md)
npm run typecheck       # TypeScript validation
npm test                # Real handlers + SQLite + image storage integration tests
npm run test:http       # Real HTTP server checks; requires local socket access
npm run test:pwa        # Installation assets and offline privacy behavior
npm run build:local     # Browser bundle and portable Node API server
npm start               # Start the portable production build
npm run build           # Build the Cloudflare/Vinext deployment
npm run db:generate     # Generate an append-only Drizzle migration after schema changes
npm run seed            # Regenerate bundled sample illustrations and seed data
```

The ordinary Cloudflare development command remains `npm run dev` and built Worker preview is `npm run start:worker`. The portable runner is the recommended path on this Windows machine. Rebuild with `npm run build:local` after changing code, then restart.

### Install on a phone

Open the deployed HTTPS website (or scan its QR code) in the phone's browser, then select **Install app** near the bottom of the page. When supported, this opens the browser's installation prompt. Otherwise the app shows installation instructions:

- **Android:** open the site in Chrome, choose the three-dot menu, then **Add to Home screen** or **Install app**, and confirm.
- **iPhone/iPad:** open the site in Safari, choose **Share → Add to Home Screen**, enable **Open as Web App** if shown, then choose **Add**.

The app has its own home-screen icon and opens in a standalone window on supporting browsers. It is an installable web app (PWA); no app-store account or APK download is needed. Browser support and menu wording vary. The Install app section is hidden when the app is already running in standalone mode.

An internet connection is required for accounts, reports, photos and messages. The service worker stores only a generic offline page with safe-return guidance. It does not cache API responses, private conversations, uploaded photos or the live application pages. Installing the app does not provide server backups or change a hosting plan's data-retention limits. New service-worker versions activate normally after older app windows close, without forcibly reloading forms.

### Public policies and college operations

Lost & Found runs as an independent public demo. Demo mode shows sample listings. Public community reports are real submissions and can be viewed by anyone. See the [privacy notice](public/legal/privacy.html), [terms of use](public/legal/terms.html) and [data retention policy](public/legal/retention.html) for the project contact and deletion options.

For a future college pilot, agree on the institution’s contacts, custody procedures and retention requirements before publishing institution-specific policies. See the [college staff operations guide](docs/COLLEGE-STAFF-GUIDE.md), [maintenance](docs/MAINTENANCE.md) and [security](docs/SECURITY.md) guidance.

### Persistent data and configuration

`npm run setup:env` generates a cryptographically random authentication secret in **`.dev.vars`**, which is ignored by Git. `.env.example` documents the settings. Do not commit secrets or change the session secret casually.

- `data/lost-found.sqlite`: users, sessions, reports, claims, messages, saves, notifications, moderation and limits.
- `data/uploads/`: sanitised JPEG, PNG and WebP images.
- `DATA_DIR`: optional alternate persistent data directory.
- `PORT`: default `3000`; `HOST`: default `127.0.0.1`.
- `APP_ORIGIN`: canonical origin, required when a reverse proxy serves a different public URL.
- `BETTER_AUTH_SECRET`: at least 32 random characters; generated automatically for local use.
- `ADMIN_USER_IDS`: comma-separated existing account IDs assigned by the operator.
- `SEED_DEMO=false`: disables demo bootstrapping for an empty database. Existing demo records remain until removed by the operator.

Back up the SQLite database with SQLite's backup tooling (or stop the server before copying the database and its WAL files), together with the uploads directory and the authentication secret. Restore them together. The local HTTP server deliberately binds to loopback by default.

### Administrator setup

Register and verify an ordinary account first. For a local server, run:

```sh
npm run admin -- lookup your-admin-email@example.com
npm run admin -- grant-local VERIFIED_ACCOUNT_ID
npm start
```

Restart the local server after configuring the account ID. For Render, set `ADMIN_USER_IDS` in its environment instead. The account then sees **Moderation**. Report a listing from another account to populate the queue. The server verifies the configured account ID on every moderation request. Admin access is never assigned by an unverified email address or a hidden UI button. There are no default passwords or pre-created privileged accounts.

## Product workflows

- **Discovery:** keyword, type, category, approximate location, date range, status, sorting and pagination. Reports can be opened through `/?report=ID`, saved, shared, or downloaded as a QR code.
- **Reporting:** lost/found type; title; category; public description; colour; optional brand; date; approximate location; private distinguishing features; up to five images; preview, removal and cover selection. Open reports can be edited, closed or deleted by their owner.
- **Images:** JPEG, PNG and still WebP; 15 MB per original image. The browser resizes to 1800 px and re-encodes. The server independently validates signatures and structure, enforces request limits, and removes EXIF/XMP and other metadata. Unpublished uploads are accessible only to their uploader. Reports without images receive bundled category illustrations.
- **Claims:** a claimant supplies private evidence, then the two participants exchange private messages. The finder may ask questions and approve or reject the claim. A pending claim can be withdrawn. Blocking prevents interaction in both directions.
- **Returns:** an approval reserves the listing; a database uniqueness constraint prevents two approved claims. One confirmation leaves the report in Return Arranged. Only both confirmations produce Returned. Other pending claims are rejected when the return completes. Rejecting or withdrawing a pending claim leaves other claims and the listing open as appropriate.
- **Notifications:** persisted match, claim, message and return updates; mark all as read. Conversations refresh every ten seconds while open; the dashboard has a manual refresh control.
- **Moderation:** reports can be flagged; configured admins can review the queue and hide, restore or dismiss a listing.
- **Happy Returns:** only the item category is published, and only after both participants independently opt in following a confirmed return. Either can withdraw consent.
- **Accessibility:** labelled forms, native keyboard-operable dialogs, focus-visible controls, reduced-motion support, responsive layouts and a remembered light/dark preference.

Private ownership details stay out of public reports, match inputs and the happy-return feed. Claim participants and authorised reviewers for items in college custody can read relevant evidence. Public text rejects obvious email addresses and long numeric contact or ID sequences.

The report form runs Tesseract.js on the device using English recognition files served by this app. It covers lines containing patterns such as email addresses, long numbers and selected document labels before saving or uploading a new photo. Review the covered copy or discard it. If scanning fails or the device is offline, check the original before accepting it. This browser feature can miss faces, handwriting, small or rotated text and other languages. It cannot protect existing uploads or uploads made outside the report form.

## Matching algorithm

Interactive matching checks up to 2,048 recent eligible reports of the opposite type. After embedding a report, the worker checks older candidates as well. Demo and real records stay separate. The weighted score is out of 100:

| Signal | Weight |
| --- | ---: |
| Exact category | 30 |
| Normalised title/description token overlap | up to 25 |
| Exact colour, ignoring case | 15 |
| Exact brand, ignoring case | 10 |
| Found date within 30 days after lost date | 10 |
| Shared approximate-location token | 10 |

Text overlap divides shared tokens by the smaller token-set size. Common words and punctuation are removed. Scores of at least 40 produce up to eight suggestions, ordered by score. Suggestions are computed from current data when a detail page opens and when a report is created or updated; creation/updates notify opted-in owners only when the internal rank is strictly above 75, once per report pair. Exactly 75 does not notify. The interface uses qualitative labels rather than percentages. Strong matches are highlighted, while ordinary suggestions still appear from 40. Self-matches, demo activity, hidden/closed reports and blocked participants do not generate strong-match alerts. Reasons explain every contributing signal. Shared location text is **not a measured physical distance**.

These are relevance indicators, not calibrated probabilities or proof of ownership. The table above describes the public-detail fallback in `lib/matching.ts`. When a separate worker has completed compatible embeddings, `lib/intelligence.ts` combines public details with real MiniLM semantic text and CLIP photo similarity. Public-detail matching stays available without the worker, and the UI identifies the method used. Private evidence never enters a model. See [AI architecture, setup and measured limits](docs/AI-MATCHING.md).

## Tests and verification

`npm test` creates an isolated temporary SQLite database and upload directory under `.sites-runtime/`. It executes the actual server handlers with real authentication cookies, migrations, database writes and image storage. It covers registration/login/logout, access controls, multiple image formats, invalid uploads, metadata stripping, search, matching, edits, saves, private claims/messages, conflicting approval prevention, two-person confirmation, unsuccessful claims, blocking, moderation, consent, notifications, CSRF and rate limits.

A second fresh Node process reopens the same data and verifies reports, image bytes, sessions, claims, messages and notifications survive restart. These workflow checks are API integration tests. A separate `npm run test:browser` adds real browser automation against an isolated local build. Ordinary suites use local service contracts, not production accounts or real email delivery. The optional AI benchmark downloads pinned pretrained weights and runs actual inference locally.

Six additional regression checks deliberately pause report edits, closure and deletion after reading their state, approve a claim, then resume the stale request. These changes must be rejected without damaging the arranged return. Tests also verify that participants can revoke Happy Returns consent after blocking or moderation, and that closed reports remain deletable.

`npm run test:http` starts an isolated real HTTP server, then checks the built interface, registration cookies, protected routes, multipart uploads, report creation, search, image streaming and logout. It uses port 3001 by default (`TEST_PORT` can override it), closes the server afterward, and fails explicitly if networking is denied. Run `npm run build:local` first to include the static-build check.

See **COMPLETION.md** for checks actually performed and remaining verification gaps.

## Hosting and deployment

### A Node host

Install Node 24+, run `npm ci` and `npm run build:local`, supply a persistent `DATA_DIR`, a stable random `BETTER_AUTH_SECRET`, and the canonical HTTPS `APP_ORIGIN`. Run `npm start` behind an HTTPS reverse proxy. Preserve the database/uploads volume between restarts and deployments. Use a single application process with this SQLite adapter; use a shared transactional database before horizontal scaling. Configure `ADMIN_USER_IDS` using trusted account IDs.

### Sites / Cloudflare

`.openai/hosting.json` declares D1 `DB` and R2 `BUCKET`. The Vinext build preserves the Sites integration. Publish the exact built source through the Sites workflow; it provisions bindings and applies `drizzle/` migrations. Set `BETTER_AUTH_SECRET` as a secret runtime environment variable before deploying. Set `ADMIN_USER_IDS` after the intended operator registers. Re-deploy to apply environment changes.

Local files map to persistent R2 objects in hosted mode, and the D1/SQLite schema stays the same. The hosted demo bootstrap uses idempotent inserts from `seed/demo.json`, outside schema migrations. For a fresh independent Site, remove the existing Site identity through the normal project setup workflow and register a new Site; do not reuse another owner's project ID.

New Sites are owner-private. That preview access policy must be deliberately changed before unrelated community members can participate. The application has its own Better Auth accounts inside the host's access policy.

For manual local D1 emulator usage after a Worker build, apply pending migrations in order using:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_modern_bloodaxe.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_whole_legion.sql
```

Apply each migration once. The portable runner tracks migrations itself. Never edit an already-applied migration.

## Source map

- `components/LostFoundApp.tsx`: discovery, reporting, account dashboard, claim dialogs and moderation UI.
- `app/api/[...path]/route.ts`: validated and authorised domain API.
- `app/api/auth/[...all]/route.ts`, `lib/auth.ts`: Better Auth registration and sessions; scrypt password hashing.
- `lib/images.ts`, `lib/body.ts`: upload sanitisation and bounded request bodies.
- `db/schema.ts`, `drizzle/`: relational schema and migrations, including claim uniqueness constraints.
- `local/`: portable SQLite/file-storage adapters and HTTP entry point.
- `public/samples/`, `seed/`: local illustrations and explicitly labelled demo records.
- `tests/`: integration tests and non-sensitive test images.

## Operational limitations

Production email sign-in requires a configured Brevo sender. See [email access](docs/EMAIL-AND-PRODUCT-REPORTING.md) for code expiry and session renewal. Messaging uses polling. Users can opt in to push notifications. The location button uses device coordinates with permission and supports manual entry.

Photos receive structural validation and metadata stripping. The browser decodes and re-encodes them. Animated WebP uploads are rejected. Content filtering can miss private details. Encrypted backups, restore checks and cleanup run through the [scheduled maintenance workflow](docs/OPERATIONS-STATUS.md).

Smart search compares up to 2,048 eligible reports per request. Use **Compare more reports** to continue. Each page keeps the best 24 suggestions across the reports checked so far. Email retries run in-process. See [release checks and operating limits](COMPLETION.md) for load testing and storage alerts. Match emails and malware scanning are outside the current feature set.
