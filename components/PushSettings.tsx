'use client';
import {t as tr} from '../lib/i18n';
import {useEffect,useState} from 'react';
import {requestJson as api} from '../lib/request';

type Config = {configured:boolean; publicKey:string|null};

async function deviceRegistration() {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration?.active) throw new Error('Reload the app to finish setting up notifications.');
    return registration;
}

export default function PushSettings(){
    const [config,setConfig]=useState<Config|null>(null);
    const [enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
    const supported=typeof window!=='undefined'&&'PushManager'in window&&'Notification'in window&&'serviceWorker'in navigator;

    useEffect(()=>{
        if (!supported) return;
        let active=true;
        async function load() {
            const settings=await api('push');
            const registration=await navigator.serviceWorker.getRegistration();
            const sub=await registration?.pushManager.getSubscription();
            const linked=sub && Notification.permission==='granted' &&
                (await api('push',{action:'status',endpoint:sub.endpoint})).enabled;
            if(active){
                setEnabled(!!linked);
                setConfig({configured:settings.configured,publicKey:settings.publicKey});
            }
        }
        load().catch(()=>{if(active)setMessage('Could not check notification settings. Reopen Notifications to retry.');});
        return()=>{active=false;};
    },[supported]);

    async function change(action:'enable'|'disable'|'test') {
        if(busy||!config?.publicKey)return;
        setBusy(true);
        setMessage('');
        try {
            // Some browsers require this request to run directly inside the tap.
            if(action==='enable' && await Notification.requestPermission()!=='granted'){
                setMessage('Notification permission was not granted. In-app updates still work.');
                return;
            }
            const registration=await deviceRegistration();
            const sub=await registration.pushManager.getSubscription();
            if(action==='test'){
                const result=sub?(await api('push',{action:'test',endpoint:sub.endpoint})).result:'expired';
                if(result==='expired'){
                    await sub?.unsubscribe().catch(()=>false);
                    setEnabled(false);
                    setMessage(tr('Enable notifications again on this device.'));
                } else if(result==='accepted') {
                    setMessage(tr('Check this device for a test notification.'));
                } else setMessage('The push service could not accept the test. Please try again later.');
                return;
            }
            if(action==='disable'){
                if(sub){
                    await api('push',{action:'disable',endpoint:sub.endpoint});
                    await sub.unsubscribe();
                }
                setEnabled(false);
            } else {
                const raw=atob(config.publicKey.replace(/-/g,'+').replace(/_/g,'/'));
                const key=Uint8Array.from(raw,c=>c.charCodeAt(0));
                const device=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
                await api('push',{subscription:device.toJSON()});
                setEnabled(true);
            }
            setMessage('Background notification preference saved.');
        } catch(e) {
            setMessage(e instanceof Error?e.message:'Unable to update notifications.');
        } finally {setBusy(false);}
    }

    return <div className="push-settings">
        <h3>{tr('Background notifications')}</h3>
        <p>{!supported?'This browser does not support background notifications.':
            !config?message?'In-app updates remain available.':'Checking this device…':
            !config.configured?'Background delivery is not configured yet. In-app notifications remain available.':
            'Receive a private reminder when the app is closed. Notification contents stay inside the app.'}</p>
        {supported&&config?.configured&&<div className="push-actions">
            {enabled&&<button type="button" className="button secondary" disabled={busy} onClick={()=>change('test')}>{tr('Send test notification')}</button>}
            <button type="button" className={enabled?'text-button':'button secondary'} disabled={busy} onClick={()=>change(enabled?'disable':'enable')}>
                {enabled?tr('Disable on this device'):tr('Enable on this device')}
            </button>
        </div>}
        {message&&<p role="status">{message}</p>}
    </div>;
}
