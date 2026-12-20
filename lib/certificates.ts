import {z} from 'zod';

function unavailable():never{
    throw Object.assign(Error('Certificate unavailable for this account.'),{status:404});
}

// Both issuing and looking up a receipt require the current recipient's access.
// An opaque reference alone never grants access to claim or participant data.
const eligible=` FROM claims c JOIN reports r ON r.id=c.reportId
    LEFT JOIN custody k ON k.reportId=r.id
    WHERE c.claimant=? AND c.status='Returned' AND c.finderConfirmed=1 AND c.claimantConfirmed=1
    AND c.resolvedAt IS NOT NULL AND r.status='Returned' AND r.type='found' AND r.hidden=0 AND r.demo=0
    AND (k.reportId IS NULL OR k.returnedAt IS NOT NULL)
    AND (r.workspaceId IS NULL OR EXISTS(SELECT 1 FROM workspace_members m
        WHERE m.workspaceId=r.workspaceId AND m.userId=c.claimant))`;

export async function certificate(db:D1Database,method:string,path:string[],body:unknown,userId:string){
    let reference:string;
    if(method==='POST'&&path.length===1){
        const {claimId}=z.object({claimId:z.string().uuid()}).strict().parse(body);
        const [_,lookup]=await db.batch<{id:string}>([
            db.prepare(`INSERT OR IGNORE INTO return_certificates(id,claimId,issued)
                SELECT ?,c.id,? ${eligible} AND c.id=?`).bind(crypto.randomUUID(),Date.now(),userId,claimId),
            db.prepare(`SELECT id FROM return_certificates WHERE claimId IN
                (SELECT c.id ${eligible} AND c.id=?)`).bind(userId,claimId)
        ]);
        reference=lookup.results[0]?.id;
        if(!reference)unavailable();
    }else if(method==='GET'&&path.length===2){
        reference=z.string().uuid().parse(path[1]);
    }else return unavailable();
    const row=await db.prepare(`SELECT t.id,t.issued,r.title,r.category,c.resolvedAt AS completed,
        (k.reportId IS NOT NULL) AS managed FROM return_certificates t JOIN claims c ON c.id=t.claimId
        JOIN reports r ON r.id=c.reportId LEFT JOIN custody k ON k.reportId=r.id
        WHERE t.id=? AND c.id IN (SELECT c.id ${eligible})`).bind(reference,userId).first();
    if(!row)unavailable();
    return row;
}
