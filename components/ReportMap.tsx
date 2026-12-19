'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {LocateFixed,ArrowUpRight} from 'lucide-react';
import {googleMapsUrl,locationPoint,LOCATION_MATCH_RADIUS_METRES,withinLocationRadius} from '../lib/location';
import {t,useLanguage} from '../lib/i18n';

type Row=Record<string,any>;
export default function ReportMap({items,open}:{items:Row[];open:(id:string)=>void}){
    const language=useLanguage();
    const groups=useMemo(()=>{
        const places=new Map<string,Row[]>();
        for(const r of items){
            const p=locationPoint(r.location);
            if(!p||Math.abs(p.latitude)>85.0511)continue;
            const key=p.latitude+','+p.longitude;
            if(!places.has(key))places.set(key,[]);
            places.get(key)!.push(r);
        }
        return [...places.values()].map(rows=>({rows,point:locationPoint(rows[0].location)!}));
    },[items]);
    const host=useRef<HTMLDivElement>(null);
    const map=useRef<L.Map|null>(null);
    const [index,select]=useState<number|null>(null);
    const [failed,setFailed]=useState(false);
    const active=index===null?null:groups[index];
    const fit=useRef(()=>{});
    useEffect(()=>{
        if(!host.current||!groups.length)return;
        const m=L.map(host.current,{scrollWheelZoom:false,minZoom:1,maxZoom:18,zoomAnimation:false,attributionControl:false});
        map.current=m;
        L.control.attribution({prefix:false}).addTo(m);
        const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
            maxZoom:18,referrerPolicy:'origin',updateWhenIdle:true,
            attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>'
        });
        tiles.on('tileerror',()=>setFailed(true)).addTo(m);
        const bounds=L.latLngBounds([]);
        groups.forEach(({point,rows},i)=>{
            const coord=L.latLng(point.latitude,point.longitude);
            bounds.extend(coord);
            const kind=rows.every(row=>row.type===rows[0].type)?rows[0].type:'mixed';
            const label=t('Area')+' '+(i+1)+' · '+rows.length+' '+t('reports');
            const pin=L.marker(coord,{icon:L.divIcon({className:'area-pin '+kind,html:String(i+1),iconSize:[40,40]}),title:label});
            pin.on('click',()=>select(i)).addTo(m);
            pin.getElement()?.setAttribute('aria-label',label);
        });
        fit.current=()=>m.fitBounds(bounds,{maxZoom:16,padding:[34,34],animate:false});
        fit.current();
        const observer=new ResizeObserver(()=>m.invalidateSize());
        observer.observe(host.current);
        return ()=>{observer.disconnect();tiles.off('tileerror');m.remove();map.current=null;};
    },[groups,language]);
    useEffect(()=>{
        const m=map.current;
        if(!active||!m)return;
        const {latitude,longitude}=active.point;
        const ring=L.circle([latitude,longitude],{radius:LOCATION_MATCH_RADIUS_METRES,color:'#196257',weight:2,fillOpacity:.12,interactive:false}).addTo(m);
        m.fitBounds(ring.getBounds(),{padding:[12,12],maxZoom:17,animate:false});
        return ()=>{ring.remove();};
    },[active,language]);
    const nearby=active?groups.flatMap((g,i)=>withinLocationRadius(g.point,active.point)?[{...g,i}]:[]):[];
    const mapped=new Set(groups.flatMap(g=>g.rows));
    const others=items.filter(r=>!mapped.has(r));
    const link=(r:Row)=><button className="text-button" key={r.id} onClick={()=>open(r.id)}>
        <span>{t(r.type==='lost'?'Lost':'Found')} · {r.title}</span><ArrowUpRight size={16} aria-hidden="true"/>
    </button>;
    return <section className="item-atlas" aria-label={t('Report map')}>
        {groups.length>0?<><div className="atlas-top">
            <div><strong>{t('Approximate areas on this page')}</strong>
            <p>{t('Choose a pin to see reports within 200 m.')}</p></div>
            <button className="text-button" onClick={()=>{select(null);fit.current();}}><LocateFixed size={17}/>{t('Fit all pins')}</button>
        </div>
        <div className="atlas-canvas" ref={host} aria-label={t('Report map')} role="region"/>
        <div className="atlas-key">{['Lost','Found','Both'].map((kind,i)=><span key={kind} className={['lost','found','mixed'][i]}>{t(kind)}</span>)}</div>
        {failed&&<p role="status">{t('Some map tiles could not load. You can still use the report list.')}</p>}
        <div className="atlas-list" aria-live="polite">
            {(active?nearby:groups.map((g,i)=>({...g,i}))).map(({rows,i})=><div key={i} className="atlas-row">
                <button className="area-select" aria-pressed={i===index} onClick={()=>select(i)}>{t('Area')} {i+1}</button>
                <div>{rows.map(link)}</div>
            </div>)}
        </div></>:<p>{t('No map pins on this page. You can still check the listed places.')}</p>}
        {!!others.length&&<><strong>{t('Places without pins')}</strong>{others.map(r=><div key={r.id} className="atlas-place">{link(r)}
            <a className="text-button" href={googleMapsUrl(r.location)} target="_blank" rel="noopener noreferrer">{r.location} · Google Maps</a></div>)}</>}
    </section>;
}
