# Completion and verification

## 15 December 2026 release checks

- Use **Compare more reports** to search older entries. Tests cover 2,052 synthetic reports and automatic alert matching beyond the first 2,048. This measures coverage, not real-world accuracy.
- Saved submissions show uploaded photo counts and resume from acknowledged photos after reconnecting. Keep the app open and signed in. The browser can evict local storage. Signing out clears this account's local queue.
- Sign-in codes retry temporary provider responses up to twice. The admin view separates provider acceptance, retry attempts, failures, and verified sign-ins. No codes or destinations enter these counters. Retries stop if the process exits. Delivery webhooks are not configured.
- The Windows worker detects stalled queue processing. The cloud schedule remains subject to delays. See [worker recovery](docs/LOCAL-WORKER.md) and [capacity alerts](docs/MAINTENANCE.md).
- Build with `npm run build:local` and run `npm run test:load`. It uses synthetic data on loopback only and saves metrics under `.sites-runtime/load-results.json`. One local run completed 396 requests with zero unexpected responses. At 24 concurrent clients, 95% completed within 56 ms. This is a local read-only benchmark. Hosted latency, large uploads and simultaneous real sign-ins require separate testing.
- The build precompresses public JavaScript and CSS. The service can still take time to wake. Use `/health` or `/healthz` for HTTP status and `/api/health` for the database check.

Physical phone push, camera handoff, native-language review, a consented campus dataset and independent security and accessibility review remain open.

## Release status on 11 December 2026

Android users can [download the signed APK](https://lost-and-found-yzfl.onrender.com/download/android). iPhone users can [install from Safari](https://lost-and-found-yzfl.onrender.com/?install=1). Installation and launch passed on an Android emulator. Physical-device acceptance remains open.

GitHub Actions runs cloud AI processing and encrypted backups. Both scheduled workflows completed successfully on 11 December. See [operations status](docs/OPERATIONS-STATUS.md) for the run records.

## Historical upgrade checkpoint — 26 October 2026

All 12 local verification groups passed, including a portable production build, authentication/storage/return races, background-job privacy and headless mobile-width browser workflows. Real pinned MiniLM/CLIP inference also passed a separate local smoke benchmark. See [the complete current report](docs/IMPROVEMENT-REPORT.md), [test evidence](docs/TEST-REPORT.md) and [deployment guide](docs/DEPLOYMENT-UPGRADE.md).

The original Windows worker and daily private backups were activated on 29 October 2026. The initial remote backup restored 22 tables and one photo. GitHub Actions subsequently took over AI processing. The following entries describe earlier releases.

## Historical implementation and verification

Implemented: persistent accounts and sessions, report management, multi-image upload and cover selection, search/filter/sort, live explainable matching, saved items, private evidence and conversations, report/block controls, enforced return states, two-person confirmation, notifications, administrator moderation, comparison, downloadable QR codes, category checklists, mutually consented happy-return summaries, real statistics separated from demo data, and a responsive light/dark interface.

## Checks actually performed

- TypeScript `tsc --noEmit`: passed.
- Portable Vite/Node production build: passed.
- Sites/Vinext production build: passed (a Windows native-path resolver fallback was needed in the task environment).
- 27 integration workflow/regression groups: passed using actual server handlers, Better Auth sessions, SQLite, and local file storage. The six added checks cover stale report changes racing with approval, consent withdrawal despite blocking/moderation, and valid report edit/close/delete paths.
- Fresh-process persistence test: passed for reports, images, sessions, claims, messages and notifications.
- Cloudflare's local Workers emulator: failed to start on this Windows host. The portable Node runner was added and builds successfully.
- Four real HTTP checks: passed after network access was granted, covering the built interface/JavaScript, registration cookies/protected access, multipart uploads/reports/search/media, and logout. These used an isolated server and client in the same process. The `test:http` command preserves these checks separately from socket-free integration tests.
- Background browser preview remained unreliable across execution sessions. Desktop/mobile browser end-to-end checks and visual screenshot review were **not completed**. Responsive CSS is implemented, but it is not represented as browser-verified.

## Remaining limitations

Administrator access requires an operator to configure an existing account ID. There are no hardcoded demo passwords. Demo images are bundled original illustrations rather than photos; genuine image uploads are implemented and integration-tested. No AI image recognition, maps or paid APIs are required or simulated.

The README documents production considerations, including email verification/reset, upload retention, server-side image decoding, polling, matching scale, and cancellation of an already-approved arrangement. This is a working functional implementation with passing API checks; it has not undergone an independent security audit or complete browser acceptance testing.

## Publication
The original Sites project was registered privately, but no version was published there. The user subsequently published the source to GitHub and deployed the Node build on Render at https://lost-and-found-yzfl.onrender.com/. On 2026-10-12 the public homepage loaded successfully, with no browser console errors observed. This smoke check does not establish that all account/report/claim workflows have passed production browser testing. The user was advised that Render Free loses SQLite data and uploads on restart, redeploy or idle shutdown.

## Mobile installation update

- Added a web app manifest, 192/512px installation icons, maskable and Apple home-screen icons, and metadata for both build targets.
- Added an Install app section with browser install-prompt support and Android/iPhone instructions. Standalone app windows hide this section.
- Added a service worker that caches only a generic reconnect page. API requests, uploaded photos, messages and live page responses are not cached. Installing the app does not make its data available offline or preserve server data.
- TypeScript validation, the portable production build, and seven PWA asset/cache-behavior tests passed.
- Added HTTP checks for the manifest MIME type, icon delivery, worker update headers, offline page and missing-icon response. These new HTTP checks and the browser preview could not run because automatic approval review reached its usage limit; no phone installation or native prompt verification is claimed.
- The original mobile installation update (fafc181) was published to GitHub and deployed by Render Auto-Deploy, confirmed by the user’s deployment screenshot.

## Follow-up fixes

- Report edits, closure and deletion now check current state atomically in SQL. Stale operations return a conflict instead of overwriting or deleting an arranged return.
- Either participant can withdraw their Happy Returns consent even if blocked or if a moderator has hidden the listing. New opt-ins remain restricted.
- The dashboard exposes deletion for closed reports.
- `esbuild` is now an explicit pinned development dependency, and the package lock agrees with the Node 24 requirement.

## Production-readiness update — 2026-10-22

Implemented external libSQL/private Supabase storage, Brevo verification/reset, strict >75 similarity alerts to both owners with persistent deduplication, strong-match highlighting, cancellation of approved returns, admin operations status, guarded orphan cleanup, and encrypted backups with local restore verification. Setup is in DEPLOYMENT.md.

Local tests confirmed the original workflows, seven PWA behaviors, all five real HTTP groups, new matching/cancellation/cleanup/backup checks, real libSQL transactions with an isolated database, and account verification/reset with an in-process email transport. The upgrade was subsequently deployed as recorded below; these isolated tests do not prove inbox delivery or native installation on real phones.

The final browser preview was blocked by the browser URL security policy. No workaround was attempted. Automated loopback HTTP verification passed with approved network access; browser/mobile acceptance remains an explicit release check. The snapshot metadata was reconciled and Drizzle reports no outstanding schema changes.

## Public deployment and acceptance — 2026-10-24

- Render successfully auto-deployed commit `feb8506` from `main` on 2026-10-23. The public URL is https://lost-and-found-yzfl.onrender.com/.
- GitHub Actions run [39975602620](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/39975602620) completed successfully for that commit on `main`; the workflow covers type checking, build, integration, HTTP, PWA, upgrade, authentication and storage checks.
- Remote Turso storage and the private Supabase photo bucket are configured. Startup accepted the remote configuration. The original local account, credential record and nine labelled demo reports were imported; there were no uploaded photos to migrate. The local source and a verified snapshot were retained outside Git.
- Brevo transactional email credentials and a verified sender are configured. The intended administrator received the verification email, verified their address and signed in on 2026-10-24; the live identity endpoint confirmed `emailVerified: true`.
- Read-only production checks passed again on 2026-10-24 after the free instance woke from inactivity: homepage, reports, statistics, guest identity, protected dashboard, manifest, service worker, offline page and all three manifest icons. All nine imported reports remained available; private report details were absent from public responses and the dashboard returned HTTP 401 to guests.
- Production browser checks confirmed search for a backpack returns the matching demo report, the detail view loads, and Android/iPhone installation instructions open. This is not a real-phone installation test.

- With explicit approval, the verified account ID was configured in Render `ADMIN_USER_IDS`. Deployment `dep-dbe60eg473hc739h6rgg` succeeded on 2026-10-24, and the live identity endpoint confirmed `admin: true` with the existing session preserved. The Moderation screen became available.
- A non-personal 80×60 test image was uploaded through the live report form and served successfully from the app's media endpoint. The image reopened after redeployment. An unauthenticated request to that unpublished image returned HTTP 404; unauthenticated access to administrator operations returned HTTP 401. No test report was published. The unattached test image remains private and is eligible for the documented seven-day orphan cleanup when maintenance is run.

- The second ordinary account is verified and signed in successfully. Brevo's delivery log confirmed its verification and password-reset emails were delivered. The reset link was opened, but invalidation of an old production session after resetting has not been independently verified.
- Two clearly labelled synthetic lost/found reports were created through the production interface. At exactly 75% similarity, no strong-match alert or notification was stored. Adding matching colour and brand raised the score to 100%, displayed the strong-match highlight, and created one notification for each of the two report owners. Both accounts displayed their notification. A subsequent edit left the counts at one notification per owner, confirming deduplication for the same pair.

## Live acceptance follow-up — 2026-10-25

- Commit `ad1912c` added the public app link, a shareable QR image and updated verification notes. GitHub Actions run [40121662274](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/40121662274) passed, and Render automatically deployed it successfully. The QR image is served at `/app-qr.png`.
- Both synthetic reports, their strong match and the pending ownership claim survived this redeployment. Signed-out access to the private claim was rejected.
- The ordinary account submitted a synthetic private claim and message. The finder received both, and its reply was saved in the conversation. No actual ownership assertion or handover was involved.
- Administrator hide, restore and dismiss actions passed live browser checks on the synthetic lost report. The public report endpoint rejected the hidden listing and served it again after restoration. It was then hidden again and its test moderation flag dismissed; the record is retained and reversible.
- The finder approved the synthetic claim. The found report changed to `Return Arranged`. After the finder's confirmation, the conversation displayed `Waiting for the other person` and the public report remained `Return Arranged`; one participant could not complete it alone. No browser warnings or errors were observed during this check.
- Added the shareable `/?install=1` link. It opens Android/iPhone installation guidance automatically and offers the browser's native install prompt when available, only after a user clicks. Closing guidance removes the install parameter while preserving other URL parameters. The public QR code now points to this link. TypeScript, the portable production build and all seven PWA checks passed. The isolated local browser preview could not connect; native installation still requires a real-phone check. No APK or App Store package was created.

At the 25 October checkpoint, follow-up work included production two-person return checks, old-session invalidation after a real password reset, and installation on actual Android/iPhone devices. The hosted backup schedule was activated on 29 October.
