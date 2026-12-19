import {isolate} from './environment.mjs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {randomBytes} from 'node:crypto';
import path from 'node:path';
isolate('recovery');
await build({entryPoints:['tests/entry.ts'],outfile:'.sites-runtime/recovery-entry.mjs',bundle:true,platform:'node',format:'esm',target:'node24',packages:'external',alias:{'cloudflare:workers':path.resolve('local/storage.mjs')}});
const {api,auth,env,multimodal,MODEL_VERSION}=await import('../.sites-runtime/recovery-entry.mjs');
const origin='http://127.0.0.1:3000';
function client(){
    let cookie='';
    return async (endpoint,body,expected=200,method=body?'POST':'GET')=>{
        const res=await (endpoint.startsWith('auth/')?auth:api)[method](new Request(origin+'/api/'+endpoint,{
            method,headers:{cookie,origin,'content-type':'application/json'},body:body?JSON.stringify(body):undefined
        }));
        for(const c of res.headers.getSetCookie())if(c.startsWith('better-auth.session_token='))cookie=c.split(';')[0];
        const result=await res.json();
        assert.equal(res.status,expected,endpoint+' '+JSON.stringify(result));
        return result;
    };
}
const owner=client(),finder=client(),other=client(),guest=client();
for(const [call,name] of [[owner,'Owner'],[finder,'Finder'],[other,'Other']]){
    await call('auth/sign-up/email',{email:name+'@recovery.test',name,password:randomBytes(18).toString('hex')});
}
const uid=(await owner('me')).user.id, fid=(await finder('me')).user.id;
const base={type:'lost',title:'Green backpack',description:'Backpack with side straps',date:'2026-10-02',location:'Library',category:'Bags',colour:'Green',brand:'',images:[],privateDetails:'SECRET POCKET'};
const lost=await owner('reports',base);
const initial=await owner('recovery',{reportId:lost.id});
assert.equal(initial.action,'clarify');
assert.equal(initial.missing,'brand');
const narrowed=await owner('recovery',{reportId:lost.id,clues:{brand:'Canvas'}});
assert.equal(narrowed.missing,'photo');
assert.equal((await owner('reports/'+lost.id)).report.brand,'');
assert.ok(!JSON.stringify(narrowed).includes('Canvas'));
await owner('recovery',{reportId:lost.id,clues:{owner:fid}},400);
await finder('recovery',{reportId:lost.id},404);
await guest('recovery',{reportId:lost.id},401);
const report=await finder('reports',{...base,type:'found'});
const copied=await other('claims',{reportId:report.id,evidence:'GREEN backpack, with side straps!'});
const check=async id=>(await finder('claims/'+id)).claim;
assert.deepEqual((await check(copied.id)).reviewFlags,['publicOnly']);
assert.ok(!('reviewFlags' in (await other('claims/'+copied.id)).claim));
await owner('claims/'+copied.id,undefined,403);
await other('claims/'+copied.id,{action:'withdraw'});
assert.ok(!('reviewFlags' in await check(copied.id)));
const risky=await other('claims',{reportId:report.id,evidence:'Please share your OTP before we meet.'});
assert.deepEqual((await check(risky.id)).reviewFlags,['sensitiveRequest']);
assert.equal((await check(risky.id)).status,'Pending');
await other('claims/'+risky.id,{action:'withdraw'});
console.log('PASS private reviewer warnings, claimant exclusion and human control');
const lead=await owner('recovery',{reportId:lost.id});
assert.equal(lead.action,'compare');
assert.equal(lead.items[0].report.id,report.id);
assert.ok(!JSON.stringify(lead).includes('SECRET'));
await owner('match-feedback',{reportId:lost.id,otherId:report.id,relevant:false});
assert.equal((await owner('recovery',{reportId:lost.id})).items.length,0);
await owner('match-feedback',{reportId:lost.id,otherId:report.id,relevant:true});
assert.ok((await owner('recovery',{reportId:lost.id})).items[0].preferred);
console.log('PASS guided search, private evidence exclusion, owner access and feedback');

const tags='personal-tags', notify=tags+'/notify';
await guest(tags,undefined,401);
const tag=await owner(tags,{label:'Private label'});
assert.equal((await owner(tags)).tags[0].token,tag.token);
assert.equal((await other(tags)).tags.length,0);
await other(tags+'/'+tag.id,undefined,404,'DELETE');
const send={token:tag.token,reportId:report.id};
await guest(notify,send,401);
await other(notify,send,409);
await owner(notify,{...send,reportId:lost.id},409);
await owner('blocks',{userId:fid});
await finder(notify,send,409);
assert.equal((await owner('recovery',{reportId:lost.id})).items.length,0);
await owner('blocks',{userId:fid,remove:true});
assert.deepEqual(await finder(notify,send),{ok:true});
await finder(notify,send,409);
const alerts=async()=> (await owner('dashboard')).notifications.filter(n=>n.body.includes('QR tag'));
assert.equal((await alerts()).length,1);
assert.equal((await alerts())[0].link,'/?report='+report.id);
assert.ok(!JSON.stringify(await finder('dashboard')).includes(tag.token));
const {backupData,restoreBackup}=await import('../local/backup.mjs');
const {DatabaseSync}=await import('node:sqlite');
const secret=randomBytes(32).toString('hex');
const archive=await backupData(env.DB,env.BUCKET,secret);
const target=path.join(process.env.DATA_DIR,'tag-restore');
restoreBackup(archive,secret,target);
const restored=new DatabaseSync(path.join(target,'lost-found.sqlite'),{readOnly:true});
try{
    const row=restored.prepare(`SELECT t.label,c.reportId,n.userId,n.link FROM personal_tags t
        JOIN tag_contacts c ON c.tagId=t.id JOIN notifications n ON n.id=c.notificationId
        WHERE t.token=?`).get(tag.token);
    assert.deepEqual({...row},{label:tag.label,reportId:report.id,userId:uid,link:'/?report='+report.id});
}finally{restored.close();}
console.log('PASS encrypted restore preserves the tag, report link and owner notification');
await owner(tags+'/'+tag.id,undefined,200,'DELETE');
await finder(notify,send,409);
assert.equal((await alerts()).length,0);
const second=await owner(tags,{label:'Keys'});
await finder(notify,{...send,token:second.token});
const claim=await owner('claims',{reportId:report.id,evidence:'The inside pocket has a private blue marking.'});
const review=await finder('recovery',{reportId:report.id});
assert.equal(review.action,'review');
assert.equal(review.claimId,claim.id);
assert.ok(!JSON.stringify(review).includes('blue marking'));
await finder('reports/'+report.id,undefined,200,'DELETE');
assert.equal((await alerts()).length,0);
assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM tag_contacts').first()).n,0);
console.log('PASS scan access, owner privacy, blocks, replay, revocation and report removal');

const vec=x=>JSON.stringify([x,Math.sqrt(1-x*x)]);
const a={...base,id:uid,status:'Open',title:'Rucksack',description:'',colour:'',category:'Other'};
const b={...a,id:fid,type:'found',title:'Backpack'};
const va={model:MODEL_VERSION,textVector:vec(1),imageVector:vec(1)};
const vb={...va,textVector:vec(.64),imageVector:vec(.96)};
const adaptive=multimodal(a,b,va,vb);
assert.ok(adaptive.score>75);
assert.equal(multimodal({...a,referenceImage:true},b,va,vb).method,'semantic-and-details');
assert.equal(multimodal(a,{...b,referenceImage:1},va,vb).method,'semantic-and-details');
assert.ok(multimodal(a,b,va,vb,{details:0.4,text:0.35,image:0.25}).score<=75);
for(const delta of [{referenceImage:1},{date:'2026-10-01'},{location:'Cafeteria'},{category:'Bags'}]){
    assert.ok(multimodal(a,{...b,...delta},va,vb).score<=75);
}
assert.ok(multimodal({...a,brand:'A'},{...b,brand:'B'},va,vb).score<=75);
assert.ok(multimodal(a,b,va,{...vb,imageVector:vec(.9)}).score<=75);
assert.equal(multimodal({...a,location:'Near 18.520, 73.857'},{...b,location:'Near 18.523, 73.857'},va,vb).score,0);
console.log('PASS adaptive photo match with text, brand, date, location and reference-image guards');
