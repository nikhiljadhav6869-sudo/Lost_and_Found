import assert from 'node:assert/strict';
import {inferDrawing} from '../lib/illustration-model.ts';
import {drawing,shapes} from '../lib/illustration.ts';
import {illustrationUrl} from '../lib/illustration-art.ts';
import {manualProductReference} from '../lib/product-data.ts';
for(const shape of shapes){
    const item=inferDrawing(shape,'','');
    assert.equal(item?.shape,shape,shape);
    assert.match(illustrationUrl(item),/^data:image\/svg\+xml/);
}
for(const [name,desc,colour,expected] of [
    ['Lost navy backpack','A navy backpack with two white stripes and a front pocket.','',['Backpack','Navy','White','Two stripes']],
    ['My water bottle','Steel bottle with a black lid','Red',['Bottle','Red','Black','Plain']],
    ['Black laptop bag','Bag with front zip pocket','',['Backpack','Black','Silver','Plain']],
    ['नीला बैग','सफेद पट्टी वाला बैग','',['Backpack','Blue','White','Stripe']],
    ['पाण्याची बाटली','हिरवी बाटली','',['Bottle','Green','Black','Plain']],
    ['Wireless headphones','Round padded ear cups','Pink',['Headphones','Pink','Black','Plain']],
    ['Phone','Red case with white dots','',['Phone','Red','White','Dots']],
]){
    const x=inferDrawing(name,desc,colour);
    assert.deepEqual([x.shape,x.base,x.accent,x.finish],expected);
}
assert.equal(inferDrawing('Unknown item','Missing near the library',''),null);
const input={title:'Wallet',description:'Brown wallet with gold trim',privateDetails:'PRIVATE',location:'SECRET',brand:'SECRET'};
const d=inferDrawing(input.title,input.description,'');
const recipe=manualProductReference({...input,illustration:d}).illustration;
assert.deepEqual(d,recipe);
assert.doesNotMatch(decodeURIComponent(illustrationUrl(d)),/PRIVATE|SECRET|Brown wallet|<script/);
for(const bad of [{base:'url(https://example.com)'},{shape:'<svg>'},{prompt:'private'},{version:2}]){
    assert.equal(drawing.safeParse({...d,...bad}).success,false);
    assert.equal(illustrationUrl({...d,...bad}),'');
}
console.log('PASS local item classification, colours, patterns, fixed drawing format and private field exclusion');
