// The job processors use leases. A retry checks the queues again, never replays
// an already claimed send or writes a heartbeat for an incomplete pass.
export async function runWorker({batch, heartbeat, watching, stopped, log,
    now = Date.now, sleep = ms => new Promise(resolve=>setTimeout(resolve,ms))}) {
  let lastHeartbeat = -Infinity;
  let failures = 0;
  while (!stopped()) {
    let result;
    try {
      result = await batch();
      if (now() - lastHeartbeat >= 300000) {
        await heartbeat();
        lastHeartbeat = now();
      }
      failures = 0;
    } catch {
      if (++failures >= 3) throw new Error('Worker could not complete a batch.');
      const delaySeconds = 5 * failures;
      log({event:'batch_retry',delaySeconds});
      await sleep(delaySeconds * 1000);
      continue;
    }
    log({event:'worker_batch',...result});
    if (!watching || stopped()) break;
    await sleep(result.generated || result.photos || result.reports || result.searches ? 5000 : 30000);
  }
}
