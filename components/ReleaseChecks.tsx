'use client';
import {useState} from 'react';
import {ClipboardCheck,Download} from 'lucide-react';
import {requestJson} from '../lib/request';
import type {readiness} from '../lib/readiness';

type Snapshot=Awaited<ReturnType<typeof readiness>>;
export default function ReleaseChecks(){
    const [snapshot,setSnapshot]=useState<Snapshot|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
    async function run(){
        setSnapshot(null);setError('');setBusy(true);
        try{setSnapshot(await requestJson('admin/readiness') as Snapshot);}
        catch(e){setError((e as Error).message);}
        finally{setBusy(false);}
    }
    function save(){
        if(!snapshot)return;
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}));
        a.download='release-checks-'+snapshot.checkedAt.slice(0,10)+'.json';a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }
    return <section className="metrics release-checks" aria-label="Deployment checks">
        <h2><ClipboardCheck aria-hidden="true"/>Deployment checks</h2>
        <p>Review this installation before a pilot. Independent review and institutional approval are separate steps.</p>
        <button className="button secondary" disabled={busy} onClick={run}>{busy?'Checking…':'Run deployment checks'}</button>
        {error&&<p role="alert">{error}</p>}
        {snapshot&&<>
            <p role="status">{snapshot.attention} need attention · {snapshot.manual} require human review</p>
            <p>{new Date(snapshot.checkedAt).toLocaleString()} · {snapshot.revision?.slice(0,10)||'Release unknown'}</p>
            {snapshot.checks.map(check=><div className="release-row" key={check.label}>
                <strong>{check.result==='pass'?'Passed':check.result==='review'?'Review':'Check'} · {check.label}</strong>
                {check.result!=='pass'&&<p>{check.action}</p>}
            </div>)}
            <button className="text-button" onClick={save}><Download size={16}/>Download check results</button>
        </>}
    </section>;
}
