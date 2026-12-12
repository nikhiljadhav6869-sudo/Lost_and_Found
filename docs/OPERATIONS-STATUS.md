# Operations status — 11 December 2026

GitHub Actions runs production AI jobs and daily private backups. Both schedules completed successfully on 11 December 2026.

## Current cloud activation

- `CLOUD_AI_ENABLED=true` is enabled for the cloud workflow, with a nominal five-minute schedule. Jobs are bounded and schedules may be delayed; no continuous availability or instant inference is promised.
- [Manual cloud inference](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/43399004772) processed a private photo suggestion and search using the real pinned models. The search returned 384-dimensional text and 512-dimensional image vectors. Both test jobs reached ready on their first attempt; verification took about 84 seconds including queue/startup. Only the two generated jobs were removed afterward; the source photo was unchanged.
- The [scheduled AI run](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/48709150957) on 11 December installed both sets of dependencies and completed the batch-processing step. The earlier manual run above records inference on actual jobs.
- The legacy Windows task `LostFound-AI-Worker-515272C83715` is **disabled**. Cloud processing and backups run on GitHub without the personal computer remaining awake.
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
