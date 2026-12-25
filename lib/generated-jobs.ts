import {z} from 'zod';
import {spec,productPrompt} from './generated-reference.ts';
import {cleanImage} from './images.ts';

const minute=60000;
type Job={id:string;userId:string;state:string;image:string|null;spec:string;expires:number};
function reject(message:string,status:number):never{throw Object.assign(Error(message),{status});}
export async function generatorOnline(db:D1Database,now=Date.now()){
    return !!await db.prepare("SELECT 1 FROM operations WHERE kind='generator' AND status='ok' AND created BETWEEN ? AND ? LIMIT 1").bind(now-4*minute,now).first();
}
export async function generatedRoute(db:D1Database,path:string[],method:string,input:unknown,userId:string,wakeCloud?:(()=>Promise<void>)|null){
    const now=Date.now();
    if(method==='GET'&&path.length===2){
        const id=z.string().uuid().parse(path[1]);
        const job=await db.prepare('SELECT state,image,expires FROM generated_previews WHERE userId=? AND id=? AND created>?').bind(userId,id,now-86400000).first<Job>();
        if(!job)reject('Preview unavailable. Please generate again.',404);
        return {state:job.state==='ready'?'ready':job.expires<=now?'failed':job.state,
            image:job.state==='ready'?job.image:null};
    }
    if(method!=='POST'||path.length!==1)reject('Unknown action.',404);
    const data=spec.parse(input);
    if(data.shape==='Card')reject('Use the illustration option for cards.',400);
    if(!wakeCloud&&!await generatorOnline(db,now))reject('Photo generator is offline. Try the instant illustration instead.',409);
    const id=crypto.randomUUID();
    // Enforce per-user and global queue bounds in the same write.
    const inserted=await db.prepare(`INSERT INTO generated_previews(id,userId,spec,expires,created)
        SELECT ?,?,?,?,?
        WHERE (SELECT count(*) FROM generated_previews WHERE userId=? AND created>?)<6
          AND NOT EXISTS(SELECT 1 FROM generated_previews WHERE userId=? AND state IN ('pending','running') AND expires>?)
          AND (SELECT count(*) FROM generated_previews WHERE state IN ('pending','running') AND expires>?)<4
          AND (SELECT count(*) FROM generated_previews WHERE created>?)<60 RETURNING id`)
        .bind(id,userId,JSON.stringify(data),now+10*minute,now,userId,now-86400000,userId,now,now,now-86400000).first();
    if(!inserted)reject('Generation is busy or the daily limit was reached. Try the illustration instead.',429);
    void wakeCloud?.();
    return {id,state:'pending'};
}

export async function processGeneratedPreview(db:D1Database,bucket:R2Bucket,render:(prompt:string)=>Promise<Uint8Array>){
    const time=Date.now(),lease=crypto.randomUUID();
    const job=await db.prepare(`UPDATE generated_previews SET state='running',lease=?
        WHERE id=(SELECT id FROM generated_previews WHERE state='pending' AND expires>? ORDER BY created LIMIT 1)
        RETURNING *`).bind(lease,time).first<Job>();
    if(!job)return 0;
    const key='a1-'+crypto.randomUUID()+'.webp';
    try{
        const bytes=cleanImage(await render(productPrompt(JSON.parse(job.spec))),'image/webp');
        if(Date.now()>=job.expires)throw Error('Preview expired');
        await bucket.put(key,bytes,{httpMetadata:{contentType:'image/webp'}});
        const done=Date.now();
        const [row]=await db.batch([
            db.prepare(`INSERT INTO uploads(id,owner,created) SELECT ?,userId,? FROM generated_previews
                WHERE id=? AND lease=? AND expires>? RETURNING id`).bind(key,done,job.id,lease,done),
            db.prepare(`UPDATE generated_previews SET state='ready',spec='',lease=NULL,image=?
                WHERE id=? AND lease=? AND expires>?`).bind('/api/media/'+key,job.id,lease,done)
        ]);
        if(!row.results.length){await bucket.delete(key);return 0;}
        return 1;
    }catch{
        await db.prepare("UPDATE generated_previews SET state='failed',lease=NULL,spec='' WHERE id=? AND lease=?").bind(job.id,lease).run();
        return 0;
    }
}
