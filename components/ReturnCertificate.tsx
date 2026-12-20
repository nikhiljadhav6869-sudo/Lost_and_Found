'use client';
import {useEffect,useState} from 'react';
import {Award,Download} from 'lucide-react';
import {requestJson} from '../lib/request';
import {t} from '../lib/i18n';

type Receipt={id:string;issued:number;completed:number;category:string;title:string;managed:number};
const utc=(stamp:number)=>new Date(stamp).toISOString().slice(0,16).replace('T',' ')+' UTC';
const method=(r:Receipt)=>r.managed?'College desk collection':'Both participants confirmed';
const notice='This confirms a return in the app. It does not establish legal ownership.';

async function render(r:Receipt){
    const qr=await import('qrcode');
    const code=await qr.toCanvas(location.origin+'/#certificate='+r.id,{width:240,margin:4});
    const canvas=document.createElement('canvas');
    canvas.width=1280;canvas.height=960;
    const c=canvas.getContext('2d')!;
    c.fillStyle='#fbfaf4';c.fillRect(0,0,1280,960);
    c.strokeStyle='#246457';c.lineWidth=4;c.strokeRect(32,32,1216,896);
    c.fillStyle='#184e45';c.fillRect(32,32,1216,136);
    function line(value:string,x:number,y:number,size:number,width=1090,colour='#173d37',weight=400){
        c.fillStyle=colour;c.font=weight+' '+size+'px Arial, sans-serif';c.fillText(value,x,y,width);
    }
    line('lost & found.',88,119,56,420,'white',700);
    line('CONFIRMED RETURN',845,111,30,340,'#d9f5dd',700);
    line('Item recovery certificate',88,282,65,1090,'#173d37',700);
    line(r.title,88,377,45,1090,'#205c52',700);
    line(r.category+'   /   '+method(r),88,435,32);
    c.fillStyle='#c8d7ca';c.fillRect(88,478,1104,2);
    line('Returned   '+utc(r.completed),88,554,32);
    line('Issued        '+utc(r.issued),88,610,32);
    line('CERTIFICATE REFERENCE',88,701,23,740,'#246457',700);
    line(r.id,88,748,30,786);
    c.drawImage(code,930,504);
    line('Recipient sign-in required',912,775,23,282);
    line(notice,88,853,27);
    line(location.host,88,893,22,1000,'#246457');
    return canvas.toDataURL('image/png');
}

export default function ReturnCertificate({claimId,reference,userId,login}:{
    claimId?:string;reference?:string;userId?:string;login?:()=>void;
}){
    const [record,setRecord]=useState<Receipt|null>(null),[url,setUrl]=useState('');
    const [busy,setBusy]=useState(false),[error,setError]=useState('');
    async function load(){
        setBusy(true);setError('');setRecord(null);setUrl('');
        try{
            const data=reference?await requestJson('certificates/'+reference,undefined,'GET',userId):
                await requestJson('certificates',{claimId},'POST',userId);
            const receipt=data as Receipt;
            setRecord(receipt);setUrl(await render(receipt));
        }catch(e){setError((e as Error).message);}
        finally{setBusy(false);}
    }
    useEffect(()=>{if(reference&&userId)void load();},[reference,userId]);
    return <section className="return-record">
        <h3><Award size={20} aria-hidden="true"/>{t('Item recovery certificate')}</h3>
        <p>{t(notice)}</p>
        {!userId?<button className="button primary" onClick={login}>{t('Sign in as recipient')}</button>:
        <>
            {record&&<div className="return-proof">
                <strong>{record.title}</strong>
                <span>{t(method(record))}</span>
                <span>{utc(record.completed)}</span>
                <code>{record.id}</code>
                {url&&<><img src={url} alt={t('Item recovery certificate')}/>
                    <a className="button primary" href={url} download={'recovery-'+record.id.slice(0,8)+'.png'}><Download size={18}/>{t('Download certificate')}</a></>}
                <small>{t('Only the recipient can check the QR code while signed in. Keep the downloaded image private.')}</small>
            </div>}
            {error&&<p role="alert">{t(error)}</p>}
            {busy?<p role="status">{t('Working…')}</p>:<button className="button secondary" onClick={load}>{t(record||reference?'Check record':'View certificate')}</button>}
        </>}
    </section>;
}
