import './load-env.mjs';
import path from 'node:path';
import { build } from 'esbuild';
import { embed } from '../ai-worker/models.mjs';
import {suggestPhoto} from '../ai-worker/photo-suggestions.mjs';
import {processPushJobs} from '../local/push.mjs';
import {runWorker} from './worker-loop.mjs';
await build({ entryPoints:['lib/ai-jobs.ts'], outfile:'.sites-runtime/ai-jobs.mjs', bundle:true, platform:'node', format:'esm', target:'node24', packages:'external', alias:{'cloudflare:workers':path.resolve('local/storage.mjs')} });
const {processEmbeddingJobs,processSearchJobs,processPhotoSuggestions,workerHeartbeat} = await import('../.sites-runtime/ai-jobs.mjs');
const watching = process.argv.includes('--watch');
function checked(queue){if(watching)console.log(JSON.stringify({event:'queue_checked',queue}));}
let stopping = false;
process.on('SIGTERM',()=>{stopping=true;}); process.on('SIGINT',()=>{stopping=true;});
await runWorker({
  watching, stopped:()=>stopping, heartbeat:workerHeartbeat,
  log:event=>console.log(JSON.stringify(event)),
  async batch() {
    // Give interactive searches a turn before processing the report backlog.
    const searches=await processSearchJobs(embed,5);
    checked('search');
    const photos=await processPhotoSuggestions(suggestPhoto,5);
    checked('photo');
    const reports=await processEmbeddingJobs(embed,10);
    checked('report');
    const notifications=await processPushJobs(30);
    checked('push');
    return {photos,reports,searches,notifications};
  }
});
