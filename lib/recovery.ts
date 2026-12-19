import {hasSpecificWording, type Matchable} from './matching';

type Row = Record<string,any>;
type Scan = (tracker:{page:(rows:Row[])=>void})=>AsyncIterable<Row[]>;

// A bounded, read-only search. Recheck claims and feedback on each run, then
// choose between a handover check, comparison, clarification or a wider search.
export async function recoveryPlan(db:D1Database, report:Row, userId:string, scan:Scan) {
    if(report.type==='found'){
        const claim=await db.prepare(`SELECT id FROM claims WHERE reportId=? AND status='Pending'
            AND NOT EXISTS(SELECT 1 FROM blocks WHERE (userId=? AND blocked=claims.claimant)
            OR (userId=claims.claimant AND blocked=?)) ORDER BY created LIMIT 1`)
            .bind(report.id,userId,userId).first<{id:string}>();
        if(claim)return {action:'review',claimId:claim.id,items:[],scanned:0};
    }
    const feedback=await db.prepare('SELECT otherId,relevant FROM match_feedback WHERE userId=? AND reportId=?')
        .bind(userId,report.id).all<{otherId:string;relevant:number}>();
    const votes=new Map(feedback.results.map(r=>[r.otherId,r.relevant]));
    let scanned=0, last:string|undefined;
    const items:Row[]=[];
    const pages=scan({page(rows){
        scanned+=rows.length;
        last=rows.at(-1)?.id;
    }});
    for await(const page of pages){
        for(const m of page){
            const vote=votes.get(m.report.id);
            if(vote===0)continue;
            items.push({...m,preferred:vote===1});
        }
        items.sort((a,b)=>Number(b.preferred)-Number(a.preferred)||b.score-a.score);
        items.splice(3);
    }
    const next=scanned>=2048?last:undefined;
    const missing=!hasSpecificWording(report as Matchable)?'title':
        !report.colour?'colour':!report.brand?'brand':!JSON.parse(report.images).length?'photo':null;
    const best=items[0];
    const action=best?.differences.length?'check':best?.strongMatch||best?.preferred?'compare':
        missing?'clarify':best?'compare':next?'expand':'wait';
    return {action,missing,items,scanned,next};
}
