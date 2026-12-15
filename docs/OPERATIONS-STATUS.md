# Operations status

## 15 December 2026

- [Cloud processing](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/49536091451) completed successfully. When the service monitor detects a stale worker, it can run the cloud job and check availability again. Other service problems still generate alerts.
- The [Windows worker](LOCAL-WORKER.md) is enabled as a fallback. It completed repeated queue checks after a restart. Windows now checks for a stopped task every five minutes while the user is signed in. Battery operation is enabled and wake timers are off. Cloud schedules can be delayed and the PC can be offline.
- The [14 December backup](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/49327472865) passed its restore check. GitHub's filtered results omitted this run during a later check. The monitor now reads the most recent 100 runs of the backup workflow and checks branch, success, drill status and the 36-hour limit locally.
- The tester confirmed receipt of sign-in email in both test inboxes. To verify push delivery on a phone, sign in and open **Notifications → Enable on this device**. Allow notifications, then tap **Send test notification**. Confirm the alert appears on the phone. Provider acceptance alone cannot confirm display. The test uses a generic message, expires after 60 seconds and is limited to two sends per account per minute.

## 11 December 2026 snapshot

GitHub Actions runs production AI jobs and daily private backups. Both schedules completed successfully on 11 December 2026.

### Cloud activation at that time

- `CLOUD_AI_ENABLED=true` is enabled for the cloud workflow, with a nominal five-minute schedule. Jobs are bounded and schedules may be delayed; no continuous availability or instant inference is promised.
- [Manual cloud inference](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/43399004772) processed a private photo suggestion and search using the real pinned models. The search returned 384-dimensional text and 512-dimensional image vectors. Both test jobs reached ready on their first attempt; verification took about 84 seconds including queue/startup. Only the two generated jobs were removed afterward; the source photo was unchanged.
- The [scheduled AI run](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/48709150957) on 11 December installed both sets of dependencies and completed the batch-processing step. The earlier manual run above records inference on actual jobs.
- The Windows task was disabled at that time. Cloud processing and backups run on GitHub without the personal computer remaining awake.
- In November, the [scheduled backup](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/43391266889) and [manual restore confirmation](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/43398674783) passed with **32 tables and two photos**. The old workflow/schema mismatch is resolved by deploying the matching backup code. `OPERATIONS_ENABLED=true` remains set; target 07:00 India time, subject to schedule delays.
- On 11 December the [scheduled backup](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/48826877043) completed the backup, restore check and maintenance step.
- Push keys are protected in Render and GitHub. Automated transport/queue tests passed; receipt on a real opted-in phone is still unverified.
- See [release evidence and pilot acceptance](COLLEGE-UPGRADE.md). The earlier Windows activation below is historical and does not describe the currently active worker.


## Historical Windows activation — 29 October 2026

- Windows task `LostFound-AI-Worker-515272C83715` starts at the configured user's sign-in, runs without administrator privileges, and uses Windows-encrypted credentials outside Git.
- The installed task allows battery operation. It does not prevent sleep or wake the computer. AI processing pauses when this computer is asleep, off, or signed out; ordinary report matching remains available.
- The live app returned `intelligence: true` after a production database heartbeat. A stop/restart check confirmed the original launcher and both Node children exited, and a new worker resumed polling.
- A temporary private search processed through the actual worker produced 384-dimensional MiniLM text and 512-dimensional CLIP image vectors with the pinned model version. The test search was removed afterward; existing reports and claims were preserved.
- That first live search took approximately 92 seconds including queue wait and model initialization. This establishes working inference, not guaranteed latency or matching accuracy.
- See [the Windows worker guide](LOCAL-WORKER.md) for status, stop, removal, and reinstall commands. Keep the checkout, Node, and the selected PowerShell executable available at their installed paths.

## Original backup activation — 29 October 2026

- The GitHub workflow is active and repository variable `OPERATIONS_ENABLED=true` is set. Its daily target is 01:30 UTC / **07:00 India time**; GitHub may delay execution.
- The first [successful backup and restore run](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/40755202045) restored **22 tables and one photo**. Its encrypted archive is **20,171 bytes** and was independently confirmed in the private `lost-found-backups` bucket.
- Every run verifies the downloaded archive, performs an isolated restore, then applies 14-day retention and bounded maintenance. At least the newest two archives are retained.
- All seven required repository secrets are configured. The backup password is stored in GitHub secret storage and a Windows current-user encrypted recovery file at `.sites-runtime/operations-private/backup-password.dpapi`. Never publish that file or display decrypted values in logs. Windows encryption ties this local copy to the current Windows profile; it is not a portable recovery key.
- Daily backups run on GitHub even while this computer is off. Monitor successful runs and provider capacity. GitHub can disable a public repository's schedule after 60 days without repository activity; [maintenance instructions](MAINTENANCE.md) cover re-enabling it.

The [signed Android release](../public/downloads/) is available. Physical-device acceptance and a representative campus matching evaluation remain open.
