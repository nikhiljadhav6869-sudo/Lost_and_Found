import {isolate} from './environment.mjs';
isolate('browser');
const port=process.env.TEST_BROWSER_PORT==='3025'?'3025':'3002';
Object.assign(process.env,{PORT:port,HOST:'127.0.0.1',APP_ORIGIN:'http://127.0.0.1:'+port,SEED_DEMO:'true'});
await import('../dist/local-server.mjs');
