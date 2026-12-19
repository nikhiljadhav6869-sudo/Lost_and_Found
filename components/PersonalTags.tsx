'use client';
import {useEffect,useState} from 'react';
import {Download, QrCode, Trash2} from 'lucide-react';
import {requestJson as api} from '../lib/request';
import {t} from '../lib/i18n';

type Tag={id:string;label:string;token:string};
export function PersonalTags({userId}:{userId:string}){
    const [tags,setTags]=useState<Tag[]>([]),[label,setLabel]=useState(''),[error,setError]=useState('');
    const [selected,setSelected]=useState(''),[image,setImage]=useState(''),[busy,setBusy]=useState(true);
    const [remove,setRemove]=useState('');
    const current=tags.find(tag=>tag.id===selected);
    useEffect(()=>{
        let active=true;
        api('personal-tags',undefined,'GET',userId).then(data=>{if(active)setTags(data.tags);})
            .catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setBusy(false);});
        return ()=>{active=false;};
    },[userId]);
    useEffect(()=>{
        let active=true;
        if(current)import('qrcode').then(qr=>qr.toDataURL(location.origin+'/#tag='+current.token,
            {width:768,margin:4,errorCorrectionLevel:'M',color:{dark:'#153936',light:'#ffffff'}}))
            .then(url=>{if(active)setImage(url);}).catch(()=>{if(active)setError('Could not generate the image. Reopen the tag to retry.');});
        return ()=>{active=false;};
    },[current]);
    function select(id:string){setRemove('');setSelected(id);setImage('');setError('');}
    async function run(task:()=>Promise<void>){
        setError('');setBusy(true);
        try{await task();}catch(e){setError((e as Error).message);}finally{setBusy(false);}
    }
    return <section className="recovery-box">
        <h2><QrCode aria-hidden="true"/>{t('Personal QR tags')}</h2>
        <p>{t('Print a tag before you lose something. A finder can send you a public found report without seeing your name, email or private label.')}</p>
        <form onSubmit={event=>{event.preventDefault();void run(async()=>{
            const tag=await api('personal-tags',{label},'POST',userId) as Tag;
            setTags(old=>[tag,...old]);select(tag.id);setLabel('');
        });}}>
            <label>{t('Private label')}<input maxLength={48} required placeholder={t('My backpack')} value={label} onChange={e=>setLabel(e.target.value)}/></label>
            <button className="button primary" disabled={busy||!label.trim()}>{t('Create tag')}</button>
        </form>
        {error&&<p role="alert">{error}</p>}
        {tags.map(tag=><div className="tag-row" key={tag.id}>
            <button className="text-button" aria-expanded={tag===current} onClick={()=>select(tag===current?'':tag.id)}><QrCode size={18}/>{tag.label}</button>
            <button disabled={busy} className="text-button danger" aria-label={t('Revoke tag')+' '+tag.label} onClick={()=>setRemove(tag.id)}><Trash2 size={16}/>{t('Revoke')}</button>
            {remove===tag.id&&<div className="tag-panel">
                <p>{t('This permanently disables every printed copy of this tag.')}</p>
                <button disabled={busy} className="button secondary" onClick={()=>setRemove('')}>{t('Cancel')}</button>
                <button disabled={busy} className="button primary" onClick={()=>run(async()=>{
                    await api('personal-tags/'+tag.id,undefined,'DELETE',userId);
                    setTags(old=>old.filter(o=>o.id!==tag.id));setRemove('');
                    if(tag===current)select('');
                })}>{t('Confirm revocation')}</button>
            </div>}
            {tag===current&&remove!==tag.id&&<div className="tag-panel">
                {image&&<><img width="196" height="196" src={image} alt={t('Personal QR tag')}/>
                <a className="button secondary" download={'return-tag-'+tag.id.slice(0,8)+'.png'} href={image}><Download size={16}/>{t('Download QR tag')}</a></>}
                <p>{t('Print and attach it to your item. Scan once to test. Keep the label private.')}</p>
            </div>}
        </div>)}
    </section>;
}

export function ScanTag({token,userId,reports,signIn,create,close}:{
    token:string; userId?:string; reports:Record<string,any>[];signIn:()=>void;create:()=>void;close:()=>void;
}){
    const [selected,setSelected]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
    const eligible=reports.filter(r=>r.type==='found'&&!r.workspaceId&&!r.demo&&!r.hidden&&r.status==='Open');
    if(done)return <div className="tag-panel"><p role="status">{t('The tag owner has an update in the app. Check your claims before handing anything over.')}</p>
        <button className="button primary" onClick={close}>{t('Done')}</button></div>;
    return <div className="tag-panel">
        <p>{t('Send the owner a link to your public found report. Keep a hidden detail for checking ownership. Scanning alone sends nothing.')}</p>
        {!userId?<button className="button primary" onClick={signIn}>{t('Sign in')}</button>:<>
            {eligible.length>0&&<>
                <label>{t('Choose your found report')}<select value={selected} onChange={e=>setSelected(e.target.value)}>
                    <option value="">{t('Choose a report')}</option>
                    {eligible.map(r=><option key={r.id} value={r.id}>{r.title} · {r.location} · {r.date}</option>)}
                </select></label>
                <button className="button primary" disabled={busy||!eligible.some(r=>r.id===selected)} onClick={async()=>{
                    setBusy(true);setError('');
                    try{await api('personal-tags/notify',{token,reportId:selected},'POST',userId);setDone(true);}
                    catch(e){setError((e as Error).message);}finally{setBusy(false);}
                }}>{t('Notify tag owner')}</button>
            </>}
            <button disabled={busy} className="button secondary" onClick={create}>{t('Create a public found report')}</button>
        </>}
        {error&&<p role="alert">{error}</p>}
    </div>;
}
