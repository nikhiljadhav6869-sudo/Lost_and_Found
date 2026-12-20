import fs from 'node:fs';
import path from 'node:path';
import {brotliCompressSync,constants} from 'node:zlib';
import {checkPublicFiles} from './check-public-files.mjs';
checkPublicFiles('public');
// Use Node's ordinary path resolver on Windows hosts whose native resolver fails.
if(process.platform==='win32'){const native=fs.realpathSync.native;fs.realpathSync.native=(...args)=>{try{return native(...args);}catch(e){if(e.code!=='EPERM')throw e;return fs.realpathSync(...args);}};}
const {build}=await import('vite');
const {default:react}=await import('@vitejs/plugin-react');
await build({configFile:false,root:'local',publicDir:path.resolve('public'),plugins:[react()],build:{outDir:path.resolve('dist/local'),emptyOutDir:true},css:{postcss:path.resolve('.')}});
// Keep OCR code and language data on this origin. Load only when a user adds a photo.
const ocr='dist/local/photo-check';
fs.mkdirSync(ocr,{recursive:true});
for(const [source,target] of [
  ['tesseract.js/dist/worker.min.js','worker.js'],
  ['tesseract.js/dist/worker.min.js.LICENSE.txt','worker.LICENSE.txt'],
  ['tesseract.js-core/tesseract-core-lstm.wasm.js','core.js'],
  ['tesseract.js-core/LICENSE','LICENSE.txt'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz','eng.traineddata.gz']
])fs.copyFileSync('node_modules/'+source,ocr+'/'+target);
checkPublicFiles('dist/local');
// Compress only Vite's static, public assets. No CPU work at server startup.
for(const name of fs.readdirSync('dist/local/assets')){
  if(!/\.(css|js)$/.test(name))continue;
  const file=path.join('dist/local/assets',name);
  const bytes=fs.readFileSync(file);
  if(bytes.length>1024)fs.writeFileSync(file+'.br',brotliCompressSync(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:6}}));
}
const esbuild=await import('esbuild');
await esbuild.build({entryPoints:['local/server.mjs'],outfile:'dist/local-server.mjs',bundle:true,platform:'node',format:'esm',target:'node24',packages:'external',alias:{'cloudflare:workers':path.resolve('local/storage.mjs')}});
console.log('Portable application built: dist/local and dist/local-server.mjs');
