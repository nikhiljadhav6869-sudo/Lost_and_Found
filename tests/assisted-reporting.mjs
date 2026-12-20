import assert from 'node:assert/strict';
import {expect} from '@playwright/test';
import {checkAccessibility} from './accessibility.mjs';

export async function checkAssistedReporting(origin,owner,finder){
    const click=(scope,name)=>scope.getByRole('button',{name,exact:true}).click();
    const post=async(page,route,data)=>{
        const res=await page.request.post(origin+'/api/'+route,{headers:{origin},data});
        assert.equal(res.status(),200);
        return res.json();
    };
    const input={type:'found',description:'Canvas with side straps',category:'Bags',date:new Date().toISOString().slice(0,10),
        colour:'',brand:'',privateDetails:'Hidden pocket',images:[]};
    const source=await post(finder,'reports',{...input,title:'Purple day bag',location:'Near 18.520, 73.857'});
    await post(owner,'reports',{...input,title:'Purple small bag',type:'lost',location:'Near 18.520, 73.857'});
    await post(owner,'reports',{...input,title:'Purple case',type:'lost',location:'Near 18.521, 73.857'});
    await post(owner,'reports',{...input,title:'Purple luggage',type:'lost',location:'Near 18.525, 73.857'});
    const {id}=await post(owner,'claims',{reportId:source.id,evidence:input.description});
    await finder.goto(origin+'/?claim='+id);
    await finder.locator('.claim-check').getByText(/only words/).waitFor();
    await finder.getByRole('button',{name:'Approve & arrange return'}).waitFor();
    await owner.goto(origin+'/?claim='+id);
    await owner.getByRole('button',{name:'Withdraw my claim'}).waitFor();
    assert.equal(await owner.locator('.claim-check').count(),0);
    console.log('PASS private claim warning appears only for the reviewer');

    const refs=[];
    await owner.context().route('https://tile.openstreetmap.org/**',route=>{
        refs.push(route.request().headers().referer);
        return route.fulfill({status:503,contentType:'text/plain',body:'Tiles unavailable'});
    });
    await owner.goto(origin);
    await owner.getByRole('button',{name:'View Purple day bag'}).waitFor();
    assert.deepEqual(refs,[]);
    await click(owner,'Show map');
    const map=owner.locator('.item-atlas');
    await expect(map.locator('.area-pin')).toHaveCount(3);
    await map.getByText(/Some map tiles/).waitFor({timeout:5000}).catch(async error=>{
        console.log('Map requests',refs.length,'tile states',await map.locator('img').evaluateAll(images=>images.slice(0,3).map(i=>[i.complete,i.naturalWidth])));
        throw error;
    });
    assert.ok(refs.length&&refs.every(ref=>ref===origin+'/'));
    await map.locator('.area-pin.mixed').click();
    await expect(map.locator('.atlas-row')).toHaveCount(2);
    await expect(map.locator('.atlas-row .text-button')).toHaveCount(3);
    assert.ok(!(await map.innerText()).includes('Purple luggage'));
    assert.ok((await map.innerText()).includes('Library'));
    assert.ok(await map.evaluate(m=>m.scrollWidth<=m.clientWidth+1));
    await checkAccessibility(owner,'mobile-report-map');
    await map.screenshot({path:'.sites-runtime/map-preview.png'});
    await click(map,'Fit all pins');
    await expect(map.locator('.atlas-row')).toHaveCount(3);
    await map.getByRole('button',{name:/Purple day bag/}).click();
    await owner.getByRole('dialog').getByRole('heading',{name:'Purple day bag'}).waitFor();
    await click(owner.getByRole('dialog'),'Close dialog');
    await expect(owner.getByRole('dialog')).toHaveCount(0);
    await owner.locator('.segmented').scrollIntoViewIfNeeded();
    await owner.locator('.segmented').getByRole('button',{name:'Lost',exact:true}).click();
    await expect(map.getByRole('button',{name:/Purple day bag/})).toHaveCount(0);
    await expect(map.locator('.area-pin.lost')).toHaveCount(3);
    await click(owner,'Show list');
    console.log('PASS grouped map pins, 200 m filter, origin-only tile requests, outage handling and opening an item');

    await finder.addInitScript(()=>{
        window.SpeechRecognition=class {
            start(){window.currentSession=this;window.calls=(window.calls||0)+1;}
            stop(){this.onend?.();}
            abort(){window.aborted=true;}
        };
    });
    await finder.goto(origin);
    await finder.locator('.avatar').waitFor();
    await finder.getByRole('button',{name:'I found something',exact:true}).first().click();
    const dialog=finder.getByRole('dialog'),panel=dialog.locator('.voice-panel');
    const title=dialog.getByLabel('Item name',{exact:true});
    await title.fill('Typed item');
    await click(dialog,'Fill by voice');
    assert.equal(await finder.evaluate(()=>window.calls||0),0);
    const speak=async (name,phrase)=>{
        await click(panel,name);
        await finder.evaluate(value=>{
            window.currentSession.onresult({results:[[{transcript:value}]]});
            window.currentSession.onend();
        },phrase);
    };
    await speak('Item name','Blue pen');
    assert.equal(await title.inputValue(),'Typed item');
    await click(panel,'Cancel');
    assert.equal(await title.inputValue(),'Typed item');
    await speak('Item name','Blue pen');
    await panel.getByRole('textbox').fill('Blue fountain pen');
    await panel.screenshot({path:'.sites-runtime/voice-preview.png'});
    await click(panel,'Replace current text');
    assert.equal(await title.inputValue(),'Blue fountain pen');
    await speak('Location','West gate');
    await click(panel,'Use this text');
    assert.equal(await dialog.getByLabel('Approximate location').inputValue(),'West gate');
    await click(panel,'Colour');
    await finder.evaluate(()=>window.currentSession.onerror({error:'not-allowed'}));
    await panel.getByText(/Microphone access was denied/).waitFor();
    await click(panel,'Public description');
    await click(dialog,'Fill by voice');
    assert.equal(await finder.evaluate(()=>window.aborted),true);
    await finder.reload();
    await expect(title).toHaveValue('Blue fountain pen');
    await expect(dialog.getByLabel('Approximate location')).toHaveValue('West gate');
    console.log('PASS simulated speech, review, corrections, cancellation, denied permission and draft recovery');
}
