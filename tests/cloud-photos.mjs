import assert from 'node:assert/strict';
import sharp from 'sharp';
import {randomBytes} from 'node:crypto';
import {isolate} from './environment.mjs';
import {cloudRenderer,cloudQueue,verifyCloudOnce} from '../local/cloud-photos.mjs';
import {processGeneratedPreview} from '../lib/generated-jobs.ts';
import {productPrompt} from '../lib/generated-reference.ts';

isolate('cloud-photos');
const origin='http://127.0.0.1:3037';
const settings={CF_AI_ACCOUNT_ID:'a'.repeat(32),CF_AI_TOKEN:'fake-token',CF_AI_FREE_ONLY:'true'};
assert.equal(cloudRenderer({...settings,CF_AI_FREE_ONLY:'false'}),null);
assert.equal(cloudRenderer({...settings,CF_AI_ACCOUNT_ID:'incorrect'}),null);
assert.equal(cloudRenderer({...settings,CF_AI_TOKEN:''}),null);
assert.equal(cloudQueue(null,null,null),null);
Object.assign(process.env,settings,{PORT:'3037',HOST:'127.0.0.1',APP_ORIGIN:origin});
const input={version:1,shape:'Backpack',base:'Navy',accent:'White',finish:'Two stripes',profile:'Regular',material:'Canvas',detail:'Front pocket'};
const fixture=await sharp({create:{width:1024,height:1024,channels:3,background:'#223965'}}).jpeg().toBuffer();
const calls=[];
const original=globalThis.fetch;
let release;
const pause=new Promise(resolve=>{release=resolve;});
globalThis.fetch=async (url,options)=>{
    if(String(url).startsWith(origin+'/'))return original(url,options);
    calls.push({url,options});
    if(calls.length===1){
        await pause;
        return Response.json({success:true,result:{image:fixture.toString('base64')}});
    }
    return Response.json({success:false,errors:[{message:'private provider details'}]},{status:429});
};
const {server}=await import('../dist/local-server.mjs');
const {DB,BUCKET}=await import('../local/storage.mjs');
const path='/api/generated-previews';
let cookie='';
async function call(p,body,status=200){
    const r=await original(origin+p,{method:body?'POST':'GET',headers:{origin,cookie,'content-type':'application/json'},body:body?JSON.stringify(body):undefined});
    assert.equal(r.status,status,p);
    if(p.includes('sign-up'))cookie=r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
    return r.json();
}
async function until(fn){
    for(let i=0;i<150;i++){
        if(await fn())return;
        await new Promise(resolve=>setTimeout(resolve,100));
    }
    assert.fail('Cloud queue did not finish');
}
try{
    assert.equal((await call('/api/config')).cloudPhotoConfigured,true);
    assert.equal((await call('/api/config')).photoGeneration,true);
    await call('/api/auth/sign-up/email',{name:'Owner',email:'owner@example.test',password:randomBytes(24).toString('hex')});
    await call(path,input,403);
    await DB.prepare('UPDATE user SET emailVerified=1').run();
    await call(path,{...input,description:'private'},400);
    assert.equal(calls.length,0);
    const {id}=await call(path,input);
    await until(()=>calls.length>0);
    assert.equal(calls[0].url,'https://api.cloudflare.com/client/v4/accounts/'+settings.CF_AI_ACCOUNT_ID+'/ai/run/@cf/black-forest-labs/flux-1-schnell');
    const options=calls[0].options;
    assert.equal(options.headers.Authorization,'Bearer fake-token');
    assert.deepEqual(JSON.parse(options.body),{prompt:productPrompt(input),steps:4});
    assert.equal(options.redirect,'error');
    assert.equal(await processGeneratedPreview(DB,BUCKET,async()=>fixture),0);
    await call(path,input,429);
    release();
    const state=id=>call(path+'/'+id);
    await until(async()=>(await state(id)).state==='ready');
    const {image}=await state(id);
    const r=await original(origin+image,{headers:{cookie}});
    assert.equal(r.status,200);
    const {format,width,height}=await sharp(Buffer.from(await r.arrayBuffer())).metadata();
    assert.deepEqual([format,width,height],['webp',512,552]);
    assert.equal((await original(origin+image)).status,404);
    const second=await call(path,input);
    await until(async()=>(await state(second.id)).state==='failed');
    assert.deepEqual(await state(second.id),{state:'failed',image:null});
    assert.equal(calls.length,2);
    assert.equal(await DB.prepare("SELECT count(*) AS n FROM generated_previews WHERE spec!=''").first('n'),0);
    assert.equal(await DB.prepare("SELECT count(*) AS n FROM operations WHERE kind='generator'").first('n'),0);
    assert.equal(await verifyCloudOnce(DB,null),'disabled');
    const before=await DB.prepare('SELECT count(*) AS n FROM uploads').first('n');
    let tests=0;
    const sample=cloudRenderer(settings,async(url,options)=>{
        tests++;
        assert.deepEqual(JSON.parse(options.body),{prompt:productPrompt(input),steps:4});
        return Response.json({success:true,result:{image:fixture.toString('base64')}});
    });
    assert.equal(await verifyCloudOnce(DB,sample),'verified');
    assert.equal(await verifyCloudOnce(DB,sample),'verified');
    assert.equal(tests,1);
    assert.equal(await DB.prepare('SELECT count(*) AS n FROM uploads').first('n'),before);
    console.log('PASS one-time cloud check, no generated media retained or repeat calls');
    console.log('PASS Render queue without laptop heartbeat, simulated FLUX response, privacy, reference label and quota handling');
}finally{
    release();
    globalThis.fetch=original;
    await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
}
