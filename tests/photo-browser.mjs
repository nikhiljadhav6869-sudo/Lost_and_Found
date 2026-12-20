import assert from 'node:assert/strict';
import {expect} from '@playwright/test';
import {privateLine} from '../lib/photo-privacy.ts';

export async function checkPhotoPrivacy(page,origin){
    for(const text of ['demo@example.org','1234 5678 9012','१२३४५६७८९०','Passport number','ABCDE1234Z'])
        assert.ok(privateLine(text));
    assert.ok(!privateLine('Blue canvas backpack'));
    const shots=[],external=[];
    page.on('request',req=>{
        if(req.url().endsWith('/api/upload'))shots.push(req.url());
        if(/^https?:/.test(req.url())&&!req.url().startsWith(origin+'/'))external.push(new URL(req.url()).hostname);
    });
    await page.goto(origin);
    await page.locator('.avatar').waitFor();
    await page.getByRole('button',{name:'I found something',exact:true}).first().click();
    const dialog=page.getByRole('dialog'),file=dialog.locator('input[type=file][multiple]');
    const example=await page.evaluate(()=>{
        const canvas=document.createElement('canvas');
        canvas.width=960;canvas.height=320;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='white';ctx.fillRect(0,0,960,320);
        ctx.fillStyle='black';ctx.font='52px Arial';
        ctx.fillText('Phone 9876543210',70,170);
        return canvas.toDataURL().split(',')[1];
    });
    const sample={name:'example.png',mimeType:'image/png',buffer:Buffer.from(example,'base64')};
    await file.setInputFiles(sample);
    await expect(dialog.locator('.photo-check strong')).toHaveText('Possible private text covered',{timeout:40000});
    assert.equal(shots.length,0);
    assert.deepEqual(external,[]);
    assert.ok(!((await dialog.innerText()).includes('9876543210')));
    await dialog.getByRole('button',{name:'Discard photo'}).click();
    await expect(dialog.locator('.photo-check')).toHaveCount(0);
    assert.equal(shots.length,0);
    await file.setInputFiles(sample);
    await dialog.getByRole('button',{name:'Use covered copy'}).click({timeout:40000});
    const saved=dialog.locator('img[alt="Upload 1"][src^="/api/media/"]');
    await saved.waitFor();assert.equal(shots.length,1);
    const dark=await saved.evaluate(async img=>{
        await img.decode();
        const c=document.createElement('canvas');c.width=960;c.height=320;
        const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
        const bytes=ctx.getImageData(105,148,380,8).data;
        return bytes.every((v,i)=>i%4===3||v<100);
    });
    assert.ok(dark,'The actual uploaded image must cover the whole sensitive line');
    await dialog.getByRole('button',{name:'Remove photo 1'}).click();
    await dialog.getByRole('button',{name:'Save & close'}).click();
    console.log('PASS real local OCR, discard before upload, covered copy pixel check and no external request');
}
