const day=86400000;
export async function reportAnalytics(db:D1Database,days:number,scope:'all'|'public'|'college',workspace?:string){
    // The comparison period includes the same number of UTC calendar dates.
    const today=Math.floor(Date.now()/day)*day,start=today-(days-1)*day;
    const filter=scope==='college'?' AND r.workspaceId=?':scope==='public'?' AND r.workspaceId IS NULL':'';
    const params=scope==='college'?[workspace!]:[];
    const source=' FROM reports r WHERE r.demo=0 AND r.hidden=0'+filter;
    const queries=[
        db.prepare(`SELECT CAST(r.created/86400000 AS INTEGER) AS bucket,
            sum(r.type='lost') AS lost,sum(r.type='found') AS found,
            sum(r.type='found' AND r.status='Returned') AS returned
            ${source} AND r.created>=? AND r.created<? GROUP BY bucket ORDER BY bucket`)
            .bind(...params,start-days*day,today+day),
        db.prepare(`SELECT r.category,count(*) AS count ${source} AND r.created>=? AND r.created<?
            GROUP BY r.category ORDER BY count DESC,r.category`).bind(...params,start,today+day),
        db.prepare(`SELECT count(*) AS pending,coalesce(sum(c.created<=?),0) AS waiting
            FROM claims c JOIN reports r ON r.id=c.reportId WHERE c.status='Pending' AND r.hidden=0 AND r.demo=0${filter}`)
            .bind(Date.now()-48*3600000,...params),
    ];
    const [activity,categories,queue]=await db.batch<Record<string,unknown>>(queries);
    const byDay=new Map(activity.results.map(r=>[Number(r.bucket),r]));
    function period(from:number){
        return Array.from({length:days},(_,i)=>{
            const at=from+i*day,row=byDay.get(at/day);
            return {date:new Date(at).toISOString().slice(0,10),found:Number(row?.found||0),lost:Number(row?.lost||0),returned:Number(row?.returned||0)};
        });
    }
    const current=period(start),previous=period(start-days*day);
    const sum=(rows:typeof current)=>rows.reduce((a,r)=>({lost:a.lost+r.lost,found:a.found+r.found,returned:a.returned+r.returned}),{lost:0,found:0,returned:0});
    return {scope,days,activity:current,totals:sum(current),previous:sum(previous),categories:categories.results,queue:queue.results[0]};
}
