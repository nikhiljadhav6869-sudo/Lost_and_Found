'use client';
import {useEffect,useRef,useState} from 'react';
import {Mic,Square} from 'lucide-react';
import {useLanguage,t} from '../lib/i18n';

const fields=[
    {key:'title',label:'Item name',limit:100},
    {key:'location',label:'Location',limit:100},
    {key:'description',label:'Public description',limit:2000},
    {key:'colour',label:'Colour',limit:50},
    {key:'brand',label:'Brand (optional)',limit:60}
];
type Session={
    lang:string;interimResults:boolean;continuous:boolean;
    onresult:((e:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;
    onerror:((e:{error:string})=>void)|null;onend:(()=>void)|null;
    start:()=>void;stop:()=>void;abort:()=>void;
};
type SpeechWindow=Window & {SpeechRecognition?:new()=>Session;webkitSpeechRecognition?:new()=>Session};

function cancel(r:Session|null){
    if(!r)return;
    r.onresult=null;r.onerror=null;r.onend=null;
    try{r.abort();}catch{/* The browser already ended this recording. */}
}
export default function VoiceEntry({data,disabled,apply}:{
    data:Record<string,any>;disabled:boolean;apply:(key:string,text:string)=>void;
}){
    const language=useLanguage();
    const [expanded,setExpanded]=useState(false),[field,setField]=useState(fields[0]);
    const [listening,setListening]=useState(false),[error,setError]=useState('');
    const [text,setText]=useState<string|null>(null),[applied,setApplied]=useState('');
    const recognition=useRef<Session|null>(null);
    const w=typeof window==='undefined'?undefined:window as SpeechWindow;
    const Engine=w?.SpeechRecognition||w?.webkitSpeechRecognition;
    useEffect(()=>()=>{cancel(recognition.current);recognition.current=null;},[]);
    function reset(){
        cancel(recognition.current);recognition.current=null;
        setText(null);setListening(false);setError('');setApplied('');
    }
    useEffect(()=>{if(disabled&&recognition.current)reset();},[disabled]);
    function record(target:typeof fields[number]){
        if(!Engine||disabled||recognition.current)return;
        reset();setField(target);
        try{
            const r=new Engine();recognition.current=r;
            r.lang=language==='hi'?'hi-IN':language==='mr'?'mr-IN':'en-IN';
            r.continuous=false;r.interimResults=false;
            let received=false;
            r.onresult=e=>{
                if(recognition.current!==r)return;
                const phrase=Array.from(e.results).map(part=>part[0]?.transcript).join(' ').trim();
                if(phrase){received=true;setText(phrase);}
            };
            r.onerror=e=>{
                if(recognition.current!==r)return;
                recognition.current=null;setListening(false);
                setError(e.error==='not-allowed'||e.error==='service-not-allowed'?
                    'Microphone access was denied. You can type instead.':'No speech received. Try again or type.');
            };
            r.onend=()=>{
                if(recognition.current!==r)return;
                recognition.current=null;setListening(false);
                if(!received)setError('No speech received. Try again or type.');
            };
            setListening(true);r.start();
        }catch{reset();setError('Voice entry could not start. Please type instead.');}
    }
    const replace=!!data[field.key]?.trim();
    return <div className="voice-entry">
        <button type="button" className="text-button" aria-expanded={expanded} onClick={()=>{reset();setExpanded(!expanded);}}>
            <Mic size={17} aria-hidden="true"/>{t('Fill by voice')}
        </button>
        {expanded&&<div className="voice-panel">
            {!Engine?<p>{t('Voice entry is not supported by this browser. You can type normally.')}</p>:<>
                <p>{t('Choose a field and speak. Your browser may send audio to its speech provider. Leave out private details.')}</p>
                {!listening&&text===null&&<div className="voice-controls">{fields.map(f=>
                    <button key={f.key} className="button secondary" type="button" disabled={disabled}
                        onClick={()=>record(f)}>{t(f.label)}</button>)}</div>}
                {listening&&<><p role="status">{t('Listening')} · {t(field.label)}</p>
                    <button type="button" className="button secondary" onClick={()=>{
                        try{recognition.current?.stop();}catch{reset();}
                    }}><Square size={14}/>{t('Stop listening')}</button></>}
                {!listening&&text!==null&&<>
                    <label>{t('Check what you said')} · {t(field.label)}
                        <textarea rows={3} value={text} onChange={e=>setText(e.target.value)}/></label>
                    {replace&&<p>{t('Current text')} · {data[field.key]}</p>}
                    {text.trim().length>field.limit&&<p role="alert">{t('Shorten to this many characters')} · {field.limit}</p>}
                    <button type="button" className="button primary" disabled={disabled||!text.trim()||text.trim().length>field.limit}
                        onClick={()=>{apply(field.key,text.trim());reset();setApplied(field.label);}}>
                        {t(replace?'Replace current text':'Use this text')}</button>
                </>}
                {(listening||text!==null)&&<button type="button" className="text-button" onClick={reset}>{t('Cancel')}</button>}
                {error&&<p role="alert">{t(error)}</p>}
                {applied&&<p role="status">{t('Added to draft')} · {t(applied)}</p>}
            </>}
        </div>}
    </div>;
}
