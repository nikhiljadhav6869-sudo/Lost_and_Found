import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
const checks=[
 ['TypeScript',['node_modules/typescript/bin/tsc','--noEmit']],
 ['Production build',['scripts/build-local.mjs']],
 ['Workflows and persistence',['tests/run.mjs']],
 ['HTTP',['tests/run-http.mjs']],
 ['Local concurrent traffic',['tests/load.mjs']],
 ['Worker retries',['tests/worker-loop.mjs']],
 ['PWA privacy',['tests/pwa.mjs']],
 ['College permissions and collection',['tests/college.mjs']],
 ['Offline receipts and push delivery',['tests/delivery.mjs']],
 ['College mobile and offline workflows',['tests/college-browser.mjs']],
 ['College WebKit workflows',['tests/college-browser.mjs','--webkit']],
 ['Upgrade safeguards',['tests/upgrades.mjs']],
 ['Email-only access',['tests/email-codes.mjs']],
 ['Lost-item illustration model',['tests/illustrations.mjs']],
 ['Local generator limits and cleanup',['tests/generation-limits.mjs']],
 ['Cloud photo generation without Windows',['tests/cloud-photos.mjs']],
 ['Illustrated reports',['tests/illustration-browser.mjs']],
 ['WebKit illustrated reports',['tests/illustration-browser.mjs','--webkit']],
 ['Generated reference privacy and publishing',['tests/generated-browser.mjs']],
 ['WebKit generated reference publishing',['tests/generated-browser.mjs','--webkit']],
 ['Manual product references',['tests/products.mjs']],
 ['Authentication recovery',['tests/auth-recovery.mjs']],
 ['Storage transactions',['tests/storage.mjs']],
 ['Intelligence and search',['tests/intelligence.mjs']],
 ['Recovery and personal tags',['tests/recovery.mjs']],
 ['Mobile recovery and tag scanning',['tests/recovery-browser.mjs']],
 ['WebKit recovery, map and speech controls',['tests/recovery-browser.mjs','--webkit']],
 ['Connection handling',['tests/request.mjs']],
 ['Backup storage',['tests/backup-storage.mjs']],
 ['Service monitoring',['tests/service-health.mjs']],
 ['Email browser',['tests/email-browser.mjs']],
 ['Email WebKit browser',['tests/email-browser.mjs','--webkit']],
 ['Browser workflows',['tests/browser.mjs']],
 ['Mobile navigation',['tests/mobile-design.mjs']],
 ['WebKit mobile navigation',['tests/mobile-design.mjs','--webkit']],
 ['WebKit workflows',['tests/browser.mjs','--webkit']]
];
const results=[];
for(const [name,args] of checks){const start=performance.now();const result=spawnSync(process.execPath,args,{stdio:'inherit'});results.push({name,passed:result.status===0,ms:Math.round(performance.now()-start)});}
const report={executedAt:new Date().toISOString(),checks:results};
fs.mkdirSync('.sites-runtime',{recursive:true});
fs.writeFileSync('.sites-runtime/verification.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
process.exit(results.every(r=>r.passed)?0:1);
