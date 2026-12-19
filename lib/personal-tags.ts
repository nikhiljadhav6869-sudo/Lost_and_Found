import {z} from 'zod';

function fail(message:string,status:number):never {
    throw Object.assign(Error(message),{status});
}
export async function personalTags(db:D1Database, path:string[], method:string, body:unknown, userId:string) {
    const now=Date.now();
    if(path.length===1 && method==='GET') {
        const rows=await db.prepare('SELECT id,label,token,created FROM personal_tags WHERE owner=? ORDER BY created DESC').bind(userId).all();
        return {tags:rows.results};
    }
    if(path.length===1 && method==='POST') {
        const {label}=z.object({label:z.string().trim().min(1).max(48)}).strict().parse(body);
        const id=crypto.randomUUID(),token=crypto.randomUUID();
        const result=await db.prepare(`INSERT INTO personal_tags(id,owner,token,label,created)
            SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM personal_tags WHERE owner=?)<25`)
            .bind(id,userId,token,label,now,userId).run();
        if(!result.meta.changes) fail('Remove an unused tag before creating another.',409);
        return {id,token,label,created:now};
    }
    if(path.length===2 && method==='DELETE') {
        const result=await db.prepare('DELETE FROM personal_tags WHERE id=? AND owner=?').bind(path[1],userId).run();
        if(!result.meta.changes) fail('Tag unavailable.',404);
        return {ok:true};
    }
    if(path.length===2 && path[1]==='notify' && method==='POST') {
        const {token,reportId}=z.object({token:z.string().uuid(),reportId:z.string().uuid()}).strict().parse(body);
        const notice=crypto.randomUUID();
        // An explicit send links only a finder's own active public report. No private label,
        // account ID, location or QR token is returned to the finder or included in the alert.
        const result=await db.batch([
            db.prepare(`INSERT OR IGNORE INTO tag_contacts(tagId,reportId,notificationId,created)
              SELECT t.id,r.id,?,? FROM personal_tags t JOIN reports r ON r.id=?
              WHERE t.token=? AND r.owner=? AND t.owner<>r.owner AND r.type='found'
                AND r.workspaceId IS NULL AND r.hidden=0 AND r.demo=0 AND r.status='Open'
                AND NOT EXISTS (SELECT 1 FROM blocks WHERE (userId=r.owner AND blocked=t.owner) OR (userId=t.owner AND blocked=r.owner))
                AND NOT EXISTS (SELECT 1 FROM tag_contacts c JOIN reports prev ON prev.id=c.reportId
                    WHERE c.tagId=t.id AND prev.owner=r.owner AND c.created>?)
                AND (SELECT COUNT(*) FROM tag_contacts c WHERE c.tagId=t.id AND c.created>?)<5`)
              .bind(notice,now,reportId,token,userId,now-86400000,now-86400000),
            db.prepare(`INSERT INTO notifications(id,userId,body,link,created)
              SELECT c.notificationId,t.owner,'Someone scanned your personal QR tag. Review the found report and verify the item privately.',
                '/?report='||c.reportId,c.created FROM tag_contacts c JOIN personal_tags t ON t.id=c.tagId
              WHERE c.notificationId=?`).bind(notice)
        ]);
        if(!result[1].meta.changes) fail('Unable to notify. Check the tag and your open public found report, or check whether you already sent it.',409);
        return {ok:true};
    }
    fail('Tag unavailable.',404);
}
