import {addon as ov} from 'openvino-node';
import fs from 'node:fs';
import sharp from 'sharp';
import {local,files,integrity} from './files.mjs';

// CLIP byte-pair encoding. The application supplies only fixed English product phrases.
const vocabulary=JSON.parse(fs.readFileSync(local('tokenizer/vocab.json'),'utf8'));
const merges=new Map(fs.readFileSync(local('tokenizer/merges.txt'),'utf8').trim().split(/\r?\n/).slice(1).map((x,i)=>[x,i]));
function encode(prompt){
    if(!/^[a-z ,.-]+$/i.test(prompt))throw Error('Unsupported prompt');
    const ids=[49406];
    for(const token of prompt.toLowerCase().match(/[a-z]+|[^\sa-z]+/g)||[]){
        const symbols=[...token];
        symbols[symbols.length-1]+='</w>';
        while(symbols.length>1){
            let best=Infinity,index=-1;
            for(let i=0;i<symbols.length-1;i++){
                const rank=merges.get(symbols[i]+' '+symbols[i+1]);
                if(rank<best){best=rank;index=i;}
            }
            if(index<0)break;
            symbols.splice(index,2,symbols[index]+symbols[index+1]);
        }
        for(const symbol of symbols)ids.push(vocabulary[symbol]);
    }
    if(ids.length>76||ids.includes(undefined))throw Error('Invalid tokens');
    return BigInt64Array.from(Array.from({length:77},(_,i)=>BigInt(ids[i]??49407)));
}
const n=512,side=n/8;
const tensor=(shape,data)=>new ov.Tensor(data instanceof BigInt64Array?'i64':'f32',shape,data);
const core=new ov.Core();
async function compile(name,inputs){
    const model=await core.readModel(local(name+'/openvino_model.xml'));
    model.reshape(new Map(Object.entries(inputs)));
    const compiled=await core.compileModel(model,'CPU',{INFERENCE_NUM_THREADS:4,NUM_STREAMS:'1',PERFORMANCE_HINT:'LATENCY'});
    return compiled.createInferRequest();
}
export async function prepare(){
    for(const name of Object.keys(files))if(!await integrity(name))throw Error('Incorrect model file: '+name);
    const enc=await compile('text_encoder',{input_ids:'[1,77]'});
    const unet=await compile('unet',{sample:'[1,4,64,64]',timestep:'[1]',encoder_hidden_states:'[1,77,768]',timestep_cond:'[1,256]'});
    const vae=await compile('vae_decoder',{latent_sample:'[1,4,64,64]'});
    return async function generate(prompt,random=Math.random){
        const outputs=await enc.inferAsync({input_ids:tensor([1,77],encode(prompt))});
        const embedding=Object.values(outputs).find(t=>t.getShape().length===3);
        if(!embedding)throw Error('Text encoder failed');
        const guidance=new Float32Array(256);
        for(let i=0;i<128;i++){
            const w=1800*Math.exp(-Math.log(10000)*i/127);
            guidance[i]=Math.sin(w);guidance[128+i]=Math.cos(w);
        }
        const cond=tensor([1,256],guidance);
        // LCM scaled-linear noise schedule, epsilon prediction, eight sampling steps.
        let c=1;
        const alpha=Array.from({length:1000},(_,i)=>c*=1-(Math.sqrt(0.00085)+(Math.sqrt(0.012)-Math.sqrt(0.00085))*i/999)**2);
        const gaussian=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random());
        let x=Float32Array.from({length:4*side*side},gaussian);
        const steps=[999,879,759,639,499,379,259,139];
        for(const [index,step] of steps.entries()){
            const res=await unet.inferAsync({sample:tensor([1,4,side,side],x),timestep:tensor([1],BigInt64Array.of(BigInt(step))),encoder_hidden_states:embedding,timestep_cond:cond});
            const eps=Object.values(res)[0].data;
            const a=Math.sqrt(alpha[step]),b=Math.sqrt(1-alpha[step]);
            const prev=alpha[steps[index+1]]??1;
            const skip=.25/(.25+(10*step)**2);
            x=x.map((v,i)=>{
                const clean=skip*v+Math.sqrt(1-skip)*(v-b*eps[i])/a;
                return Math.sqrt(prev)*clean+Math.sqrt(1-prev)*gaussian();
            });
        }
        const rgb=Object.values(await vae.inferAsync({latent_sample:tensor([1,4,side,side],x.map(v=>v/.18215))}))[0].data;
        if(rgb.length!==n*n*3||!rgb.every(Number.isFinite))throw Error('Invalid output');
        const pixels=Buffer.alloc(n*n*3);
        for(let i=0;i<n*n;i++)for(let k=0;k<3;k++)pixels[3*i+k]=Math.round(Math.max(0,Math.min(255,(rgb[i+k*n*n]+1)*127.5)));
        const label=Buffer.from('<svg width="512" height="40" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="40" fill="#123c38"/><text x="256" y="27" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-size="16" font-weight="bold" letter-spacing="1">AI GENERATED - REFERENCE ONLY</text></svg>');
        return sharp(pixels,{raw:{width:n,height:n,channels:3}}).extend({bottom:40,background:'#123c38'}).composite([{input:label,gravity:'south'}]).webp({quality:91}).toBuffer();
    };
}
