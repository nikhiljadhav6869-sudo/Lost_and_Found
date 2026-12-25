'use client';
import PhotoGenerator from './PhotoGenerator';
import {useState} from 'react';
import {Check, Sparkles, X} from 'lucide-react';
import {t} from '../lib/i18n';
import {shapes, colours, finishes, type Drawing} from '../lib/illustration';
import {inferDrawing} from '../lib/illustration-model';
import {illustrationUrl} from '../lib/illustration-art';

type Props={userId:string;realistic:boolean;photo?:string;title:string;description:string;colour:string;selected?:Drawing;busy:boolean;change:(key:string,value:any)=>void};
export default function ItemIllustrator({userId,realistic,photo,title,description,colour,selected,busy,change}:Props){
    const [preview,setPreview]=useState<Drawing|undefined>(selected);
    const source=JSON.stringify([title,description,colour]);
    const [lastSource,setLastSource]=useState(source);
    const [manual,setManual]=useState(false);
    const [error,setError]=useState('');
    if(source!==lastSource){
        setLastSource(source);setPreview(undefined);setManual(false);setError('');
    }
    function generate(){
        if(!title.trim()&&!description.trim()){
            setError('Enter an item name or description first.');return;
        }
        const result=inferDrawing(title,description,colour);
        setManual(!result);
        setPreview(result||undefined);
        setError('');
    }
    const dropdown=(key:'shape'|'base'|'accent'|'finish'|'profile',label:string,options:readonly string[])=>
        <label>{t(label)}
            <select value={preview?.[key]||''} onChange={e=>{
                const value=e.target.value;
                if(!preview){
                    const initial=inferDrawing(value,description,colour+' '+title);
                    if(initial)setPreview({...initial,shape:value as Drawing['shape']});setManual(false);
                }else setPreview({...preview,[key]:value});
            }}>
                {!preview&&<option value="" disabled>{t('Choose an item')}</option>}
                {options.map(v=><option key={v} value={v}>{t(v)}</option>)}
            </select>
        </label>;
    return <fieldset className="item-art" disabled={busy}>
        <legend><Sparkles size={18} aria-hidden="true"/> {t(realistic?'Photorealistic reference':'AI illustration')}</legend>
        <p>{t('Describe the visible parts only. Keep one detail private for verification.')}</p>
        <label>{t('Item name')}<input required minLength={3} maxLength={100} value={title}
            placeholder={t('e.g. Backpack')} onChange={e=>change('title',e.target.value)}/></label>
        <label>{t('Colour')}<input maxLength={50} value={colour} placeholder={t('e.g. Navy blue')}
            onChange={e=>change('colour',e.target.value)}/></label>
        <label>{t('Public description')}<textarea required minLength={10} maxLength={2000} rows={3} value={description}
            placeholder={t('A navy backpack with two white stripes and a front pocket.')} onChange={e=>change('description',e.target.value)}/></label>
        {photo?<div className="art-preview">
            <img src={photo} alt={t('AI-generated reference')}/>
            <strong role="status"><Check size={17} aria-hidden="true"/> {t('Included with this report')}</strong>
            <p>{t('AI-generated reference. The real item may look different.')}</p>
            <button type="button" className="button secondary" onClick={()=>change('generatedPhoto','')}>{t('Remove AI photo')}</button>
        </div>:selected?<div className="art-preview">
            <img src={illustrationUrl(selected)} alt={t('Selected AI illustration')}/>
            <strong role="status"><Check size={17} aria-hidden="true"/> {t('Included with this report')}</strong>
            <button type="button" className="button secondary" onClick={()=>{setPreview(selected);change('illustration',undefined);}}>{t('Adjust illustration')}</button>
        </div>:<>
            {realistic&&<p>{t('First, check the item shape and colours. Then generate a photo using those details.')}</p>}
            {(!realistic||!preview)&&<button type="button" className="button primary" onClick={generate}><Sparkles size={17} aria-hidden="true"/>
                {t(realistic?'Check item details':preview?'Generate again':'Generate illustration')}</button>}
            {error&&<p role="alert">{t(error)}</p>}
            {manual&&<><p role="status">{t('Choose the closest item shape or continue without an illustration.')}</p>{dropdown('shape','Item shape',shapes)}</>}
            {preview&&<div className="art-preview">
                {!realistic&&<img src={illustrationUrl(preview)} alt={t('AI illustration preview')}/>}
                <div className="art-options">
                    {dropdown('shape','Item shape',shapes)}
                    {dropdown('profile','Proportions',['Regular','Tall','Wide'])}
                    {dropdown('base','Main colour',colours)}
                    {dropdown('accent','Detail colour',colours)}
                    {dropdown('finish','Pattern',finishes)}
                </div>
                {realistic&&<PhotoGenerator key={JSON.stringify(preview)} userId={userId} drawing={preview} description={title+' '+description} choose={url=>change('generatedPhoto',url)}/>}
                <button type="button" className={'button '+(realistic?'secondary':'primary')} onClick={()=>change('illustration',preview)}>
                    <Check size={18} aria-hidden="true"/>{t(realistic?'Use instant illustration instead':'Use this illustration')}</button>
            </div>}
        </>}
        {!realistic&&<small>{t('Drawn on your device from common shapes. Published as an AI illustration. No private notes are used.')}</small>}
        <button type="button" className="text-button" onClick={()=>change('drawMode',false)}>
            <X size={16} aria-hidden="true"/>{t(realistic?'Continue without AI photo':selected?'Remove illustration':'Continue without illustration')}</button>
    </fieldset>;
}
