'use client';
import {useState} from 'react';
import {Compass,ArrowRight} from 'lucide-react';
import {requestJson as api} from '../lib/request';
import {t} from '../lib/i18n';

type Row=Record<string,any>;
const prompts:Record<string,string>={
    title:'What kind of item is it? A specific name helps narrow the search.',
    colour:'What colour is the item? Add it if you remember.',
    brand:'Is there a visible brand? Add it if you know it.',
    photo:'Could you add a photo? Keep serial numbers and documents out of view.',
};
const guidance:Record<string,string>={
    review:'A claim is waiting. Check a detail missing from the public listing before deciding.',
    check:'The closest report has differences. Compare them before taking action.',
    compare:'Compare the reports and keep one identifying detail private.',
    expand:'No close match in this group. You can check earlier reports.',
    wait:'No other close reports yet. Try again later or ask at a nearby collection desk.',
};
export default function RecoveryAssistant({report,userId,edit,compare,claim}:{
    report:Row; userId:string;edit:()=>void;compare:(m:Row)=>void;claim:(id:string)=>void;
}){
    const [result,setResult]=useState<Row|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
    const [excluded,setExcluded]=useState<string[]>([]);
    const [clues,setClues]=useState<Record<string,string>>({}),[answer,setAnswer]=useState('');
    async function search(after?:string, skip=excluded, answers=clues){
        setBusy(true);setError('');
        try{
            // Review up to three bounded groups. Stop as soon as there is an actionable lead.
            let scanned=0;
            for(let pass=0;pass<3;pass++){
                const plan=await api('recovery',{reportId:report.id,after,clues:answers},'POST',userId);
                scanned+=plan.scanned;
                const items=plan.items.filter((m:Row)=>!skip.includes(m.report.id));
                if(!items.length&&plan.next&&pass<2){after=plan.next;continue;}
                const best=items[0];
                let action=plan.action;
                if(skip.length&&action!=='review'){
                    action=best?.differences.length?'check':best?'compare':plan.missing?'clarify':plan.next?'expand':'wait';
                }
                setClues(answers);setAnswer('');setResult({...plan,items,scanned,action});
                break;
            }
        }catch(e){setError((e as Error).message);}finally{setBusy(false);}
    }
    const best=result?.items[0];
    return <section className="recovery-box" aria-label={t('Recovery assistant')}>
        <h3><Compass size={21}/>{t('Recovery assistant')}</h3>
        {!result&&<p>{t('Check matching reports and get a next step. Nothing is posted or sent.')}</p>}
        {busy&&<p role="status">{t('Checking reports…')}</p>}
        {error&&<p role="alert">{error}</p>}
        {result&&!busy&&<div aria-live="polite">
            {result.action==='review'?<button className="button secondary" onClick={()=>claim(result.claimId)}>{t('Review claim')}</button>:
            <small>{result.scanned} {t(result.scanned===1?'report checked':'reports checked')} · {best?.model?t('AI and report details'):t('Report details')}</small>}
            {Object.keys(clues).length>0&&<p>{t('Search only')} · {Object.values(clues).join(' · ')}</p>}
            <p>{t(result.action==='clarify'?prompts[result.missing]:guidance[result.action])}</p>
            {result.action==='clarify'&&result.missing!=='photo'&&<form onSubmit={e=>{
                e.preventDefault();
                void search(undefined,[],{...clues,[result.missing]:answer.trim()});
                setExcluded([]);
            }}>
                <label>{t('Search only')}<input value={answer} onChange={e=>setAnswer(e.target.value)} minLength={2}
                    maxLength={50} placeholder={t('Leave out private details')} required/></label>
                <button disabled={answer.trim().length<2} className="button secondary">{t('Refine search')}</button>
            </form>}
            {best&&<div className="recovery-lead">
                <strong>{best.report.title}</strong>
                <p>{best.report.location} · {best.report.date}</p>
                <p>{best.reasons.map((r:string)=>t(r)).join(' · ')}</p>
                {!!best.differences.length&&<p>{best.differences.map((r:string)=>t(r)).join(' · ')}</p>}
                <button className="button primary" onClick={()=>compare(best)}>{t('Compare this item')} <ArrowRight size={16}/></button>
                {(result.items.length>1||result.next)&&<button className="text-button" onClick={()=>{
                    const skip=[...excluded,best.report.id];setExcluded(skip);
                    const items=result.items.slice(1);
                    if(items.length)setResult({...result,items,action:items[0].differences.length?'check':'compare'});
                    else if(result.next)void search(result.next,skip);
                    else setResult({...result,items,action:result.missing?'clarify':'wait'});
                }}>{t('Show another')}</button>}
            </div>}
            {result.action==='clarify'&&<button onClick={edit} className="button secondary">{t('Update details')}</button>}
            {result.next&&<button className="text-button" onClick={()=>search(result.next)}>{t('Search earlier reports')}</button>}
        </div>}
        <button className={result?'text-button':'button secondary'} disabled={busy} onClick={()=>{setExcluded([]);void search(undefined,[],{});}}>
            {t(result?'Start again':'Help me recover this item')}
        </button>
    </section>;
}
