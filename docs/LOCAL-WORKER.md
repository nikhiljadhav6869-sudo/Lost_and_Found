# Optional AI worker on Windows

Production uses [scheduled GitHub processing](OPERATIONS-STATUS.md). A signed-in Windows computer can also run the worker to cover gaps between scheduled cloud runs.

This option runs the existing CPU models on a trusted Windows computer without purchasing a worker server. The public web app remains hosted on Render. AI jobs run only while this computer is awake and the configured Windows user is signed in. Signing out, shutdown, sleep, or the default Task Scheduler battery conditions can pause AI processing. Ordinary report matching remains available. This is not an always-on hosting service.

## Prepare and configure

Use PowerShell 7 on Windows (or Windows PowerShell 5.1) with Node.js 24 or later. Install the root dependencies and the separate `ai-worker` dependencies. The existing model benchmark downloads and validates the pinned models. Keep this checkout and the selected Node and PowerShell executables available at their absolute paths. The commands below use `pwsh`; substitute `powershell` if using Windows PowerShell 5.1.

Scheduled tasks now launch the built-in Windows PowerShell executable, independent of an editor's managed runtime. Supply `-NodePath 'C:\Program Files\nodejs\node.exe'` when installing if that is your stable Node 24+ installation. Avoid an editor's temporary Node path for unattended work. Windows PowerShell explicitly loads its own built-in security module so inherited PowerShell 7 module paths do not break directory protection or encryption.

On 5 November 2026 the existing task's action was repaired to use installed Node and Windows PowerShell, preserving its user, protected credentials and settings. Repeated task/log checks and the public app confirmed it was running again. The isolated Windows PowerShell encryption/configuration tests passed; CI checks both PowerShell versions. A start request alone does not prove worker availability—check the running task and app heartbeat.

After a later offline alert, periodic recovery was added to the existing task and new-install configuration. Every five minutes Windows attempts to start the task while the configured user is signed in. It ignores an already running instance and the existing mutex prevents duplicate workers. Wake timers remain disabled. This can recover a stopped task after interruption, but cannot provide AI processing while the computer is asleep, shut down or signed out. Use Stop for immediate troubleshooting; use Remove if you want to disable future scheduled starts while retaining credentials.

The later 5 November investigation remains unresolved: scheduled launches exited with Windows result `0xC000013A` in both available PowerShell versions, at different startup stages. A controlled launcher run produced worker batches, and encrypted configuration/mutex tests passed. These observations do not establish the cause of the scheduled termination. A recent heartbeat alone can outlast a stopped process by 15 minutes. Check a fresh batch timestamp and an active worker process before declaring recovery. `startup-status.json` in the protected worker directory records only the latest fixed stage name, process ID and UTC timestamp; no credential or raw exception content is recorded.

The task's stop-on-idle-end setting was also explicitly disabled so user activity does not request stopping background processing. Battery permission and wake behavior remain separate settings. This change is a recovery safeguard, not proof of the cause of the earlier exits.

Recovery was subsequently verified on 5 November at 16:39 UTC (22:09 India time): the scheduled task was running, startup had reached the supervisor, and fresh batches continued from 16:18 through 16:39 UTC. The [live monitor run](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/actions/runs/42066537683) passed service, worker, backup-freshness and email-failure checks without an alert. [Incident #3](https://github.com/nikhiljadhav6869-sudo/Lost_and_Found/issues/3) was closed after these checks. The earlier termination cause remains unconfirmed; periodic recovery and monitoring stay enabled, and the computer must remain awake and signed in.

`scripts/windows-worker.ps1 -Action Configure` accepts one JSON object on **standard input**, containing exactly these string keys:

```text
STORAGE_MODE (remote)
TURSO_DATABASE_URL
TURSO_AUTH_TOKEN
SUPABASE_URL
SUPABASE_SECRET_KEY
SUPABASE_STORAGE_BUCKET
```

Supply the production app's remote database and private photo settings using a trusted secret-transfer mechanism. Do not put values in command arguments, shell history, tracked files, or a plaintext file in the OneDrive checkout. The script validates the allowlist and remote URL formats without contacting the database. `-Action Configure -DryRun` validates without saving. Unknown settings and local storage are rejected.

The complete JSON is encrypted with Windows **current-user DPAPI**, then stored in `.sites-runtime/windows-worker/credentials.dpapi`. The directory is restricted to the current Windows user and is ignored by Git. Other accounts and machines cannot normally decrypt this file, even if OneDrive copies it. Windows administrators and software running as the same user may access running-process secrets; use a trusted machine. Do not treat this blob as a portable disaster-recovery copy of provider credentials.

## Install, start and inspect

From the repository directory:

```powershell
pwsh -NoProfile -File .\scripts\windows-worker.ps1 -Action Validate
pwsh -NoProfile -File .\scripts\windows-worker.ps1 -Action Plan
pwsh -NoProfile -File .\scripts\windows-worker.ps1 -Action Install
pwsh -NoProfile -File .\scripts\windows-worker.ps1 -Action Start
pwsh -NoProfile -File .\scripts\windows-worker.ps1 -Action Status
```

Install registers a uniquely named task for the **current user at logon**, using the lowest privilege, the resolved absolute Node path, and a hidden window. It does not save a Windows password, request administrator access, prevent sleep, enable wake timers, or change firewall settings. It refuses to replace an existing task. The task has no execution time limit; default Windows battery restrictions are retained.

To also process jobs while the laptop is on battery, install with `-Action Install -AllowBattery`. This uses battery power but still permits normal sleep and shutdown. The activated installation on this computer allows battery operation; Windows had otherwise queued it without starting.

The launcher uses a Windows job object so stopping the task terminates the supervisor and model children. The worker waits 30 seconds after an empty batch and five seconds when processing AI jobs. It retries a failed batch after five and ten seconds before exiting. Unexpected exits retry with exponential delay from 15 seconds to 15 minutes, stopping after eight consecutive short-lived failures. Task Scheduler can retry a failed launcher up to three times at five-minute intervals. A worker surviving five minutes resets the consecutive-failure count. A Windows named mutex, restricted to the current user and scoped to the project/profile, prevents duplicate launchers across login sessions. Windows releases ownership when the launcher exits or is terminated; stale PID files and unrelated reused process IDs cannot block recovery. Use the PowerShell launcher to run the internal supervisor.

The Windows supervisor checks progress after each queue stage. Twelve minutes without progress triggers a child restart with backoff. The log identifies the last completed stage and records stalls separately from exits. If the launcher itself stops, Task Scheduler retries while the user is signed in. The intermittent Windows termination code alone does not identify the root cause.

The local `worker.log` records only fixed event names, counts, exit codes, and times. Raw model/provider errors, report content, photos, and credentials are discarded. Logs rotate at approximately 256 KB with one previous file. To verify activation, check the app's service status for a recent worker heartbeat and a successfully processed job. A start request by itself does not prove the worker connected. Availability can remain visible for up to 15 minutes after the last heartbeat.

## Stop or remove

```powershell
pwsh -NoProfile -File .\scripts\windows-worker.ps1 -Action Stop
pwsh -NoProfile -File .\scripts\windows-worker.ps1 -Action Remove
# Optional: also remove this worker's encrypted local credentials.
pwsh -NoProfile -File .\scripts\windows-worker.ps1 -Action Remove -ForgetCredentials
```

Remove affects only the task derived from this checkout and profile. It leaves provider credentials unchanged and retains the encrypted local configuration unless `-ForgetCredentials` is supplied. Unfinished database leases expire and are safely retried by a later worker. To update the checkout or move Node, stop the worker first; remove and reinstall the task if either absolute path changes.

`node tests/windows-worker.mjs` checks strict remote configuration, sanitized log events, bounded retries, a synthetic Windows DPAPI round-trip, active-mutex exclusion, and recovery after forcibly stopping a synthetic mutex owner. The Windows checks default to Windows PowerShell 5.1; to use PowerShell 7, set `WORKER_TEST_POWERSHELL` to its absolute executable path. The test creates no scheduled task and contacts no production service. `node tests/windows-worker-mutex.mjs` runs just the mutex checks. Operational activation additionally requires a real heartbeat and queue-processing check.

## Optional realistic item images

The Windows watch worker can generate an approximate product picture on its CPU. For operation while this computer is off, configure [cloud generation](CLOUD-PHOTOS.md). This is optional. The web server and scheduled GitHub jobs do not download weights or perform diffusion. The PC must be awake, connected and signed in with the worker running. Inference uses four CPU threads and several GB of RAM. Budget at least 2 GB of disk for the extra runtime and model. There is no image API key or per-image API fee. Hardware, electricity, network and storage usage still apply.

After the regular worker setup, review the [quantized OpenVINO model](https://huggingface.co/OpenVINO/LCM_Dreamshaper_v7-int8-ov) and [LCM DreamShaper model card and terms](https://huggingface.co/SimianLuo/LCM_Dreamshaper_v7) before enabling it for your deployment. Run these commands from the repository root on the operator PC.

```powershell
npm ci --prefix ai-worker/generator
node ai-worker/generator/setup.mjs
```

Setup downloads approximately 1 GB once, verifies the pinned model files, tests CPU compilation and writes the local switch `.sites-runtime/photo-model/enabled`. Restart the worker when upgrading its code. After loading, the generator signals readiness through `/api/config` as `photoGeneration: true`. Delete only the switch file to stop taking new jobs. Restart to release memory. Readiness expires after four minutes without an update.

The server accepts only item presets from verified accounts. It allows one active job per user and four in total, with six requests per user and 60 globally over a rolling 24 hours. Jobs time out after ten minutes. Unfinished preview jobs are excluded from backups. Generated WebP files follow the ordinary media lifecycle. Never commit model weights, generated files or worker settings.

After a local build, run `node tests/generated-browser.mjs --real` for an isolated CPU test with a local database. Standard browser tests use a fixed WebP fixture and do not load weights. Review output manually for quality, including unexpected people or text. Generated objects are approximations and must be reviewed before publication.
