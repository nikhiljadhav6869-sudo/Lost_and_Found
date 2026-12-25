# Generate item references while the laptop is off

The Render web process can send a preset product prompt directly to [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/). The user needs only the existing app. No separate Worker deployment, domain, GPU or scheduled job is needed.

## Free setup

1. Use a dedicated Cloudflare account on **Workers Free**. Check the [daily allocation](https://developers.cloudflare.com/workers-ai/platform/pricing/) and the model terms. Do not enable Workers Paid, automatic purchases or paid credits. A free account stops serving requests at its daily limit. A paid account can incur charges. The app cannot inspect or enforce the plan.
2. Follow the [Workers AI REST setup](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) to get the account ID and generate a token scoped only to this account with Workers AI Read and Edit. Avoid global keys. Never paste a token into chat or source control.
3. In the Render web service, open **Environment → Edit**. Add `CF_AI_ACCOUNT_ID`, `CF_AI_TOKEN` and `CF_AI_FREE_ONLY=true` as private environment variables. The last setting records the operator’s confirmation of the free plan. Save and deploy. Remove the switch to disable cloud requests.
4. Check `/api/config` for `cloudPhotoConfigured: true`. This checks configuration only. On Render the first configured startup also tests one fixed backpack prompt with the cloud model. It verifies the watermarked WebP in memory and discards the image. The database retains one status marker in the limits table to prevent repeat costs on startup. A value of `verified` for `cloudPhotoSetupCheck` confirms this initial check succeeded. It does not indicate remaining quota or current availability. To verify actual service, stop the Windows generation worker, then sign in and request a realistic preview for a lost backpack. Check the AI label. There is no need to publish. Restart the Windows worker for other AI tasks.

## Operation and verification

Cloudflare receives only a fixed English product prompt built from selected features, plus a step count. Render validates the response, strips metadata and adds a visible reference label. The private storage and report rules also apply to cloud images. Each request uses four steps. Limits are six attempts per account and 60 total in a rolling day, with at most four active jobs. Provider limits are shared across the Cloudflare account and may change.

The cloud consumer wakes on submission and server startup. It shares an atomic database claim with Windows, so each preview is processed by one worker. Provider errors, including quota exhaustion, do not trigger paid retries. Use the instant illustration if generation is unavailable. In-flight jobs interrupted by a restart expire after ten minutes.

Run `npm run build:local` then `node tests/cloud-photos.mjs`. The isolated test simulates Cloudflare and checks generation without a Windows heartbeat, access control, usage limits and error handling. No real credentials or billable calls are used.
