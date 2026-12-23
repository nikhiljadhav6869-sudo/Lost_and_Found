import {readFile} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';

// Windows WebKit may hold an exclusive handle briefly after the download finishes.
export async function readDownload(download){
    const file=await download.path();
    for(let attempt=0;;attempt++){
        try{return await readFile(file);}
        catch(error){
            if(error.code!=='EBUSY'||attempt>=40)throw error;
            await wait(100);
        }
    }
}
