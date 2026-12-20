'use client';
import {useEffect,useState} from 'react';
import {BarChart3,Download,RefreshCw} from 'lucide-react';
import {requestJson} from '../lib/request';
import {t} from '../lib/i18n';

type Counts={found:number;lost:number;returned:number};
type AnalyticsData={activity:(Counts&{date:string})[];totals:Counts;previous:Counts;categories:{category:string;count:number}[];queue:{waiting:number;pending:number}};
function exportReport(d:AnalyticsData){
    const csv=['Date (UTC),Lost,Found,Found since returned',...d.activity.map(r=>[r.date,r.lost,r.found,r.returned].join(','))].join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
    a.download='report-trends-'+d.activity[0].date+'.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
export default function Analytics({college}:{college?:string}){
    const [days,setDays]=useState('30'),[scope,setScope]=useState('all'),[tick,refresh]=useState(0);
    const [data,setData]=useState<AnalyticsData|null>(null),[error,setError]=useState('');
    useEffect(()=>{
        let active=true;
        setData(null);setError('');
        const url=college?'workspaces/'+college+'/analytics?days='+days:'admin/analytics?days='+days+'&scope='+scope;
        requestJson(url).then(d=>{if(active)setData(d as AnalyticsData);}).catch(e=>{if(active)setError(e.message);});
        return ()=>{active=false;};
    },[days,scope,college,tick]);
    const peak=Math.max(1,...(data?.activity.map(r=>r.lost+r.found)??[]));
    return <section className="metrics" aria-label={t('Report analytics')}>
        <h2><BarChart3 aria-hidden="true"/>{t('Report analytics')}</h2>
        <div className="metrics-controls">
            {!college&&<select aria-label={t('Report scope')} value={scope} onChange={e=>setScope(e.target.value)}>
                <option value="all">{t('All communities')}</option><option value="public">{t('Public community')}</option>
            </select>}
            <select aria-label={t('Period')} value={days} onChange={e=>setDays(e.target.value)}>
                {['7','30','90'].map(n=><option key={n} value={n}>{n} {t('days')}</option>)}
            </select>
            <button className="text-button" onClick={()=>refresh(n=>n+1)}><RefreshCw size={16}/>{t('Refresh')}</button>
        </div>
        {error?<p role="alert">{error}</p>:!data?<p role="status">{t('Loading…')}</p>:<>
            <div className="metrics-grid">
                {(['lost','found'] as const).map(k=>{
                    const delta=data.totals[k]-data.previous[k];
                    return <div key={k}>{t(k==='lost'?'Lost':'Found')}<strong>{data.totals[k]}</strong>
                        <span>{delta>0?'+':''}{delta} {t('vs previous period')}</span></div>;
                })}
                <div>{t('Found items returned')}<strong>{data.totals.found?Math.round(100*data.totals.returned/data.totals.found)+'%':'—'}</strong>
                    <span>{data.totals.returned} / {data.totals.found}</span></div>
                <div>{t('Pending claims')}<strong>{data.queue.pending}</strong><span>{data.queue.waiting} · {t('waiting 48h or more')}</span></div>
            </div>
            <p>{t('Reports created in this period, including today in UTC. Pending claims cover all dates.')}</p>
            {data.categories.length>0?<><div className="metrics-legend"><span>{t('Lost')}</span><span>{t('Found')}</span></div>
                <div className="metrics-chart" aria-hidden="true">{data.activity.map(r=>
                    <div key={r.date} title={r.date+' · '+t('Lost')+' '+r.lost+' · '+t('Found')+' '+r.found}>
                        <i style={{height:100*r.lost/peak+'%'}}/><i style={{height:100*r.found/peak+'%'}}/>
                    </div>)}</div>
                <div className="metrics-axis"><span>{data.activity[0].date}</span><span>{data.activity.at(-1)?.date}</span></div>
                <details><summary>{t('Daily counts')}</summary><table><thead><tr><th>UTC</th><th>{t('Lost')}</th><th>{t('Found')}</th><th>{t('Returned')}</th></tr></thead>
                    <tbody>{data.activity.map(r=><tr key={r.date}><td>{r.date}</td><td>{r.lost}</td><td>{r.found}</td><td>{r.returned}</td></tr>)}</tbody></table></details>
                {data.categories.map(r=><div className="metrics-category" key={r.category}><span>{t(r.category)}</span>
                    <meter aria-label={t(r.category)} min={0} max={data.categories[0].count} value={r.count}/><strong>{r.count}</strong></div>)}
                <button className="text-button" onClick={()=>exportReport(data)}><Download size={16}/>{t('Download daily counts (CSV)')}</button>
            </>:<p>{t('No reports in this period.')}</p>}
        </>}
    </section>;
}
