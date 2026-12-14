# Security review of the upgrade

## Operator accounts and scheduled checks

Use separate sign-ins and unique passwords for the hosting, scheduling and email accounts. Enable two-factor authentication in each account where available. Keep recovery codes in a password manager. The app never needs the password for any of these accounts.

* In cron-job.org send a plain GET to the public HTTPS path `/healthz`. Leave authentication, request bodies, custom headers and response recording off. The endpoint reports process availability only. It never needs a Render API key or app login.
* Keep application secrets in Render environment settings and restrict collaborator access. Use GitHub Actions secrets only for values required by each job. Never put credentials in URLs, screenshots, issues, public files or build logs.
* The production app uses email codes. Sign-in returns a boolean and sets an HttpOnly cookie. Sign-in emails can reveal the configured sender. Use a dedicated verified sender mailbox that can receive replies, separate from administrator logins. Requests from the policy pages go to that mailbox through Brevo.
* The Render build checks public files and the browser bundle for private filenames, common key patterns and available server secrets. This is a precaution, not a complete scan of repository history or compressed archives.
* If a credential was shared, replace it at the issuer and update every authorized consumer. Test the replacement, then revoke the old key. Rotating `BETTER_AUTH_SECRET` can require everyone to sign in again. Changing a backup password does not re-encrypt old archives. Keep the old password protected for retained backups.

## Application safeguards

The application checks request origins, validates uploads, removes supported image metadata and restricts claims and messages to participants. Authentication request counters use keyed fingerprints of addresses. This does not anonymize session records or hosting provider logs.

New safeguards: owner-scoped private search jobs, no arbitrary image URL fetching, no private evidence in embeddings, hidden/blocked/demo filtering, revision/lease checks against stale inference, model-version checks, preference-aware idempotent alerts, generic transient-error messages and no automatic mutation retries. The worker cache contains public model weights only. Test vectors are explicit test doubles, never production predictions.

Archives are encrypted before upload. The destination must be a separate private bucket; remote objects are read back before retention pruning. Passwords, keys, private database files, inference caches and signing material are excluded from Git/Docker contexts. Backup exports require the same application schema when restoring.

Private conversations/account pages are never service-worker cached. Report drafts automatically store typed fields, including private notes and uploaded photo references, in account-scoped localStorage on the current device. This device-local storage is not encrypted; the form discloses it and advises using a personal device. Drafts expire after seven days and are removed on publication, explicit discard or sign-out. They are not synced to other devices; unavailable storage produces a visible warning. Publicly published item photos are intentionally readable through the app; unpublished/hidden-only photos require ownership.

Location access is click-triggered and permission-controlled. Precise device coordinates are discarded after rounding to three decimal places; the resulting approximate area is visible in the form before publication. No reverse-geocoding service is called. Google receives the selected map query only when a user opens the Google Maps link. Permission denial, timeout and unavailable location leave manual entry usable; late callbacks cannot overwrite a newer manual correction or a closed form.

Remaining limits:
- This is not an independent penetration test or compliance certification.
- Server image validation removes metadata and checks structure; it is not antivirus scanning. The worker decodes images in its separate process.
- Broad provider server keys must remain on trusted worker/server hosts. Repository workflow writers can access configured action secrets.
- ML embeddings can still contain information about public text/images; treat database backups as sensitive.
- Mail retries are in-process; durable encrypted mail queues and delivery webhooks are not configured.
- Storage byte monitoring and external availability/error alerts still depend on provider setup.
- The free host and service quotas do not provide a production uptime guarantee.
- Physical-device workflows, Docker execution, Android signing/build and final live migration require separate validation.

No production records were removed or rewritten during local verification. Tests use isolated databases and synthetic accounts. Additive migrations preserve existing records; application rollback should retain the added tables/columns rather than deleting them.

## Dependency check — 26 October 2026

The final npm production audit reported zero known advisories for both the web package and the separate AI worker. Updated Next.js to 16.4.3, Zod to 4.6.7, esbuild to 0.28.1 and sharp to 0.35.5, refreshed affected transitive packages, and pinned the vulnerable transitive WebSocket/build-tool paths to patched versions. Full application tests, isolated schema generation and real model inference passed afterward. CI now audits production dependencies and separately checks real model inference. This is a dated registry audit, not a guarantee against unknown vulnerabilities or an audit of the optional Android toolchain.

Relevant advisories: [Next.js image optimization](https://github.com/advisories/GHSA-2464-fhr4-w9xw), [Zod constrained collections](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). The portable Node service does not expose Next image-optimization routes, but the dependency was patched for the retained framework target as well.

## Automated review — 4 November 2026

Production dependency audits again reported zero known advisories for the web application and AI worker. The portable HTTP server now supplies anti-framing, MIME-sniffing, same-origin referrer and restricted base/object CSP headers for documents as well as APIs. Absolute request targets with a different origin are rejected before authentication routing. Regression tests cover these headers and rejection behavior.

The complete automated suite passed, including ownership/participant access, cross-origin mutations, private media, backup restore protection and password-reset revocation of two active sessions. No production credentials or real account passwords were changed. This review is not an independent penetration test; unknown vulnerabilities and the broader manual review limitations above remain.
