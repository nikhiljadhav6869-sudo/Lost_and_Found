import {z} from 'zod';
import {drawing} from './illustration.ts';

// Reserved prefix cannot be emitted by the ordinary UUID upload handler.
// Provenance survives job expiry, report edits, offline retries and backup restore.
export function generatedReference(url?:string){
    return !!url&&/^\/api\/media\/a1-[0-9a-f-]{36}\.webp$/.test(url);
}
export const materials=['Standard','Canvas','Leather','Denim','Nylon','Plastic','Stainless steel','Rubber','Wood','Cotton'] as const;
export const spec=drawing.extend({
    material:z.enum(materials),
    detail:z.enum(['None','Front pocket','Zipper','Handle','Shoulder strap','Metal buckle','Black lid','Round face','Two cameras','Three cameras'])
}).strict();
export type Spec=z.infer<typeof spec>;
export function detailsFrom(text:string){
    const s=text.toLowerCase();
    const material=materials.find(m=>s.includes(m.toLowerCase()))??(/steel|metal|स्टील/.test(s)?'Stainless steel':/चमड़ा|चामडे/.test(s)?'Leather':'Standard');
    const detail=spec.shape.detail.options.find(d=>s.includes(d.toLowerCase()))??(/front zip|front pouch/.test(s)?'Front pocket':/zip/.test(s)?'Zipper':'None');
    return {material,detail};
}
// Only validated enums enter the model. Never accept a free-form prompt or identifiers.
export function productPrompt(value:unknown){
    const s=spec.parse(value);
    if(s.shape==='Card')throw Error('Use the illustration option for cards.');
    const item=({Phone:'smartphone rear view',Bottle:'water bottle',Watch:'wristwatch',Glasses:'eyeglasses',Keys:'keyring with keys',Box:'lunch box',Cap:'baseball cap'} as Record<string,string>)[s.shape]||s.shape;
    const pattern=({Plain:'trim',Stripe:'stripe',Checks:'checkered pattern',Dots:'polka dots',Star:'star patch','Two stripes':'double stripes'})[s.finish];
    const colour=(c:string)=>c==='Navy'?'navy blue':c==='Sky'?'sky blue':c;
    const subject=[s.profile==='Regular'?'':s.profile,colour(s.base),s.material==='Standard'?'':s.material,item].filter(Boolean).join(' ');
    const detail=s.detail==='None'?'':', '+s.detail;
    return ('realistic product photo, a single '+subject+' with '+colour(s.accent)+' '+pattern+detail+', alone on a white tabletop, full item in frame, plain studio background, bright softbox lighting, sharp focus, highly detailed, professional catalog photography').toLowerCase();
}
