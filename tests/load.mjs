// Run against this process's temporary SQLite database and loopback listener only.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {monitorEventLoopDelay} from 'node:perf_hooks';
import fs from 'node:fs';
import {isolate} from './environment.mjs';
isolate('load');
Object.assign(process.env,{PORT:'0',HOST:'127.0.0.1',APP_ORIGIN:'http://127.0.0.1',SEED_DEMO:'true'});
const start=performance.now();
const {server}=await import('../dist/local-server.mjs');
if(!server.listening)await once(server,'listening');
const address=server.address();
assert.equal(address.address,'127.0.0.1');
const url='http://127.0.0.1:'+address.port;
const delay=monitorEventLoopDelay({resolution:10});
const results={startupMs:Math.round(performance.now()-start),rounds:[]};
const routes=['/health','/','/api/config','/api/reports?demo=1','/api/reports?demo=1&q=bag','/api/me'];
async function check(route){
 const response=await fetch(url+route,{redirect:'error',signal:AbortSignal.timeout(10000)});
 assert.equal(response.status,200);
 assert.ok(!response.headers.has('set-cookie'));
 if(route==='/')assert.match(await response.text(),/id="root"/);
 else{
  const data=await response.json();
  if(route==='/health')assert.equal(data.ok,true);
  if(route.startsWith('/api/reports'))assert.ok(Array.isArray(data.items));
  if(route==='/api/me')assert.equal(data.user,null);
  if(route==='/api/config')assert.equal(typeof data.intelligence,'boolean');
 }
}
try{
 for(const route of routes)await check(route);
 delay.enable();
 for(const parallel of [1,8,24]){
  const times=[],failures={};
  const before=performance.now();
  await Promise.all(Array.from({length:parallel},async(_,worker)=>{
   for(let i=0;i<12;i++){
    const route=routes[(i+worker)%routes.length],t=performance.now();
    try{await check(route);}catch{failures[route]=(failures[route]||0)+1;}
    times.push(performance.now()-t);
   }
  }));
  const seconds=(performance.now()-before)/1000;
  times.sort((a,b)=>a-b);
  const percentile=p=>Math.ceil(times[Math.ceil(times.length*p)-1]);
  results.rounds.push({parallel,requests:times.length,failures,p50ms:percentile(.50),p95ms:percentile(.95),p99ms:percentile(.99),requestsPerSecond:Math.round(times.length/seconds)});
 }
 results.eventLoopP95ms=Math.ceil(delay.percentile(95)/1e6);
 results.peakRssKiB=process.resourceUsage().maxRSS;
 fs.writeFileSync('.sites-runtime/load-results.json',JSON.stringify(results,null,2));
 console.log(JSON.stringify(results));
 assert.ok(results.rounds.every(r=>Object.keys(r.failures).length===0),'Unexpected responses under local load');
}finally{
 delay.disable();
 server.close();
 server.closeAllConnections();
}
