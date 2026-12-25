'use client';
import {useEffect,useState} from 'react';
import {Camera,Check,Loader2} from 'lucide-react';
import {t} from '../lib/i18n';
import {RequestError,requestJson} from '../lib/request';
import {detailsFrom,generatedReference,materials,spec} from '../lib/generated-reference';
import type {Drawing} from '../lib/illustration';

type Props={userId:string;drawing:Drawing;description:string;choose:(url:string)=>void};
export default function PhotoGenerator({userId,drawing,description,choose}:Props){
    const [choice,setChoice]=useState(()=>detailsFrom(description));
    const [busy,setBusy]=useState(false),[error,setError]=useState(''),[image,setImage]=useState('');
    const [loaded,setLoaded]=useState(false),[job,setJob]=useState('');
    const [status,setStatus]=useState('');
    useEffect(()=>{
        if(!job)return;
        let active=true,timer:number|undefined;
        const deadline=Date.now()+10*60000;
        const poll=async()=>{
            try{
                const result=await requestJson('generated-previews/'+job,undefined,'GET',userId);
                if(!active)return;
                if(result.state==='ready'&&generatedReference(result.image)){
                    setImage(result.image);setLoaded(false);setBusy(false);setJob('');return;
                }
                if(result.state==='failed')throw Error('Could not generate a preview. Try the instant illustration instead.');
                if(Date.now()>=deadline)throw Error('Generation timed out. Try again or use the illustration.');
                setStatus(result.state==='running'?'Creating your preview…':'Waiting for the generator…');
                timer=window.setTimeout(poll,5000);
            }catch(e){
                if(!active)return;
                if(e instanceof RequestError&&(e.status===0||e.status>=500)&&Date.now()<deadline){
                    timer=window.setTimeout(poll,7000);return;
                }
                setBusy(false);setJob('');setError((e as Error).message);
            }
        };
        void poll();
        return ()=>{active=false;window.clearTimeout(timer);};
    },[job,userId]);
    async function start(){
        setBusy(true);setError('');setImage('');setLoaded(false);setStatus('Waiting for the generator…');
        try{
            const result=await requestJson('generated-previews',{...drawing,...choice},'POST',userId);
            setJob(result.id);
        }catch(e){setError((e as Error).message);setBusy(false);}
    }
    if(drawing.shape==='Card')return <p>{t('Use the illustration option for cards.')}</p>;
    return <section className="photo-generator" aria-label={t('Photorealistic reference')}>
        <strong><Camera size={18} aria-hidden="true"/>{t('Photorealistic reference')}</strong>
        <div className="art-options">
            <label>{t('Material')}<select disabled={busy} value={choice.material} onChange={e=>{
                setImage('');setChoice({...choice,material:e.target.value as typeof choice.material});
            }}>{materials.map(m=><option key={m} value={m}>{t(m)}</option>)}</select></label>
            <label>{t('Visible feature')}<select disabled={busy} value={choice.detail} onChange={e=>{
                setImage('');setChoice({...choice,detail:e.target.value as typeof choice.detail});
            }}>{spec.shape.detail.options.map(d=><option key={d} value={d}>{t(d)}</option>)}</select></label>
        </div>
        <small>{t('Only selected item features may go to Cloudflare AI. Keep this form open. Allow 1–3 minutes. Up to 6 previews per day.')}</small>
        {busy?<p role="status"><Loader2 className="spin" size={16} aria-hidden="true"/> {t(status)}</p>:<>
            {image&&<>
                <img src={image} alt={t('Private AI preview')} onLoad={()=>setLoaded(true)} onError={()=>{setLoaded(false);setError('Preview unavailable. Please generate again.');}}/>
                <p>{t('Check the colour and details. Reject images with people, text or inaccurate features.')}</p>
                <button className="button primary" type="button" disabled={!loaded} onClick={()=>choose(image)}>
                    <Check size={17} aria-hidden="true"/>{t('Use AI photo')}</button>
            </>}
            <button type="button" className={'button '+(image?'secondary':'primary')} onClick={start}>
                <Camera size={17} aria-hidden="true"/>{t(image?'Try another photo':'Generate realistic photo')}</button>
        </>}
        {error&&<p role="alert">{t(error)}</p>}
    </section>;
}
