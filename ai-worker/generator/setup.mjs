import fs from 'node:fs';
import path from 'node:path';
import {pipeline} from 'node:stream/promises';
import {directory,files,integrity,local,modelUrl} from './files.mjs';

// Manual installation only. Never download models in response to a web request.
fs.mkdirSync(directory,{recursive:true});
for(const name of Object.keys(files)){
    const file=local(name);
    if(fs.existsSync(file)){
        if(!await integrity(name))throw Error('Unexpected file contents. Move aside and retry: '+file);
        continue;
    }
    const partial=file+'.'+process.pid+'.part';
    try{
        console.log('Downloading '+name);
        const response=await fetch(modelUrl+name,{signal:AbortSignal.timeout(1800000)});
        if(response.status!==200||!response.body)throw Error('Model download failed: '+response.status);
        await pipeline(response.body,fs.createWriteStream(partial,{flags:'wx'}));
        if(!await integrity(name,partial))throw Error('Checksum mismatch: '+name);
        fs.renameSync(partial,file);
    }finally{fs.rmSync(partial,{force:true});}
}
const {prepare}=await import('./model.mjs');
await prepare();
fs.writeFileSync(path.join(directory,'enabled'),'Local photo generation enabled\n');
console.log('Model verified and loaded. Generation enabled for the local watch worker.');
