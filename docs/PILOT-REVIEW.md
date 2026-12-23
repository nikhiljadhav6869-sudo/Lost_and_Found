# Institutional pilot review

Use a staging copy with synthetic reports before connecting a new institution. No institution has approved this build. A successful technical check alone cannot establish compliance or an uptime commitment.

## Before enabling real reports

| Responsibility | Evidence to retain privately | Pause the release if |
| --- | --- | --- |
| Service owner | Named institution, scope, hours, support route, incident contact and accepted downtime | Nobody is responsible for support or recovery |
| Privacy lead | Approved notices, authorised roles, hosting locations, data handling agreements, deletion and retention schedules | Collection or retention is unresolved |
| Security reviewer | Independent report against the [review scope](EXTERNAL-REVIEW.md), fixes and retest | Access boundaries or material findings remain unresolved |
| Accessibility lead | Screen reader, keyboard, language, zoom and real Android and iPhone checks | A core journey is inaccessible |
| Operations lead | Release revision, expected workload, measured response times, photo capacity and recovery exercise | Availability, restore time or capacity falls below agreed targets |
| Campus lead | Trained desk staff, invitation control, custody and disputed-return procedure | Staff cannot independently verify a return |

## Release evidence

1. Record the revision and date. Run the locked installation, application verification and worker tests described in [deployment](DEPLOYMENT-UPGRADE.md). Review failed or skipped checks.
2. Before migration, verify a backup using the current deployed release. Restore into an isolated empty directory with matching code. Record elapsed time and the age of the restored data. Keep keys and real data out of tickets and Git.
3. Apply migrations through 0013 in staging. Test two ordinary accounts, a separate college and a nonmember. Confirm that only the recipient can obtain or reopen a certificate. Check that hiding the report prevents access. Verify the real phone camera can read the downloaded QR.
4. Run **Moderation → Run deployment checks**. Save the JSON privately with the review record. It contains a timestamp, optional commit ID, fixed check labels and results. Self-hosted operators can set RELEASE_COMMIT to the deployed 40-character Git commit. Render uses RENDER_GIT_COMMIT.
5. Resolve each attention item. The backup and maintenance checks use the latest recorded run within 36 hours. The storage check needs a recent measurement below configured warnings. The worker check needs a successful heartbeat within 15 minutes. These are operating thresholds for this app. A configured email sender or storage mode alone does not prove delivery or bucket privacy.
6. Record the three human reviews separately. Do not use the export as a certificate of approval. If accepted, release to a limited group and compare service health, backlog and failed requests with agreed limits.

## If a release fails

Stop new enrolment and pause write traffic where necessary. Record the release revision, time and observed impact without private evidence. Coordinate web, worker and backup versions. Roll back the application only after testing compatibility with the migrated schema. Preserve newer records. Restore to a separate target first and reconcile writes before switching. Recheck authentication, workspace separation, uploads, claims, certificates, backup jobs and monitoring before reopening.
