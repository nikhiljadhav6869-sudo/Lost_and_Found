import assert from 'node:assert/strict';
import {runWorker} from '../scripts/worker-loop.mjs';

const delays=[],events=[];
let calls=0, beats=0, time=0;
const options={
  watching:false, stopped:()=>false,
  async batch(){if (++calls<3) throw Error('private details');return {reports:1};},
  async heartbeat(){beats++;}, log:event=>events.push(event),
  now:()=>time, sleep:async ms=>{delays.push(ms);time+=ms;}
};
await runWorker(options);
assert.deepEqual(delays,[5000,10000]);
assert.equal(beats,1);
assert.equal(events.at(-1).reports,1);
assert.ok(!JSON.stringify(events).includes('private details'));
await assert.rejects(runWorker({...options,batch:async()=>{throw Error('private details');}}),/^Error: Worker could not complete a batch\.$/);
assert.equal(beats,1);
calls=0;
await runWorker({...options,watching:true,stopped:()=>calls>=12,batch:async()=>{calls++;return {reports:0};}});
assert.equal(beats,3);
console.log('PASS worker recovery, bounded failures and successful heartbeat cadence');
