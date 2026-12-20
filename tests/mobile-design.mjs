import {isolate} from './environment.mjs';
import {chromium,webkit,expect} from '@playwright/test';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkAccessibility} from './accessibility.mjs';
isolate('mobile-layout');
const origin='http://127.0.0.1:3029';
Object.assign(process.env,{APP_ORIGIN:origin,HOST:'127.0.0.1',PORT:'3029'});
const {server}=await import('../dist/local-server.mjs');
const engine=process.argv.includes('--webkit')?webkit:chromium;
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
let browser;
try{
    browser=await engine.launch({headless:true,executablePath:engine===chromium&&fs.existsSync(edge)?edge:undefined});
    const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true, reducedMotion:'reduce'});
    page.setDefaultTimeout(15000);
    await page.goto(origin);
    const dock=page.getByRole('navigation',{name:'Quick navigation'});
    await dock.getByText('My items').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    const signup=await page.request.post(origin+'/api/auth/sign-up/email',{headers:{origin},
        data:{name:'Demo user',email:'layout@example.test',password:randomBytes(18).toString('hex')}});
    assert.equal(signup.status(),200);
    await page.reload();
    await page.locator('.avatar').waitFor();
    for(const [width,lang] of [[375,'en'],[320,'hi'],[390,'mr'],[430,'en']]){
        await page.setViewportSize({width,height:812});
        await page.getByLabel('Language / भाषा').selectOption(lang);
        await expect(page.locator('html')).toHaveAttribute('lang',lang);
        await page.screenshot({path:'.sites-runtime/home-'+width+'.png'});
        const clipped=await page.evaluate(()=>[...document.querySelectorAll('.header-inner,.header-actions,.hero-actions,.workspace-bar,.mobile-dock')]
            .filter(e=>e.scrollWidth>e.clientWidth+2||e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className));
        assert.deepEqual(clipped,[],lang+' at '+width);
        assert.ok(await page.locator('.mobile-dock button').evaluateAll(nodes=>nodes.length===4&&nodes.every(n=>n.offsetHeight>=44)));
    }
    await dock.getByText('My claims').click();
    await expect(page.locator('.tabs .active')).toHaveText('Claims');
    await dock.getByText('My items').click();
    await expect(page.locator('.tabs .active')).toHaveText('Reports');
    await dock.getByText('Browse').click();
    await expect(page.locator('#discover')).toBeInViewport();
    await dock.getByText('Home').click();
    await page.getByRole('button',{name:'Use dark theme'}).click();
    await checkAccessibility(page,'mobile-design-dark');
    await page.screenshot({path:'.sites-runtime/home-dark.png'});
    console.log('PASS '+engine.name()+' mobile navigation, guest sign-in, English, Hindi and Marathi widths, dark accessibility');
}finally{
    await browser?.close();
    await new Promise(r=>{server.close(r);server.closeAllConnections();});
}
