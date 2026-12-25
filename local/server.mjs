import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {Readable} from 'node:stream';
import {clientIp} from './client-ip.mjs';
import {drainAuthEmails} from '../lib/auth-email.ts';
import {processPushJobs} from './push.mjs';
import {env} from './storage.mjs';
import {cloudQueue,cloudRenderer,verifyCloudOnce} from './cloud-photos.mjs';
import * as api from '../app/api/[...path]/route.ts';
import * as auth from '../app/api/auth/[...all]/route.ts';
// Install only in the web process. Background matching and backup jobs never call the provider.
const cloud=cloudRenderer();
env.wakePhotoQueue=cloudQueue(env.DB,env.BUCKET,cloud);
if(cloud && process.env.RENDER==='true' && process.env.STORAGE_MODE==='remote'){
  env.cloudPhotoCheck='pending';
  verifyCloudOnce(env.DB,cloud).then(status=>{env.cloudPhotoCheck=status;})
    .catch(()=>{env.cloudPhotoCheck='unavailable';});
}
env.wakePhotoQueue?.();
const port=Number(process.env.PORT||3000),host=process.env.HOST||'127.0.0.1';
const publicOrigin=new URL(process.env.APP_ORIGIN||`http://${host}:${port}`).origin;
const root=path.resolve('dist/local');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.webmanifest':'application/manifest+json; charset=utf-8'};
export const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Frame-Options','SAMEORIGIN');
 res.setHeader('Content-Security-Policy',"frame-ancestors 'self'; base-uri 'self'; object-src 'none'; script-src 'self'; form-action 'self'; connect-src 'self'");
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 try{
  const url=new URL(req.url,publicOrigin);
  // Only the dedicated OCR worker needs to compile WebAssembly.
  if(url.pathname==='/photo-check/worker.js')res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'");
  if(url.origin!==new URL(publicOrigin).origin){res.writeHead(400);res.end('Invalid request origin');return;}
  if(url.pathname==='/healthz'||url.pathname==='/health'){
   res.setHeader('Cache-Control','no-store');
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;}
   res.writeHead(200,{'Content-Type':'application/json'});
   res.end(req.method==='HEAD'?undefined:'{"ok":true}');return;
  }
  if(url.pathname==='/download/android'||url.pathname==='/downloads/Lost-and-Found.apk'){
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
   const apk=path.join(root,'downloads','Lost-and-Found.apk');
   if(!fs.existsSync(apk)){res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','Retry-After':'60'});res.end(req.method==='HEAD'?undefined:'The Android download is temporarily unavailable. Please try again shortly.');return;}
   res.writeHead(200,{'Content-Type':'application/vnd.android.package-archive','Content-Disposition':'attachment; filename="Lost-and-Found.apk"','Content-Length':fs.statSync(apk).size,'Cache-Control':'public, max-age=3600'});
   if(req.method==='HEAD')res.end();else fs.createReadStream(apk).on('error',()=>res.destroy()).pipe(res);
   return;
  }
  if(url.pathname==='/.well-known/assetlinks.json'){
   const association=path.join(root,'.well-known','assetlinks.json');
   if(!fs.existsSync(association)){res.writeHead(404);res.end();return;}
   res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
   fs.createReadStream(association).pipe(res);return;
  }
  if(url.pathname.startsWith('/api/')){
   res.setHeader('Cache-Control','no-store');
   const handler=(url.pathname.startsWith('/api/auth/')?auth:api)[req.method];
   if(!handler){res.writeHead(405);res.end();return;}
   const headers=new Headers();for(const [k,v] of Object.entries(req.headers)){if(v&&k!=='cf-connecting-ip')headers.set(k,Array.isArray(v)?v.join(','):v);}headers.set('cf-connecting-ip',clientIp(req));
   const request=new Request(url,{method:req.method,headers,...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})});
   const response=await handler(request);res.statusCode=response.status;response.headers.forEach((v,k)=>{if(k!=='set-cookie')res.setHeader(k,v);});const cookies=response.headers.getSetCookie();if(cookies.length)res.setHeader('Set-Cookie',cookies);
   res.setHeader('X-Frame-Options','SAMEORIGIN');res.setHeader('Referrer-Policy','no-referrer');if(response.body)Readable.fromWeb(response.body).pipe(res);else res.end();return;
  }
  let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403);res.end();return;}
  if(!fs.existsSync(file)||fs.statSync(file).isDirectory()){
   if(url.pathname==='/sw.js'||url.pathname==='/manifest.webmanifest'||url.pathname==='/offline.html'||url.pathname.startsWith('/icons/')){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Not found');return;}
   file=path.join(root,'index.html');
  }
  const headers={'Content-Type':mime[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
  if(url.pathname==='/sw.js'||url.pathname==='/manifest.webmanifest'||path.extname(file)==='.html')headers['Cache-Control']='no-cache';
  if(url.pathname.startsWith('/assets/')&&file!==path.join(root,'index.html'))headers['Cache-Control']='public, max-age=31536000, immutable';
  if(file.startsWith(path.join(root,'assets')+path.sep)&&/\.(js|css)$/.test(file)&&fs.existsSync(file+'.br')){
    headers.Vary='Accept-Encoding';
    if((req.headers['accept-encoding']||'').split(',').some(part=>/^br(?:\s*;\s*q=(?:1(?:\.0{1,3})?|0\.\d{1,3}))?$/i.test(part.trim())&&!/q=0(?:\.0+)?$/i.test(part.trim()))){
      headers['Content-Encoding']='br';
      file+='.br';
    }
  }
  headers['Content-Length']=fs.statSync(file).size;
  res.writeHead(200,headers);
  if(req.method==='HEAD'){res.end();return;}
  fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
 }catch(error){console.error(JSON.stringify({event:'request_failed',time:new Date().toISOString()}));if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'The server could not complete the request.'}));}
});
server.listen(port,host,()=>console.log(`Lost & Found running at ${publicOrigin}`));
let sendingPush=false;
const pushTimer=setInterval(async()=>{if(sendingPush)return;sendingPush=true;try{await processPushJobs();}catch{}finally{sendingPush=false;}},15000);
pushTimer.unref();server.once('close',()=>clearInterval(pushTimer));
const shutdown=()=>server.close(async()=>{await drainAuthEmails();process.exit(0);});
process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
