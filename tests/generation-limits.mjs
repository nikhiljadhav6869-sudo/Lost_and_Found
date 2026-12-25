import {isolate} from './environment.mjs';
import assert from 'node:assert/strict';
import {generatedRoute,processGeneratedPreview,generatorOnline} from '../lib/generated-jobs.ts';
import {maintain} from '../lib/maintenance.ts';
import {shapes} from '../lib/illustration.ts';
import {productPrompt} from '../lib/generated-reference.ts';
isolate('generation-limits');
const {DB,BUCKET}=await import('../local/storage.mjs');
const input={version:1,shape:'Backpack',base:'Navy',accent:'White',finish:'Two stripes',profile:'Regular',material:'Canvas',detail:'Front pocket'};
for(const shape of shapes)if(shape!=='Card')assert.match(productPrompt({...input,shape}),/^[a-z ,.-]+$/i);
const now=Date.now();
await DB.prepare("INSERT INTO operations(id,kind,status,created) VALUES(?,'generator','ok',?)").bind(crypto.randomUUID(),now).run();
assert.equal(await generatorOnline(DB,now+241000),false);
for(let i=0;i<11;i++)await DB.prepare("INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt) VALUES(?,?,?,1,?,?)").bind('u'+i,'Test',i+'@example.test',now,now).run();
const post=i=>generatedRoute(DB,['generated-previews'],'POST',input,'u'+i);
const fail=async()=>{throw Error('deliberate failure')};
const run=()=>processGeneratedPreview(DB,BUCKET,fail);
for(let i=0;i<4;i++)await post(i);
await assert.rejects(post(4),{status:429});
for(let i=0;i<4;i++)await run();
for(let i=0;i<10;i++){
  for(let j=i<4?1:0;j<6;j++){await post(i);await run();}
  await assert.rejects(post(i),{status:429});
}
await assert.rejects(post(10),{status:429});
assert.equal(await DB.prepare("SELECT count(*) AS n FROM generated_previews WHERE state='failed' AND spec=''").first('n'),60);
await maintain(DB,BUCKET,{apply:true,time:Date.now()+86400001});
assert.equal(await DB.prepare('SELECT count(*) AS n FROM generated_previews').first('n'),0);
console.log('PASS offline expiry, all supported prompts, four concurrent jobs, six per user, 60 total, failure privacy and cleanup');
