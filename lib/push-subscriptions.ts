import {z} from 'zod';
import {env} from 'cloudflare:workers';
type Device = {endpoint:string;keys:{p256dh:string;auth:string}};
type TestTransport = {sendTestPush?:(device:Device)=>Promise<'accepted'|'expired'|'unavailable'>};
export function permittedPushEndpoint(value:string){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&((u.hostname==='fcm.googleapis.com'&&u.pathname.startsWith('/fcm/send/'))||(u.hostname==='updates.push.services.mozilla.com'&&u.pathname.startsWith('/wpush/'))||u.hostname==='web.push.apple.com');}catch{return false;}}
export async function pushRoute(db:D1Database,path:string[],method:string,b:Record<string,any>,userId:string,publicKey?:string){
 if(path[0]!=='push')return null;
 if(method==='GET')return {configured:!!publicKey,publicKey:publicKey||null,subscriptions:(await db.prepare('SELECT id FROM push_subscriptions WHERE userId=?').bind(userId).all()).results.length};
 if(method==='POST'){
  if(b.action==='test'||b.action==='status'){
   const endpoint=z.string().max(3000).refine(permittedPushEndpoint).parse(b.endpoint);
   const row=await db.prepare('SELECT id,p256dh,auth FROM push_subscriptions WHERE userId=? AND endpoint=?')
    .bind(userId,endpoint).first<{id:string;p256dh:string;auth:string}>();
   if(b.action==='status')return {enabled:!!row};
   if(!row)return {result:'expired'};
   const transport=(env as unknown as TestTransport).sendTestPush;
   if(!publicKey||!transport)return {result:'unavailable'};
   const minute=Math.floor(Date.now()/60000);
   const counter=await db.prepare('INSERT INTO limits(key,count) VALUES(?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count')
    .bind('test-push:'+userId+':'+minute).first<{count:number}>();
   if(!counter||counter.count>2)throw Object.assign(Error('Please wait a minute before testing again.'),{status:429});
   const result=await transport({endpoint,keys:{p256dh:row.p256dh,auth:row.auth}});
   if(result==='expired')await db.prepare('DELETE FROM push_subscriptions WHERE id=? AND userId=? AND auth=?').bind(row.id,userId,row.auth).run();
   return {result};
  }
  if(b.action==='disable'){const endpoint=z.string().max(3000).parse(b.endpoint);await db.prepare('DELETE FROM push_subscriptions WHERE userId=? AND endpoint=?').bind(userId,endpoint).run();return {ok:true};}
  if(!publicKey)throw Object.assign(Error('Background notifications are not configured. In-app updates remain available.'),{status:503});
  const input=z.object({endpoint:z.string().max(3000).refine(permittedPushEndpoint),keys:z.object({p256dh:z.string().regex(/^[A-Za-z0-9_-]{87}$/),auth:z.string().regex(/^[A-Za-z0-9_-]{22}$/)})}).parse(b.subscription);
  const count=await db.prepare('SELECT count(*) AS n FROM push_subscriptions WHERE userId=?').bind(userId).first<{n:number}>();if((count?.n||0)>=5&&!await db.prepare('SELECT 1 FROM push_subscriptions WHERE userId=? AND endpoint=?').bind(userId,input.endpoint).first())throw Object.assign(Error('Disable an old device before adding another.'),{status:400});
  await db.prepare('INSERT INTO push_subscriptions(id,userId,endpoint,p256dh,auth,created) VALUES(?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET userId=excluded.userId,p256dh=excluded.p256dh,auth=excluded.auth,created=excluded.created').bind(crypto.randomUUID(),userId,input.endpoint,input.keys.p256dh,input.keys.auth,Date.now()).run();return {ok:true};
 }
 throw Object.assign(Error('Push action unavailable.'),{status:404});
}
