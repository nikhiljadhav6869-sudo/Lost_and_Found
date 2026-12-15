'use client';
import {t as tr} from '../lib/i18n';
import { MAX_PHOTO_BYTES } from '../lib/photo-limits.mjs';

import { useEffect, useState, type FormEvent } from 'react';
import { requestJson } from '../lib/request';
export default function SmartSearch({ onOpen, signedIn,workspaceId='' }: { onOpen: (id: string) => void; signedIn: boolean;workspaceId?:string }) {
    const [query,setQuery]=useState(''), [image,setImage]=useState(''), [job,setJob]=useState('');
    const [state,setState]=useState(''), [error,setError]=useState(''), [items,setItems]=useState<Record<string,any>[]>([]);
    const [busy,setBusy]=useState(false), [available,setAvailable]=useState<boolean|null>(null);
    const [cursor,setCursor]=useState(''), [scanned,setScanned]=useState(0);
    function showPage(data:Record<string,any>,append=false) {
        setState(data.state);
        setCursor(data.next||'');
        setScanned(previous=>(append?previous:0)+(data.scanned||0));
        setItems(previous=>{
            const items=append?[...previous,...data.items]:data.items||[];
            return items.sort((a:Record<string,any>,b:Record<string,any>)=>b.score-a.score).slice(0,24);
        });
    }
    async function checkResult(){
        setBusy(true);setError('');
        try {
            const data=await requestJson('smart-search/'+job+(cursor?'?after='+encodeURIComponent(cursor):''));
            showPage(data,!!cursor && data.state==='ready');
            setError(data.message||(data.state==='ready'?'':'Still processing. Please check again shortly.'));
        } catch(e){setError((e as Error).message);}
        finally {setBusy(false);}
    }
    const check = () => requestJson('config').then(d=>setAvailable(d.intelligence)).catch(e=>setError(e.message));
    useEffect(()=>{ check(); },[]);
    useEffect(()=>{
        if (!job) return;
        let active=true, timer: ReturnType<typeof setTimeout>;
        const started=Date.now();
        const poll=async()=>{
            if (Date.now()-started>120000) { if(active){setError('Processing is taking longer than expected. Use Check result to try again.');setBusy(false);}return; }
            try {
                if (!document.hidden && navigator.onLine) {
                    const d=await requestJson('smart-search/'+job);
                    if (!active) return;
                    showPage(d);
                    if (d.state==='ready' || d.state==='expired' || (d.state==='failed'&&!d.retryable)) { setError(d.message||'');setBusy(false);return; }
                }
            } catch(e) { if(active){setError((e as Error).message);setBusy(false);} return; }
            if(active)timer=setTimeout(poll,3000);
        };
        poll();return()=>{active=false;clearTimeout(timer);};
    },[job]);
    async function submit(e:FormEvent) {
        e.preventDefault();setBusy(true);setError('');setItems([]);setState('');setJob('');setScanned(0);setCursor('');
        try {const d=await requestJson('smart-search',{query,image:image||undefined,workspaceId:workspaceId||null});setJob(d.id);setState(d.state);}
        catch(e){setError((e as Error).message);setBusy(false);}
    }
    return <section className="muted-box" aria-label={tr('Smart search')}><h3>{tr('Search by description or photo')}</h3>
        <p>{tr('Suggestions cannot prove ownership. Search input expires in 24 hours. Unattached photos are removed after seven days.')}</p>
        {available===false&&<p role="status">{tr('AI processing is offline. Regular search and filters still work.')} <button onClick={check}>{tr('Check availability')}</button></p>}
        {!signedIn ? <p>{tr('Sign in to search by photo or description.')}</p> : <form onSubmit={submit}>
            <label>{tr('Describe the item')}<input maxLength={500} value={query} onChange={e=>setQuery(e.target.value)} placeholder={tr('Black wireless earbuds in a small charging case')}/></label>
            <label>{tr('Photo (optional)')}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async e=>{
                const file=e.target.files?.[0];e.target.value='';if(!file)return;
                if(file.size>MAX_PHOTO_BYTES){setError('Choose a photo 15 MB or smaller.');return;}
                setBusy(true);setError('');try {
                    const form=new FormData();form.append('file',file);
                    const response=await fetch('/api/upload',{method:'POST',body:form,signal:AbortSignal.timeout(30000)});
                    const d=await response.json() as Record<string,any>;if(!response.ok)throw new Error(d.error||'Upload failed.');setImage(d.url);
                } catch {setError('The photo upload could not be confirmed. Please try again.');} finally{setBusy(false);}
            }}/></label>
            {image&&<p>{tr('Photo ready.')} <button type="button" onClick={()=>setImage('')}>{tr('Remove photo')}</button></p>}
            <button className="button secondary" disabled={busy||available!==true||(!query.trim()&&!image)}>{tr('Find similar reports')}</button>
        </form>}
        {busy&&<p role="status">{tr('Processing your search… You can continue browsing.')}</p>}
        {error&&<p role="alert">{tr(error)}</p>}
        {job&&!busy&&['pending','running'].includes(state)&&<button onClick={checkResult}>{tr('Check result')}</button>}
        {state==='ready'&&<>
            <p role="status">{tr('Reports compared')}: {scanned} · {tr('Best matches')}: {items.length}</p>
            {!items.length&&<p>{tr('No close matches in the reports checked.')}</p>}
            {cursor&&<button className="button secondary" disabled={busy} onClick={checkResult}>{tr('Compare more reports')}</button>}
        </>}
        {items.map(m=><article key={m.report.id}><button className="text-button" onClick={()=>onOpen(m.report.id)}>{m.report.title} — {tr(m.label)}</button><p>{m.reasons.map(tr).join(' · ')}</p></article>)}
    </section>;
}
