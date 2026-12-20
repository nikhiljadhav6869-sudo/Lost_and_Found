// Keep OCR output in memory. Only bounding boxes and generic categories leave this function.
export function privateLine(value:string){
    const s=value.normalize('NFKC').replace(/[०-९]/g,x=>String(x.charCodeAt(0)-2406));
    const compact=s.replace(/\s/g,'');
    return /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(compact)
        || /(?:\d[\s().+-]*){7}/.test(s)
        || /\b[a-z]{5}\d{4}[a-z]\b/i.test(compact)
        || /\b(?:aadhaar|aadhar|passport|password|otp|pin code|account no|roll no|student id|enrolment no|date of birth|home address|billing address|shipping address|order id|cvv|upi id)\b/i.test(s);
}

type Box={x0:number;y0:number;x1:number;y1:number};
export function coverLines(canvas:HTMLCanvasElement,boxes:Box[]){
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#142e30';
    for(const b of boxes){
        const pad=Math.max(6,Math.ceil((b.y1-b.y0)*0.4));
        ctx.fillRect(b.x0-pad,b.y0-pad,b.x1-b.x0+2*pad,b.y1-b.y0+2*pad);
    }
}
export async function scanLines(canvas:HTMLCanvasElement,signal:AbortSignal):Promise<Box[]>{
    const {createWorker,PSM,OEM}=await import('tesseract.js');
    signal.throwIfAborted();
    const dir=location.origin+'/photo-check';
    let rejectWorker!:()=>void;
    const failure=new Promise<never>((_,reject)=>{rejectWorker=()=>reject(Error('Scan unavailable'));});
    const pending=createWorker('eng',OEM.LSTM_ONLY,{
        workerPath:dir+'/worker.js',corePath:dir+'/core.js',langPath:dir,
        workerBlobURL:false,cacheMethod:'none',errorHandler:rejectWorker
    });
    let timer:number|undefined;
    const controller=new AbortController();
    const stop=()=>controller.abort();
    signal.addEventListener('abort',stop,{once:true});
    const expired=new Promise<never>((_,reject)=>{
        timer=window.setTimeout(stop,30000);
        controller.signal.addEventListener('abort',()=>reject(Error('Scan interrupted')),{once:true});
    });
    try{
        const worker=await Promise.race([pending,expired,failure]);
        await Promise.race([worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT}),expired,failure]);
        const {data}=await Promise.race([worker.recognize(canvas,{}, {blocks:true,text:true}),expired,failure]);
        const boxes=(data.blocks??[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines))
            .filter(line=>privateLine(line.text)).map(line=>line.bbox);
        if(!boxes.length&&data.text.split(/\r?\n/).some(privateLine))throw Error('Cannot locate text');
        return boxes;
    }finally{
        window.clearTimeout(timer);signal.removeEventListener('abort',stop);
        void pending.then(worker=>worker.terminate()).catch(()=>{});
    }
}
