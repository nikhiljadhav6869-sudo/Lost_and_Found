import './load-env.mjs';
import path from 'node:path';
import fs from 'node:fs';
import {installed,directory} from '../ai-worker/generator/files.mjs';
import { build } from 'esbuild';
import { embed } from '../ai-worker/models.mjs';
import {suggestPhoto} from '../ai-worker/photo-suggestions.mjs';
import {processPushJobs} from '../local/push.mjs';
import {runWorker} from './worker-loop.mjs';
await build({ entryPoints:['lib/ai-jobs.ts'], outfile:'.sites-runtime/ai-jobs.mjs', bundle:true, platform:'node', format:'esm', target:'node24', packages:'external', alias:{'cloudflare:workers':path.resolve('local/storage.mjs')} });
const {nextPreview,processEmbeddingJobs,processSearchJobs,processPhotoSuggestions,workerHeartbeat} = await import('../.sites-runtime/ai-jobs.mjs');
const watching = process.argv.includes('--watch');
function checked(queue){if(watching)console.log(JSON.stringify({event:'queue_checked',queue}));}
let stopping = false;
let render,lastAnnouncement=0,loadAfter=0;
async function runGenerator(){
  if(!watching||!fs.existsSync(path.join(directory,'enabled'))||Date.now()<loadAfter)return 0;
  try{
    if(!render){
      if(!installed())return 0;
      const {prepare}=await import('../ai-worker/generator/model.mjs');
      render=await prepare();
    }
    const announce=Date.now()-lastAnnouncement>60000;
    const count=await nextPreview(render,announce);
    if(announce)lastAnnouncement=Date.now();
    return count;
  }catch{
    loadAfter=Date.now()+5*60000;
    console.error('Local generator unavailable. Matching remains active.');
    return 0;
  }
}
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
    const generated=await runGenerator();
    return {photos,reports,searches,notifications,generated};
  }
});
