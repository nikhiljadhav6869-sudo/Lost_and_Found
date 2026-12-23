type Check={label:string;result:'pass'|'attention'|'review';action:string};
type Input={https:boolean;remote:boolean;demoOff:boolean;codes:boolean;revision?:string};
const hour=3600000;

// Restrict the export to a fixed set of checks. Never export raw settings, log entries or user records.
export async function readiness(db:D1Database,input:Input,now=Date.now()){
    const histories=await Promise.all(['backup','maintenance','storage','worker'].map(kind=>
        db.prepare("SELECT created,status FROM operations WHERE kind=? ORDER BY created DESC,rowid DESC LIMIT 1")
            .bind(kind).first<{created:number;status:string}>()));
    const [backup,maintenance,capacity,worker]=histories;
    const recent=(event:typeof backup,age:number)=>!!event&&Number.isSafeInteger(event.created)&&event.created<=now&&event.created>=now-age;
    let healthy=false;
    if(capacity)try{
        const stats=JSON.parse(capacity.status);
        healthy=stats.alert===false&&[stats.dbBytes,stats.photoBytes,stats.archiveBytes].every(n=>Number.isSafeInteger(n)&&n>=0);
    }catch{/* Treat missing or malformed measurements as unknown. */}
    const checks:Check[]=[];
    function check(label:string,pass:boolean,action:string){
        checks.push({label,result:pass?'pass':'attention',action});
    }
    check('HTTPS origin',input.https,'Set the public HTTPS origin and verify the hosted address.');
    check('External storage mode',input.remote,'Configure durable remote storage and test private photo access.');
    check('Demo seeding disabled',input.demoOff,'Disable demo seeding before serving real users.');
    check('Email code sign-in configured',input.codes,'Configure the email sender and enable email codes. Test inbox delivery separately.');
    check('Latest backup and restore check within 36 hours',recent(backup,36*hour)&&backup?.status==='ok','Review the scheduled backup and verify an isolated restore before release.');
    check('Latest cleanup within 36 hours',recent(maintenance,36*hour)&&maintenance?.status==='ok','Review the maintenance run after backup success.');
    check('Storage below warning limits within 36 hours',recent(capacity,36*hour)&&healthy,'Check backup sizes and available storage capacity.');
    check('Matching worker seen within 15 minutes',recent(worker,15*60000)&&worker?.status==='ok','Check the worker schedule. Public-detail matching remains available.');
    const revision=input.revision&&/^[0-9a-f]{40}$/i.test(input.revision)?input.revision:null;
    check('Release commit identified',!!revision,'Record the deployed Git commit in the release evidence.');
    for(const [label,action] of [
        ['Independent assessment','Record security, accessibility and privacy review results for this release.'],
        ['Service continuity','Document capacity, support contacts, outage response and a tested rollback.'],
        ['Institution approval','Obtain written acceptance of data handling, retention and handover procedures.']
    ])checks.push({label,result:'review',action});
    return {checkedAt:new Date(now).toISOString(),revision,checks,
        attention:checks.filter(c=>c.result==='attention').length,manual:checks.filter(c=>c.result==='review').length};
}
