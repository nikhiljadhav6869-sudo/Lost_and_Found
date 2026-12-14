import fs from 'node:fs';
if(fs.existsSync('.dev.vars')){for(const line of fs.readFileSync('.dev.vars','utf8').split(/\r?\n/)){if(!line||line.startsWith('#'))continue;const at=line.indexOf('=');if(at>0&&!(line.slice(0,at) in process.env))process.env[line.slice(0,at)]=line.slice(at+1).replace(/^['"]|['"]$/g,'');}}
if(!process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.trim().length<32 || process.env.BETTER_AUTH_SECRET.startsWith('replace-with-'))
 throw new Error('Run npm run setup:env or set a private BETTER_AUTH_SECRET.');
if (process.env.RENDER === 'true') {
 let url;
 try { url = new URL(process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL); } catch {}
 if (!url || url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash)
  throw new Error('Use the public HTTPS origin for Render without credentials, paths or parameters.');
 process.env.APP_ORIGIN = url.origin;
}
await import('../dist/local-server.mjs');
