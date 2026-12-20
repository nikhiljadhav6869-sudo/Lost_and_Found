import {chromium,webkit} from '@playwright/test';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import QRCode from 'qrcode';
import {PNG} from 'pngjs';
import {checkAssistedReporting} from './assisted-reporting.mjs';

const useWebkit=process.argv.includes('--webkit');
const port=useWebkit?'3025':'3002';
const origin='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['tests/browser-server.mjs'],{stdio:['ignore','pipe','pipe'],env:{...process.env,TEST_BROWSER_PORT:port}});
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
let browser,log='';
server.stdout.on('data',d=>log+=d);
server.stderr.on('data',d=>log+=d);
try{
    for(let i=0;i<750&&!log.includes('Lost & Found running')&&server.exitCode===null;i++)
        await new Promise(r=>setTimeout(r,100));
    assert.ok(log.includes('Lost & Found running'),log);
    const executablePath=process.env.PLAYWRIGHT_EXECUTABLE||(fs.existsSync(edge)?edge:undefined);
    browser=useWebkit?await webkit.launch({headless:true}):await chromium.launch({headless:true,executablePath});
    const errors=[];
    async function member(name){
        // Route map requests directly to the outage fixture, even in WebKit.
        const c=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,serviceWorkers:'block'});
        c.setDefaultTimeout(20000);
        const response=await c.request.post(origin+'/api/auth/sign-up/email',{headers:{origin},
            data:{email:name+'@test.local',name,password:randomBytes(18).toString('hex')}});
        assert.equal(response.status(),200);
        const page=await c.newPage();
        page.on('pageerror',e=>errors.push(e.message));
        return page;
    }
    const owner=await member('Owner'),finder=await member('Finder');
    const click=(page,name)=>page.getByRole('button',{name,exact:true}).click();
    await owner.goto(origin);
    await owner.locator('.avatar').click();
    await click(owner,'QR tags');
    await owner.getByLabel('Private label').fill('My canvas bag');
    await click(owner,'Create tag');
    const download=owner.waitForEvent('download');
    await owner.getByRole('link',{name:'Download QR tag'}).click();
    const file=await download;
    assert.equal(await file.failure(),null);
    const token=(await (await owner.request.get(origin+'/api/personal-tags')).json()).tags[0].token;
    const url=origin+'/#tag='+token;
    // Verify the exported pixels encode only the scan link, including a four-module quiet zone.
    const png=PNG.sync.read(fs.readFileSync(await file.path()));
    assert.equal(png.width,768);
    assert.equal(png.height,768);
    const grid=QRCode.create(url,{errorCorrectionLevel:'M'}).modules;
    const center=i=>Math.floor((i+4.5)*png.width/(grid.size+8));
    for(let y=-4;y<grid.size+4;y++)for(let x=-4;x<grid.size+4;x++){
        const dark=x>=0&&y>=0&&x<grid.size&&y<grid.size&&!!grid.get(y,x);
        assert.equal(png.data[4*(center(y)*png.width+center(x))]<128,dark);
    }
    await owner.screenshot({path:'.sites-runtime/owner-tag.png'});
    const guest=await browser.newPage();
    await guest.goto(url);
    await guest.getByRole('dialog').getByRole('button',{name:'Sign in',exact:true}).waitFor();
    assert.ok(!(await guest.locator('body').innerText()).includes('My canvas bag'));
    await guest.close();
    await finder.goto(url);
    await click(finder,'Create a public found report');
    const dialog=finder.getByRole('dialog');
    await dialog.getByLabel('Item name').fill('Green backpack');
    await dialog.getByLabel('Approximate location').fill('Library');
    await click(dialog,'Publish report');
    const choose=dialog.getByLabel('Choose your found report');
    await choose.selectOption({index:1});
    await click(dialog,'Notify tag owner');
    await dialog.getByText(/The tag owner has an update/).waitFor();
    await click(dialog,'Done');
    await owner.reload();
    await click(owner,'Notifications');
    await owner.getByText(/Someone scanned your personal QR tag/).click();
    await owner.getByRole('heading',{name:'Green backpack'}).waitFor();
    await owner.keyboard.press('Escape');
    await click(owner,'Reports');
    await owner.getByRole('button',{name:'I lost something',exact:true}).first().click();
    const lost=owner.getByRole('dialog');
    await lost.getByLabel('Item name').fill('Green backpack');
    await lost.getByLabel('Approximate location').fill('Library');
    await lost.getByLabel('Public description').fill('Green backpack with a front pocket.');
    await click(lost,'Publish report');
    await click(lost,'Help me recover this item');
    await lost.getByRole('button',{name:'Compare this item'}).waitFor();
    await lost.getByLabel('Search only').fill('Green');
    await click(lost,'Refine search');
    await lost.getByText(/Search only · Green/).waitFor();
    const reportId=new URL(owner.url()).searchParams.get('report');
    assert.equal((await (await owner.request.get(origin+'/api/reports/'+reportId)).json()).report.colour,'');
    await lost.locator('.recovery-box').scrollIntoViewIfNeeded();
    await owner.screenshot({path:'.sites-runtime/assistant-test.png'});
    assert.ok(await lost.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    await click(lost,'Compare this item');
    await owner.getByText('A closer look, side by side.').waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS mobile tag download, scan, new report, notification, recovery and side-by-side comparison');
    await checkAssistedReporting(origin,owner,finder);
    assert.deepEqual(errors,[]);
}finally{
    await browser?.close();
    server.kill();
}
