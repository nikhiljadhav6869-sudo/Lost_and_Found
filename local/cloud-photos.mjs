import {productPrompt} from '../lib/generated-reference.ts';
import {cleanImage} from '../lib/images.ts';
import {boundedBody} from '../lib/body.ts';
import {processGeneratedPreview} from '../lib/generated-jobs.ts';

const model='@cf/black-forest-labs/flux-1-schnell';
const label=Buffer.from('<svg width="512" height="40" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="40" fill="#123c38"/><text x="256" y="27" text-anchor="middle" fill="white" font-family="sans-serif" font-size="16" font-weight="bold" letter-spacing="1">AI GENERATED - REFERENCE ONLY</text></svg>');

// Use only the operator's explicitly configured Workers Free account. Never
// forward raw form data, provider responses or credentials to the browser.
export function cloudRenderer(settings=process.env,send=fetch){
    const id=settings.CF_AI_ACCOUNT_ID?.trim(),token=settings.CF_AI_TOKEN?.trim();
    if(settings.CF_AI_FREE_ONLY!=='true'||!id||!/^[a-f0-9]{32}$/i.test(id)||!token||/\s/.test(token))return null;
    const url='https://api.cloudflare.com/client/v4/accounts/'+id+'/ai/run/'+model;
    return async prompt=>{
        const response=await send(url,{
            method:'POST',redirect:'error',signal:AbortSignal.timeout(90000),
            headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
            body:JSON.stringify({prompt,steps:4})
        });
        if(!response.ok){await response.body?.cancel();throw Error('Cloud generation unavailable');}
        const raw=await boundedBody(response,5*1024*1024);
        const data=JSON.parse(new TextDecoder().decode(raw));
        const image=data?.result?.image;
        if(!data?.success||typeof image!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(image))throw Error('Missing image');
        const bytes=Buffer.from(image,'base64');
        const magic=bytes.toString('hex',0,8);
        if(!magic.startsWith('ffd8ff')&&magic!=='89504e470d0a1a0a'&&
            !(magic.startsWith('52494646')&&bytes.toString('ascii',8,12)==='WEBP'))throw Error('Invalid image');
        const {default:sharp}=await import('sharp');
        const source=sharp(bytes,{limitInputPixels:2048*2048,failOn:'warning'});
        const {width,height,pages}=await source.metadata();
        if(!width||!height||width<256||height<256||pages>1)throw Error('Unexpected image size');
        return source.resize(512,512,{fit:'contain',background:'white'})
            .extend({bottom:40,background:'#123c38'}).composite([{input:label,gravity:'south'}])
            .webp({quality:91}).toBuffer();
    };
}

// A deployment check uses the cloud renderer directly, with no worker, user,
// media upload or public trigger. One atomic reservation per database and model.
// Retain only the outcome, even across restarts. Do not retry failed calls on boot.
const checkKey='cloud-photo-schnell-v1';
export async function verifyCloudOnce(db,render){
    if(!render)return 'disabled';
    const claim=await db.prepare('INSERT OR IGNORE INTO limits(key,count) VALUES(?,0) RETURNING key').bind(checkKey).first();
    if(!claim){
        const previous=await db.prepare('SELECT count FROM limits WHERE key=?').bind(checkKey).first();
        return previous?.count===1?'verified':previous?.count===0?'pending':'failed';
    }
    let ok=false;
    try{
        const prompt=productPrompt({version:1,shape:'Backpack',base:'Navy',accent:'White',
            finish:'Two stripes',profile:'Regular',material:'Canvas',detail:'Front pocket'});
        const bytes=cleanImage(await render(prompt),'image/webp');
        const {default:sharp}=await import('sharp');
        const {width,height,format}=await sharp(bytes).metadata();
        ok=width===512&&height===552&&format==='webp';
    }catch{
        // Keep provider errors, tokens and response bodies out of logs.
    }
    await db.prepare('UPDATE limits SET count=? WHERE key=?').bind(ok?1:-1,checkKey).run();
    return ok?'verified':'failed';
}

// The same atomic lease is used by the Windows worker. Only wake Render's
// consumer after a submission or restart. Serial decoding limits memory use.
export function cloudQueue(db,bucket,render){
    if(!render)return null;
    let active=null;
    let requested=false;
    async function drain(){
        do{
            requested=false;
            for(let i=0;i<4;i++){
                const result=await processGeneratedPreview(db,bucket,render);
                if(!result){
                    const pending=await db.prepare("SELECT 1 FROM generated_previews WHERE state='pending' AND expires>? LIMIT 1").bind(Date.now()).first();
                    if(!pending)break;
                }
            }
        }while(requested);
    }
    return function wake(){
        requested=true;
        if(!active)active=drain().catch(()=>console.error('Cloud preview queue unavailable')).finally(()=>{
            active=null;
            if(requested)wake();
        });
        return active;
    };
}
